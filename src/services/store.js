import {
  ITEM_CATEGORIES,
  MAX_DONATION_DISTANCE_KM,
  URGENCY_META,
  distanceKm,
  findNearestPartner,
  totalItemsCount,
  formatItemsSummary,
} from "../config/catalog.js";
import { listLocalUsers, updateLocalUser } from "./auth/mockAuth.js";
import { USE_API } from "../config/env.js";
import { api } from "./api.js";
import {
  DEMO_NGOS,
  DEMO_SHELTERS,
  DEMO_REQUIREMENTS,
  DEMO_CAMPAIGNS,
  DEMO_DONATIONS,
} from "../demoData.js";
const STORE_KEY = USE_API ? "warmcare_data_api_v1" : "warmcare_data_v1";
const CHANGE_EVENT = "warmcare:store-changed";
export const API_ERROR_EVENT = "warmcare:api-error";

const ago = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();

const DEFAULT_NGOS = [
  {
    id: "dev-ngo",
    name: "WinterAid Foundation",
    area: "Koramangala",
    address: "42 80 Feet Rd, Koramangala 4th Block",
    lat: 12.9352,
    lng: 77.6245,
    hours: "Open daily · 9:00 AM – 7:00 PM",
    verified: true,
    phone: "+91 98450 22334",
  },
  {
    id: "ngo-2",
    name: "WarmHands Collective",
    area: "Malleswaram",
    address: "15 Sampige Rd, Malleswaram",
    lat: 13.0068,
    lng: 77.5692,
    hours: "Mon–Sat · 10:00 AM – 6:30 PM",
    verified: true,
    phone: "+91 98450 55667",
  },
  {
    id: "ngo-3",
    name: "Seva Blanket Hub",
    area: "HSR Layout",
    address: "27th Main Rd, HSR Sector 1",
    lat: 12.9121,
    lng: 77.6446,
    hours: "Open daily · 8:30 AM – 8:00 PM",
    verified: true,
    phone: "+91 98450 88990",
  },
];

