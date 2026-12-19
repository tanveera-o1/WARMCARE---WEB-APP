// Real DynamoDB access. Every status change is ONE transaction:
// donation update + stock updates + stock movement history all succeed together or not at all.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, TransactWriteCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { HttpError, STOCK_DELTA, totalsByCategory } from './rules.mjs';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
const TableName = process.env.TABLE_NAME || 'WarmCareMain';
const dKey = (id) => ({ PK: `DONATION#${id}`, SK: 'META' });
const strip = ({ PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, ...rest }) => rest;

export function createDb() {
  const query = async (IndexName, pk) => {
    const out = []; let ExclusiveStartKey;
    do {
      const r = await ddb.send(new QueryCommand({ TableName, IndexName, KeyConditionExpression: '#p = :p', ExpressionAttributeNames: { '#p': `${IndexName}PK` }, ExpressionAttributeValues: { ':p': pk }, ExclusiveStartKey }));
      out.push(...(r.Items || [])); ExclusiveStartKey = r.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return out.map(strip);
  };
  const setExpr = (set) => {
    const names = {}; const values = {}; const parts = [];
    Object.entries(set).forEach(([k, v], i) => { names[`#k${i}`] = k; values[`:v${i}`] = v; parts.push(`#k${i} = :v${i}`); });
    return { UpdateExpression: `SET ${parts.join(', ')}`, ExpressionAttributeNames: names, ExpressionAttributeValues: values };
  };
  return {
    // ---- generic helpers used by the organisation API ----
    async getItem(PK, SK) { const r = await ddb.send(new GetCommand({ TableName, Key: { PK, SK } })); return r.Item ? strip(r.Item) : null; },
    // Creates only if it does not exist yet. Returns true if created.
    async putNew(item) {
      try { await ddb.send(new PutCommand({ TableName, Item: item, ConditionExpression: 'attribute_not_exists(PK)' })); return true; }
      catch (e) { if (e.name === 'ConditionalCheckFailedException') return false; throw e; }
    },
    async updateItem(PK, SK, set, extraCondition = {}) {
      const u = setExpr(set); let cond = 'attribute_exists(PK)'; let i = 0;
      for (const [k, v] of Object.entries(extraCondition)) { u.ExpressionAttributeNames[`#c${i}`] = k; u.ExpressionAttributeValues[`:c${i}`] = v; cond += ` AND #c${i} = :c${i}`; i++; }
      try { await ddb.send(new UpdateCommand({ TableName, Key: { PK, SK }, ...u, ConditionExpression: cond })); }
      catch (e) { if (e.name === 'ConditionalCheckFailedException') throw new HttpError(409, 'Not found or changed by someone else.'); throw e; }
      return this.getItem(PK, SK);
    },
    async addToItem(PK, SK, field, n) {
      await ddb.send(new UpdateCommand({ TableName, Key: { PK, SK }, UpdateExpression: 'ADD #f :n', ExpressionAttributeNames: { '#f': field }, ExpressionAttributeValues: { ':n': n }, ConditionExpression: 'attribute_exists(PK)' }));
    },
    listGsi: (index, pk) => query(index, pk),
    async getShelter(id) { const r = await ddb.send(new GetCommand({ TableName, Key: { PK: `SHELTER#${id}`, SK: 'PROFILE' } })); return r.Item ? strip(r.Item) : null; },
    async createDonation(d) {
      await ddb.send(new PutCommand({ TableName, Item: { ...dKey(d.id), GSI1PK: `STATUS#${d.status}`, GSI1SK: d.createdAt, GSI2PK: `DONOR#${d.donorId}`, GSI2SK: d.createdAt, ...d }, ConditionExpression: 'attribute_not_exists(PK)' }));
      return d;
    },
    async getDonation(id) { const r = await ddb.send(new GetCommand({ TableName, Key: dKey(id) })); return r.Item ? strip(r.Item) : null; },
    listByStatus: (s) => query('GSI1', `STATUS#${s}`),
    listByDonor: (id) => query('GSI2', `DONOR#${id}`),
    async getStock() {
      const out = {};
      for (const cat of ['Blankets', 'Jackets', 'Sweaters', 'Socks', 'Gloves', 'Scarves']) {
        const r = await ddb.send(new GetCommand({ TableName, Key: { PK: `INV#${cat}`, SK: 'STOCK' } }));
        out[cat] = { available: 0, allocated: 0, inTransit: 0, delivered: 0, ...(r.Item || {}) };
        delete out[cat].PK; delete out[cat].SK;
      }
      return out;
    },
    async applyTransition({ id, from, to, set = {}, requireAbsent, requireEqual = {}, historyEntry, items }) {
      const names = { '#s': 'status' }; const values = { ':to': to, ':now': historyEntry.at, ':h': [historyEntry], ':g': `STATUS#${to}` };
      const sets = ['#s = :to', 'updatedAt = :now', 'GSI1PK = :g', 'history = list_append(history, :h)'];
      Object.entries(set).forEach(([k, v], i) => { names[`#e${i}`] = k; values[`:e${i}`] = v; sets.push(`#e${i} = :e${i}`); });
      const conds = ['attribute_exists(PK)', `#s IN (${from.map((_, i) => `:f${i}`).join(',')})`];
      from.forEach((f, i) => { values[`:f${i}`] = f; });
      if (requireAbsent) { names['#ra'] = requireAbsent; conds.push('attribute_not_exists(#ra)'); }
      Object.entries(requireEqual).forEach(([k, v], i) => { names[`#r${i}`] = k; values[`:r${i}`] = v; conds.push(`#r${i} = :r${i}`); });

      const TransactItems = [{ Update: { TableName, Key: dKey(id), UpdateExpression: `SET ${sets.join(', ')}`, ConditionExpression: conds.join(' AND '), ExpressionAttributeNames: names, ExpressionAttributeValues: values } }];
      const fn = STOCK_DELTA[to];
      if (fn) {
        for (const [cat, q] of Object.entries(totalsByCategory(items))) {
          const delta = fn(q); const n = {}; const v = {}; const add = []; const guard = [];
          Object.entries(delta).forEach(([f, amt], i) => {
            n[`#f${i}`] = f; v[`:d${i}`] = amt; add.push(`#f${i} :d${i}`);
            if (amt < 0) { v[`:m${i}`] = -amt; guard.push(`#f${i} >= :m${i}`); } // never go below zero
          });
          TransactItems.push({ Update: { TableName, Key: { PK: `INV#${cat}`, SK: 'STOCK' }, UpdateExpression: `ADD ${add.join(', ')}`, ...(guard.length ? { ConditionExpression: guard.join(' AND ') } : {}), ExpressionAttributeNames: n, ExpressionAttributeValues: v } });
          TransactItems.push({ Put: { TableName, Item: { PK: `INV#${cat}`, SK: `MOVE#${historyEntry.at}#${id}`, donationId: id, category: cat, delta, status: to, at: historyEntry.at } } });
        }
      }
      try { await ddb.send(new TransactWriteCommand({ TransactItems })); }
      catch (e) {
        if (e.name === 'TransactionCanceledException') throw new HttpError(409, 'This donation was just changed by someone else, or stock is not enough.');
        throw e;
      }
      return this.getDonation(id);
    },
  };
}
