'use strict';

const CONTEXT_KEY = 'mimesis_siap_context_v1';
const SUPABASE_URL = 'https://khhtzpxdruhwujshgzff.supabase.co';
const SUPABASE_KEY = 'sb_publishable_9PJdpTeMGORljCaQUzDeiw_Gu_Auw48';
const PWA_ORIGIN = 'https://filemonsk8-commits.github.io';

function score(context) {
  const d = context?.detected || {};
  return (context?.students?.length || 0) * 100 +
    (d.tableCount || 0) * 5 + (context?.className ? 3 : 0) +
    (context?.subject ? 2 : 0) + (context?.school ? 1 : 0);
}
const clean = (v, max=250) => String(v ?? '').replace(/\s+/g,' ').trim().slice(0,max);

function safeContext(source) {
  const c = source || {};
  const students = Array.isArray(c.students) ? c.students.slice(0,500).map((s,i)=>({
    number:clean(s.number,40),
    name:clean(s.name,180),
    position:Number.isFinite(Number(s.position)) ? Number(s.position) : i,
    situationCode:clean(s.situationCode,40),
    blocked:clean(s.blocked,20),
    situation:clean(s.situation,100)
  })).filter(s=>s.name) : [];
  return {
    page: clean(c.page,180),
    school:clean(c.school,180),
    className:clean(c.className,120),
    grade:clean(c.grade,100),
    shift:clean(c.shift,80),
    subject:clean(c.subject,150),
    term:clean(c.term,80),
    evaluation:clean(c.evaluation,150),
    students,
    detected:{
      hasSiapText:!!c.detected?.hasSiapText,
      hasStudentTable:!!c.detected?.hasStudentTable,
      siapPageMap:!!c.detected?.siapPageMap,
      studentCount:students.length,
      candidateRows:Number(c.detected?.candidateRows || 0),
      noteFieldCount:Number(c.detected?.noteFieldCount || 0)
    }
  };
}

async function sendCapture() {
  const stored = await chrome.storage.local.get(CONTEXT_KEY);
  const raw = stored[CONTEXT_KEY];
  if (!raw) throw new Error('Nenhuma leitura do SIAP encontrada. Abra a página do SIAP e atualize a leitura.');
  const context = safeContext(raw);
  if (!context.detected.hasSiapText) throw new Error('A leitura atual não foi confirmada como página do SIAP.');
  const tabs = await chrome.tabs.query({url:PWA_ORIGIN + '/mimesis-pro/*'});
  if (!tabs.length) throw new Error('Abra o MÍMESIS PRO e entre na sua conta no mesmo Chrome antes de enviar a captura.');
  let session = null;
  for (const tab of tabs) {
    if (!tab.id) continue;
    try {
      const reply = await chrome.tabs.sendMessage(tab.id,{type:'MIMESIS_READ_PWA_SESSION'});
      if (reply?.session?.access_token) { session = reply.session; break; }
    } catch {}
  }
  if (!session) throw new Error('Não encontrei uma sessão ativa do MÍMESIS PRO. Recarregue o aplicativo, entre na conta e tente novamente.');
  const jwtPayload = session.access_token.split('.')[1];
  let expiresAt = 0;
  try { expiresAt = JSON.parse(atob(jwtPayload.replace(/-/g,'+').replace(/_/g,'/'))).exp || 0; } catch {}
  if (expiresAt && expiresAt < Math.floor(Date.now()/1000)+30) {
    throw new Error('A sessão está vencida. Atualize o MÍMESIS PRO, aguarde o login renovar e tente novamente.');
  }
  const summary = {
    origin:'mimesis-chrome-extension',
    capturedAt:raw.capturedAt || new Date().toISOString(),
    context
  };
  const response = await fetch(SUPABASE_URL + '/rest/v1/siap_sync_logs', {
    method:'POST',
    headers:{
      'apikey':SUPABASE_KEY,
      'Authorization':'Bearer '+session.access_token,
      'Content-Type':'application/json',
      'Prefer':'return=minimal'
    },
    body:JSON.stringify({
      page_path:context.page,
      status:'captured',
      summary
    })
  });
  if (!response.ok) {
    const detail = await response.text().catch(()=> '');
    if (response.status === 401 || response.status === 403) throw new Error('Acesso recusado. Abra o MÍMESIS PRO, confira seu login e tente novamente.');
    throw new Error('Falha ao enviar a captura ('+response.status+'). '+detail.slice(0,180));
  }
  return {ok:true,studentCount:context.students.length,school:context.school,className:context.className};
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'MIMESIS_SIAP_CONTEXT') {
    chrome.storage.local.get(CONTEXT_KEY).then(data => {
      const previous = data[CONTEXT_KEY];
      const incoming = {
        ...message.payload,
        frameUrl:sender.url || '',
        frameId:sender.frameId ?? 0,
        isTopFrame:sender.frameId === 0,
        tabUrl:sender.tab?.url || '',
        tabTitle:sender.tab?.title || '',
        capturedAt:new Date().toISOString()
      };
      const chosen = !previous || previous.tabUrl !== incoming.tabUrl || score(incoming) >= score(previous) ? incoming : previous;
      return chrome.storage.local.set({[CONTEXT_KEY]:chosen}).then(()=>sendResponse({ok:true}));
    });
    return true;
  }
  if (message?.type === 'MIMESIS_SEND_CAPTURE') {
    if (!sender.url || !sender.url.startsWith('chrome-extension://'+chrome.runtime.id+'/')) {
      sendResponse({ok:false,error:'Ação não autorizada.'}); return;
    }
    sendCapture().then(sendResponse).catch(error=>sendResponse({ok:false,error:error.message||'Falha no envio.'}));
    return true;
  }
  if (message?.type === 'MIMESIS_CLEAR_CONTEXT') {
    chrome.storage.local.remove(CONTEXT_KEY).then(()=>sendResponse({ok:true,cleared:true}));
    return true;
  }
  if (message?.type === 'MIMESIS_GET_CONTEXT') {
    chrome.storage.local.get(CONTEXT_KEY).then(data=>sendResponse({ok:true,context:data[CONTEXT_KEY]||null}));
    return true;
  }
  if (message?.type === 'MIMESIS_GET_LINK_STATUS') {
    chrome.storage.local.get(SESSION_KEY).then(data=>sendResponse({connected:!!data[SESSION_KEY]?.refresh_token}));
    return true;
  }
});