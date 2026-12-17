'use strict';
const KEY='mimesis_pro_v1',blank={classes:[],students:[],plans:[],attendance:[],peis:[],assessments:[],keys:[],planLibrary:[]};
let db;try{db={...blank,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{db={...blank}}
db.planLibrary ||= [];
let selectedPlanBatch=null, editingPlanId=null;
const save=()=>{const prior=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}})();const now=new Date().toISOString();for(const key of ['classes','students','plans','attendance','peis','assessments','keys','planLibrary']){const before=new Map((prior[key]||[]).map(x=>[x.id,JSON.stringify(x)]));for(const item of (db[key]||[])){if(!item.updatedAt||before.get(item.id)!==JSON.stringify(item))item.updatedAt=now;}}localStorage.setItem(KEY,JSON.stringify(db));window.dispatchEvent(new CustomEvent('mimesis:local-save'));}, $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.MIMESIS_DB=()=>db;window.MIMESIS_SET_DB=next=>{db={...blank,...next};save();};
const names={inicio:'Visão geral',planejamento:'Planejamento',turmas:'Turmas e alunos',frequencia:'Frequência',pei:'PEI',avaliacoes:'Avaliações',gabarito:'Gabarito e provas',integracao:'Integração SIAP'},classOpts=()=>db.classes.map(c=>({value:c.id,label:c.name}));
function field(l,n,t='text',x=''){return `<div class="field"><label>${l}</label><input name="${n}" type="${t}" ${x}></div>`}
function sel(l,n,opts){return `<div class="field"><label>${l}</label><select name="${n}">${opts.map(o=>typeof o==='string'?`<option>${esc(o)}</option>`:`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></div>`}
function card(t,b){return `<section class="card"><h2>${t}</h2>${b}</section>`}
function table(h,rows){return rows.length?`<div class="table-wrap"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:'<div class="empty">Nenhum registro cadastrado ainda.</div>'}
function show(v){document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));$('#page-title').textContent=names[v];render(v)}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
function render(v){let r=$('#view');
if(v==='inicio'){r.innerHTML=`<div class="grid">${[['Turmas',db.classes],['Estudantes',db.students],['Planejamentos',db.plans],['Avaliações',db.assessments],['Gabaritos',db.keys],['Registros PEI',db.peis]].map(([n,a])=>`<div class="card"><div class="metric-label">${n}</div><div class="metric">${a.length}</div></div>`).join('')}</div>${card('MÍMESIS PRO · ambiente pedagógico','<p class="muted">Organização de planejamento, turmas, frequência, inclusão e avaliações.</p><div class="notice">Dados salvos somente neste navegador. Não use dados pessoais reais ou sensíveis nesta versão. Integração SIAP e leitor óptico ainda não estão ativos.</div>')}`;return}
if(v==='turmas'){r.innerHTML=card('Cadastrar turma',`<form id="cf">${field('Nome da turma','name')}${field('Ano letivo','year','number','value="2026"')}<div class="actions"><button class="btn primary">Salvar turma</button></div></form>`)+card('Importar estudantes por CSV',`<p class="hint">Formato: número,nome (uma pessoa por linha).</p><form id="csv">${sel('Turma','classId',classOpts())}<div class="field full"><label>Arquivo CSV</label><input type="file" name="file" accept=".csv,text/csv" required></div><div class="actions"><button class="btn primary">Importar lista</button></div></form>`)+card('Estudantes',table(['Nº','Nome','Turma'],db.students.map(s=>`<tr><td>${esc(s.number)}</td><td>${esc(s.name)}</td><td>${esc(db.classes.find(c=>c.id===s.classId)?.name||'—')}</td></tr>`)));$('#cf').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);db.classes.push({id:crypto.randomUUID(),name:f.get('name').trim(),year:f.get('year')});save();render(v)};$('#csv').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),id=f.get('classId'),txt=await f.get('file').text();txt.split(/\r?\n/).filter(Boolean).forEach(line=>{let [number,...p]=line.split(','),name=p.join(',').trim();if(name)db.students.push({id:crypto.randomUUID(),classId:id,number:number.trim(),name})});save();render(v)};return}

