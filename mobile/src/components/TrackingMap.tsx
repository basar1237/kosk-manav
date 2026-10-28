// Takip haritası: mağaza + kurye işaretçisi (react-native-maps)
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import type { LatLng } from '@/api/types';
import { colors, radius } from '@/theme';

type Props = { store: LatLng; courier?: LatLng | null; height?: number };

export function TrackingMap({ store, courier, height = 240 }: Props) {
  const mapRef = useRef<MapView>(null);

  // Kurye konumu değişince ikisini de kadrajda tut
  const cLat = courier?.lat;
  const cLng = courier?.lng;
  useEffect(() => {
    if (cLat === undefined || cLng === undefined) return;
    mapRef.current?.fitToCoordinates(
      [
        { latitude: store.lat, longitude: store.lng },
        { latitude: cLat, longitude: cLng },
      ],
      { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: true },
    );
  }, [cLat, cLng, store.lat, store.lng]);

  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: store.lat, longitude: store.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
        toolbarEnabled={false}>
        <Marker coordinate={{ latitude: store.lat, longitude: store.lng }} title="Köşk Manav" description="Mağaza">
          <View style={[styles.pin, { backgroundColor: colors.forest }]}>
            <Text style={styles.pinEmoji}>🏪</Text>
          </View>
        </Marker>
        {courier ? (
          <Marker coordinate={{ latitude: courier.lat, longitude: courier.lng }} title="Kurye">
            <View style={[styles.pin, { backgroundColor: colors.lime }]}>
              <Text style={styles.pinEmoji}>🛵</Text>
            </View>
          </Marker>
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.mint },
  pin: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.white },
  pinEmoji: { fontSize: 18 },
});
