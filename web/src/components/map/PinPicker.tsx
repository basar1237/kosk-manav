'use client'

import 'leaflet/dist/leaflet.css'

import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'

export type LatLng = { lat: number; lng: number }

const pinIcon = L.divIcon({
  className: '',
  html: '<div style="font-size:34px;line-height:1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35));transform:translate(-50%,-90%)">📍</div>',
  iconSize: [0, 0],
})

function ClickToPin({ onChange }: { onChange: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

// Konum dışarıdan değişince (ör. "Konumumu kullan") haritayı oraya kaydır
function FollowValue({ value }: { value: LatLng | null }) {
  const map = useMap()
  useEffect(() => {
    if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16))
  }, [map, value])
  return null
}

/** Sürüklenebilir tek işaretçili harita (adres pini). next/dynamic ile ssr:false yükleyin. */
export default function PinPicker({ value, onChange, center, height = 220 }: { value: LatLng | null; onChange: (p: LatLng) => void; center: LatLng; height?: number }) {
  const handlers = useMemo(
    () => ({
      dragend: (e: L.LeafletEvent) => {
        const p = (e.target as L.Marker).getLatLng()
        onChange({ lat: p.lat, lng: p.lng })
      },
    }),
    [onChange],
  )
  const start = value ?? center
  return (
    <MapContainer center={[start.lat, start.lng]} zoom={value ? 16 : 14} scrollWheelZoom={false} className="km-leaflet" style={{ height }}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <ClickToPin onChange={onChange} />
      <FollowValue value={value} />
      {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} draggable eventHandlers={handlers} />}
    </MapContainer>
  )
}
