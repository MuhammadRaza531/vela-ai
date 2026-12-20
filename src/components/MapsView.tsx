import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ExternalLink, LocateFixed, Mic } from 'lucide-react';
import { DEFAULT_LOCATION } from '../constants/defaults';
import type { PlaceResult, UserLocation } from '../types/vela';
import { searchVelaPlaces } from '../utils/api';
import { startVoiceDictation } from '../utils/voice';

interface MapsViewProps {
  onToast: (message: string) => void;
}

function createPinIcon(color = '#2563eb'): L.DivIcon {
  return L.divIcon({
    className: 'vela-map-pin',
    html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="${color}"/>
      <circle cx="14" cy="14" r="5" fill="white"/>
    </svg>`,
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -32],
  });
}

export function MapsView({ onToast }: MapsViewProps) {
  const [location, setLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [bannerVisible, setBannerVisible] = useState(true);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [listening, setListening] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const resultMarkersRef = useRef<L.Marker[]>([]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current).setView(
      [location.lat, location.lng],
      12
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const marker = L.marker([location.lat, location.lng], {
      icon: createPinIcon('#171717'),
    })
      .addTo(map)
      .bindPopup(`<strong>${location.label}</strong>`);

    mapRef.current = map;
    userMarkerRef.current = marker;

    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
      userMarkerRef.current = null;
      resultMarkersRef.current = [];
    };
  }, []);

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      onToast('Geolocation is not supported in this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: UserLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Current Location',
        };
        setLocation(next);
        setBannerVisible(false);

        if (mapRef.current) {
          mapRef.current.setView([next.lat, next.lng], 13);
          if (userMarkerRef.current) {
            userMarkerRef.current
              .setLatLng([next.lat, next.lng])
              .bindPopup('<strong>You are here</strong>')
              .openPopup();
          }
        }
        onToast('Location updated');
      },
      () => onToast('Location access denied')
    );
  };

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    try {
      const results = await searchVelaPlaces(trimmed, location);
      setPlaces(results);

      const map = mapRef.current;
      if (map) {
        resultMarkersRef.current.forEach((m) => map.removeLayer(m));
        resultMarkersRef.current = [];

        results.forEach((place) => {
          const lat = Number(place.lat) || location.lat;
          const lng = Number(place.lng) || location.lng;
          const popupEl = document.createElement('div');
          const titleEl = document.createElement('strong');
          titleEl.textContent = place.name;
          const metaEl = document.createElement('div');
          metaEl.textContent = `${place.category} · ${place.rating}`;
          popupEl.appendChild(titleEl);
          popupEl.appendChild(metaEl);

          const marker = L.marker([lat, lng], {
            icon: createPinIcon('#2563eb'),
          })
            .addTo(map)
            .bindPopup(popupEl);
          resultMarkersRef.current.push(marker);
        });

        if (results.length > 0) {
          map.setView(
            [
              Number(results[0].lat) || location.lat,
              Number(results[0].lng) || location.lng,
            ],
            13
          );
        }
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not fetch places');
    } finally {
      setLoading(false);
    }
  };

  const handleFocusPlace = (place: PlaceResult, index: number) => {
    if (!mapRef.current) return;
    const lat = Number(place.lat) || location.lat;
    const lng = Number(place.lng) || location.lng;
    mapRef.current.setView([lat, lng], 15);
    resultMarkersRef.current[index]?.openPopup();
  };

  const handleVoice = () => {
    startVoiceDictation({
      onStart: () => setListening(true),
      onEnd: () => setListening(false),
      onUnsupported: () => onToast('Voice input is not supported in this browser'),
      onTranscript: (transcript) => {
        setQuery((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
    });
  };

  return (
    <section className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
          Maps
        </h2>

        {/* Search Box */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#212121] p-3">
          <input
            type="text"
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
            placeholder="Ask VELA what's nearby (e.g., cafes, restaurants, parks)..."
            className="w-full bg-transparent border-0 focus:outline-none text-[15px] px-2 py-2 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400"
          />
          <div className="flex items-center justify-between pt-2 px-1">
            <button
              type="button"
              onClick={handleRequestLocation}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>{location.label}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleVoice}
                aria-label="Voice input"
                className={`p-2 rounded-lg transition-colors ${
                  listening
                    ? 'text-red-600 bg-red-50 dark:bg-red-950/40'
                    : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSearch}
                disabled={loading || !query.trim()}
                aria-label="Search nearby places"
                className="w-9 h-9 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Location Prompt Banner */}
        {bannerVisible && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1c1c1c] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Get better place recommendations
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Share your location to discover cafes, restaurants, and landmarks near you.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRequestLocation}
                className="px-3.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors whitespace-nowrap"
              >
                Share location
              </button>
              <button
                type="button"
                onClick={() => setBannerVisible(false)}
                className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 whitespace-nowrap"
              >
                Not now
              </button>
            </div>
          </div>
        )}

        {/* Map Container */}
        <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 h-[360px] relative bg-neutral-100 dark:bg-neutral-900">
          <div ref={mapContainerRef} className="w-full h-full" />
          {loading && (
            <div className="absolute inset-0 bg-white/70 dark:bg-black/60 backdrop-blur-[2px] z-20 flex items-center justify-center">
              <div className="flex items-center gap-2.5 px-4 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span>Finding places nearby...</span>
              </div>
            </div>
          )}
        </div>

        {/* Results */}
        {places.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-6">
            {places.map((place, idx) => (
              <div
                key={`${place.name}-${idx}`}
                onClick={() => handleFocusPlace(place, idx)}
                className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] hover:border-blue-500 dark:hover:border-blue-500 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      {place.name}
                    </h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {place.category} ·{' '}
                      <span className="tabular-nums font-medium">
                        {place.rating} ★
                      </span>
                    </p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${place.name} ${location.label}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Open ${place.name} in Google Maps`}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-2 leading-relaxed">
                  {place.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
