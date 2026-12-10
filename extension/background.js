'use strict';

const KEY = 'mimesis_siap_context_v1';

function score(context) {
  const detected = context?.detected || {};
  return (context?.students?.length || 0) * 100 +
    (detected?.tableCount || 0) * 5 +
    (context?.className ? 3 : 0) +
    (context?.subject ? 2 : 0) +
    (context?.school ? 1 : 0);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'MIMESIS_SIAP_CONTEXT') {
    chrome.storage.local.get(KEY).then(data => {
      const previous = data[KEY];
      const incoming = {
        ...message.payload,
        frameUrl: sender.url || '',
        frameId: sender.frameId ?? 0,
        isTopFrame: sender.frameId === 0,
        tabUrl: sender.tab?.url || '',
        tabTitle: sender.tab?.title || '',
        capturedAt: new Date().toISOString()
      };
      const chosen = !previous || previous.tabUrl !== incoming.tabUrl ||
        score(incoming) >= score(previous) ? incoming : previous;
      return chrome.storage.local.set({ [KEY]: chosen }).then(() => sendResponse({ ok: true }));
    });
    return true;
  }
  if (message?.type === 'MIMESIS_CLEAR_CONTEXT') {
    chrome.storage.local.remove(KEY).then(() => sendResponse({ ok: true, cleared: true }));
    return true;
  }
  if (message?.type === 'MIMESIS_GET_CONTEXT') {
    chrome.storage.local.get(KEY).then(data => sendResponse({ ok: true, context: data[KEY] || null }));
    return true;
  }
});