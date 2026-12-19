import { USE_API } from '../config/env.js';
import { api } from './api.js';
import { getPublicAggregateStats } from './store.js';

export async function getPublicStats() {
  if (USE_API) {
    try {
      const { data } = await api.get('/public/stats');
      return { ...data, isDemo: false };
    } catch {
      return getPublicAggregateStats();
    }
  }
  return getPublicAggregateStats();
}
