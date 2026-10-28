import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import {
  DEFAULT_NEIGHBORHOODS,
  MONTHS,
  PAYMENT_METHODS,
  SUBSTITUTION_PREFS,
  type DeliveryType,
  type PaymentMethod,
  type SubstitutionPref,
} from '@shared/constants';
import { isWeighedLine } from '@shared/pricing';
import type { AvailableSlot } from '@shared/schedule';

import { API_URL, ApiError } from '@/api/client';
import { checkout, fetchSlots } from '@/api/orders';
import type { LatLng, SlotInfo } from '@/api/types';
import { NeighborhoodPicker } from '@/components/NeighborhoodPicker';
import { QuoteSummary } from '@/components/QuoteSummary';
import { Button, Card, Checkbox, ChoiceCard, Chip, EmptyState, ErrorBanner, TextField } from '@/components/ui';
import { useQuote } from '@/hooks/useQuote';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useCatalog } from '@/store/catalog';
import { colors, font, radius, spacing } from '@/theme';
import { formatTL, phoneDigits } from '@/utils/format';

type Form = {
  customerName: string;
  phone: string;
  email: string;
  neighborhood: string;
  address: string;
  directions: string;
  note: string;
};

const PAYMENT_ICONS = { cash: 'cash-outline', card_on_delivery: 'card-outline' } as const;
const CONTRACT_URL = `${API_URL}/sayfa/mesafeli-satis-sozlesmesi`;

// "Bugün · 28 Eki" — Türkiye tarihi (YYYY-MM-DD) doğrudan biçimlenir, saat dilimine bağlı değil
const dayText = (s: Pick<AvailableSlot, 'day' | 'date'>) => {
  const [, m, d] = s.date.split('-').map(Number);
  return `${s.day === 'today' ? 'Bugün' : 'Yarın'} · ${d} ${MONTHS[m - 1]?.slice(0, 3) ?? ''}`;
};

// "1.000,50" / "1000" → 1000.5
const parseAmount = (v: string) => {
  const clean = v.replace(/[^\d,.]/g, '');
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
};

