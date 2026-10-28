'use client'

import 'leaflet/dist/leaflet.css'

import L from 'leaflet'
import { useEffect } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'

export type MapPoint = { lat: number; lng: number; label?: string; kind: 'store' | 'courier' | 'home' }

const ICONS: Record<MapPoint['kind'], string> = { store: '🏪', courier: '🛵', home: '🏠' }

const icon = (kind: MapPoint['kind'], emoji?: string) =>
  L.divIcon({
    className: '',
    html: `<div style="font-size:30px;line-height:1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35));transform:translate(-50%,-80%)">${emoji ?? ICONS[kind]}</div>`,
    iconSize: [0, 0],
  })

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap()
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [60, 60], maxZoom: 16 })
    else if (points[0]) map.setView([points[0].lat, points[0].lng], 15)
  }, [map, points])
  return null
}

/** OpenStreetMap tabanlı harita (API anahtarı gerektirmez). Bu bileşeni next/dynamic ile ssr:false yükleyin. */
export default function LeafletMap({
  points,
  height = 420,
  courierEmoji,
}: {
  points: MapPoint[]
  height?: number
  courierEmoji?: string
}) {
  const center = points[0] ?? { lat: 37.0742, lng: 36.2478 }
  const store = points.find((p) => p.kind === 'store')
  const courier = points.find((p) => p.kind === 'courier')
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={14} scrollWheelZoom={false} className="km-leaflet" style={{ height }}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {points.map((p, i) => (
        <Marker key={`${p.kind}-${i}`} position={[p.lat, p.lng]} icon={icon(p.kind, p.kind === 'courier' ? courierEmoji : undefined)}>
          {p.label && <Popup>{p.label}</Popup>}
        </Marker>
      ))}
      {store && courier && (
        <Polyline positions={[[store.lat, store.lng], [courier.lat, courier.lng]]} pathOptions={{ color: '#2f9e44', dashArray: '6 8', weight: 3 }} />
      )}
      <FitBounds points={points} />
    </MapContainer>
  )
}
