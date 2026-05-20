const { json, supabaseAdmin, requireBridge, getSettings } = require('./_shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  if (!requireBridge(event)) return json(401, { error: 'Invalid bridge token' });

  const sb = supabaseAdmin();
  const settings = await getSettings(sb);

  await sb.from('bridge_trade_ideas')
    .update({ status: 'EXPIRED', updated_at: new Date().toISOString() })
    .in('status', ['PENDING','SEEN'])
    .lt('expires_at', new Date().toISOString());

  const symbol = event.queryStringParameters?.symbol;
  let q = sb.from('bridge_trade_ideas')
    .select('*')
    .in('status', ['PENDING','SEEN'])
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: true })
    .limit(1);
  if (symbol) q = q.eq('symbol', symbol.toUpperCase());

  const { data, error } = await q;
  if (error) return json(500, { error: error.message });
  if (!data || !data.length) return json(200, { ok: true, trade: null, settings });

  const trade = data[0];
  if (trade.status === 'PENDING') {
    await sb.from('bridge_trade_ideas').update({ status: 'SEEN', seen_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', trade.id);
    trade.status = 'SEEN';
  }

  return json(200, { ok: true, trade, settings });
};
