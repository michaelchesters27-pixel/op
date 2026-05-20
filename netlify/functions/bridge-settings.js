const { json, supabaseAdmin, parseBody, clampRR, clampStopDistance, getSettings } = require('./_shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  const sb = supabaseAdmin();

  if (event.httpMethod === 'GET') {
    const settings = await getSettings(sb);
    return json(200, { ok: true, settings });
  }

  if (event.httpMethod !== 'POST') return json(405, { error: 'GET or POST only' });

  const body = parseBody(event);
  const patch = {
    id: 1,
    auto_enabled: !!body.auto_enabled,
    rr: clampRR(body.rr),
    stop_distance: clampStopDistance(body.stop_distance),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await sb
    .from('bridge_settings')
    .upsert(patch, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) return json(500, { error: error.message + ' — run the supplied Supabase schema.sql once.' });

  return json(200, {
    ok: true,
    settings: {
      auto_enabled: !!data.auto_enabled,
      rr: clampRR(data.rr),
      stop_distance: clampStopDistance(data.stop_distance)
    }
  });
};
