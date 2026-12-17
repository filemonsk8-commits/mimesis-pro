'use strict';

/* Lê a sessão diretamente do armazenamento do PWA, no mundo isolado da extensão.
   O token não é enviado por postMessage nem fica persistido na extensão. */
(() => {
  const STORAGE_KEY = 'sb-khhtzpxdruhwujshgzff-auth-token';
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== 'MIMESIS_READ_PWA_SESSION') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) { sendResponse({session:null}); return; }
      const stored = JSON.parse(raw);
      const session = stored?.currentSession || stored;
      if (!session?.access_token) { sendResponse({session:null}); return; }
      sendResponse({
        session:{
          access_token:session.access_token,
          refresh_token:session.refresh_token || '',
          expires_at:Number(session.expires_at || 0)
        }
      });
    } catch {
      sendResponse({session:null});
    }
  });
})();