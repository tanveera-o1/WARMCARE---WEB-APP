import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Navigation, Building2, Home, ArrowRight, Search } from 'lucide-react';
import Badge from './Badge.jsx';
import { MAX_DONATION_DISTANCE_KM, distanceKm } from '../../config/catalog.js';
import { resolvePincode } from '../../utils/geocode.js';
import {
  AWS_LOCATION_API_KEY,
  AWS_LOCATION_MAP_NAME,
  AWS_LOCATION_REGION,
  USE_AWS_LOCATION,
} from '../../config/env.js';

const DEFAULT_ORIGIN = { lat: 12.9716, lng: 77.6146, label: 'Central Bengaluru (click map or enable GPS)' };

function createPinIcon(kind, selected = false) {
  const styles = {
    USER: 'background:#14213D;border:3px solid #FFFFFF;width:18px;height:18px;box-shadow:0 0 0 6px rgba(47,127,121,0.28);',
    SHELTER: `background:${selected ? '#C96F33' : '#E58A4B'};border:2.5px solid #FFFFFF;width:${selected ? 30 : 24}px;height:${selected ? 30 : 24}px;box-shadow:0 4px 10px rgba(20,33,61,0.28);`,
    NGO: `background:${selected ? '#256863' : '#2F7F79'};border:2.5px solid #FFFFFF;width:${selected ? 30 : 24}px;height:${selected ? 30 : 24}px;box-shadow:0 4px 10px rgba(20,33,61,0.28);`,
  };
  const label = kind === 'USER' ? '' : kind === 'SHELTER' ? 'S' : 'N';
  const size = kind === 'USER' ? 18 : selected ? 30 : 24;

  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="display:grid;place-items:center;border-radius:9999px;color:#fff;font:600 11px/1 'DM Sans',sans-serif;${styles[kind]}">${label}</div>`,
  });
}

function estimateMinutes(km) {
  return Math.max(3, Math.round((km / 22) * 60));
}

export default function LiveNeedsMap({ shelters = [], ngos = [], requirements = [] }) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  const [userPos, setUserPos] = useState(DEFAULT_ORIGIN);
  const [gpsStatus, setGpsStatus] = useState('default'); // 'default' | 'locating' | 'live' | 'denied' | 'custom' | 'pincode'
  const [pincode, setPincode] = useState('');
  const [pinError, setPinError] = useState('');
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'SHELTER' | 'NGO'
  const [selectedId, setSelectedId] = useState(shelters[0]?.id || ngos[0]?.id || '');

  async function locateByPincode(e) {
    e.preventDefault();
    if (!pincode.trim()) return;
    setPinError('');
    setGpsStatus('locating');
    try {
      const res = await resolvePincode(pincode);
      setUserPos({ lat: res.lat, lng: res.lng, label: res.label });
      setGpsStatus('pincode');
    } catch (err) {
      setPinError(err.message);
      setGpsStatus('default');
    }
  }

  const places = useMemo(() => {
    const shelterPlaces = shelters.map((s) => {
      const openCount = requirements.filter((r) => r.shelterId === s.id).length;
      const km = distanceKm(userPos, s);
      return {
        ...s,
        kind: 'SHELTER',
        km,
        etaMin: estimateMinutes(km),
        subtitle: `${openCount} open need${openCount === 1 ? '' : 's'} · ${s.residents}/${s.capacity} beds`,
      };
    });

    const ngoPlaces = ngos.map((n) => {
      const km = distanceKm(userPos, n);
      return {
        ...n,
        kind: 'NGO',
        km,
        etaMin: estimateMinutes(km),
        subtitle: n.hours || 'Drop-off & sorting hub',
      };
    });

    return [...shelterPlaces, ...ngoPlaces]
      .filter((p) => filter === 'ALL' || p.kind === filter)
      .sort((a, b) => a.km - b.km);
  }, [shelters, ngos, requirements, userPos, filter]);

  const selectedPlace = places.find((p) => p.id === selectedId) || places[0] || null;

  function requestLiveGps() {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your live GPS location',
        });
        setGpsStatus('live');
      },
      () => setGpsStatus('denied'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  // Request live GPS once on mount (falls back smoothly if denied)
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserPos({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: 'Your live GPS location',
          });
          setGpsStatus('live');
        },
        () => { /* keep default city center without nagging */ },
        { timeout: 5000 }
      );
    }
  }, []);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [userPos.lat, userPos.lng],
      zoom: 12,
      scrollWheelZoom: true,
    });

    const tileUrl = USE_AWS_LOCATION
      ? `https://maps.geo.${AWS_LOCATION_REGION}.amazonaws.com/maps/v0/maps/${AWS_LOCATION_MAP_NAME}/tiles/{z}/{x}/{y}?key=${AWS_LOCATION_API_KEY}`
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution = USE_AWS_LOCATION
      ? '&copy; Amazon Location Service'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

    L.tileLayer(tileUrl, { attribution, maxZoom: 19 }).addTo(map);

    map.on('click', (e) => {
      setUserPos({
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        label: 'Pinned location on map',
      });
      setGpsStatus('custom');
    });

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Render markers + distance line whenever places, userPos, or selection changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // User location marker
    L.marker([userPos.lat, userPos.lng], { icon: createPinIcon('USER') })
      .bindPopup(`<strong>You</strong><br/>${userPos.label}`)
      .addTo(layer);

    // Place markers
    for (const p of places) {
      if (p.lat == null || p.lng == null) continue;
      const isSelected = selectedPlace?.id === p.id;
      const marker = L.marker([p.lat, p.lng], { icon: createPinIcon(p.kind, isSelected) })
        .bindPopup(
          `<div style="font-family:'DM Sans',sans-serif;min-width:160px">
            <strong style="color:#14213D">${p.name}</strong><br/>
            <span style="font-size:12px;color:#5B6577">${p.kind === 'SHELTER' ? 'Verified Shelter' : 'Verified NGO Hub'} · ${p.area}</span><br/>
            <span style="font-size:12px;color:#2F7F79;font-weight:600">${p.km} km away (~${p.etaMin} min)</span>
          </div>`
        )
        .on('click', () => setSelectedId(p.id))
        .addTo(layer);

      if (isSelected) {
        marker.openPopup();
      }
    }

    // Distance polyline to selected Shelter or NGO
    if (selectedPlace && selectedPlace.lat != null && selectedPlace.lng != null) {
      L.polyline(
        [
          [userPos.lat, userPos.lng],
          [selectedPlace.lat, selectedPlace.lng],
        ],
        { color: selectedPlace.kind === 'SHELTER' ? '#E58A4B' : '#2F7F79', weight: 3, dashArray: '6 6' }
      ).addTo(layer);

      const bounds = L.latLngBounds([
        [userPos.lat, userPos.lng],
        [selectedPlace.lat, selectedPlace.lng],
      ]);
      map.fitBounds(bounds.pad(0.35), { maxZoom: 13 });
    }
  }, [places, userPos, selectedPlace]);

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/70 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl">Live shelter &amp; NGO map</h2>
            <Badge tone={gpsStatus === 'live' ? 'teal' : 'frost'}>
              {gpsStatus === 'live'
                ? 'Live GPS active'
                : gpsStatus === 'locating'
                  ? 'Locating…'
                  : gpsStatus === 'pincode'
                    ? `Pincode: ${userPos.label}`
                    : gpsStatus === 'custom'
                      ? 'Custom map pin'
                      : 'Click map or enable GPS'}
            </Badge>
            <Badge tone="neutral">{USE_AWS_LOCATION ? 'Amazon Location Service' : 'OpenStreetMap Live'}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate2">
            Click any marker or card to measure distance from you. Click anywhere on the map to test another pickup spot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={locateByPincode} className="flex items-center gap-1">
            <input
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="Pincode (e.g. 560038)"
              aria-label="Search map by pincode"
              className="w-36 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs"
            />
            <button type="submit" className="btn-ghost px-2.5 py-1.5 text-xs">
              <Search size={13} /> Locate
            </button>
          </form>
          <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-xs">
            {[
              ['ALL', 'All'],
              ['SHELTER', 'Shelters'],
              ['NGO', 'NGOs'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  filter === val ? 'bg-ink text-white' : 'text-slate2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={requestLiveGps} className="btn-ghost text-xs">
            <LocateFixed size={14} /> Use my live location
          </button>
        </div>
      </div>

      {pinError && (
        <div className="border-b border-line bg-ember-50 px-5 py-2 text-xs text-ember-600">{pinError}</div>
      )}

      {gpsStatus === 'denied' && (
        <div className="border-b border-line bg-ember-50 px-5 py-2 text-xs text-ember-600">
          Browser location permission was blocked — using {DEFAULT_ORIGIN.label}. Click anywhere on the map to set your position.
        </div>
      )}

      <div className="grid lg:grid-cols-5">
        <div className="relative h-[380px] lg:col-span-3 lg:h-[440px]">
          <div ref={mapElRef} className="h-full w-full z-0" />
        </div>

        <div className="flex max-h-[440px] flex-col divide-y divide-line overflow-y-auto border-t border-line lg:col-span-2 lg:border-l lg:border-t-0">
          {places.map((p) => {
            const isSelected = selectedPlace?.id === p.id;
            const Icon = p.kind === 'SHELTER' ? Home : Building2;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`cursor-pointer p-4 transition-colors ${
                  isSelected ? 'bg-frost-50' : 'bg-white hover:bg-paper/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-white ${
                        p.kind === 'SHELTER' ? 'bg-ember-500' : 'bg-teal2-500'
                      }`}
                    >
                      <Icon size={14} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{p.name}</p>
                      <p className="text-xs text-slate2">{p.area}</p>
                    </div>
                  </div>
                  <Badge tone={p.km > MAX_DONATION_DISTANCE_KM ? 'neutral' : p.kind === 'SHELTER' ? 'ember' : 'teal'}>
                    {p.km} km · {p.km <= MAX_DONATION_DISTANCE_KM ? `~${p.etaMin}m` : `>${MAX_DONATION_DISTANCE_KM} km`}
                  </Badge>
                </div>

                <p className="mt-2 text-xs text-slate2">{p.subtitle}</p>
                <p className="mt-0.5 text-xs text-slate2">{p.address}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link
                    to="/app/donor/donate"
                    state={p.kind === 'SHELTER' ? { prefillShelterId: p.id } : undefined}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal2-600 hover:underline"
                  >
                    {p.kind === 'SHELTER' ? 'Donate to shelter' : 'Drop off at NGO'} <ArrowRight size={12} />
                  </Link>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&origin=${userPos.lat},${userPos.lng}&destination=${p.lat},${p.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs text-slate2 hover:text-ink hover:underline"
                  >
                    <Navigation size={11} /> Directions
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
