// ==========================================
// Supabase Edge Function: csea-evidence  (T-042, SI 2026/268 reg. 8)
//
// Owner-only upkeep of preserved evidence. The caller must be signed in with profiles.role = 'admin'
// (moderators are refused). It never returns content, paths, links or personal data: counts only.
// To look at or hand over a file, the owner uses the Supabase dashboard, following the CSAM procedure.
//
// POST { action: 'retry', caseId }   re-run anything not safely stored for a case
// POST { action: 'run-expiry' }      delete what is past its retention date. DISABLED: needs the
//                                    CSEA_EXPIRY_ENABLED=true secret AND csea_settings.expiry_enabled.
//                                    Nothing schedules it.
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (automatic), R2_* / CF_* as for moderate.
// ==========================================
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { isUuid } from '../_shared/moderationQueue.js';
import { retryCase, runExpiry } from '../_shared/evidence.js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const admin = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false, autoRefreshToken: false }
});

const ORIGINS = ['https://thememes.net', 'https://www.thememes.net'];

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}

function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, 405, { ok: false, error: 'bad_request' });

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = jwt ? await admin.auth.getUser(jwt) : { data: { user: null } };
  const user = auth?.user;
  if (!user) return json(req, 401, { ok: false, error: 'sign_in_required' });
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role !== 'admin') return json(req, 403, { ok: false, error: 'forbidden' });

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { ok: false, error: 'bad_request' });
  }

  try {
    if (body?.action === 'retry') {
      if (!isUuid(body.caseId)) return json(req, 400, { ok: false, error: 'bad_request' });
      const res = await retryCase({ admin, caseId: body.caseId.toLowerCase(), supabaseUrl: SUPABASE_URL });
      return json(req, res.ok ? 200 : res.error === 'not_found' ? 404 : res.error === 'case_closed' ? 409 : 500, res);
    }
    if (body?.action === 'run-expiry') {
      const res = await runExpiry({ admin });
      return json(req, res.ok ? 200 : 500, res);
    }
  } catch {
    console.error(JSON.stringify({ event: 'csea_evidence_failed' }));
    return json(req, 500, { ok: false, error: 'server_error' });
  }
  return json(req, 400, { ok: false, error: 'bad_request' });
});