function createInitialData() {
  return {
    nextCode: 1052,
    ngos: DEFAULT_NGOS,
    shelters: [
      {
        id: "dev-shelter",
        name: "Hope Night Shelter",
        area: "Shivajinagar",
        address: "14 Queens Road, Shivajinagar",
        lat: 12.9857,
        lng: 77.6057,
        capacity: 120,
        residents: 108,
        verified: true,
        phone: "+91 98450 11223",
      },
      {
        id: "shelter-2",
        name: "Ashraya Winter Home",
        area: "Yeshwanthpur",
        address: "22 Subedarpalya Main Rd, Yeshwanthpur",
        lat: 13.0285,
        lng: 77.5409,
        capacity: 85,
        residents: 79,
        verified: true,
        phone: "+91 98450 44556",
      },
      {
        id: "shelter-3",
        name: "Sneha Care Home",
        area: "Whitefield",
        address: "8 Borewell Rd, Whitefield",
        lat: 12.9698,
        lng: 77.7499,
        capacity: 70,
        residents: 54,
        verified: true,
        phone: "+91 98450 77889",
      },
    ],
    requirements: [
      {
        id: "req-1",
        shelterId: "dev-shelter",
        shelterName: "Hope Night Shelter",
        area: "Shivajinagar",
        category: "Blankets",
        qtyNeeded: 60,
        qtyFulfilled: 20,
        urgency: "CRITICAL",
        status: "OPEN",
        notes: "Heavy fleece blankets needed urgently for overnight guests.",
        createdAt: ago(48),
      },
      {
        id: "req-2",
        shelterId: "dev-shelter",
        shelterName: "Hope Night Shelter",
        area: "Shivajinagar",
        category: "Socks",
        qtyNeeded: 80,
        qtyFulfilled: 30,
        urgency: "HIGH",
        status: "OPEN",
        notes: "Adult woollen pairs (sizes M/L).",
        createdAt: ago(36),
      },
      {
        id: "req-3",
        shelterId: "shelter-2",
        shelterName: "Ashraya Winter Home",
        area: "Yeshwanthpur",
        category: "Jackets",
        qtyNeeded: 40,
        qtyFulfilled: 10,
        urgency: "CRITICAL",
        status: "OPEN",
        notes: "Windproof jackets for outdoor morning workers.",
        createdAt: ago(30),
      },
      {
        id: "req-4",
        shelterId: "shelter-3",
        shelterName: "Sneha Care Home",
        area: "Whitefield",
        category: "Sweaters",
        qtyNeeded: 35,
        qtyFulfilled: 15,
        urgency: "MEDIUM",
        status: "OPEN",
        notes: "Warm sweaters for elderly residents.",
        createdAt: ago(72),
      },
      {
        id: "req-5",
        shelterId: "shelter-2",
        shelterName: "Ashraya Winter Home",
        area: "Yeshwanthpur",
        category: "Gloves",
        qtyNeeded: 50,
        qtyFulfilled: 20,
        urgency: "HIGH",
        status: "OPEN",
        notes: "Knitted or thermal gloves.",
        createdAt: ago(20),
      },
    ],
    campaigns: [
      {
        id: "camp-1",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        title: "December Blanket Blitz",
        description:
          "Collecting 500 warm blankets for night shelters across central Bengaluru.",
        targetItems: 500,
        collectedItems: 345,
        deadline: new Date(Date.now() + 14 * 86400000).toISOString(),
        active: true,
      },
      {
        id: "camp-2",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        title: "Outerwear for Night Workers",
        description:
          "Jackets, sweaters, and woollen socks for open-air shelters.",
        targetItems: 300,
        collectedItems: 190,
        deadline: new Date(Date.now() + 21 * 86400000).toISOString(),
        active: true,
      },
    ],
    donations: [
      {
        id: "WC-1046",
        donorId: "dev-donor",
        donorName: "Aarav Mehta",
        items: [
          { category: "Blankets", qty: 24 },
          { category: "Socks", qty: 30 },
        ],
        condition: "GENTLY_USED",
        handoff: "PICKUP",
        address: "100 Feet Rd, Indiranagar",
        pickupWindow: "Tomorrow, 10:00 AM – 1:00 PM",
        lat: 12.9784,
        lng: 77.6408,
        notes: "Freshly laundered and packed in 2 waterproof bags.",
        photoUrl: "",
        status: "SUBMITTED",
        createdAt: ago(5),
        updatedAt: ago(5),
        history: [
          {
            status: "SUBMITTED",
            at: ago(5),
            by: "Aarav Mehta",
            note: "Donation listed for pickup",
          },
        ],
      },
      {
        id: "WC-1045",
        donorId: "dev-donor",
        donorName: "Aarav Mehta",
        items: [
          { category: "Jackets", qty: 18 },
          { category: "Gloves", qty: 20 },
        ],
        condition: "NEW",
        handoff: "DROP_OFF",
        address: "WinterAid Hub, Koramangala 4th Block",
        pickupWindow: "Dropped off",
        lat: 12.9352,
        lng: 77.6245,
        notes: "Unopened winter pack.",
        photoUrl: "",
        status: "ACCEPTED",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        createdAt: ago(14),
        updatedAt: ago(10),
        history: [
          {
            status: "SUBMITTED",
            at: ago(14),
            by: "Aarav Mehta",
            note: "Donation submitted",
          },
          {
            status: "ACCEPTED",
            at: ago(10),
            by: "WinterAid Foundation",
            note: "Quality verified and added to stock",
          },
        ],
      },
      {
        id: "WC-1044",
        donorId: "donor-2",
        donorName: "Kavya Nair",
        items: [{ category: "Blankets", qty: 30 }],
        condition: "GENTLY_USED",
        handoff: "PICKUP",
        address: "12th Main, HAL 2nd Stage",
        pickupWindow: "Today, 4:00 PM – 6:00 PM",
        lat: 12.9716,
        lng: 77.6412,
        notes: "Double-layered blankets.",
        photoUrl: "",
        status: "ALLOCATED",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        shelterId: "dev-shelter",
        shelterName: "Hope Night Shelter",
        shelterArea: "Shivajinagar",
        createdAt: ago(22),
        updatedAt: ago(8),
        history: [
          {
            status: "SUBMITTED",
            at: ago(22),
            by: "Kavya Nair",
            note: "Donation submitted",
          },
          {
            status: "ACCEPTED",
            at: ago(18),
            by: "WinterAid Foundation",
            note: "Accepted for distribution",
          },
          {
            status: "ALLOCATED",
            at: ago(8),
            by: "WinterAid Foundation",
            note: "Matched to Hope Night Shelter",
          },
        ],
      },
      {
        id: "WC-1043",
        donorId: "dev-donor",
        donorName: "Aarav Mehta",
        items: [
          { category: "Sweaters", qty: 15 },
          { category: "Scarves", qty: 20 },
        ],
        condition: "GENTLY_USED",
        handoff: "PICKUP",
        address: "CMH Road, Indiranagar",
        pickupWindow: "Today, 2:00 PM – 5:00 PM",
        lat: 12.9789,
        lng: 77.6388,
        notes: "Clean knitted sweaters & woollen scarves.",
        photoUrl: "",
        status: "PICKED_UP",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        shelterId: "dev-shelter",
        shelterName: "Hope Night Shelter",
        shelterArea: "Shivajinagar",
        volunteerId: "dev-volunteer",
        volunteerName: "Riya Sharma",
        createdAt: ago(28),
        updatedAt: ago(3),
        history: [
          {
            status: "SUBMITTED",
            at: ago(28),
            by: "Aarav Mehta",
            note: "Donation submitted",
          },
          {
            status: "ACCEPTED",
            at: ago(24),
            by: "WinterAid Foundation",
            note: "Verified",
          },
          {
            status: "ALLOCATED",
            at: ago(19),
            by: "WinterAid Foundation",
            note: "Allocated to Hope Night Shelter",
          },
          {
            status: "PICKED_UP",
            at: ago(3),
            by: "Riya Sharma",
            note: "Picked up and en route to shelter",
          },
        ],
      },
      {
        id: "WC-1042",
        donorId: "dev-donor",
        donorName: "Aarav Mehta",
        items: [{ category: "Blankets", qty: 50 }],
        condition: "NEW",
        handoff: "PICKUP",
        address: "80 Feet Rd, Indiranagar",
        pickupWindow: "Completed",
        lat: 12.975,
        lng: 77.641,
        notes: "50 fleece blankets.",
        photoUrl: "",
        deliveryProofUrl: "",
        status: "CONFIRMED",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        shelterId: "dev-shelter",
        shelterName: "Hope Night Shelter",
        shelterArea: "Shivajinagar",
        volunteerId: "dev-volunteer",
        volunteerName: "Riya Sharma",
        createdAt: ago(65),
        updatedAt: ago(40),
        history: [
          {
            status: "SUBMITTED",
            at: ago(65),
            by: "Aarav Mehta",
            note: "Donation submitted",
          },
          {
            status: "ACCEPTED",
            at: ago(60),
            by: "WinterAid Foundation",
            note: "Verified",
          },
          {
            status: "ALLOCATED",
            at: ago(55),
            by: "WinterAid Foundation",
            note: "Allocated to Hope Night Shelter",
          },
          {
            status: "PICKED_UP",
            at: ago(48),
            by: "Riya Sharma",
            note: "Picked up",
          },
          {
            status: "CONFIRMED",
            at: ago(40),
            by: "Hope Night Shelter",
            note: "Received 50 blankets in good condition",
          },
        ],
      },
      {
        id: "WC-1041",
        donorId: "donor-3",
        donorName: "Sneha Kulkarni",
        items: [{ category: "Jackets", qty: 12 }],
        condition: "GENTLY_USED",
        handoff: "PICKUP",
        address: "Jayanagar 4th Block",
        pickupWindow: "Completed",
        lat: 12.925,
        lng: 77.5938,
        notes: "Winter parkas.",
        photoUrl: "",
        status: "DELIVERED",
        ngoId: "dev-ngo",
        ngoName: "WinterAid Foundation",
        shelterId: "dev-shelter",
        shelterName: "Hope Night Shelter",
        shelterArea: "Shivajinagar",
        volunteerId: "dev-volunteer",
        volunteerName: "Riya Sharma",
        createdAt: ago(44),
        updatedAt: ago(2),
        history: [
          {
            status: "SUBMITTED",
            at: ago(44),
            by: "Sneha Kulkarni",
            note: "Donation submitted",
          },
          {
            status: "ACCEPTED",
            at: ago(39),
            by: "WinterAid Foundation",
            note: "Verified",
          },
          {
            status: "ALLOCATED",
            at: ago(30),
            by: "WinterAid Foundation",
            note: "Allocated to Hope Night Shelter",
          },
          {
            status: "PICKED_UP",
            at: ago(12),
            by: "Riya Sharma",
            note: "Picked up",
          },
          {
            status: "DELIVERED",
            at: ago(2),
            by: "Riya Sharma",
            note: "Dropped at shelter reception, awaiting confirmation",
          },
        ],
      },
    ],
    inventoryAdjustments: {
      Blankets: 45,
      Jackets: 22,
      Sweaters: 30,
      Socks: 60,
      Gloves: 25,
      Scarves: 18,
    },
    issues: [
      {
        id: "iss-1",
        donationId: "WC-1044",
        reportedBy: "Hope Night Shelter",
        role: "SHELTER",
        title: "Gate access timing note for evening pickup",
        description:
          "Shelter reception closes at 8:30 PM; please coordinate arrival before then.",
        status: "OPEN",
        createdAt: ago(6),
        resolution: "",
      },
    ],
    notifications: [
      {
        id: "notif-1",
        targetRole: "DONOR",
        targetUserId: "dev-donor",
        text: "Riya Sharma picked up WC-1043 (15 sweaters, 20 scarves) for Hope Night Shelter.",
        createdAt: ago(3),
        read: false,
      },
      {
        id: "notif-2",
        targetRole: "SHELTER",
        targetUserId: "dev-shelter",
        text: "WC-1041 (12 jackets) was marked delivered — please confirm receipt.",
        createdAt: ago(2),
        read: false,
      },
      {
        id: "notif-3",
        targetRole: "NGO",
        targetUserId: "dev-ngo",
        text: "New donation WC-1046 (24 blankets, 30 socks) is awaiting review.",
        createdAt: ago(5),
        read: false,
      },
    ],
  };
}

