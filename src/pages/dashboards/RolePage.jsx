import { useEffect, useState } from 'react';
import { useOutletContext, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { subscribeStore } from '../../services/store.js';
import OrgProfile from './OrgProfile.jsx';
import { DonorOverview, DonorDonate, DonorHistory, DonorNearbyNeeds } from './DonorViews.jsx';
import {
  NgoOverview, NgoIncoming, NgoInventory, NgoSmartMatching,
  NgoShelters, NgoVolunteers, NgoCampaigns, NgoReports,
} from './NgoViews.jsx';
import { ShelterOverview, ShelterRequirements, ShelterDeliveries } from './ShelterViews.jsx';
import { VolunteerOverview, VolunteerAvailable, VolunteerTasks } from './VolunteerViews.jsx';
import {
  AdminOverview, AdminVerification, AdminUsers, AdminDonations, AdminIssues, AdminAnalytics,
} from './AdminViews.jsx';

const VIEW_MAP = {
  DONOR: {
    '': DonorOverview,
    donate: DonorDonate,
    history: DonorHistory,
    nearby: DonorNearbyNeeds,
  },
  NGO: {
    '': NgoOverview,
    incoming: NgoIncoming,
    inventory: NgoInventory,
    matching: NgoSmartMatching,
    shelters: NgoShelters,
    volunteers: NgoVolunteers,
    campaigns: NgoCampaigns,
    reports: NgoReports,
    profile: OrgProfile,
  },
  SHELTER: {
    '': ShelterOverview,
    requirements: ShelterRequirements,
    deliveries: ShelterDeliveries,
    profile: OrgProfile,
    history: (props) => <ShelterDeliveries {...props} mode="history" />,
  },
  VOLUNTEER: {
    '': VolunteerOverview,
    available: VolunteerAvailable,
    tasks: VolunteerTasks,
    completed: (props) => <VolunteerTasks {...props} mode="completed" />,
  },
  ADMIN: {
    '': AdminOverview,
    verification: AdminVerification,
    users: AdminUsers,
    donations: AdminDonations,
    issues: AdminIssues,
    analytics: AdminAnalytics,
  },
};

export default function RolePage() {
  const { roleKey } = useOutletContext();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [, setRevision] = useState(0);

  useEffect(() => subscribeStore(() => setRevision((r) => r + 1)), []);

  const slug = pathname.split('/').filter(Boolean)[2] || '';
  const roleViews = VIEW_MAP[roleKey] || {};
  const Screen = roleViews[slug] || roleViews[''];

  if (!user || !Screen) return null;
  return <Screen user={user} />;
}