export default function CheckoutScreen() {
  const { user, token, saveAddresses } = useAuth();
  const { items, couponCode, forceCar, clear } = useCart();
  const settings = useCatalog((s) => s.settings);
  const { quote, data, loading: quoteLoading } = useQuote();

  const neighborhoods = useMemo(
    () => (settings?.neighborhoods?.length ? settings.neighborhoods.map((n) => n.name) : DEFAULT_NEIGHBORHOODS),
    [settings],
  );

  const firstAddress = user?.addresses?.[0];
  const [form, setForm] = useState<Form>({
    customerName: user?.name ?? '',
    phone: user?.phone ?? '',
    email: user?.email ?? '',
    neighborhood: firstAddress?.neighborhood ?? '',
    address: firstAddress?.address ?? '',
    directions: firstAddress?.directions ?? '',
    note: '',
  });
  const [selectedAddress, setSelectedAddress] = useState<number | null>(firstAddress ? 0 : null);
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [cashChangeFor, setCashChangeFor] = useState('');
  const [substitutionPref, setSubstitutionPref] = useState<SubstitutionPref>('call');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('now');
  const [slotDate, setSlotDate] = useState('');
  const [slotLabel, setSlotLabel] = useState('');
  const [day, setDay] = useState<string | null>(null);
  const [slotInfo, setSlotInfo] = useState<SlotInfo | null>(null);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [contactless, setContactless] = useState(false);
  const [dontRingBell, setDontRingBell] = useState(false);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [contractAccepted, setContractAccepted] = useState(false);
  const [saveAddress, setSaveAddress] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadSlots = useCallback(async () => {
    try {
      setSlotInfo(await fetchSlots());
      setSlotsError(null);
    } catch (e) {
      setSlotsError(e instanceof Error ? e.message : 'Teslimat saatleri alınamadı');
    }
  }, []);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  // Kullanıcı bilgisi sonradan yüklendiyse boş alanları doldur
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      customerName: f.customerName || user.name || '',
      phone: f.phone || user.phone || '',
      email: f.email || user.email || '',
    }));
  }, [user]);

  // Kapalıyken veya araçla teslimatta "Hemen" seçilemez → randevuluya geç
  const isCar = quote?.vehicle === 'car';
  const closed = slotInfo ? !slotInfo.openNow : false;
  const nowDisabled = isCar || closed;
  useEffect(() => {
    if (nowDisabled && deliveryType === 'now') setDeliveryType('scheduled');
  }, [nowDisabled, deliveryType]);

  const clearError = (...keys: string[]) =>
    setErrors((e) => {
      if (!keys.some((k) => k in e)) return e;
      const next = { ...e };
      for (const k of keys) delete next[k];
      return next;
    });

  const set = (key: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [key]: v }));
    clearError(key);
    if (['neighborhood', 'address', 'directions'].includes(key)) setSelectedAddress(null);
  };

  const pickAddress = (i: number) => {
    const a = user?.addresses?.[i];
    if (!a) return;
    setSelectedAddress(i);
    setForm((f) => ({ ...f, neighborhood: a.neighborhood, address: a.address, directions: a.directions ?? '' }));
  };

  const pickMyLocation = async () => {
    setLocating(true);
    clearError('location');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setErrors((e) => ({ ...e, location: 'Konum izni verilmedi. İsterseniz adres tarifini yazmanız yeterli.' }));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setPin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {
      setErrors((e) => ({ ...e, location: 'Konum alınamadı, tekrar deneyin.' }));
    } finally {
      setLocating(false);
    }
  };

  const weighed = Boolean(quote?.lines.some(isWeighedLine));
  const cashAmount = payment === 'cash' ? parseAmount(cashChangeFor) : 0;

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.customerName.trim().length < 3) e.customerName = 'Ad soyad girin';
    if (phoneDigits(form.phone).length !== 10) e.phone = 'Geçerli bir cep telefonu girin (5xx xxx xx xx)';
    if (!form.neighborhood) e.neighborhood = 'Mahalle seçin';
    if (form.address.trim().length < 10) e.address = 'Açık adresi detaylı yazın (cadde, sokak, no, daire)';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'E-posta adresi geçersiz';
    if (deliveryType === 'scheduled' && (!slotDate || !slotLabel)) e.deliveryType = 'Teslimat saati seçin';
    if (cashAmount > 0 && quote && cashAmount < quote.total) e.cashChangeFor = 'Sipariş toplamından az olamaz';
    if (!contractAccepted) e.contractAccepted = 'Devam etmek için sözleşmeyi onaylayın';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    setSubmitError(null);
    if (!validate()) {
      setSubmitError('Lütfen bilgileri kontrol edin');
      return;
    }
    setSubmitting(true);
    const scheduled = deliveryType === 'scheduled';
    try {
      const res = await checkout(
        {
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          couponCode: couponCode || undefined,
          forceCar,
          customerName: form.customerName.trim(),
          phone: form.phone,
          email: form.email.trim() || undefined,
          neighborhood: form.neighborhood,
          address: form.address.trim(),
          directions: form.directions.trim() || undefined,
          note: form.note.trim() || undefined,
          paymentMethod: payment,
          source: 'app',
          substitutionPref,
          deliveryType,
          slotDate: scheduled ? slotDate : undefined,
          slotLabel: scheduled ? slotLabel : undefined,
          lat: pin?.lat ?? null,
          lng: pin?.lng ?? null,
          cashChangeFor: payment === 'cash' && cashAmount > 0 ? cashAmount : null,
          contactless,
          dontRingBell,
          contractAccepted: true,
        },
        token,
      );
      // Yeni adresi hesaba kaydet (hata siparişi etkilemez)
      if (user && saveAddress && selectedAddress === null) {
        const title = `Adres ${(user.addresses?.length ?? 0) + 1}`;
        await saveAddresses([
          ...(user.addresses ?? []),
          { title, neighborhood: form.neighborhood, address: form.address.trim(), directions: form.directions.trim() || null },
        ]).catch(() => undefined);
      }
      clear();
      router.replace({
        pathname: '/order-success',
        params: {
          orderNumber: res.orderNumber,
          trackingCode: res.trackingCode,
          total: String(res.total),
          payment,
          slot: scheduled ? `${dayText(slotInfo?.slots.find((s) => s.date === slotDate) ?? { day: 'today', date: slotDate })} ${slotLabel.replace('-', '–')}` : '',
          weighed: weighed ? '1' : '',
        },
      });
    } catch (e) {
      if (e instanceof ApiError && e.fieldErrors) {
        setErrors(e.fieldErrors);
        if (e.fieldErrors.deliveryType) void loadSlots();
      }
      setSubmitError(e instanceof Error ? e.message : 'Sipariş oluşturulamadı');
    } finally {
      setSubmitting(false);
    }
  };

  if (!items.length) {
    return <EmptyState emoji="🧺" title="Sepetiniz boş" text="Ödeme için önce sepete ürün ekleyin." />;
  }

  const slots = slotInfo?.slots ?? [];
  const days = slots.filter((s, i) => slots.findIndex((x) => x.date === s.date) === i);
  const activeDay = day ?? days[0]?.date ?? null;
  const daySlots = slots.filter((s) => s.date === activeDay);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 }} keyboardShouldPersistTaps="handled">
        {!user ? (
          <Pressable style={styles.loginHint} onPress={() => router.push('/auth/login')}>
            <Ionicons name="person-circle-outline" size={22} color={colors.forestDark} />
            <Text style={{ flex: 1, color: colors.forestDark, fontSize: 13 }}>
              Üye olmadan sipariş verebilirsiniz. Giriş yaparak bilgilerinizi otomatik doldurun.
            </Text>
            <Text style={{ color: colors.forest, fontWeight: '800' }}>Giriş</Text>
          </Pressable>
        ) : null}

        <Card style={{ gap: spacing.md }}>
          <Text style={styles.step}>1. İletişim bilgileri</Text>
          <TextField label="Ad Soyad" value={form.customerName} onChangeText={set('customerName')} error={errors.customerName} autoComplete="name" />
          <TextField
            label="Cep telefonu"
            value={form.phone}
            onChangeText={set('phone')}
            error={errors.phone}
            keyboardType="phone-pad"
            placeholder="05xx xxx xx xx"
            autoComplete="tel"
          />
          <TextField
            label="E-posta (isteğe bağlı)"
            value={form.email}
            onChangeText={set('email')}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            hint="Sipariş özeti için"
          />
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={styles.step}>
            2. Teslimat adresi <Text style={font.small}>(sadece Osmaniye Merkez)</Text>
          </Text>
          {user?.addresses?.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {user.addresses.map((a, i) => (
                <Pressable key={a.id ?? i} onPress={() => pickAddress(i)} style={[styles.addrChip, selectedAddress === i && styles.addrChipActive]}>
                  <Ionicons name="home-outline" size={14} color={selectedAddress === i ? colors.white : colors.forest} />
                  <Text style={{ fontWeight: '700', color: selectedAddress === i ? colors.white : colors.forestDark }}>{a.title}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <NeighborhoodPicker value={form.neighborhood} options={neighborhoods} onChange={set('neighborhood')} error={errors.neighborhood} />
          <TextField
            label="Açık adres"
            value={form.address}
            onChangeText={set('address')}
            error={errors.address}
            multiline
            placeholder="Cadde, sokak, bina no, kat, daire"
          />
          <TextField label="Adres tarifi (isteğe bağlı)" value={form.directions} onChangeText={set('directions')} placeholder="Örn. eczanenin üstü, mavi kapı" />

          {/* Opsiyonel konum pini: kurye haritada tam noktaya gider */}
          {pin ? (
            <View style={styles.pinBox}>
              <Ionicons name="location" size={20} color={colors.forest} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.forestDark }}>Konumunuz eklendi</Text>
                <Text style={font.tiny}>
                  {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)} — kurye bu noktaya yönlenir
                </Text>
              </View>
              <Pressable onPress={() => setPin(null)} hitSlop={10}>
                <Ionicons name="close-circle" size={22} color={colors.muted} />
              </Pressable>
            </View>
          ) : (
            <Button title="Konumumu kullan" icon="navigate-outline" variant="outline" size="sm" loading={locating} onPress={pickMyLocation} />
          )}
          {errors.location ? <Text style={styles.err}>{errors.location}</Text> : null}

          {user && selectedAddress === null ? (
            <View style={styles.switchRow}>
              <Text style={[font.body, { flex: 1 }]}>Bu adresi hesabıma kaydet</Text>
              <Switch value={saveAddress} onValueChange={setSaveAddress} trackColor={{ true: colors.forest, false: colors.border }} thumbColor={colors.white} />
            </View>
          ) : null}
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={styles.step}>3. Teslimat zamanı</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <ChoiceCard
                compact
                icon="flash"
                title="Hemen"
                description={`~${slotInfo?.etaMinutes ?? settings?.avgDeliveryMinutes ?? 40} dk`}
                selected={deliveryType === 'now'}
                disabled={nowDisabled}
                onPress={() => {
                  setDeliveryType('now');
                  clearError('deliveryType');
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <ChoiceCard
                compact
                icon="calendar-outline"
                title="Randevulu"
                description="Gün ve saat seç"
                selected={deliveryType === 'scheduled'}
                onPress={() => setDeliveryType('scheduled')}
              />
            </View>
          </View>
          {nowDisabled ? (
            <Text style={{ color: colors.warning, fontSize: 12, fontWeight: '600' }}>
              {closed ? 'Şu an kapalıyız, randevulu seçin' : 'Araçla teslimat randevuludur, saat seçin'}
            </Text>
          ) : null}

          {deliveryType === 'scheduled' ? (
            !slotInfo ? (
              slotsError ? (
                <ErrorBanner message={slotsError} onRetry={loadSlots} />
              ) : (
                <ActivityIndicator color={colors.forest} style={{ alignSelf: 'flex-start' }} />
              )
            ) : days.length === 0 ? (
              <Text style={font.small}>Bugün ve yarın için boş teslimat saati kalmadı.</Text>
            ) : (
              <View style={{ gap: spacing.sm }}>
                <View style={styles.chips}>
                  {days.map((d) => (
                    <Chip key={d.date} label={dayText(d)} selected={activeDay === d.date} onPress={() => setDay(d.date)} />
                  ))}
                </View>
                {daySlots.length === 0 ? (
                  <Text style={font.small}>Bu gün için boş saat kalmadı.</Text>
                ) : (
                  <View style={styles.chips}>
                    {daySlots.map((s) => (
                      <Chip
                        key={s.label}
                        label={`${s.label.replace('-', '–')}${s.remaining <= 0 ? ' · Dolu' : ''}`}
                        disabled={s.remaining <= 0}
                        selected={slotDate === activeDay && slotLabel === s.label}
                        onPress={() => {
                          setSlotDate(activeDay ?? '');
                          setSlotLabel(s.label);
                          clearError('deliveryType', 'slotLabel');
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>
            )
          ) : null}
          {errors.deliveryType || errors.slotLabel ? <Text style={styles.err}>{errors.deliveryType || errors.slotLabel}</Text> : null}

          <View style={{ gap: spacing.md, marginTop: spacing.xs }}>
            <Checkbox checked={contactless} onChange={setContactless} label="Temassız teslimat (kapıya bırakılsın)" />
            <Checkbox checked={dontRingBell} onChange={setDontRingBell} label="Zili çalmayın" />
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={styles.step}>4. Ödeme ve tercihler</Text>
          {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
            <ChoiceCard
              key={m}
              icon={PAYMENT_ICONS[m]}
              title={PAYMENT_METHODS[m]}
              description={m === 'cash' ? 'Teslimatta nakit ödeyin' : 'Kurye POS cihazı getirir'}
              selected={payment === m}
              onPress={() => {
                setPayment(m);
                clearError('paymentMethod', 'cashChangeFor');
              }}
            />
          ))}
          {errors.paymentMethod ? <Text style={styles.err}>{errors.paymentMethod}</Text> : null}
          {payment === 'cash' ? (
            <TextField
              label="Kaç TL'nin üstünü getirelim?"
              value={cashChangeFor}
              onChangeText={(v) => {
                setCashChangeFor(v);
                clearError('cashChangeFor');
              }}
              keyboardType="decimal-pad"
              placeholder="Örn. 1000 (isteğe bağlı)"
              error={errors.cashChangeFor}
              hint={cashAmount > 0 && quote && cashAmount >= quote.total ? `Para üstü: ${formatTL(cashAmount - quote.total)}` : undefined}
            />
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="lock-closed-outline" size={12} color={colors.muted} />
            <Text style={[font.tiny, { flex: 1 }]}>Online kart bilgisi alınmaz; ödemeyi ürünleri teslim alırken yaparsınız.</Text>
          </View>

          <Text style={[font.h3, { marginTop: spacing.sm }]}>Bir ürün yoksa?</Text>
          {(Object.entries(SUBSTITUTION_PREFS) as [SubstitutionPref, string][]).map(([value, label]) => (
            <ChoiceCard key={value} compact title={label} selected={substitutionPref === value} onPress={() => setSubstitutionPref(value)} />
          ))}

          <TextField label="Sipariş notu (isteğe bağlı)" value={form.note} onChangeText={set('note')} multiline placeholder="Örn. domatesler salkım olmasın" />
        </Card>

        {data?.errors.map((e) => <ErrorBanner key={e} message={e} />)}
        {quote ? <QuoteSummary quote={quote} loading={quoteLoading} /> : null}

        <Checkbox
          checked={contractAccepted}
          onChange={(v) => {
            setContractAccepted(v);
            clearError('contractAccepted');
          }}
          error={errors.contractAccepted}
          label={
            <Text style={{ fontSize: 13, color: colors.ink, lineHeight: 19 }}>
              <Text style={styles.link} onPress={() => void WebBrowser.openBrowserAsync(CONTRACT_URL)}>
                Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi
              </Text>
              {"'ni okudum, kabul ediyorum"}
            </Text>
          }
        />

        {settings?.acceptingOrders === false ? <ErrorBanner message="Şu an sipariş alamıyoruz." /> : null}
        {submitError ? <ErrorBanner message={submitError} /> : null}

        <Button
          title={quote ? `Siparişi Onayla • ${weighed ? '~' : ''}${formatTL(quote.total)}` : 'Siparişi Onayla'}
          size="lg"
          icon="checkmark-circle-outline"
          loading={submitting}
          disabled={!quote || quote.belowMinimum || Boolean(data?.errors.length) || settings?.acceptingOrders === false}
          onPress={submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loginHint: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.mint, borderRadius: radius.lg, padding: spacing.md },
  step: { fontSize: 17, fontWeight: '900', color: colors.forestDark },
  addrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  addrChipActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pinBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  err: { color: colors.danger, fontSize: 12 },
  link: { color: colors.forest, fontWeight: '800', textDecorationLine: 'underline' },
});
