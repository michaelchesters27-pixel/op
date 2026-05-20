const { json, supabaseAdmin, requireScanner, parseBody, normaliseSide, clampRR, clampStopDistance, getSettings, getTwelveDataPrice } = require('./_shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' });
  if (!requireScanner(event)) return json(401, { error: 'Invalid scanner token' });

  const body = parseBody(event);
  const sb = supabaseAdmin();
  const settings = await getSettings(sb);

  const side = normaliseSide(body.side || body.direction);
  const symbol = String(body.symbol || 'XAUUSD').toUpperCase().trim();
  const rr = clampRR(body.rr || settings.rr || 1.0);
  const stopDistance = clampStopDistance(body.stop_distance || settings.stop_distance || 5.0);
  const expires_at = body.expires_at || new Date(Date.now() + 10 * 60 * 1000).toISOString();

  if (!side) return json(400, { error: 'side must be BUY or SELL' });
  if (!symbol) return json(400, { error: 'symbol required' });

  let entry = Number(body.entry || body.entry_price || body.price || 0);
  if (!entry) entry = await getTwelveDataPrice(symbol);
  if (!entry) entry = 1; // EA recalculates from live MT5 price. This keeps DB insert valid if price API is unavailable.

  let stop_loss = Number(body.stop_loss || body.sl || 0);
  let take_profit = Number(body.take_profit || body.tp || body.tp1 || 0);

  if (!stop_loss || !take_profit) {
    if (side === 'BUY') {
      stop_loss = entry - stopDistance;
      take_profit = entry + (stopDistance * rr);
    } else {
      stop_loss = entry + stopDistance;
      take_profit = entry - (stopDistance * rr);
    }
  }

  if (!body.force) {
    const { data: existing, error: exErr } = await sb
      .from('bridge_trade_ideas')
      .select('id,status,symbol,side,created_at')
      .in('status', ['PENDING','SEEN','ACCEPTED','EXECUTING'])
      .limit(1);
    if (exErr) return json(500, { error: exErr.message });
    if (existing && existing.length) return json(409, { error: 'Active bridge idea already exists', active: existing[0] });
  }

  const insert = {
    source: body.source || 'dashboard',
    scanner_trade_id: body.scanner_trade_id || body.signal_id || null,
    symbol,
    side,
    entry_price: Number(entry.toFixed ? entry.toFixed(2) : entry),
    stop_loss: Number(stop_loss.toFixed ? stop_loss.toFixed(2) : stop_loss),
    take_profit: Number(take_profit.toFixed ? take_profit.toFixed(2) : take_profit),
    rr,
    lot_mode: body.lot_mode || 'EA_CONTROLLED',
    suggested_lot: body.suggested_lot ? Number(body.suggested_lot) : null,
    max_spread_points: body.max_spread_points ? Number(body.max_spread_points) : null,
    confidence: body.confidence ? Number(body.confidence) : null,
    notes: body.notes || `Dashboard idea. RR ${rr}. EA recalculates from live MT5 price.`,
    status: 'PENDING',
    expires_at
  };

  const { data, error } = await sb.from('bridge_trade_ideas').insert(insert).select('*').single();
  if (error) return json(500, { error: error.message });
  return json(200, { ok: true, trade: data, settings });
};
