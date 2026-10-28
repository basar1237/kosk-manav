import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { DEFAULT_NEIGHBORHOODS, PAYMENT_METHODS, type PaymentMethod } from '@shared/constants';

import { ApiError } from '@/api/client';
import { checkout } from '@/api/orders';
import { NeighborhoodPicker } from '@/components/NeighborhoodPicker';
import { QuoteSummary } from '@/components/QuoteSummary';
import { Button, Card, EmptyState, ErrorBanner, TextField } from '@/components/ui';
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
  const [saveAddress, setSaveAddress] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const set = (key: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [key]: v }));
    if (['neighborhood', 'address', 'directions'].includes(key)) setSelectedAddress(null);
  };

  const pickAddress = (i: number) => {
    const a = user?.addresses?.[i];
    if (!a) return;
    setSelectedAddress(i);
    setForm((f) => ({ ...f, neighborhood: a.neighborhood, address: a.address, directions: a.directions ?? '' }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.customerName.trim()) e.customerName = 'Ad soyad gerekli';
    if (phoneDigits(form.phone).length !== 10) e.phone = 'Geçerli bir cep telefonu girin (5xx xxx xx xx)';
    if (!form.neighborhood) e.neighborhood = 'Mahalle seçin';
    if (form.address.trim().length < 10) e.address = 'Açık adresi detaylı yazın (cadde, sokak, no, daire)';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'E-posta adresi geçersiz';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    setSubmitError(null);
    if (!validate()) return;
    setSubmitting(true);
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
        params: { orderNumber: res.orderNumber, trackingCode: res.trackingCode, total: String(res.total), payment },
      });
    } catch (e) {
      if (e instanceof ApiError && e.fieldErrors) setErrors(e.fieldErrors);
      setSubmitError(e instanceof Error ? e.message : 'Sipariş oluşturulamadı');
    } finally {
      setSubmitting(false);
    }
  };

  if (!items.length) {
    return <EmptyState emoji="🧺" title="Sepetiniz boş" text="Ödeme için önce sepete ürün ekleyin." />;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 }} keyboardShouldPersistTaps="handled">
        {!user ? (
          <Pressable style={styles.loginHint} onPress={() => router.push('/auth/login')}>
            <Ionicons name="person-circle-outline" size={22} color={colors.forest} />
            <Text style={{ flex: 1, color: colors.forest, fontSize: 13 }}>
              Giriş yaparak bilgilerinizi otomatik doldurun ve siparişlerinizi takip edin.
            </Text>
            <Text style={{ color: colors.leaf, fontWeight: '800' }}>Giriş</Text>
          </Pressable>
        ) : null}

        <Card style={{ gap: spacing.md }}>
          <Text style={font.h3}>İletişim bilgileri</Text>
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
            hint="Sipariş bilgilendirmesi için"
          />
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={font.h3}>Teslimat adresi</Text>
          {user?.addresses?.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {user.addresses.map((a, i) => (
                <Pressable key={a.id ?? i} onPress={() => pickAddress(i)} style={[styles.addrChip, selectedAddress === i && styles.addrChipActive]}>
                  <Ionicons name="home-outline" size={14} color={selectedAddress === i ? colors.white : colors.forest} />
                  <Text style={{ fontWeight: '700', color: selectedAddress === i ? colors.white : colors.forest }}>{a.title}</Text>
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
            placeholder="Cadde, sokak, bina no, daire"
          />
          <TextField label="Adres tarifi (isteğe bağlı)" value={form.directions} onChangeText={set('directions')} placeholder="Örn. eczanenin üstü" />
          {user && selectedAddress === null ? (
            <View style={styles.switchRow}>
              <Text style={[font.body, { flex: 1 }]}>Bu adresi hesabıma kaydet</Text>
              <Switch value={saveAddress} onValueChange={setSaveAddress} trackColor={{ true: colors.leaf, false: colors.border }} thumbColor={colors.white} />
            </View>
          ) : null}
          <TextField label="Sipariş notu (isteğe bağlı)" value={form.note} onChangeText={set('note')} multiline placeholder="Örn. domatesler çok olgun olmasın" />
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text style={font.h3}>Ödeme yöntemi</Text>
          {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
            <Pressable key={m} onPress={() => setPayment(m)} style={[styles.payOption, payment === m && styles.payOptionActive]}>
              <Ionicons name={PAYMENT_ICONS[m]} size={22} color={colors.forest} />
              <Text style={[font.h3, { flex: 1 }]}>{PAYMENT_METHODS[m]}</Text>
              <View style={[styles.radio, payment === m && styles.radioActive]}>{payment === m ? <View style={styles.radioDot} /> : null}</View>
            </Pressable>
          ))}
          <Text style={font.tiny}>Ödemeyi teslimat sırasında kuryeye yaparsınız. Online ödeme alınmaz.</Text>
        </Card>

        {data?.errors.map((e) => <ErrorBanner key={e} message={e} />)}
        {quote ? <QuoteSummary quote={quote} loading={quoteLoading} /> : null}
        {submitError ? <ErrorBanner message={submitError} /> : null}

        <Button
          title={quote ? `Siparişi Onayla • ${formatTL(quote.total)}` : 'Siparişi Onayla'}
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
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  payOptionActive: { borderColor: colors.leaf, backgroundColor: colors.mint },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.leaf },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.leaf },
});
