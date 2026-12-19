import {
  LayoutDashboard, HeartHandshake, History, MapPin, Package, Building2, Warehouse,
  Users, Megaphone, BarChart3, ClipboardList, Truck, CheckCircle2, ShieldCheck,
  AlertTriangle, Home, Inbox, Shuffle,
} from 'lucide-react';

// One place that defines every role, its label and its sidebar links.
// Phase 2 will use this same file to protect routes.
export const ROLES = {
  DONOR: {
    label: 'Donor', home: 'Your giving at a glance',
    nav: [
      { to: '', label: 'Overview', icon: LayoutDashboard },
      { to: 'donate', label: 'Donate items', icon: HeartHandshake },
      { to: 'history', label: 'My donations', icon: History },
      { to: 'nearby', label: 'Nearby needs', icon: MapPin },
    ],
  },
  NGO: {
    label: 'NGO', home: 'Donations, inventory and allocations',
    nav: [
      { to: '', label: 'Overview', icon: LayoutDashboard },
      { to: 'incoming', label: 'Incoming donations', icon: Inbox },
      { to: 'inventory', label: 'Inventory', icon: Warehouse },
      { to: 'matching', label: 'Smart matching', icon: Shuffle },
      { to: 'shelters', label: 'Shelters', icon: Home },
      { to: 'volunteers', label: 'Volunteers', icon: Users },
      { to: 'campaigns', label: 'Campaigns', icon: Megaphone },
      { to: 'reports', label: 'Reports', icon: BarChart3 },
      { to: 'profile', label: 'Organisation profile', icon: Building2 },
    ],
  },
  SHELTER: {
    label: 'Shelter', home: 'Requirements and deliveries',
    nav: [
      { to: '', label: 'Overview', icon: LayoutDashboard },
      { to: 'requirements', label: 'Requirements', icon: ClipboardList },
      { to: 'deliveries', label: 'Incoming deliveries', icon: Truck },
      { to: 'history', label: 'Received items', icon: History },
      { to: 'profile', label: 'Organisation profile', icon: Building2 },
    ],
  },
  VOLUNTEER: {
    label: 'Volunteer', home: 'Pickups and deliveries',
    nav: [
      { to: '', label: 'Overview', icon: LayoutDashboard },
      { to: 'available', label: 'Available pickups', icon: Package },
      { to: 'tasks', label: 'My tasks', icon: Truck },
      { to: 'completed', label: 'Completed', icon: CheckCircle2 },
    ],
  },
  ADMIN: {
    label: 'Admin', home: 'Platform health and verification',
    nav: [
      { to: '', label: 'Overview', icon: LayoutDashboard },
      { to: 'verification', label: 'Verify NGOs & shelters', icon: ShieldCheck },
      { to: 'users', label: 'Users', icon: Users },
      { to: 'donations', label: 'All donations', icon: Package },
      { to: 'issues', label: 'Reported issues', icon: AlertTriangle },
      { to: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
};
export const ROLE_KEYS = Object.keys(ROLES);
export const ROLE_ICON = { DONOR: HeartHandshake, NGO: Building2, SHELTER: Home, VOLUNTEER: Truck, ADMIN: ShieldCheck };
