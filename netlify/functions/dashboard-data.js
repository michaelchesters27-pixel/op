const { json, supabaseAdmin, getSettings } = require('./_shared');

exports.handler = async () => {
  const sb = supabaseAdmin();
  const [{ data, error }, settings] = await Promise.all([
    sb.from('bridge_trade_ideas').select('*').order('created_at', { ascending: false }).limit(50),
    getSettings(sb)
  ]);
  if (error) return json(500, { error: error.message });
  return json(200, { ok: true, trades: data || [], settings });
};
