'use strict';
const versionNode = document.getElementById('version');
if (versionNode) versionNode.textContent = 'versão ' + chrome.runtime.getManifest().version;
const status = document.getElementById('status');
const details = document.getElementById('details');
const escapeHtml = value => String(value ?? '').replace(/[&<>\"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]));
const fields = [
  ['Escola','school'],['Turma','className'],['Série/ano','grade'],
  ['Turno','shift'],['Disciplina','subject'],['Bimestre','term'],
  ['Avaliação','evaluation']
];
function show(context) {
  if (!context) {
    status.textContent = 'Aguardando nova leitura do SIAP. Atualize a página e abra novamente o assistente.';
    details.innerHTML = '';
    return;
  }
  status.textContent = context.detected?.hasSiapText
    ? (context.detected.hasStudentTable ? 'Página reconhecida · lista de estudantes encontrada' : 'Página do SIAP reconhecida · lista não identificada')
    : 'A página foi lida, mas ainda não foi possível confirmar que é do SIAP.';
  details.innerHTML = fields.map(([label,key]) =>
    '<div class="item"><b>'+label+'</b>'+(context[key] || '<span class="muted">Não identificado automaticamente</span>')+'</div>'
  ).join('') +
  '<div class="item"><b>Estudantes detectados</b>'+(context.students?.length || 0)+'</div>' +
  '<div class="item"><b>Tabelas visíveis</b>'+(context.detected?.tableCount ?? '—')+'</div>' +
  '<div class="item"><b>Linhas da lista candidata</b>'+(context.detected?.candidateRows ?? '—')+'</div>' +
  '<div class="item"><b>Mapeamento específico da tela</b>'+(context.detected?.siapPageMap ? 'NotasModeloEdicao.aspx' : 'Não aplicado')+'</div>' +
  '<div class="item"><b>Ano letivo / semestre</b>'+[context.detected?.academicYear,context.detected?.semester].filter(Boolean).join(' / ')+'</div>' +
  '<div class="item"><b>Composição</b>'+(context.detected?.composition || 'Não identificada')+'</div>' +
  '<div class="item"><b>Origem da lista</b>'+(context.detected?.studentSource || 'Ainda não identificada')+'</div>' +
  '<div class="item"><b>Campos de nota identificados</b>'+(context.detected?.noteFieldCount ?? '—')+'</div>' +
  '<div class="item"><b>Grupos de notas</b><pre style="white-space:pre-wrap;font-size:10px;margin:5px 0">'+escapeHtml(JSON.stringify(context.detected?.noteGroups || [], null, 1))+'</pre></div>' +
  '<div class="item"><b>Tipo de lista</b>'+(context.detected?.candidateTable || 'Não localizado')+'</div>' +
  '<div class="item"><b>Quadro de origem</b>'+(context.isTopFrame ? 'Página principal' : 'Quadro interno')+'</div>' +
  '<div class="item"><b>Endereço do quadro</b>'+(context.frameUrl || context.tabUrl || '—')+'</div>' +
  '<div class="item"><b>Quadros internos detectados</b>'+(context.detected?.iframeCount ?? context.detected?.frameCount ?? '—')+'</div>' +
  '<div class="item"><b>Origens dos quadros</b>'+(context.detected?.iframeSources?.join(', ') || 'Nenhuma identificada')+'</div>' +
  '<div class="item"><b>Texto visível na página (caracteres)</b>'+(context.detected?.bodyTextLength ?? '—')+'</div>' +
  '<div class="item"><b>Elementos estruturais</b><pre style="white-space:pre-wrap;font-size:10px;margin:5px 0">'+escapeHtml(JSON.stringify(context.detected?.domCounts || {}, null, 1))+'</pre></div>' +
  '<div class="item"><b>Contêineres candidatos (sem dados dos alunos)</b><pre style="white-space:pre-wrap;font-size:10px;margin:5px 0">'+escapeHtml(JSON.stringify(context.detected?.structuralCandidates || [], null, 1))+'</pre></div>' +
  '<div class="item"><b>Captura</b>'+(context.capturedAt ? new Date(context.capturedAt).toLocaleString('pt-BR') : '—')+'</div>';
}
function load() {
  chrome.runtime.sendMessage({type:'MIMESIS_GET_CONTEXT'}, response => {
    if (chrome.runtime.lastError) { status.textContent = 'Não foi possível consultar a extensão.'; return; }
    show(response?.context || null);
  });
}
document.getElementById('refresh').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  if (!tab?.id || !tab.url?.startsWith('https://siap.educacao.go.gov.br/')) {
    status.textContent = 'Abra o SIAP nesta aba para atualizar a leitura.';
    return;
  }
  status.textContent = 'Limpando captura anterior e preparando nova leitura…';
  chrome.runtime.sendMessage({type:'MIMESIS_CLEAR_CONTEXT'}, () => {
    if (chrome.runtime.lastError) {
      status.textContent = 'Não foi possível limpar a captura anterior. Atualize a extensão em chrome://extensions.';
      return;
    }
    chrome.tabs.reload(tab.id);
    status.textContent = 'Captura anterior removida. Aguarde o SIAP carregar e abra novamente o assistente.';
  });
});
load();