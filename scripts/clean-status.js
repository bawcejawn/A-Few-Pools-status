// Keeps only the fields the dashboard shows, with the expected types; anything else is dropped. Exits 1 if the
// heartbeat isn't usable. Reads the raw heartbeat on stdin, writes the cleaned status to stdout.
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v, re, max = 64) => (typeof v === 'string' && v.length <= max && re.test(v) ? v : null);
const ADDR = /^1[1-9A-HJ-NP-Za-km-z]{25,34}$/;
const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, num(o && o[k])]));
// Results by period (24 h, 7 d, 30 d, lifetime): numbers only; loops from other tokens keyed by a token address
const period = o => {
  const p = pick(o, ['buys', 'koinOnVhp', 'vhpGot', 'extraVhp', 'loops', 'loopProfitKoin']);
  const other = {};
  if (o && o.other && typeof o.other === 'object') {
    for (const [k, v] of Object.entries(o.other).slice(0, 10)) if (ADDR.test(k) && k.length <= 40 && v && typeof v === 'object') other[k] = pick(v, ['loops', 'profit']);
  }
  p.other = other;
  return p;
};
const periods = o => (o && typeof o === 'object'
  ? { d1: period(o.d1), d7: period(o.d7), d30: period(o.d30), all: period(o.all), since: str(o.since, /^\d{4}-\d\d-\d\dT[\d:.]+Z$/, 30) }
  : null);
// Which code the bot runs (from update-bot.bat): a 40-hex commit id and an ISO time only
const version = v => (v && typeof v === 'object' && str(v.commit, /^[0-9a-f]{40}$/, 40)
  ? { commit: v.commit, at: str(v.at, /^\d{4}-\d\d-\d\dT[\d:.]+Z$/, 30) } : null);
// "I'm alive" numbers: price checks since the last report. The bot's trade levels and the best gaps it saw are
// never published (Carl 2026-12-04: don't give away the thresholds); only counts and the last check's time.
const watch = w => (w && typeof w === 'object'
  ? { ...pick(w, ['minutes', 'scans', 'errors']),
    lastScanAt: str(w.lastScanAt, /^\d{4}-\d\d-\d\dT[\d:.]+Z$/, 30) }
  : null);
let d = ''; process.stdin.on('data', c => (d += c)).on('end', () => {
  let s; try { s = JSON.parse(d); } catch (e) { console.error('heartbeat is not JSON'); process.exit(1); }
  const at = str(s.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/, 30);
  if (!at || Math.abs(Date.now() - Date.parse(at)) > 6 * 3600e3) { console.error('heartbeat time missing or not recent'); process.exit(1); }
  const node = s.node && typeof s.node === 'object' ? { height: num(s.node.height), lagSec: num(s.node.lagSec), kind: str(s.node.kind, /^(local|public) node$|^node$/, 12) } : null;
  const out = {
    at, mode: s.mode === 'live' || s.mode === 'paper' ? s.mode : null,
    address: str(s.address, ADDR, 40), producer: str(s.producer, ADDR, 40), paused: s.paused === true,
    koin: num(s.koin), vhp: num(s.vhp), mana: num(s.mana), node,
    today: pick(s.today, ['buys', 'koinOnVhp', 'extraVhp', 'vhpSent', 'loops', 'loopProfit']),
    periods: periods(s.periods), version: version(s.version), watch: watch(s.watch),
    totals: { since: str(s.totals && s.totals.since, /^\d{4}-\d\d-\d\dT[\d:.]+Z$/, 30),
      ...pick(s.totals, ['buys', 'koinSpent', 'vhpGot', 'extraVhpVsBurn', 'loops', 'loopProfitKoin', 'skipped', 'errors', 'refills', 'refilledKoin', 'paperKoin', 'paperVhpSent']) },
  };
  process.stdout.write(JSON.stringify(out, null, 2));
});
