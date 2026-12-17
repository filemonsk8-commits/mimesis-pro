'use strict';

/* Ponte restrita: recebe a sessão somente da origem oficial do PWA. */
(() => {
  const allowedOrigin = 'https://filemonsk8-commits.github.io';
  window.addEventListener('message', event => {
    if (event.source !== window || event.origin !== allowedOrigin) return;
    const data = event.data;
    if (!data || !['MIMESIS_SESSION_BRIDGE','MIMESIS_SESSION_CLEAR'].includes(data.type)) return;
    if (data.type === 'MIMESIS_SESSION_BRIDGE') {
      const s = data.session || {};
      if (typeof s.access_token !== 'string' || typeof s.refresh_token !== 'string') return;
      chrome.runtime.sendMessage({
        type:'MIMESIS_STORE_SESSION',
        session:{
          access_token:s.access_token,
          refresh_token:s.refresh_token,
          expires_at:Number(s.expires_at || 0),
          token_type:'bearer'
        }
      });
    } else {
      chrome.runtime.sendMessage({type:'MIMESIS_CLEAR_SESSION'});
    }
  });
})();