if(v==='planejamento'){
const existing=editingPlanId?db.plans.find(p=>p.id===editingPlanId):null;
const val=(k,d='')=>existing?.[k]??d;
const inp=(label,name,type,value)=>'<div class="field"><label>'+label+'</label><input name="'+name+'" type="'+type+'" value="'+esc(value||'')+'"></div>';
const area=(label,name,value)=>'<div class="field full"><label>'+label+'</label><textarea name="'+name+'">'+esc(value||'')+'</textarea></div>';
const batchRows=db.planLibrary.slice().sort((a,b)=>String(b.updatedAt||b.createdAt).localeCompare(String(a.updatedAt||a.createdAt))).map(b=>'<tr><td>'+esc(b.subject)+'</td><td>'+esc(b.serieAno||'—')+'</td><td>'+esc(db.classes.find(c=>c.id===b.classId)?.name||b.className||'—')+'</td><td>'+esc(b.term)+'</td><td>'+(b.planIds||[]).length+'</td><td><button class="btn small" data-batch="'+esc(b.id)+'">Abrir lote</button></td></tr>');
const activeBatch=db.planLibrary.find(b=>b.id===selectedPlanBatch);
const filteredPlans=db.plans.filter(p=>!selectedPlanBatch||(activeBatch?.planIds||[]).includes(p.id));
const planRows=filteredPlans.slice().sort((a,b)=>Number(a.lessonNumber||0)-Number(b.lessonNumber||0)).map(p=>'<tr><td>'+esc(p.lessonNumber||'—')+'</td><td>'+esc(p.title||p.content||'Sem título')+'</td><td>'+esc(p.subject||'—')+'</td><td>'+esc(p.term||'—')+'</td><td><div class="inline-actions"><button class="btn small" data-edit="'+esc(p.id)+'">Editar</button><button class="btn small danger" data-delete="'+esc(p.id)+'">Excluir</button></div></td></tr>');
r.innerHTML=card(existing?'Editar planejamento':'Editor de planejamentos','<p class="hint">Registre uma aula completa, organize por turma e bimestre e mantenha os lotes salvos neste dispositivo. A edição não envia conteúdo ao SIAP.</p><form id="pf">'+sel('Turma','classId',classOpts())+sel('Bimestre','term',['1º Bimestre','2º Bimestre','3º Bimestre','4º Bimestre'])+inp('Componente curricular','subject','text',val('subject'))+inp('Série / ano','serieAno','text',val('serieAno'))+inp('Data da aula','date','date',val('date'))+inp('Número da aula','lessonNumber','number',val('lessonNumber','1'))+inp('Título da aula','title','text',val('title'))+area('Conteúdos / objetos de conhecimento','contents',val('contents',val('content')))+area('Habilidades / códigos BNCC','skills',val('skills'))+area('Conteúdo personalizado','customContent',val('customContent'))+area('Metodologia','methodology',val('methodology'))+area('Avaliação','assessment',val('assessment'))+'<div class="field full"><label>Observações do professor</label><textarea name="notes">'+val('notes')+'</textarea></div><div class="actions"><button class="btn primary">'+(existing?'Atualizar planejamento':'Salvar na biblioteca')+'</button>'+(existing?'<button type="button" class="btn" id="cancel-edit">Cancelar edição</button>':'')+'</div></form>')+
card('Recursos condicionais · Revisa e LEIA','<div class="notice"><strong>Planejamento normal sempre disponível.</strong><br>Revisa será habilitado somente quando existir catálogo compatível com série, componente e bimestre. LEIA depende de turma do 1º ao 5º ano e componente autorizado. Os catálogos ainda não foram integrados ao MÍMESIS PRO; por isso, estes recursos permanecem informativos e não simulam disponibilidade.</div>')+
card('Biblioteca de lotes',table(['Componente','Série','Turma','Bimestre','Aulas','Ação'],batchRows))+
card(selectedPlanBatch?'Aulas do lote selecionado':'Todos os planejamentos',(selectedPlanBatch?'<button class="btn small" id="show-all-plans">Mostrar todos</button>':'')+table(['Aula','Título','Componente','Bimestre','Ações'],planRows));
const form=$('#pf');
if(existing){if(form.elements.classId)form.elements.classId.value=existing.classId||'';if(form.elements.term)form.elements.term.value=existing.term||'1º Bimestre';}
form.onsubmit=e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(form));data.lessonNumber=Number(data.lessonNumber||1);
 const record={...(existing||{}),...data,id:existing?.id||crypto.randomUUID(),updatedAt:new Date().toISOString()};
 if(existing){const i=db.plans.findIndex(p=>p.id===existing.id);if(i>=0)db.plans[i]=record;}else{record.createdAt=record.updatedAt;db.plans.push(record);}
 let batch=db.planLibrary.find(b=>b.classId===record.classId&&b.term===record.term&&String(b.subject).toLowerCase()===String(record.subject).toLowerCase()&&String(b.serieAno||'')===String(record.serieAno||''));
 if(!batch){batch={id:crypto.randomUUID(),classId:record.classId,className:db.classes.find(c=>c.id===record.classId)?.name||'',term:record.term,subject:record.subject,serieAno:record.serieAno||'',createdAt:record.createdAt,planIds:[],generationOptions:{customContentEnabled:true,replicateToOtherClass:false,revisaEnabled:false,leiaEnabled:false}};db.planLibrary.push(batch);}
 batch.subject=record.subject;batch.serieAno=record.serieAno||'';batch.updatedAt=record.updatedAt;batch.planIds ||= [];if(!batch.planIds.includes(record.id))batch.planIds.push(record.id);
 selectedPlanBatch=batch.id;editingPlanId=null;save();render(v);
};
$('#cancel-edit')?.addEventListener('click',()=>{editingPlanId=null;render(v)});
$('#show-all-plans')?.addEventListener('click',()=>{selectedPlanBatch=null;render(v)});
r.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>{editingPlanId=b.dataset.edit;render(v)}));
r.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.delete;db.plans=db.plans.filter(p=>p.id!==id);db.planLibrary.forEach(x=>x.planIds=(x.planIds||[]).filter(pid=>pid!==id));save();render(v)}));
r.querySelectorAll('[data-batch]').forEach(b=>b.addEventListener('click',()=>{selectedPlanBatch=b.dataset.batch;editingPlanId=null;render(v)}));
return}
if(v==='frequencia'){r.innerHTML=card('Registro de frequência',`<form id="af">${sel('Turma','classId',classOpts())}${field('Data','date','date','required')}<div class="field full"><label>Estudantes presentes</label><div id="roster" class="notice">Carregue a lista da turma.</div></div><div class="actions"><button type="button" class="btn" id="load">Carregar estudantes</button><button class="btn primary">Salvar frequência</button></div></form>`)+card('Registros',table(['Data','Turma','Presentes','Ausentes'],db.attendance.map(a=>`<tr><td>${esc(a.date)}</td><td>${esc(db.classes.find(c=>c.id===a.classId)?.name||'—')}</td><td>${a.present.length}</td><td>${a.absent.length}</td></tr>`)));let f=$('#af');$('#load').onclick=()=>{let id=new FormData(f).get('classId'),ss=db.students.filter(s=>s.classId===id);$('#roster').innerHTML=ss.map(s=>`<label class="checkrow"><input type="checkbox" name="present" value="${s.id}" checked> ${esc(s.number)} · ${esc(s.name)}</label>`).join('')||'Nenhum estudante cadastrado.'};f.onsubmit=e=>{e.preventDefault();let d=new FormData(f),id=d.get('classId'),present=d.getAll('present'),all=db.students.filter(s=>s.classId===id).map(s=>s.id);db.attendance.push({id:crypto.randomUUID(),classId:id,date:d.get('date'),present,absent:all.filter(x=>!present.includes(x))});save();render(v)};return}
if(v==='pei'){r.innerHTML=card('Rascunho de acompanhamento individual',`<form id="if">${field('Estudante','student')}${field('Turma','className')}<div class="field full"><label>Potencialidades</label><textarea name="strengths"></textarea></div><div class="field full"><label>Necessidades de apoio</label><textarea name="needs"></textarea></div><div class="field full"><label>Estratégias pedagógicas</label><textarea name="strategies"></textarea></div><div class="field full"><label>Objetivos / acompanhamento</label><textarea name="goals"></textarea></div><div class="actions"><button class="btn primary">Salvar rascunho</button></div></form>`)+card('Rascunhos',table(['Estudante','Turma','Objetivos'],db.peis.map(p=>`<tr><td>${esc(p.student)}</td><td>${esc(p.className)}</td><td>${esc(p.goals)}</td></tr>`)));$('#if').onsubmit=e=>{e.preventDefault();db.peis.push({id:crypto.randomUUID(),...Object.fromEntries(new FormData(e.target))});save();render(v)};return}
if(v==='avaliacoes'){r.innerHTML=card('Cadastrar avaliação',`<form id="vf">${field('Nome da avaliação','name')}${sel('Turma','classId',classOpts())}${field('Quantidade de questões','questions','number','min="1"')}${field('Valor total','value','number','min="0" step="0.1"')}<div class="actions"><button class="btn primary">Salvar avaliação</button></div></form>`)+card('Avaliações',table(['Nome','Turma','Questões','Valor'],db.assessments.map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(db.classes.find(c=>c.id===a.classId)?.name||'—')}</td><td>${esc(a.questions)}</td><td>${esc(a.value)}</td></tr>`)));$('#vf').onsubmit=e=>{e.preventDefault();db.assessments.push({id:crypto.randomUUID(),...Object.fromEntries(new FormData(e.target))});save();render(v)};return}
if(v==='gabarito'){r.innerHTML=card('Cadastrar gabarito',`<form id="kf">${field('Identificação','name')}${field('Quantidade de questões','count','number','min="1" max="100"')}${sel('Alternativas','range',['A-D','A-E'])}<div class="field full"><label>Respostas corretas (ex.: A,B,C,D)</label><textarea name="answers" required></textarea></div><div class="actions"><button class="btn primary">Salvar gabarito</button></div></form>`)+card('Gabaritos cadastrados',table(['Identificação','Questões','Chave'],db.keys.map(k=>`<tr><td>${esc(k.name)}</td><td>${esc(k.count)}</td><td>${esc(k.answers.join(', '))}</td></tr>`)))+'<div class="notice">Leitura de cartão-resposta por câmera, reconhecimento de marcações e cálculo automático ainda não foram implementados.</div>';$('#kf').onsubmit=e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));db.keys.push({id:crypto.randomUUID(),name:f.name,count:f.count,range:f.range,answers:f.answers.split(/[\s,;]+/).filter(Boolean).map(x=>x.toUpperCase())});save();render(v)};return}
if(v==='integracao'){
r.innerHTML=card('Integração SIAP','<div class="notice"><strong>Leitura somente de consulta.</strong><br>A extensão lê o contexto da página e envia a captura somente após sua confirmação. A importação cria registros na sua biblioteca MÍMESIS; não altera o SIAP.</div><p class="hint">1. Entre nesta conta MÍMESIS PRO. 2. Abra o SIAP no Chrome com a extensão instalada. 3. Confira a captura no popup e escolha Enviar. 4. Atualize esta tela e importe a turma após conferir os dados.</p><div class="actions"><button class="btn primary" id="load-siap-logs">Atualizar capturas recebidas</button></div><div id="siap-log-status" class="hint">Carregue as capturas da extensão.</div><div id="siap-log-list"></div>');
const loadLogs=async()=>{
 const statusNode=$('#siap-log-status'),list=$('#siap-log-list');
 const client=window.MIMESIS_SUPABASE;
 if(!client){statusNode.textContent='Entre na conta MÍMESIS PRO para consultar as capturas sincronizadas.';return;}
 statusNode.textContent='Consultando capturas…';
 const {data:sessionData}=await client.auth.getSession();
 if(!sessionData?.session){statusNode.textContent='Entre na conta MÍMESIS PRO para consultar as capturas.';return;}
 const {data,error}=await client.from('siap_sync_logs').select('id,page_path,status,summary,created_at').order('created_at',{ascending:false}).limit(20);
 if(error){statusNode.textContent='Não foi possível carregar as capturas: '+error.message;return;}
 if(!data?.length){statusNode.textContent='Nenhuma captura recebida ainda. Envie uma leitura pelo popup da extensão.';list.innerHTML='';return;}
 statusNode.textContent=data.length+' captura(s) encontrada(s). Confira antes de importar.';
 list.innerHTML=data.map(log=>{
  const c=log.summary?.context||{},students=Array.isArray(c.students)?c.students:[];
  const imported=!!log.summary?.importedAt;
  return '<section class="card"><h3>'+esc(c.className||'Turma não identificada')+' · '+esc(c.subject||'Componente não identificado')+'</h3><p class="hint">'+esc(c.school||'Escola não identificada')+' · '+esc(c.grade||'Série não identificada')+' · '+esc(c.term||'Bimestre não identificado')+'</p><p><strong>'+students.length+' estudante(s)</strong> · '+esc(new Date(log.created_at).toLocaleString('pt-BR'))+'</p><p class="hint">Página: '+esc(log.page_path||'—')+' · Situação: '+esc(imported?'Importada':log.status)+'</p><div class="actions">'+(imported?'<span class="hint">Turma já importada nesta conta.</span>':'<button class="btn primary" data-import-siap="'+esc(log.id)+'">Conferir e importar turma</button>')+'</div><details><summary>Conferir lista de estudantes</summary><div class="notice">'+students.map(s=>esc((s.number?s.number+' · ':'')+s.name)).join('<br>')+'</div></details></section>';
 }).join('');
 list.querySelectorAll('[data-import-siap]').forEach(button=>button.addEventListener('click',async()=>{
  const log=data.find(x=>x.id===button.dataset.importSiap);if(!log)return;
  const c=log.summary?.context||{},students=Array.isArray(c.students)?c.students:[];
  if(!students.length){statusNode.textContent='A captura não contém estudantes. Não há lista para importar.';return;}
  const className=String(c.className||'').trim()||[c.grade,c.subject].filter(Boolean).join(' · ')||'Turma importada do SIAP';
  const school=String(c.school||'').trim();
  const year=String((log.summary?.academicYear)||new Date().getFullYear());
  const sourceRef=[school,className,year].join('|').toLocaleLowerCase('pt-BR');
  let cls=db.classes.find(x=>x.sourceRef===sourceRef);
  if(!cls){cls={id:crypto.randomUUID(),name:className,year,school,grade:c.grade||'',shift:c.shift||'',subject:c.subject||'',term:c.term||'',source:'siap',sourceRef};db.classes.push(cls);}
  let added=0;
  for(const student of students){
   const number=String(student.number||'').trim(),name=String(student.name||'').trim();
   if(!name)continue;
   const exists=db.students.some(x=>x.classId===cls.id&&((number&&String(x.number||'').trim()===number)||(!number&&String(x.name||'').trim().toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))));
   if(!exists){db.students.push({id:crypto.randomUUID(),classId:cls.id,number,name,source:'siap',sourceRef:number||name});added++;}
  }
  save();
  const nextSummary={...log.summary,importedAt:new Date().toISOString(),localClassId:cls.id,importedStudentCount:students.length};
  const {error:updateError}=await client.from('siap_sync_logs').update({status:'reviewed',summary:nextSummary}).eq('id',log.id);
  if(updateError){statusNode.textContent='A turma foi importada localmente, mas não foi possível atualizar o status remoto: '+updateError.message;return;}
  statusNode.textContent='Importação concluída: '+className+'. '+added+' estudante(s) novo(s) adicionados; a sincronização da conta será iniciada.';
  loadLogs();
 }));
};
$('#load-siap-logs').addEventListener('click',loadLogs);
loadLogs().catch(error=>{$('#siap-log-status').textContent=error.message||'Falha ao carregar capturas.';});
}}
show('inicio');


// PWA: instalação, conexão e atualização do aplicativo.
let installPrompt=null;
const installButton=document.getElementById('install-app');
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;if(installButton)installButton.hidden=false});
if(installButton)installButton.addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installButton.hidden=true});
window.addEventListener('appinstalled',()=>{if(installButton)installButton.hidden=true});
function updateConnection(){const online=navigator.onLine;const label=document.getElementById('connection-label');const dot=document.getElementById('connection-dot');if(label)label.textContent=online?'Conectado · dados locais':'Offline · dados locais';if(dot)dot.style.background=online?'var(--ok)':'var(--danger)'}
window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);updateConnection();
if('serviceWorker' in navigator && location.protocol!=='file:'){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Service worker indisponível:',error)))}
