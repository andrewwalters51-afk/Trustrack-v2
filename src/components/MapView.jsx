import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const tealIcon = new L.DivIcon({
  html: `<div style="width:20px;height:20px;background:#00D4B4;border-radius:50%;border:3px solid #fff;box-shadow:0 0 12px rgba(0,212,180,0.6)"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  className: '',
});

function FlyTo({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (isFinite(lat) && isFinite(lng)) map.flyTo([lat, lng], 15, { duration: 1.5 });
  }, [lat, lng]);
  return null;
}

export default function MapView({ latitude, longitude, name, timestamp }) {
  if (!isFinite(latitude) || !isFinite(longitude)) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-muted/30 rounded-xl">
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
          <span className="text-2xl">📍</span>
        </div>
        <p className="text-muted-foreground text-sm">No location data yet</p>
        <p className="text-muted-foreground text-xs mt-1">Waiting for {name || 'young adult'} to share location</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full rounded-xl overflow-hidden">
      <MapContainer
        center={[latitude, longitude]}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        <Marker position={[latitude, longitude]} icon={tealIcon}>
          <Popup>
            <div className="text-xs">
              <strong>{name}</strong>
              {timestamp && <div className="text-gray-500 mt-1">{new Date(timestamp).toLocaleTimeString()}</div>}
            </div>
          </Popup>
        </Marker>
        <FlyTo lat={latitude} lng={longitude} />
      </MapContainer>
    </div>
  );
}