// In API (AWS) mode nothing is pre-filled: every record comes from DynamoDB.
function emptyData() {
  return {
    donations: [],
    shelters: [],
    ngos: [],
    requirements: [],
    campaigns: [],
    issues: [],
    users: [],
    notifications: [],
    inventoryAdjustments: {},
    nextCode: 1,
    me: null,
    readIds: [],
  };
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.ngos)) {
        parsed.ngos = DEFAULT_NGOS;
        localStorage.setItem(STORE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch {
    // ignore corrupt storage and re-seed below
  }
  const initial = USE_API ? emptyData() : createInitialData();
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
}

function syncApi(task) {
  if (!USE_API) return;
  Promise.resolve()
    .then(task)
    .catch((err) => {
      const message =
        err?.response?.data?.error || err?.message || "Request failed.";
      window.dispatchEvent(
        new CustomEvent(API_ERROR_EVENT, { detail: message }),
      );
    })
    .finally(() => hydrateFromApi()); // AWS is the source of truth: reload, which also undoes any rejected change
}

async function uploadPhotoToS3(dataUrl) {
  if (!USE_API || !dataUrl || !dataUrl.startsWith("data:image/")) return "";
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const { data } = await api.post("/uploads/presign");
  await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": blob.type || "image/jpeg" },
    body: blob,
  });
  return data.key;
}

let hydrating = null;
export function hydrateFromApi() {
  if (!USE_API) return Promise.resolve();
  if (hydrating) return hydrating; // one reload at a time
  hydrating = (async () => {
    try {
      const me = (await api.post("/me")).data.profile; // also creates my profile on first login
      const isAdmin = me.role === "ADMIN";
      const [needs, donations, issues, users] = await Promise.all([
        api.get("/needs"),
        api.get("/donations"),
        isAdmin ? api.get("/issues") : null,
        isAdmin ? api.get("/admin/users") : null,
      ]);
      const d = readStore();
      // Shelters/NGOs that have not set a map position yet get a default so distance maths never breaks.
      const place = (o) => ({
        ...o,
        lat: o.lat ?? 12.9716,
        lng: o.lng ?? 77.5946,
        area: o.area || "City Center",
      });
      d.me = me;
      d.shelters = [...needs.data.shelters.map(place), ...DEMO_SHELTERS];
      d.ngos = [...needs.data.ngos.map(place), ...DEMO_NGOS];
      d.requirements = [...needs.data.requirements, ...DEMO_REQUIREMENTS];
      d.campaigns = [...needs.data.campaigns, ...DEMO_CAMPAIGNS];
      d.donations = [...donations.data.donations, ...DEMO_DONATIONS];
      d.issues = issues?.data.issues || [];
      d.users = users?.data.users || [];
      writeStore(d);
    } catch (err) {
      console.warn("Could not reach AWS API:", err?.message || err);
    } finally {
      hydrating = null;
    }
  })();
  return hydrating;
}

