'use strict';
// Azure Table storage. Tables are created on first use.
//   visitors  PK "v", RK visitor id        details, consent, verification, visits, demo
//   requests  PK visitor id, RK request id code hash, expiry, attempts
//   events    PK visitor id, RK time-random tour activity (one row per event)
//   demos     PK "d", RK time-random      Book a Demo requests
//   limits    PK key, RK time window       rate limits
//   meta      PK "meta", RK name           report bookkeeping
const { TableClient, odata } = require('@azure/data-tables');
const cfg = require('./config');
const { randomId } = require('./tokens');

const clients = {}, created = {};
const local = () => /UseDevelopmentStorage|127\.0\.0\.1|localhost/i.test(cfg.storage);

async function table(name) {
  if (!clients[name]) clients[name] = TableClient.fromConnectionString(cfg.storage, name, { allowInsecureConnection: local() });
  if (!created[name]) {
    created[name] = clients[name].createTable().catch((e) => {
      if (e && e.statusCode === 409) return;
      created[name] = null;
      throw e;
    });
  }
  await created[name];
  return clients[name];
}

async function get(name, pk, rk) {
  try { return await (await table(name)).getEntity(pk, rk); }
  catch (e) { if (e && e.statusCode === 404) return null; throw e; }
}
async function upsert(name, entity, mode = 'Merge') { await (await table(name)).upsertEntity(entity, mode); }
async function remove(name, pk, rk) {
  try { await (await table(name)).deleteEntity(pk, rk); } catch (e) { if (!e || e.statusCode !== 404) throw e; }
}
async function list(name, filter) {
  const t = await table(name), out = [];
  for await (const e of t.listEntities(filter ? { queryOptions: { filter } } : undefined)) out.push(e);
  return out;
}

const timeKey = (ts) => String(ts).padStart(15, '0') + '-' + randomId(4);

async function addEvents(vid, events) {
  if (!events.length) return;
  const t = await table('events');
  for (let i = 0; i < events.length; i += 100) {
    await t.submitTransaction(events.slice(i, i + 100).map((e) => ['create', { partitionKey: vid, rowKey: timeKey(e.ts), ...e }]));
  }
}
const eventsOf = (vid) => list('events', odata`PartitionKey eq ${vid}`);

// returns false once `max` hits happen inside the window
async function hit(key, windowMs, max) {
  const rk = String(Math.floor(Date.now() / windowMs));
  const cur = await get('limits', key, rk);
  const n = (cur ? cur.n : 0) + 1;
  await upsert('limits', { partitionKey: key, rowKey: rk, n }, 'Replace');
  return n <= max;
}

module.exports = { table, get, upsert, remove, list, addEvents, eventsOf, hit, timeKey, odata };
