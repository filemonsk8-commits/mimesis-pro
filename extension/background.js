'use strict';

const KEY = 'mimesis_siap_context_v1';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'MIMESIS_SIAP_CONTEXT') {
    const context = {
      ...message.payload,
      tabUrl: sender.tab?.url || '',
      tabTitle: sender.tab?.title || '',
      capturedAt: new Date().toISOString()
    };
    chrome.storage.local.set({ [KEY]: context }).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message?.type === 'MIMESIS_GET_CONTEXT') {
    chrome.storage.local.get(KEY).then(data => sendResponse({ ok: true, context: data[KEY] || null }));
    return true;
  }
});