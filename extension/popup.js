'use strict';
const versionNode=document.getElementById('version');
if(versionNode)versionNode.textContent='versão '+chrome.runtime.getManifest().version;
const status=document.getElementById('status');
const details=document.getElementById('details');
const sendButton=document.getElementById('send');
const escapeHtml=value=>String(value??'').replace(/[&<>\\"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','\\"':'&quot;',"'":'&#39;'}[ch]));
const fields=[['Escola','school'],['Turma','className'],['Série/ano','grade'],['Turno','shift'],['Disciplina','subject'],['Bimestre','term'],['Avaliação','evaluation']];
let currentContext=null;
function show(context){
 currentContext=context;
 if(!context){status.textContent='Aguardando nova leitura do SIAP. Atualize a página e abra novamente o assistente.';details.innerHTML='';sendButton.hidden=true;return;}
 status.textContent=context.detected?.hasSiapText?(context.detected.hasStudentTable?'Página reconhecida · lista de estudantes encontrada':'Página do SIAP reconhecida · lista não identificada'):'A página foi lida, mas não foi possível confirmar que é do SIAP.';
 details.innerHTML=fields.map(([label,key])=>'<div class="item"><b>'+label+'</b>'+(context[key]?escapeHtml(context[key]):'<span class="muted">Não identificado automaticamente</span>')+'</div>').join('')+
 '<div class="item"><b>Estudantes detectados</b>'+Number(context.students?.length||0)+'</div>'+
 '<div class="item"><b>Campos de nota detectados</b>'+Number(context.detected?.noteFieldCount||0)+'</div>'+
 '<div class="item"><b>Mapeamento da tela</b>'+(context.detected?.siapPageMap?'NotasModeloEdicao.aspx':'Leitura genérica')+'</div>'+
 '<div class="item"><b>Origem da leitura</b>'+escapeHtml(context.detected?.studentSource||context.page||'—')+'</div>'+
 '<div class="item"><b>Captura</b>'+(context.capturedAt?new Date(context.capturedAt).toLocaleString('pt-BR'):'—')+'</div>';
 sendButton.hidden=!context.detected?.hasSiapText;
}
function load(){chrome.runtime.sendMessage({type:'MIMESIS_GET_CONTEXT'},response=>{if(chrome.runtime.lastError){status.textContent='Não foi possível consultar a extensão.';return;}show(response?.context||null);});}
sendButton.addEventListener('click',()=>{
 if(!currentContext)return;
 const count=currentContext.students?.length||0;
 const where=[currentContext.school,currentContext.className].filter(Boolean).join(' · ')||'página atual do SIAP';
 const ok=confirm('Enviar esta leitura para sua conta MÍMESIS PRO?\n\n'+where+'\n'+count+' estudante(s) serão enviados para conferência.\n\nNenhuma nota será alterada no SIAP.');
 if(!ok)return;
 sendButton.disabled=true;sendButton.textContent='Enviando…';status.textContent='Enviando captura autorizada para sua conta…';
 chrome.runtime.sendMessage({type:'MIMESIS_SEND_CAPTURE'},response=>{
  sendButton.disabled=false;sendButton.textContent='Enviar captura para minha conta';
  if(chrome.runtime.lastError){status.textContent='Falha na comunicação com a extensão.';return;}
  if(!response?.ok){status.textContent=response?.error||'Não foi possível enviar.';return;}
  status.textContent='Captura enviada. Abra o MÍMESIS PRO e entre em Integração SIAP para conferir e importar a turma.';
 });
});
document.getElementById('refresh').addEventListener('click',async()=>{
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 if(!tab?.id||!tab.url?.startsWith('https://siap.educacao.go.gov.br/')){status.textContent='Abra o SIAP nesta aba para atualizar a leitura.';return;}
 status.textContent='Limpando captura anterior e preparando nova leitura…';
 chrome.runtime.sendMessage({type:'MIMESIS_CLEAR_CONTEXT'},()=>{
  if(chrome.runtime.lastError){status.textContent='Não foi possível limpar a captura anterior. Atualize a extensão em chrome://extensions.';return;}
  chrome.tabs.reload(tab.id);status.textContent='Captura anterior removida. Aguarde o SIAP carregar e abra novamente o assistente.';
 });
});
load();
