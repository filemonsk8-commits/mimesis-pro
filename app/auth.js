/* MÍMESIS PRO — autenticação e sincronização protegida */
(() => {
  'use strict';
  const SUPABASE_URL = 'https://khhtzpxdruhwujshgzff.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_9PJdpTeMGORljCaQUzDeiw_Gu_Auw48';
  if (!window.supabase?.createClient) {
    const gate = document.getElementById('auth-gate');
    const offline = document.getElementById('auth-offline');
    const status = document.getElementById('auth-status');
    if (gate) gate.hidden = false;
    if (status) status.textContent = 'Biblioteca de acesso remoto indisponível. Conecte-se à internet ou continue no modo local.';
    offline?.addEventListener('click', () => { gate.hidden = true; document.body.classList.remove('auth-locked'); });
    return;
  }
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.MIMESIS_SUPABASE = client;

  const gate = document.getElementById('auth-gate');
  const email = document.getElementById('auth-email');
  const status = document.getElementById('auth-status');
  const send = document.getElementById('auth-send');
  const offline = document.getElementById('auth-offline');
  const signout = document.getElementById('auth-signout');
  const syncButton = document.getElementById('sync-now');
  const profileLabel = document.getElementById('account-label');
  let user = null;
  let syncing = false;
  let syncTimer = null;

  function message(text, error = false) {
    status.textContent = text;
    status.dataset.error = error ? 'true' : 'false';
  }
  function enterLocalMode() {
    gate.hidden = true;
    document.body.classList.remove('auth-locked');
    if (profileLabel) profileLabel.textContent = 'Somente neste dispositivo';
  }
  function bridgeSession(session) {
    if (!session?.access_token || !session?.refresh_token) return;
    window.postMessage({
      type: 'MIMESIS_SESSION_BRIDGE',
      session: {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at || 0,
        token_type: session.token_type || 'bearer'
      }
    }, location.origin);
  }
  function enterCloudMode(currentUser, session) {
    user = currentUser;
    bridgeSession(session);
    gate.hidden = true;
    document.body.classList.remove('auth-locked');
    if (profileLabel) profileLabel.textContent = currentUser.email || 'Conta conectada';
    if (signout) signout.hidden = false;
    if (syncButton) syncButton.hidden = false;
    synchronize().catch(error => message('Falha na sincronização: ' + error.message, true));
  }
  async function synchronize() {
    if (!user || syncing) return;
    syncing = true;
    if (syncButton) { syncButton.disabled = true; syncButton.textContent = 'Sincronizando…'; }
    try {
      const local = window.MIMESIS_DB();
      const collections = ['classes','students','plans','attendance','assessments','keys','planLibrary'];
      const { data: remoteRows, error: readError } = await client
        .from('sync_records')
        .select('collection,record_id,payload,updated_at')
        .eq('owner_id', user.id);
      if (readError) throw readError;

      const remote = new Map((remoteRows || []).map(row => [row.collection + ':' + row.record_id, row]));
      const merged = { ...local };
      const outgoing = [];
      for (const collection of collections) {
        const localRows = Array.isArray(local[collection]) ? local[collection] : [];
        const localMap = new Map();
        for (const item of localRows) {
          const record = { ...item };
          if (!record.id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(record.id)) {
            record.id = crypto.randomUUID();
          }
          const localStamp = Date.parse(record.updatedAt || record.createdAt || 0) || 0;
          const remoteRow = remote.get(collection + ':' + record.id);
          if (remoteRow && Date.parse(remoteRow.updated_at) > localStamp) {
            localMap.set(record.id, remoteRow.payload);
          } else {
            localMap.set(record.id, record);
            outgoing.push({
              owner_id: user.id,
              collection,
              record_id: record.id,
              payload: record,
              updated_at: new Date().toISOString()
            });
          }
        }
        for (const row of remoteRows || []) {
          if (row.collection === collection && !localMap.has(row.record_id)) {
            localMap.set(row.record_id, row.payload);
          }
        }
        merged[collection] = [...localMap.values()];
      }
      if (outgoing.length) {
        const { error: writeError } = await client.from('sync_records').upsert(outgoing, {
          onConflict: 'owner_id,collection,record_id'
        });
        if (writeError) throw writeError;
      }
      // PEI permanece somente no dispositivo nesta etapa, até a camada de privacidade ser concluída.
      syncing = true;
      window.MIMESIS_SET_DB(merged);
      message('Sincronização concluída. ' + outgoing.length + ' registro(s) enviados.');
    } finally {
      syncing = false;
      if (syncButton) { syncButton.disabled = false; syncButton.textContent = 'Sincronizar'; }
    }
  }

  send.addEventListener('click', async () => {
    const address = String(email.value || '').trim().toLowerCase();
    if (!address || !address.includes('@')) { message('Digite um e-mail válido.', true); return; }
    send.disabled = true;
    message('Enviando link seguro de acesso…');
    try {
      const { error } = await client.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: location.origin + location.pathname }
      });
      if (error) throw error;
      message('Enviamos um link de acesso para seu e-mail. Abra a mensagem neste dispositivo para conectar sua conta.');
    } catch (error) {
      message(error.message || 'Não foi possível enviar o acesso.', true);
    } finally { send.disabled = false; }
  });
  offline.addEventListener('click', enterLocalMode);
  signout?.addEventListener('click', async () => {
    const { error } = await client.auth.signOut();
    if (error) { message(error.message, true); return; }
    user = null;
    window.postMessage({ type: 'MIMESIS_SESSION_CLEAR' }, location.origin);
    if (signout) signout.hidden = true;
    if (syncButton) syncButton.hidden = true;
    if (profileLabel) profileLabel.textContent = 'Somente neste dispositivo';
    gate.hidden = false;
    document.body.classList.add('auth-locked');
    message('Sessão encerrada. Os dados locais deste aparelho foram mantidos.');
  });
  syncButton?.addEventListener('click', () => synchronize().catch(error => message(error.message, true)));
  window.addEventListener('mimesis:local-save', () => {
    if (!user || syncing) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => synchronize().catch(error => message(error.message, true)), 1200);
  });

  client.auth.onAuthStateChange((_event, session) => {
    if (session?.user) enterCloudMode(session.user, session);
    else if (!user) {
      gate.hidden = false;
      document.body.classList.add('auth-locked');
    }
  });
  client.auth.getSession().then(({ data, error }) => {
    if (error) message(error.message, true);
    if (data.session?.user) enterCloudMode(data.session.user, data.session);
    else {
      gate.hidden = false;
      document.body.classList.add('auth-locked');
    }
  });
})();
