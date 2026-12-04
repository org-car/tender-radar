// Tender Radar website: sign-in with Google or an emailed link, and calls to Tender Radar's server.
// The key below is the server's PUBLIC key (the same one inside the app); what each person may read or change is
// enforced by the server's access rules. © 2026 Orges Cara. Tender Radar is the intellectual property of Orges Cara.
const TR = (() => {
  const URL_ = 'https://vbidntaxovkuwbnqpdge.supabase.co', KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZiaWRudGF4b3ZrdXdibnFwZGdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NjgxODQsImV4cCI6MjExMTU0NDE4NH0.pzX9jjtkHchydeJWODI9mZQs2Ra7LrI-Wt6JzXfYoU8', K = 'tr_web_session';
  let S = null;
  try { S = JSON.parse(sessionStorage.getItem(K) || 'null'); } catch (e) {}
  const save = s => { S = s; if (s) sessionStorage.setItem(K, JSON.stringify(s)); else sessionStorage.removeItem(K); };
  const here = () => location.origin + location.pathname;
  // coming back from Google or from the emailed link: the session is in the address (#access_token=…)
  const h = new URLSearchParams(location.hash.slice(1));
  let backError = h.get('error_description') || '';
  if (h.get('access_token')) save({ at: h.get('access_token'), rt: h.get('refresh_token'), exp: Date.now() / 1000 + (+h.get('expires_in') || 3600) });
  if (location.hash) history.replaceState(null, '', here());
  async function call(path, opt = {}) {
    if (S && S.exp - 60 < Date.now() / 1000 && S.rt) await refresh();
    const r = await fetch(URL_ + path, Object.assign({}, opt, { headers: Object.assign({ apikey: KEY, 'Content-Type': 'application/json',
      Authorization: 'Bearer ' + (S ? S.at : KEY) }, opt.headers || {}) }));
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw new Error((j && (j.message || j.msg || j.error_description || j.error)) || ('Error ' + r.status));
    return j;
  }
  async function refresh() {
    try { const j = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: S.rt }) }).then(r => r.json());
      if (j.access_token) save({ at: j.access_token, rt: j.refresh_token, exp: Date.now() / 1000 + (j.expires_in || 3600) }); else save(null); } catch (e) { save(null); }
  }
  return {
    backError,
    signedIn: () => !!S,
    google() { location.href = URL_ + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(here()); },
    emailLink: email => call('/auth/v1/otp?redirect_to=' + encodeURIComponent(here()), { method: 'POST', body: JSON.stringify({ email, create_user: true }) }),
    user: () => call('/auth/v1/user'),
    rpc: (fn, args) => call('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(args || {}) }),
    get: (table, query) => call('/rest/v1/' + table + '?' + query),
    signOut() { save(null); location.reload(); },
  };
})();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
