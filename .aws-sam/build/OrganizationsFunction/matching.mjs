// Phase 3 Lambda: Smart matching scorer for NGOs
const URGENCY_WEIGHT = { CRITICAL: 3, HIGH: 2, MEDIUM: 1 };

export const handler = async (event) => {
  const groups = event.requestContext?.authorizer?.jwt?.claims?.['cognito:groups'] || [];
  if (!groups.includes('NGO') && !groups.includes('ADMIN')) {
    return { statusCode: 403, body: JSON.stringify({ error: 'NGO or ADMIN role required' }) };
  }

  const { donation, shelters = [], requirements = [] } = JSON.parse(event.body || '{}');
  const totalQty = Math.max(1, (donation?.items || []).reduce((s, i) => s + Number(i.qty || 0), 0));

  const ranked = shelters
    .filter((s) => s.verified)
    .map((shelter) => {
      const openReqs = requirements.filter((r) => r.shelterId === shelter.id && r.status === 'OPEN');
      let matched = 0;
      let maxUrgency = 1;
      for (const item of donation?.items || []) {
        const req = openReqs.find((r) => r.category === item.category && r.qtyNeeded > r.qtyFulfilled);
        if (req) {
          matched += Math.min(item.qty, req.qtyNeeded - req.qtyFulfilled);
          maxUrgency = Math.max(maxUrgency, URGENCY_WEIGHT[req.urgency] || 1);
        }
      }
      const score = Math.min(99, Math.round((matched / totalQty) * 60 + maxUrgency * 10 + 15));
      return { shelterId: shelter.id, shelterName: shelter.name, score };
    })
    .sort((a, b) => b.score - a.score);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify({ candidates: ranked }),
  };
};