export function getMe() {
  return USE_API ? readStore().me : null;
}
export function clearApiCache() {
  if (USE_API) localStorage.removeItem(STORE_KEY);
}

function writeStore(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

function pushNotification(data, { targetRole, targetUserId = null, text }) {
  data.notifications.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    targetRole,
    targetUserId,
    text,
    createdAt: new Date().toISOString(),
    read: false,
  });
  data.notifications = data.notifications.slice(0, 60);
}

export function subscribeStore(listener) {
  const onCustom = () => listener();
  const onStorage = (e) => {
    if (!e.key || e.key === STORE_KEY || e.key === "warmcare_dev_users")
      listener();
  };
  window.addEventListener(CHANGE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

export function resetDemoData() {
  const fresh = createInitialData();
  writeStore(fresh);
  return fresh;
}

export function getPublicAggregateStats() {
  const d = readStore();
  const deliveredItems = d.donations
    .filter((x) => x.status === "CONFIRMED" || x.status === "DELIVERED")
    .reduce((sum, x) => sum + totalItemsCount(x.items), 0);
  const allItems = d.donations.reduce(
    (sum, x) => sum + totalItemsCount(x.items),
    0,
  );
  const activeVolunteers = Math.max(
    1,
    listLocalUsers().filter((u) => u.role === "VOLUNTEER" && u.active !== false)
      .length,
  );
  return {
    isDemo: true,
    items: [
      { label: "Items donated", value: (12480 + allItems).toLocaleString() },
      {
        label: "Shelters supported",
        value: String(61 + d.shelters.filter((s) => s.verified).length),
      },
      { label: "Volunteers active", value: String(209 + activeVolunteers) },
      { label: "Delivered items tracked", value: String(deliveredItems) },
    ],
  };
}

function deriveNotifications(user, d) {
  const out = [];
  const add = (id, text, at) =>
    out.push({
      id: `${id}:${user.role}`,
      text,
      createdAt: at,
      read: (d.readIds || []).includes(`${id}:${user.role}`),
    });
  for (const x of d.donations) {
    const last = x.history[x.history.length - 1];
    if (user.role === "DONOR" && x.donorId === user.id)
      x.history
        .slice(1)
        .forEach((h) =>
          add(
            `${x.id}-${h.status}`,
            `Donation ${x.id} is now ${h.status.replace("_", " ").toLowerCase()}: ${h.note} (${h.by}).`,
            h.at,
          ),
        );
    if (user.role === "NGO" && x.status === "SUBMITTED")
      add(
        `${x.id}-new`,
        `New donation ${x.id} (${formatItemsSummary(x.items)}) is awaiting review.`,
        x.createdAt,
      );
    if (user.role === "VOLUNTEER" && x.status === "ALLOCATED")
      add(
        `${x.id}-pickup`,
        `New pickup ready: ${x.id} (${formatItemsSummary(x.items)}).`,
        last.at,
      );
    if (
      user.role === "VOLUNTEER" &&
      x.volunteerId === user.id &&
      x.status === "CONFIRMED"
    )
      add(
        `${x.id}-ok`,
        `${x.shelterName} confirmed delivery ${x.id}.`,
        last.at,
      );
    if (
      user.role === "SHELTER" &&
      x.shelterId === user.id &&
      x.status !== "CONFIRMED"
    )
      add(
        `${x.id}-${x.status}`,
        `Donation ${x.id} is ${x.status.replace("_", " ").toLowerCase()} (${formatItemsSummary(x.items)}).`,
        last.at,
      );
  }
  if (user.role === "ADMIN") {
    d.users
      .filter((u) => ["NGO", "SHELTER"].includes(u.role) && !u.verified)
      .forEach((u) =>
        add(
          `verify-${u.id}`,
          `${u.name} (${u.role}) is waiting for verification.`,
          u.createdAt,
        ),
      );
    d.issues
      .filter((i) => i.status === "OPEN")
      .forEach((i) =>
        add(
          `issue-${i.id}`,
          `Issue on ${i.donationId}: ${i.title}`,
          i.createdAt,
        ),
      );
  }
  return out
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 40);
}

export function listNotifications(user) {
  if (!user) return [];
  const d = readStore();
  if (USE_API) return deriveNotifications(user, d);
  return d.notifications.filter(
    (n) =>
      (n.targetUserId && n.targetUserId === user.id) ||
      (!n.targetUserId && n.targetRole === user.role),
  );
}

export function markNotificationsRead(user) {
  if (!user) return;
  const d = readStore();
  if (USE_API) {
    d.readIds = [
      ...new Set([
        ...(d.readIds || []),
        ...deriveNotifications(user, d).map((n) => n.id),
      ]),
    ];
    writeStore(d);
    return;
  }
  d.notifications = d.notifications.map((n) => {
    const mine =
      (n.targetUserId && n.targetUserId === user.id) ||
      (!n.targetUserId && n.targetRole === user.role);
    return mine ? { ...n, read: true } : n;
  });
  writeStore(d);
}

// ---------------- DONOR ----------------

export function listDonorDonations(donorId) {
  const d = readStore();
  return d.donations.filter((x) => x.donorId === donorId);
}

export function listNearbyNeeds() {
  const d = readStore();
  const verifiedShelters = d.shelters.filter((s) => s.verified);
  const verifiedIds = new Set(verifiedShelters.map((s) => s.id));
  const verifiedNgos = (d.ngos || DEFAULT_NGOS).filter(
    (n) => n.verified !== false,
  );
  return {
    shelters: verifiedShelters,
    ngos: verifiedNgos,
    requirements: d.requirements
      .filter((r) => r.status === "OPEN" && verifiedIds.has(r.shelterId))
      .sort(
        (a, b) =>
          URGENCY_META[b.urgency].weight - URGENCY_META[a.urgency].weight,
      ),
    campaigns: d.campaigns.filter((c) => c.active),
  };
}

export function createDonation(user, payload) {
  const d = readStore();
  const verifiedShelters = d.shelters.filter((s) => s.verified);
  const verifiedNgos = (d.ngos || DEFAULT_NGOS).filter(
    (n) => n.verified !== false,
  );
  const lat = payload.lat != null ? Number(payload.lat) : null;
  const lng = payload.lng != null ? Number(payload.lng) : null;

  if (lat != null && lng != null) {
    const nearest = findNearestPartner(
      { lat, lng },
      verifiedShelters,
      verifiedNgos,
    );
    if (nearest && nearest.km > MAX_DONATION_DISTANCE_KM) {
      throw new Error(
        `Distance is too long (${nearest.km} km to nearest ${nearest.kind.toLowerCase()} ${nearest.name}). Donations can only be accepted within ${MAX_DONATION_DISTANCE_KM} km.`,
      );
    }
    if (payload.preferredShelterId) {
      const target = verifiedShelters.find(
        (s) => s.id === payload.preferredShelterId,
      );
      if (
        target &&
        distanceKm({ lat, lng }, target) > MAX_DONATION_DISTANCE_KM
      ) {
        throw new Error(
          `Selected shelter ${target.name} is more than ${MAX_DONATION_DISTANCE_KM} km away.`,
        );
      }
    }
  }

  const id = `WC-${d.nextCode++}`;
  const now = new Date().toISOString();
  const items = payload.items
    .filter((i) => Number(i.qty) > 0)
    .map((i) => ({ category: i.category, qty: Number(i.qty) }));
  const donation = {
    id,
    donorId: user.id,
    donorName: user.name,
    items,
    condition: payload.condition || "GENTLY_USED",
    handoff: payload.handoff || "PICKUP",
    pincode: (payload.pincode || "").trim(),
    address: payload.address.trim(),
    pickupWindow:
      payload.handoff === "DROP_OFF"
        ? "Donor drop-off"
        : payload.pickupWindow.trim(),
    lat: lat ?? 12.9716,
    lng: lng ?? 77.6146,
    notes: (payload.notes || "").trim(),
    photoUrl: payload.photoUrl || "",
    preferredShelterId: payload.preferredShelterId || "",
    campaignId: payload.campaignId || "",
    status: "SUBMITTED",
    createdAt: now,
    updatedAt: now,
    history: [
      {
        status: "SUBMITTED",
        at: now,
        by: user.name,
        note: "Donation submitted",
      },
    ],
  };
  if (payload.campaignId) {
    const camp = d.campaigns.find((c) => c.id === payload.campaignId);
    if (camp) camp.collectedItems += totalItemsCount(items);
  }
  d.donations.unshift(donation);
  pushNotification(d, {
    targetRole: "NGO",
    text: `New donation ${id} (${formatItemsSummary(items)}) submitted by ${user.name}.`,
  });
  writeStore(d);
  syncApi(async () => {
    const photoKey = await uploadPhotoToS3(payload.photoUrl);
    await api.post("/donations", { ...donation, photoKey });
  });
  return donation;
}

// ---------------- NGO ----------------

export function listAllDonations() {
  return readStore().donations;
}

export function reviewDonation(ngoUser, donationId, action, note = "") {
  const d = readStore();
  const item = d.donations.find((x) => x.id === donationId);
  if (!item) throw new Error("Donation not found.");
  const now = new Date().toISOString();
  const nextStatus = action === "ACCEPT" ? "ACCEPTED" : "DECLINED";
  item.status = nextStatus;
  item.ngoId = ngoUser.id;
  item.ngoName = ngoUser.name;
  item.updatedAt = now;
  item.history.push({
    status: nextStatus,
    at: now,
    by: ngoUser.name,
    note:
      note.trim() ||
      (action === "ACCEPT"
        ? "Verified and accepted into NGO stock"
        : "Declined during review"),
  });
  pushNotification(d, {
    targetRole: "DONOR",
    targetUserId: item.donorId,
    text:
      action === "ACCEPT"
        ? `${ngoUser.name} accepted your donation ${item.id}.`
        : `${ngoUser.name} declined donation ${item.id}${note ? `: ${note}` : "."}`,
  });
  writeStore(d);
  syncApi(() => api.patch(`/donations/${donationId}/review`, { action, note }));
  return item;
}

export function getInventorySummary() {
  const d = readStore();
  return ITEM_CATEGORIES.map((category) => {
    const inStockFromDonations = d.donations
      .filter((x) => x.status === "ACCEPTED")
      .reduce(
        (sum, x) =>
          sum +
          x.items
            .filter((i) => i.category === category)
            .reduce((s, i) => s + i.qty, 0),
        0,
      );
    const inTransit = d.donations
      .filter(
        (x) =>
          x.status === "ALLOCATED" ||
          x.status === "PICKED_UP" ||
          x.status === "DELIVERED",
      )
      .reduce(
        (sum, x) =>
          sum +
          x.items
            .filter((i) => i.category === category)
            .reduce((s, i) => s + i.qty, 0),
        0,
      );
    const delivered = d.donations
      .filter((x) => x.status === "CONFIRMED")
      .reduce(
        (sum, x) =>
          sum +
          x.items
            .filter((i) => i.category === category)
            .reduce((s, i) => s + i.qty, 0),
        0,
      );
    const baseStock = d.inventoryAdjustments[category] || 0;
    const needed = d.requirements
      .filter((r) => r.status === "OPEN" && r.category === category)
      .reduce((sum, r) => sum + Math.max(0, r.qtyNeeded - r.qtyFulfilled), 0);

    return {
      category,
      available: Math.max(0, baseStock + inStockFromDonations),
      inTransit,
      delivered,
      needed,
    };
  });
}

export function adjustInventory(category, delta) {
  const d = readStore();
  d.inventoryAdjustments[category] = Math.max(
    0,
    (d.inventoryAdjustments[category] || 0) + Number(delta),
  );
  writeStore(d);
  return getInventorySummary();
}

/**
 * Smart Matching Engine:
 * Scores verified shelters for each ACCEPTED donation based on:
 * - Item category & unmet shortage overlap (up to 55 pts)
 * - Shelter requirement urgency (up to 25 pts)
 * - Geographic proximity via Haversine distance (up to 20 pts)
 */
export function getSmartMatches() {
  const d = readStore();
  const accepted = d.donations.filter((x) => x.status === "ACCEPTED");
  const verifiedShelters = d.shelters.filter((s) => s.verified);

  return accepted.map((donation) => {
    const candidates = verifiedShelters
      .map((shelter) => {
        const openReqs = d.requirements.filter(
          (r) => r.shelterId === shelter.id && r.status === "OPEN",
        );
        let matchedQty = 0;
        let maxUrgency = 1;
        const matchedCategories = [];

        for (const item of donation.items) {
          const req = openReqs.find(
            (r) => r.category === item.category && r.qtyNeeded > r.qtyFulfilled,
          );
          if (req) {
            const gap = req.qtyNeeded - req.qtyFulfilled;
            matchedQty += Math.min(item.qty, gap);
            matchedCategories.push(`${req.category} (needs ${gap})`);
            maxUrgency = Math.max(maxUrgency, URGENCY_META[req.urgency].weight);
          }
        }

        const totalQty = Math.max(1, totalItemsCount(donation.items));
        const coverageRatio = matchedQty / totalQty;
        const km = distanceKm(donation, shelter);
        const proximityScore = Math.max(0, 20 - km * 1.2);
        const urgencyScore = matchedCategories.length ? maxUrgency * 8.3 : 5;
        const preferredBonus =
          donation.preferredShelterId === shelter.id ? 10 : 0;
        const score = Math.min(
          99,
          Math.round(
            coverageRatio * 55 + urgencyScore + proximityScore + preferredBonus,
          ),
        );

        return {
          shelter,
          score,
          km,
          matchedCategories,
          reason:
            matchedCategories.length > 0
              ? `Matches ${matchedCategories.join(", ")} · ${km} km away`
              : `General reserve support · ${km} km away`,
        };
      })
      .sort((a, b) => b.score - a.score);

    return { donation, candidates };
  });
}

export function allocateDonation(ngoUser, donationId, shelterId) {
  const d = readStore();
  const item = d.donations.find((x) => x.id === donationId);
  const shelter = d.shelters.find((s) => s.id === shelterId);
  if (!item || !shelter) throw new Error("Donation or shelter not found.");
  const now = new Date().toISOString();
  item.status = "ALLOCATED";
  item.ngoId = ngoUser.id;
  item.ngoName = ngoUser.name;
  item.shelterId = shelter.id;
  item.shelterName = shelter.name;
  item.shelterArea = shelter.area;
  item.updatedAt = now;
  item.history.push({
    status: "ALLOCATED",
    at: now,
    by: ngoUser.name,
    note: `Allocated to ${shelter.name} (${shelter.area})`,
  });
  pushNotification(d, {
    targetRole: "VOLUNTEER",
    text: `New pickup ready: ${item.id} (${formatItemsSummary(item.items)}) → ${shelter.name}.`,
  });
  pushNotification(d, {
    targetRole: "DONOR",
    targetUserId: item.donorId,
    text: `Your donation ${item.id} was matched to ${shelter.name}.`,
  });
  pushNotification(d, {
    targetRole: "SHELTER",
    targetUserId: shelter.id,
    text: `Incoming allocation ${item.id} (${formatItemsSummary(item.items)}) is awaiting volunteer pickup.`,
  });
  writeStore(d);
  syncApi(() => api.patch(`/donations/${donationId}/allocate`, { shelterId }));
  return item;
}

export function listShelters() {
  const d = readStore();
  return d.shelters.map((s) => ({
    ...s,
    openRequirements: d.requirements.filter(
      (r) => r.shelterId === s.id && r.status === "OPEN",
    ),
  }));
}

export function listVolunteers() {
  const d = readStore();
  return listLocalUsers()
    .filter((u) => u.role === "VOLUNTEER")
    .map((v) => ({
      ...v,
      activeTasks: d.donations.filter(
        (x) =>
          x.volunteerId === v.id &&
          (x.status === "PICKED_UP" || x.status === "DELIVERED"),
      ).length,
      completedTasks: d.donations.filter(
        (x) => x.volunteerId === v.id && x.status === "CONFIRMED",
      ).length,
    }));
}

export function listCampaigns() {
  return readStore().campaigns;
}

export function createCampaign(ngoUser, payload) {
  const d = readStore();
  const camp = {
    id: `camp-${Date.now()}`,
    ngoId: ngoUser.id,
    ngoName: ngoUser.name,
    title: payload.title.trim(),
    description: payload.description.trim(),
    targetItems: Number(payload.targetItems),
    collectedItems: 0,
    deadline: new Date(payload.deadline).toISOString(),
    active: true,
  };
  d.campaigns.unshift(camp);
  writeStore(d);
  syncApi(() => api.post("/campaigns", camp));
  return camp;
}

export function toggleCampaign(id) {
  const d = readStore();
  const camp = d.campaigns.find((c) => c.id === id);
  if (camp) camp.active = !camp.active;
  writeStore(d);
  syncApi(() => api.patch(`/campaigns/${id}`, { active: camp?.active }));
  return camp;
}

// ---------------- SHELTER ----------------

export function ensureShelterProfile(shelterUser) {
  const d = readStore();
  let shelter = d.shelters.find((s) => s.id === shelterUser.id);
  if (USE_API)
    return (
      shelter || {
        id: shelterUser.id,
        name: shelterUser.name,
        area: "City Center",
        lat: 12.9716,
        lng: 77.5946,
        verified: false,
      }
    );
  if (!shelter) {
    shelter = {
      id: shelterUser.id,
      name: shelterUser.name,
      area: shelterUser.area || "City Center",
      address: `${shelterUser.name} Campus`,
      lat: 12.9716,
      lng: 77.5946,
      capacity: 60,
      residents: 40,
      verified: shelterUser.verified !== false,
      phone: "On file",
    };
    d.shelters.push(shelter);
    writeStore(d);
  }
  return shelter;
}

export function listShelterRequirements(shelterId) {
  return readStore().requirements.filter((r) => r.shelterId === shelterId);
}

export function createRequirement(shelterUser, payload) {
  const shelter = ensureShelterProfile(shelterUser);
  const d = readStore();
  const req = {
    id: `req-${Date.now()}`,
    shelterId: shelter.id,
    shelterName: shelter.name,
    area: shelter.area,
    category: payload.category,
    qtyNeeded: Number(payload.qtyNeeded),
    qtyFulfilled: 0,
    urgency: payload.urgency || "HIGH",
    status: "OPEN",
    notes: (payload.notes || "").trim(),
    createdAt: new Date().toISOString(),
  };
  d.requirements.unshift(req);
  pushNotification(d, {
    targetRole: "NGO",
    text: `${shelter.name} posted a ${req.urgency.toLowerCase()} need for ${req.qtyNeeded} ${req.category.toLowerCase()}.`,
  });
  writeStore(d);
  syncApi(() => api.post("/requirements", req));
  return req;
}

export function toggleRequirementStatus(id) {
  const d = readStore();
  const req = d.requirements.find((r) => r.id === id);
  if (req) req.status = req.status === "OPEN" ? "CLOSED" : "OPEN";
  writeStore(d);
  syncApi(() => api.patch(`/requirements/${id}`, { status: req?.status }));
  return req;
}

export function listShelterDeliveries(shelterId) {
  const d = readStore();
  return d.donations.filter((x) => x.shelterId === shelterId);
}

export function confirmDelivery(shelterUser, donationId, note = "") {
  const d = readStore();
  const item = d.donations.find((x) => x.id === donationId);
  if (!item) throw new Error("Delivery not found.");
  const now = new Date().toISOString();
  item.status = "CONFIRMED";
  item.updatedAt = now;
  item.history.push({
    status: "CONFIRMED",
    at: now,
    by: shelterUser.name,
    note: note.trim() || "Receipt confirmed by shelter",
  });

  // Automatically increment matching open shelter requirements
  for (const part of item.items) {
    const req = d.requirements.find(
      (r) =>
        r.shelterId === item.shelterId &&
        r.category === part.category &&
        r.status === "OPEN",
    );
    if (req) {
      req.qtyFulfilled = Math.min(req.qtyNeeded, req.qtyFulfilled + part.qty);
      if (req.qtyFulfilled >= req.qtyNeeded) req.status = "FULFILLED";
    }
  }

  pushNotification(d, {
    targetRole: "DONOR",
    targetUserId: item.donorId,
    text: `${shelterUser.name} confirmed receipt of your donation ${item.id}. Thank you!`,
  });
  if (item.volunteerId) {
    pushNotification(d, {
      targetRole: "VOLUNTEER",
      targetUserId: item.volunteerId,
      text: `${shelterUser.name} confirmed delivery ${item.id}.`,
    });
  }
  writeStore(d);
  syncApi(() => api.patch(`/donations/${donationId}/confirm`, { note }));
  return item;
}

// ---------------- VOLUNTEER ----------------

export function listAvailablePickups() {
  return readStore().donations.filter(
    (x) => x.status === "ALLOCATED" && !x.volunteerId,
  );
}

export function listVolunteerTasks(volunteerId) {
  return readStore().donations.filter((x) => x.volunteerId === volunteerId);
}

export function claimPickup(volunteerUser, donationId) {
  const d = readStore();
  const item = d.donations.find((x) => x.id === donationId);
  if (!item) throw new Error("Pickup not found.");
  if (item.volunteerId && item.volunteerId !== volunteerUser.id) {
    throw new Error("Another volunteer already claimed this pickup.");
  }
  const now = new Date().toISOString();
  item.volunteerId = volunteerUser.id;
  item.volunteerName = volunteerUser.name;
  item.status = "PICKED_UP";
  item.updatedAt = now;
  item.history.push({
    status: "PICKED_UP",
    at: now,
    by: volunteerUser.name,
    note: "Volunteer claimed and picked up donation",
  });
  pushNotification(d, {
    targetRole: "DONOR",
    targetUserId: item.donorId,
    text: `${volunteerUser.name} picked up your donation ${item.id}.`,
  });
  pushNotification(d, {
    targetRole: "SHELTER",
    targetUserId: item.shelterId,
    text: `Volunteer ${volunteerUser.name} is on the way with ${item.id}.`,
  });
  writeStore(d);
  syncApi(() => api.patch(`/donations/${donationId}/claim`));
  return item;
}

export function markVolunteerDelivered(
  volunteerUser,
  donationId,
  proofPhotoUrl = "",
  note = "",
) {
  const d = readStore();
  const item = d.donations.find((x) => x.id === donationId);
  if (!item) throw new Error("Task not found.");
  const now = new Date().toISOString();
  item.status = "DELIVERED";
  if (proofPhotoUrl) item.deliveryProofUrl = proofPhotoUrl;
  item.updatedAt = now;
  item.history.push({
    status: "DELIVERED",
    at: now,
    by: volunteerUser.name,
    note: note.trim() || "Delivered to shelter; awaiting shelter confirmation",
  });
  pushNotification(d, {
    targetRole: "SHELTER",
    targetUserId: item.shelterId,
    text: `${volunteerUser.name} delivered ${item.id}. Please confirm receipt.`,
  });
  writeStore(d);
  syncApi(async () => {
    const proofKey = await uploadPhotoToS3(proofPhotoUrl);
    await api.patch(`/donations/${donationId}/deliver`, { proofKey, note });
  });
  return item;
}

// ---------------- ISSUES & ADMIN ----------------

export function listIssues() {
  return readStore().issues;
}

export function reportIssue(user, { donationId, title, description }) {
  const d = readStore();
  const issue = {
    id: `iss-${Date.now()}`,
    donationId: donationId || "General",
    reportedBy: user.name,
    role: user.role,
    title: title.trim(),
    description: description.trim(),
    status: "OPEN",
    createdAt: new Date().toISOString(),
    resolution: "",
  };
  d.issues.unshift(issue);
  pushNotification(d, {
    targetRole: "ADMIN",
    text: `New issue reported on ${issue.donationId} by ${user.name}: ${issue.title}`,
  });
  writeStore(d);
  syncApi(() => api.post("/issues", issue));
  return issue;
}

export function resolveIssue(issueId, resolution) {
  const d = readStore();
  const issue = d.issues.find((i) => i.id === issueId);
  if (issue) {
    issue.status = "RESOLVED";
    issue.resolution = resolution.trim() || "Resolved by admin";
  }
  writeStore(d);
  syncApi(() =>
    api.patch(`/issues/${issueId}`, { resolution: issue?.resolution }),
  );
  return issue;
}

export function listAllUsers() {
  return USE_API ? readStore().users : listLocalUsers();
}

export function verifyOrganization(userId, approved) {
  if (USE_API) {
    syncApi(() => api.patch(`/admin/users/${userId}`, { verified: approved }));
    return null;
  }
  const updated = updateLocalUser(userId, {
    verified: approved,
    active: approved ? true : false,
  });
  const d = readStore();
  const shelter = d.shelters.find((s) => s.id === userId);
  if (shelter) shelter.verified = approved;
  if (updated) {
    pushNotification(d, {
      targetRole: updated.role,
      targetUserId: updated.id,
      text: approved
        ? "Your organization has been verified by WarmCare Admin!"
        : "Your organization verification was declined by Admin.",
    });
  }
  writeStore(d);
  return updated;
}

export function toggleUserActive(userId) {
  if (USE_API) {
    const target = readStore().users.find((u) => u.id === userId);
    if (target && target.role !== "ADMIN")
      syncApi(() =>
        api.patch(`/admin/users/${userId}`, { active: !target.active }),
      );
    return null;
  }
  const users = listLocalUsers();
  const target = users.find((u) => u.id === userId);
  if (!target || target.role === "ADMIN") return null;
  const updated = updateLocalUser(userId, { active: !target.active });
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  return updated;
}

export function getAnalyticsSummary() {
  const d = readStore();
  const byCategory = ITEM_CATEGORIES.map((cat) => ({
    category: cat,
    donated: d.donations.reduce(
      (sum, x) =>
        sum +
        x.items
          .filter((i) => i.category === cat)
          .reduce((s, i) => s + i.qty, 0),
      0,
    ),
    needed: d.requirements
      .filter((r) => r.category === cat && r.status === "OPEN")
      .reduce((sum, r) => sum + Math.max(0, r.qtyNeeded - r.qtyFulfilled), 0),
  }));

  const statusGroups = [
    {
      name: "Submitted",
      value: d.donations.filter((x) => x.status === "SUBMITTED").length,
    },
    {
      name: "Accepted",
      value: d.donations.filter((x) => x.status === "ACCEPTED").length,
    },
    {
      name: "In Transit",
      value: d.donations.filter((x) =>
        ["ALLOCATED", "PICKED_UP", "DELIVERED"].includes(x.status),
      ).length,
    },
    {
      name: "Confirmed",
      value: d.donations.filter((x) => x.status === "CONFIRMED").length,
    },
  ];

  return {
    byCategory,
    statusGroups,
    totalDonations: d.donations.length,
    totalItems: d.donations.reduce((s, x) => s + totalItemsCount(x.items), 0),
    confirmedCount: d.donations.filter((x) => x.status === "CONFIRMED").length,
    openIssues: d.issues.filter((i) => i.status === "OPEN").length,
  };
}

// ---------------- ORGANISATION PROFILE (NGO / SHELTER) ----------------
export function getOrgProfile(user) {
  const d = readStore();
  return (
    (user.role === "NGO" ? d.ngos : d.shelters).find((o) => o.id === user.id) ||
    null
  );
}

export function updateOrgProfile(user, fields) {
  const d = readStore();
  const list = user.role === "NGO" ? d.ngos : d.shelters;
  const org = list.find((o) => o.id === user.id);
  if (org) Object.assign(org, fields);
  writeStore(d);
  syncApi(() => api.patch("/me/org", fields));
  return org;
}
