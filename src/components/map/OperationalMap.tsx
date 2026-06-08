'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, Tooltip } from 'react-leaflet';
import type { MapCedisItem } from '@/server/map/queries';

function makeIcon(totalVisits: number, needsReview: boolean) {
  const color = needsReview ? '#f59e0b' : totalVisits > 0 ? '#6366f1' : '#94a3b8';
  const size = totalVisits > 200 ? 18 : totalVisits > 80 ? 15 : 12;
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,0.35)"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function fmt(n: number): string {
  return n.toLocaleString('es-MX');
}

interface Props {
  items: MapCedisItem[];
}

export default function OperationalMap({ items }: Props) {
  const validItems = items.filter(
    (item) => typeof item.lat === 'number' && typeof item.lng === 'number',
  );

  return (
    <MapContainer
      center={[23.6345, -102.5528]}
      zoom={5}
      style={{ height: '480px', width: '100%', borderRadius: '0 0 12px 12px' }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {validItems.map((item) => (
        <Marker
          key={item.slug}
          position={[item.lat, item.lng]}
          icon={makeIcon(item.totalVisits, item.needsReview)}
        >
          <Tooltip direction="top" offset={[0, -8]} opacity={1}>
            <div style={{ fontFamily: 'system-ui, sans-serif', fontSize: '12px', lineHeight: '1.6', minWidth: '160px' }}>
              <div style={{ fontWeight: 700, color: '#111827', marginBottom: '4px' }}>{item.cedis}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', color: '#374151' }}>
                <span style={{ color: '#6b7280' }}>Visitas</span>
                <span style={{ fontWeight: 600 }}>{fmt(item.totalVisits)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', color: '#374151' }}>
                <span style={{ color: '#6b7280' }}>Mantenimientos</span>
                <span style={{ fontWeight: 600 }}>{fmt(item.maintenanceVisits)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <span style={{ color: '#0284c7', paddingLeft: '8px' }}>↳ Prev.</span>
                <span style={{ color: '#0284c7' }}>{fmt(item.preventiveVisits)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <span style={{ color: '#ef4444', paddingLeft: '8px' }}>↳ Corr.</span>
                <span style={{ color: '#ef4444' }}>{fmt(item.correctiveVisits)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', color: '#374151' }}>
                <span style={{ color: '#6b7280' }}>Instalaciones</span>
                <span style={{ fontWeight: 600 }}>{fmt(item.installationVisits)}</span>
              </div>
              {item.lastActivityDate && (
                <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid #f3f4f6', color: '#6b7280', fontSize: '11px' }}>
                  Última: {item.lastActivityDate}
                </div>
              )}
            </div>
          </Tooltip>
          <Popup minWidth={220}>
            <div style={{ fontFamily: 'system-ui, sans-serif', fontSize: '13px', lineHeight: '1.5' }}>
              <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '2px', color: '#111827' }}>
                {item.cedis}
              </div>
              <div style={{ color: '#6b7280', marginBottom: '8px', fontSize: '12px' }}>
                {item.municipality}, {item.state}
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr>
                    <td style={{ color: '#6b7280', paddingBottom: '3px' }}>Visitas únicas</td>
                    <td style={{ fontWeight: 600, textAlign: 'right', color: '#111827' }}>
                      {fmt(item.totalVisits)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: '#6b7280', paddingBottom: '3px' }}>Mantenimientos</td>
                    <td style={{ fontWeight: 600, textAlign: 'right', color: '#111827' }}>
                      {fmt(item.maintenanceVisits)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: '#0284c7', paddingBottom: '3px', paddingLeft: '8px' }}>↳ Preventivos</td>
                    <td style={{ textAlign: 'right', color: '#0284c7' }}>
                      {fmt(item.preventiveVisits)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: '#ef4444', paddingBottom: '3px', paddingLeft: '8px' }}>↳ Correctivos</td>
                    <td style={{ textAlign: 'right', color: '#ef4444' }}>
                      {fmt(item.correctiveVisits)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ color: '#10b981', paddingBottom: '3px' }}>Instalaciones</td>
                    <td style={{ fontWeight: 600, textAlign: 'right', color: '#111827' }}>
                      {fmt(item.installationVisits)}
                    </td>
                  </tr>
                  {item.lastActivityDate && (
                    <tr>
                      <td style={{ color: '#6b7280', paddingTop: '4px', borderTop: '1px solid #f3f4f6' }}>
                        Última actividad
                      </td>
                      <td style={{ textAlign: 'right', color: '#374151', paddingTop: '4px', borderTop: '1px solid #f3f4f6' }}>
                        {item.lastActivityDate}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {item.needsReview && (
                <div style={{
                  marginTop: '8px',
                  padding: '4px 8px',
                  background: '#fef3c7',
                  borderRadius: '6px',
                  color: '#92400e',
                  fontSize: '11px',
                  fontWeight: 600,
                }}>
                  ⚠ Revisar ubicación
                </div>
              )}

              <a
                href={`/cedis?cedis=${encodeURIComponent(item.cedis)}`}
                style={{
                  display: 'block',
                  marginTop: '10px',
                  padding: '5px 10px',
                  background: '#111827',
                  color: '#fff',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  textAlign: 'center',
                  textDecoration: 'none',
                }}
              >
                Ver detalle CEDIS →
              </a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
