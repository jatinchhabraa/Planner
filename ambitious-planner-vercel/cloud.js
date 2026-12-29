import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// The publishable key is safe to ship in browser code. RLS protects planner rows.
const supabase = createClient(
  'https://pduzzrbyadfnncpxmprr.supabase.co',
  'sb_publishable_pasu7VFlJbFvWb6te2WAZQ_Jsx8Cer-'
);
const store = window.WP.store;
let user = null, revision = 0, timer = 0, busy = false, dirty = false, applyingRemote = false, changedAt = 0;

const style = document.createElement('style');
style.textContent = `
#cloud-gate{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:1rem;background:#080b10;color:#eef4fb;font:16px system-ui,sans-serif}
#cloud-gate[hidden]{display:none}.cloud-card{width:min(100%,28rem);padding:1.5rem;border:1px solid #ffffff2b;border-radius:1.2rem;background:#151b24;box-shadow:0 1rem 4rem #0008}
.cloud-card h1{margin:0 0 .4rem;font-size:1.5rem}.cloud-card p{color:#b7c3d1}.cloud-card label{display:block;margin:.9rem 0 .3rem}.cloud-card input{box-sizing:border-box;width:100%;padding:.8rem;border:1px solid #ffffff3d;border-radius:.6rem;background:#0c1118;color:white;font:inherit}.cloud-actions{display:flex;gap:.65rem;margin-top:1rem}.cloud-actions button{flex:1;padding:.75rem;border:0;border-radius:.6rem;background:#dce8f4;color:#111923;font:inherit;font-weight:650}.cloud-actions button.secondary{background:#ffffff18;color:#eef4fb}.cloud-msg{min-height:1.3em;color:#ffd08a!important;font-size:.92rem}
`;
document.head.append(style);
const gate = document.createElement('div');
gate.id = 'cloud-gate';
gate.innerHTML = `<form class="cloud-card"><h1>Planner sign in</h1><p>Your planner syncs automatically with this account.</p><label for="cloud-email">Email</label><input id="cloud-email" type="email" autocomplete="username" required><label for="cloud-password">Password</label><input id="cloud-password" type="password" autocomplete="current-password" required minlength="8"><p class="cloud-msg" aria-live="polite"></p><div class="cloud-actions"><button type="submit">Sign in</button><button class="secondary" type="button">Create account</button></div></form>`;
document.body.append(gate);
const form = gate.querySelector('form'), msg = gate.querySelector('.cloud-msg');
function say(text) { msg.textContent = text || ''; }
function errorText(e) { return e && e.message ? e.message : 'Could not connect. Check your internet and try again.'; }
function replaceState(data) {
  applyingRemote = true;
  try { store.importText(JSON.stringify({ app: 'ambitious-planner', v: 1, data })); }
  finally { applyingRemote = false; }
}
function snapshot() { return JSON.parse(store.exportText()).data; }

async function fetchRow() {
  const { data, error } = await supabase.from('planner_state').select('data,revision').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data;
}
async function saveNow() {
  if (!user || busy || !dirty) return;
  busy = true;
  const saveMark = changedAt;
  const payload = snapshot();
  try {
    if (!revision) {
      const { data, error } = await supabase.from('planner_state').insert({ user_id: user.id, data: payload }).select('revision').single();
      if (error) throw error;
      revision = data.revision;
    } else {
      const { data, error } = await supabase.from('planner_state').update({ data: payload, revision: revision + 1, updated_at: new Date().toISOString() }).eq('user_id', user.id).eq('revision', revision).select('revision').maybeSingle();
      if (error) throw error;
      if (!data) {
        const latest = await fetchRow();
        if (latest) {
          const keepLocal = confirm('This planner changed on another device. Press OK to keep this device’s changes, or Cancel to load the newer cloud copy.');
          if (keepLocal) { revision = latest.revision; dirty = true; changedAt++; setTimeout(saveNow, 100); }
          else { revision = latest.revision; dirty = false; replaceState(latest.data); }
        }
      } else revision = data.revision;
    }
    if (changedAt === saveMark) dirty = false;
  } catch (e) {
    say('Sync issue: ' + errorText(e) + ' Your changes remain on this device and will retry.');
    setTimeout(() => { if (dirty) saveNow(); }, 5000);
  } finally { busy = false; if (dirty && changedAt !== saveMark) setTimeout(saveNow, 100); }
}
function scheduleSave() {
  if (!user || applyingRemote) return;
  dirty = true;
  changedAt++;
  clearTimeout(timer);
  timer = setTimeout(saveNow, 700);
}

async function enter(sessionUser) {
  user = sessionUser;
  say('Loading your planner…');
  const row = await fetchRow();
  if (row) { revision = row.revision; replaceState(row.data); }
  else {
    revision = 0;
    // First sign-in imports existing localStorage data automatically.
    dirty = true;
    await saveNow();
  }
  gate.hidden = true;
  window.WP.store.on((why) => { if (why === 'change') scheduleSave(); });
  window.WP.app.start();
  supabase.channel('planner:' + user.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'planner_state', filter: 'user_id=eq.' + user.id }, async (event) => {
    if (dirty || busy || event.new.revision <= revision) return;
    revision = event.new.revision;
    replaceState(event.new.data);
  }).subscribe();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && dirty) saveNow(); });
  window.addEventListener('online', () => { if (dirty) saveNow(); });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type=submit]'); button.disabled = true; say('Signing in…');
  const { data, error } = await supabase.auth.signInWithPassword({ email: form.elements[0].value.trim(), password: form.elements[1].value });
  button.disabled = false;
  if (error) { say(error.message); return; }
  try { await enter(data.user); } catch (e) { say('Could not load planner: ' + errorText(e)); }
});
form.querySelector('.secondary').addEventListener('click', async () => {
  const email = form.elements[0].value.trim(), password = form.elements[1].value;
  if (!email || password.length < 8) { say('Enter your email and a password of at least 8 characters.'); return; }
  say('Creating account…');
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) { say(error.message); return; }
  if (data.session) { try { await enter(data.user); } catch (e) { say('Could not load planner: ' + errorText(e)); } }
  else say('Check your email to confirm the account, then sign in.');
});

try {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data.session) await enter(data.session.user);
} catch (e) { say('Could not connect to Supabase: ' + errorText(e)); }
