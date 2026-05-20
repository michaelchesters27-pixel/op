const { createClient } = require('@supabase/supabase-js');

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Bridge-Token, X-Scanner-Token',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    },
    body: JSON.stringify(body)
  };
}

function supabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, { auth: { persistSession: false } });
}

function bridgeToken(event) {
  return event.headers['x-bridge-token'] || event.headers['X-Bridge-Token'] || event.queryStringParameters?.token || '';
}

function scannerToken(event) {
  return event.headers['x-scanner-token'] || event.headers['X-Scanner-Token'] || event.queryStringParameters?.token || '';
}

function expectedBridgeToken() {
  return process.env.BRIDGE_API_TOKEN || process.env.BRIDGE_API_KEY || '';
}

function requireBridge(event) {
  const expected = expectedBridgeToken();
  if (!expected) throw new Error('Missing BRIDGE_API_TOKEN or BRIDGE_API_KEY');
  return bridgeToken(event) === expected;
}

// Dashboard/manual idea creation is intentionally no-token for this private Netlify test panel.
// Real external scanners should still send SCANNER_PUSH_TOKEN if you expose this endpoint publicly.
function requireScanner(event) {
  const expected = process.env.SCANNER_PUSH_TOKEN;
  if (!expected) return true;
  const supplied = scannerToken(event);
  if (!supplied) return true; // allow dashboard calls
  return supplied === expected;
}

function parseBody(event) {
  if (!event.body) return {};
  try { return JSON.parse(event.body); } catch { return {}; }
}

function normaliseSide(side) {
  const s = String(side || '').toUpperCase().trim();
  if (s === 'BUY' || s === 'SELL') return s;
  return '';
}

function clampRR(rr) {
  const n = Number(rr || 1);
  return Math.max(0.5, Math.min(1.1, Math.round(n * 10) / 10));
}

function clampStopDistance(v) {
  const n = Number(v || 5);
  return Math.max(0.5, Math.min(50, n));
}

async function getSettings(sb) {
  const fallback = { auto_enabled: false, rr: 1.0, stop_distance: 5.0 };
  const { data, error } = await sb.from('bridge_settings').select('*').eq('id', 1).maybeSingle();
  if (error || !data) return fallback;
  return {
    auto_enabled: !!data.auto_enabled,
    rr: clampRR(data.rr),
    stop_distance: clampStopDistance(data.stop_distance)
  };
}

async function getTwelveDataPrice(symbol='XAUUSD') {
  const key = process.env.TWELVEDATA_API_KEY;
  if (!key) return null;
  const tdSymbol = symbol.toUpperCase().includes('XAU') ? 'XAU/USD' : symbol;
  const url = `https://api.twelvedata.com/price?symbol=${encodeURIComponent(tdSymbol)}&apikey=${encodeURIComponent(key)}`;
  const r = await fetch(url);
  if (!r.ok) return null;
  const j = await r.json();
  const price = Number(j.price);
  return Number.isFinite(price) && price > 0 ? price : null;
}

module.exports = {
  json, supabaseAdmin, requireBridge, requireScanner, parseBody, normaliseSide,
  clampRR, clampStopDistance, getSettings, getTwelveDataPrice
};
