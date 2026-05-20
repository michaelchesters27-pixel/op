const { json, supabaseAdmin, requireBridge, parseBody } = require('./_shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' });
  if (!requireBridge(event)) return json(401, { error: 'Invalid bridge token' });

  const body = parseBody(event);
  const id = body.id;
  const action = String(body.action || '').toUpperCase();
  if (!id) return json(400, { error: 'id required' });

  const allowed = ['ACCEPTED','REJECTED','EXECUTING','EXECUTED','ERROR','CANCELLED','EXPIRED'];
  if (!allowed.includes(action)) return json(400, { error: 'Invalid action' });

  const patch = { status: action, updated_at: new Date().toISOString() };
  if (action === 'ACCEPTED') patch.accepted_at = new Date().toISOString();
  if (action === 'REJECTED') patch.rejected_at = new Date().toISOString();
  if (action === 'EXECUTED') {
    patch.executed_at = new Date().toISOString();
    patch.broker_ticket = body.ticket || null;
    patch.executed_price = body.executed_price ? Number(body.executed_price) : null;
    patch.executed_lot = body.executed_lot ? Number(body.executed_lot) : null;
  }
  if (body.error_message) patch.error_message = String(body.error_message).slice(0, 1000);

  const sb = supabaseAdmin();
  const { data, error } = await sb.from('bridge_trade_ideas').update(patch).eq('id', id).select('*').single();
  if (error) return json(500, { error: error.message });
  return json(200, { ok: true, trade: data });
};
