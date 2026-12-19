// Local fallback centroids for common pincodes/prefixes so distance checks work even offline.
const EXACT_PINCODES = {
  '560001': { lat: 12.9767, lng: 77.5993, label: 'Shivajinagar / MG Road, Bengaluru' },
  '560034': { lat: 12.9352, lng: 77.6245, label: 'Koramangala, Bengaluru' },
  '560038': { lat: 12.9784, lng: 77.6408, label: 'Indiranagar, Bengaluru' },
  '560003': { lat: 13.0068, lng: 77.5692, label: 'Malleswaram, Bengaluru' },
  '560022': { lat: 13.0285, lng: 77.5409, label: 'Yeshwanthpur, Bengaluru' },
  '560066': { lat: 12.9698, lng: 77.7499, label: 'Whitefield, Bengaluru' },
  '560102': { lat: 12.9121, lng: 77.6446, label: 'HSR Layout, Bengaluru' },
  '560041': { lat: 12.925, lng: 77.5938, label: 'Jayanagar, Bengaluru' },
  '400001': { lat: 18.9388, lng: 72.8354, label: 'Fort, Mumbai' },
  '411001': { lat: 18.5204, lng: 73.8567, label: 'Pune Camp, Pune' },
  '110001': { lat: 28.6328, lng: 77.2197, label: 'Connaught Place, New Delhi' },
  '500001': { lat: 17.385, lng: 78.4867, label: 'Abids, Hyderabad' },
  '600001': { lat: 13.0827, lng: 80.2707, label: 'Parrys, Chennai' },
  '700001': { lat: 22.5726, lng: 88.3639, label: 'BBD Bagh, Kolkata' },
};

const PREFIX_3 = {
  '560': { lat: 12.9716, lng: 77.5946, label: 'Bengaluru' },
  '562': { lat: 13.1, lng: 77.6, label: 'Bengaluru Rural' },
  '400': { lat: 19.076, lng: 72.8777, label: 'Mumbai' },
  '401': { lat: 19.45, lng: 72.82, label: 'Palghar / Thane' },
  '411': { lat: 18.5204, lng: 73.8567, label: 'Pune' },
  '421': { lat: 19.2403, lng: 73.1305, label: 'Kalyan / Thane' },
  '110': { lat: 28.6139, lng: 77.209, label: 'New Delhi' },
  '500': { lat: 17.385, lng: 78.4867, label: 'Hyderabad' },
  '600': { lat: 13.0827, lng: 80.2707, label: 'Chennai' },
  '700': { lat: 22.5726, lng: 88.3639, label: 'Kolkata' },
};

export function lookupLocalPincode(raw) {
  const code = String(raw || '').trim();
  if (!code) return null;
  if (EXACT_PINCODES[code]) return { ...EXACT_PINCODES[code], pincode: code, source: 'local' };
  const p3 = code.slice(0, 3);
  if (/^\d{6}$/.test(code) && PREFIX_3[p3]) {
    return { ...PREFIX_3[p3], label: `${PREFIX_3[p3].label} (${code})`, pincode: code, source: 'prefix' };
  }
  return null;
}

/**
 * Resolves a pincode/postal code to { lat, lng, label }.
 * Uses OpenStreetMap Nominatim when available, falling back to local pincode lookup.
 */
export async function resolvePincode(raw) {
  const code = String(raw || '').trim();
  if (!/^[A-Za-z0-9\-\s]{4,10}$/.test(code)) {
    throw new Error('Enter a valid pincode / postal code (e.g., 560038).');
  }

  const exact = EXACT_PINCODES[code];
  if (exact) return { ...exact, pincode: code };

  try {
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(code)}&format=json&limit=1`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        return {
          lat: Number(rows[0].lat),
          lng: Number(rows[0].lon),
          label: rows[0].display_name?.split(',').slice(0, 2).join(', ') || `Pincode ${code}`,
          pincode: code,
        };
      }
    }
  } catch {
    // fallback to local prefix table below
  }

  const local = lookupLocalPincode(code);
  if (local) return local;

  throw new Error(`Could not locate pincode "${code}". Try another pincode or use live GPS.`);
}
