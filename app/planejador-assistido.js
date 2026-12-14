/* MÍMESIS PRO — assistente local de elaboração de planejamentos.
   Produz um rascunho estruturado a partir das informações do professor.
   Não se apresenta como IA generativa e não salva sem revisão. */
(() => {
  'use strict';
  const view = document.getElementById('view');
  if (!view) return;
  const $ = (root, selector) => root.querySelector(selector);

  function install() {
    if (document.getElementById('planning-assistant') ||
        document.getElementById('page-title')?.textContent !== 'Planejamento') return;
    const card = document.createElement('section');
    card.className = 'card planning-assistant';
    card.id = 'planning-assistant';
    card.innerHTML = `
      <div class="assistant-head">
        <div><span class="eyebrow">FERRAMENTA DE APOIO</span><h2>Assistente de elaboração de aula</h2></div>
        <span class="assistant-tag">Rascunho local</span>
      </div>
      <p class="hint">Informe o tema e o foco da aprendizagem. O assistente organiza uma proposta inicial para você revisar e transferir ao editor. Nada é salvo automaticamente.</p>
      <form id="assistant-form">
        <div class="field"><label for="as-subject">Componente curricular</label><input id="as-subject" name="subject" placeholder="Ex.: História"></div>
        <div class="field"><label for="as-grade">Série / ano</label><input id="as-grade" name="grade" placeholder="Ex.: 9º ano"></div>
        <div class="field full"><label for="as-theme">Tema / objeto de conhecimento</label><input id="as-theme" name="theme" required placeholder="Ex.: Constituição de 1988"></div>
        <div class="field full"><label for="as-skill">Habilidade / código curricular (opcional)</label><input id="as-skill" name="skill" placeholder="Informe o código ou descreva a habilidade"></div>
        <div class="field"><label for="as-duration">Duração prevista</label><select id="as-duration" name="duration"><option>50 minutos</option><option>2 aulas de 50 minutos</option><option>3 aulas de 50 minutos</option><option>Outra duração</option></select></div>
        <div class="field"><label for="as-approach">Ênfase da aula</label><select id="as-approach" name="approach"><option value="dialogada">Exposição dialogada</option><option value="investigativa">Investigação e análise de fontes</option><option value="debate">Debate orientado</option><option value="pratica">Atividade prática ou produção</option><option value="revisao">Revisão e sistematização</option></select></div>
        <div class="field full"><label for="as-context">Contexto, turma ou orientação adicional (opcional)</label><textarea id="as-context" name="context" placeholder="Ex.: relacionar o tema ao cotidiano dos estudantes; considerar conhecimentos prévios."></textarea></div>
        <div class="actions"><button class="btn primary" type="submit">Montar rascunho</button><button class="btn" id="assistant-clear" type="button">Limpar</button></div>
      </form>
      <div id="assistant-result" class="assistant-result" hidden aria-live="polite"></div>`;
    view.prepend(card);
    const form = $('#assistant-form', card);
    const result = $('#assistant-result', card);
    $('#assistant-clear', card).addEventListener('click', () => {
      form.reset(); result.hidden = true; result.innerHTML = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const theme = data.theme.trim();
      if (!theme) return;
      const subject = data.subject.trim();
      const grade = data.grade.trim();
      const context = data.context.trim();
      const approaches = {
        dialogada: 'Iniciar com uma pergunta mobilizadora relacionada ao tema. Levantar conhecimentos prévios, apresentar os conceitos centrais em etapas curtas e promover pausas para perguntas e exemplos. Finalizar com síntese coletiva.',
        investigativa: 'Apresentar uma questão de investigação. Orientar a leitura ou observação de fontes, dados ou materiais relacionados ao tema. Solicitar que os estudantes identifiquem informações, comparem evidências e formulem conclusões fundamentadas.',
        debate: 'Apresentar uma questão controversa ou problematizadora vinculada ao tema. Construir combinados de escuta e respeito, organizar argumentos com base em evidências e realizar debate mediado. Encerrar com registro das diferentes perspectivas.',
        pratica: 'Apresentar a proposta e os critérios de realização. Demonstrar os procedimentos necessários, organizar a produção individual ou em grupos e acompanhar o desenvolvimento. Reservar tempo para socialização e reflexão sobre os resultados.',
        revisao: 'Retomar os conceitos essenciais por meio de perguntas orientadoras. Propor atividade curta de recuperação e aplicação dos conhecimentos. Corrigir coletivamente, esclarecer dúvidas e registrar uma síntese dos pontos fundamentais.'
      };
      const objective = 'Compreender o tema "' + theme + '", identificar seus conceitos e aspectos fundamentais e relacioná-los a situações, processos ou exemplos pertinentes.';
      const objectives = [
        'Reconhecer os conceitos e informações centrais relacionados ao tema.',
        'Analisar exemplos, fontes ou situações mobilizando os conhecimentos estudados.',
        'Expressar uma compreensão própria, utilizando argumentos e vocabulário adequado.'
      ];
      const methodology = [
        '1. Acolhida e problematização (5–10 min): apresentar uma questão inicial e ouvir as hipóteses da turma.',
        '2. Desenvolvimento (' + data.duration + '): ' + approaches[data.approach],
        '3. Sistematização: retomar as ideias principais e construir um registro no caderno ou em outro suporte.',
        '4. Fechamento: propor uma pergunta de síntese e verificar dúvidas ou pontos que precisam ser retomados.'
      ].join('\\n\\n');
      const assessment = 'A avaliação será processual e formativa, considerando a participação, a compreensão dos conceitos, a análise das informações e a capacidade de justificar respostas. Evidências: registros produzidos, respostas às questões orientadoras, participação nas atividades e síntese final.';
      const materials = 'Quadro ou projetor, material de leitura ou fonte relacionada ao tema, caderno e recursos disponíveis na escola. Selecionar previamente exemplos adequados à turma.';
      const adaptations = 'Garantir instruções claras e apresentadas em etapas, oferecer apoio visual e leitura mediada quando necessário, permitir diferentes formas de participação e produção e acompanhar os estudantes durante a atividade.';
      const skills = data.skill.trim() ? data.skill.trim() : 'Habilidade curricular a selecionar e conferir pelo professor, de acordo com o currículo da rede e o ano escolar.';
      const notes = [
        'Objetivo geral: ' + objective,
        'Objetivos específicos: ' + objectives.join(' '),
        'Recursos: ' + materials,
        'Acessibilidade e diferenciação: ' + adaptations,
        context ? 'Orientação do professor: ' + context : ''
      ].filter(Boolean).join('\\n\\n');
      const plan = {subject, grade, theme, skills, methodology, assessment, notes, objective, objectives};
      result.hidden = false;
      result.innerHTML = `
        <div class="assistant-result-head"><h3>Proposta de planejamento</h3><span class="assistant-tag">Revise antes de usar</span></div>
        <p><strong>Objetivo geral</strong><br>${escapeHtml(objective)}</p>
        <p><strong>Objetivos específicos</strong></p><ul>${objectives.map(x => '<li>' + escapeHtml(x) + '</li>').join('')}</ul>
        <p><strong>Metodologia</strong></p><p class="preserve-lines">${escapeHtml(methodology)}</p>
        <p><strong>Avaliação</strong><br>${escapeHtml(assessment)}</p>
        <div class="actions"><button class="btn primary" id="assistant-fill" type="button">Transferir para o editor</button></div>
        <p class="hint">A proposta é um ponto de partida. Confira a adequação curricular, os códigos e as necessidades reais da turma.</p>`;
      $('#assistant-fill', result).addEventListener('click', () => {
        const editor = document.getElementById('pf');
        if (!editor) return;
        const set = (name, value) => {
          const field = editor.elements.namedItem(name);
          if (field && value) { field.value = value; field.dispatchEvent(new Event('input', {bubbles:true})); }
        };
        set('subject', subject);
        set('serieAno', grade);
        set('title', theme);
        set('contents', theme);
        set('skills', skills);
        set('methodology', methodology);
        set('assessment', assessment);
        set('notes', notes);
        set('customContent', 'Objetivo geral: ' + objective + '\\n\\nObjetivos específicos:\\n- ' + objectives.join('\\n- '));
        editor.scrollIntoView({behavior:'smooth', block:'start'});
        const title = editor.querySelector('[name="title"]');
        title?.focus();
      });
    });
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  new MutationObserver(install).observe(view, {childList:true, subtree:true});
  install();
})();