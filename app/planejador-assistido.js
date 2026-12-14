/* MÍMESIS PRO — assistente pedagógico com IA protegida no Supabase.
   A geração com IA exige sessão autenticada e OPENAI_API_KEY cadastrada no servidor.
   O modo local permanece disponível como alternativa sem IA. */
(() => {
  'use strict';
  const view = document.getElementById('view');
  if (!view) return;
  const $ = (root, selector) => root.querySelector(selector);
  const approaches = {
    dialogada: 'Exposição dialogada com pergunta mobilizadora, levantamento de conhecimentos prévios, apresentação dos conceitos em etapas e síntese coletiva.',
    investigativa: 'Investigação orientada com leitura e análise de fontes, comparação de evidências, formulação de hipóteses e conclusões fundamentadas.',
    debate: 'Debate mediado por questão orientadora, construção de argumentos, escuta respeitosa e registro das diferentes perspectivas.',
    pratica: 'Atividade prática ou produção com demonstração dos procedimentos, acompanhamento do trabalho e socialização dos resultados.',
    revisao: 'Retomada dos conceitos essenciais, atividade de aplicação, correção dialogada e sistematização das aprendizagens.'
  };

  function install() {
    if (document.getElementById('planning-assistant') ||
        document.getElementById('page-title')?.textContent !== 'Planejamento') return;
    const card = document.createElement('section');
    card.className = 'card planning-assistant';
    card.id = 'planning-assistant';
    card.innerHTML = `
      <div class="assistant-head">
        <div><span class="eyebrow">PLANEJAMENTO INTELIGENTE</span><h2>Assistente pedagógico com IA</h2></div>
        <span class="assistant-tag">Revisão do professor</span>
      </div>
      <p class="hint">A IA cria uma proposta a partir das informações da aula. Confira a habilidade curricular e adapte o conteúdo à realidade da turma antes de transferir para o editor.</p>
      <form id="assistant-form">
        <div class="field"><label for="as-subject">Componente curricular</label><input id="as-subject" name="subject" placeholder="Ex.: História"></div>
        <div class="field"><label for="as-grade">Série / ano</label><input id="as-grade" name="grade" placeholder="Ex.: 9º ano"></div>
        <div class="field full"><label for="as-theme">Tema / objeto de conhecimento</label><input id="as-theme" name="theme" required maxlength="350" placeholder="Ex.: Constituição de 1988"></div>
        <div class="field full"><label for="as-skill">Habilidade / código curricular</label><input id="as-skill" name="skill" maxlength="350" placeholder="Código ou descrição, se já souber"></div>
        <div class="field"><label for="as-duration">Duração prevista</label><select id="as-duration" name="duration"><option>50 minutos</option><option>2 aulas de 50 minutos</option><option>3 aulas de 50 minutos</option><option>100 minutos</option><option>Outra duração</option></select></div>
        <div class="field"><label for="as-approach">Ênfase da aula</label><select id="as-approach" name="approach"><option value="dialogada">Exposição dialogada</option><option value="investigativa">Investigação e análise de fontes</option><option value="debate">Debate orientado</option><option value="pratica">Atividade prática ou produção</option><option value="revisao">Revisão e sistematização</option></select></div>
        <div class="field full"><label for="as-context">Orientações adicionais (opcional)</label><textarea id="as-context" name="context" maxlength="1800" placeholder="Ex.: relacionar o tema ao cotidiano, considerar conhecimentos prévios e recursos disponíveis. Não informe dados pessoais dos estudantes."></textarea></div>
        <div class="actions"><button class="btn primary" id="assistant-ai" type="submit">Gerar com IA</button><button class="btn" id="assistant-local" type="button">Montar rascunho local</button><button class="btn" id="assistant-clear" type="button">Limpar</button></div>
      </form>
      <p id="assistant-status" class="hint" role="status">A geração com IA requer login e uma chave de API cadastrada nos Secrets do Supabase.</p>
      <div id="assistant-result" class="assistant-result" hidden aria-live="polite"></div>`;
    view.prepend(card);
    const form = $('#assistant-form', card);
    const result = $('#assistant-result', card);
    const status = $('#assistant-status', card);
    const aiButton = $('#assistant-ai', card);

    $('#assistant-clear', card).addEventListener('click', () => {
      form.reset(); result.hidden = true; result.innerHTML = ''; status.textContent = 'Preencha os dados da aula para começar.';
    });

    function inputData() {
      return Object.fromEntries(new FormData(form));
    }

    function localPlan(data) {
      const theme = data.theme.trim();
      const objective = 'Compreender o tema "' + theme + '", identificar seus conceitos e aspectos fundamentais e relacioná-los a processos ou exemplos pertinentes.';
      const objectives = [
        'Reconhecer conceitos e informações centrais relacionados ao tema.',
        'Analisar exemplos, fontes ou situações mobilizando os conhecimentos estudados.',
        'Expressar uma compreensão própria, utilizando argumentos e vocabulário adequado.'
      ];
      const methodology = [
        '1. Acolhida e problematização: apresentar uma questão inicial e ouvir as hipóteses da turma.',
        '2. Desenvolvimento: ' + approaches[data.approach],
        '3. Sistematização: retomar as ideias principais e construir um registro.',
        '4. Fechamento: propor uma pergunta de síntese e verificar dúvidas.'
      ].join('\n\n');
      return {
        title: theme, objective, objectives, methodology,
        assessment: 'Avaliação processual e formativa, considerando participação, compreensão dos conceitos, análise das informações e justificativa das respostas. Evidências: registros, respostas às questões orientadoras e síntese final.',
        resources: 'Quadro ou projetor, material de leitura ou fonte relacionada ao tema, caderno e recursos disponíveis na escola.',
        accessibility: 'Apresentar instruções em etapas, oferecer apoio visual e leitura mediada quando necessário, permitir diferentes formas de participação e acompanhar os estudantes durante a atividade.',
        notes: 'Objetivo geral: ' + objective + '\n\nObjetivos específicos:\n- ' + objectives.join('\n- ') + (data.context ? '\n\nOrientação do professor: ' + data.context : ''),
        subject: data.subject, grade: data.grade, theme, skill: data.skill
      };
    }

    async function generateWithAI(data) {
      const client = window.MIMESIS_SUPABASE;
      if (!client) throw new Error('O serviço de acesso remoto não carregou. Atualize o aplicativo e entre na sua conta.');
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session?.access_token) throw new Error('Entre na sua conta do MÍMESIS PRO para gerar com IA.');
      const { data: response, error } = await client.functions.invoke('planejador-ia', { body: data });
      if (error) {
        let detail = error.message || 'Falha ao chamar o serviço de IA.';
        try { const body = await error.context?.json(); if (body?.error) detail = body.error; } catch {}
        throw new Error(detail);
      }
      if (!response?.plan) throw new Error(response?.error || 'A IA não retornou um planejamento válido.');
      return response.plan;
    }

    function renderPlan(plan, source) {
      const objectiveList = Array.isArray(plan.objectives) ? plan.objectives : [];
      const notes = [
        plan.notes || '',
        plan.resources ? 'Recursos: ' + plan.resources : '',
        plan.accessibility ? 'Acessibilidade e diferenciação: ' + plan.accessibility : ''
      ].filter(Boolean).join('\n\n');
      const completePlan = { ...plan, notes };
      result.hidden = false;
      result.innerHTML = `
        <div class="assistant-result-head"><h3>Proposta de planejamento</h3><span class="assistant-tag">${source}</span></div>
        <p><strong>Objetivo geral</strong><br>${escapeHtml(plan.objective || '')}</p>
        <p><strong>Objetivos específicos</strong></p><ul>${objectiveList.map(x => '<li>' + escapeHtml(x) + '</li>').join('')}</ul>
        <p><strong>Metodologia</strong></p><p class="preserve-lines">${escapeHtml(plan.methodology || '')}</p>
        <p><strong>Avaliação</strong><br>${escapeHtml(plan.assessment || '')}</p>
        <p><strong>Recursos</strong><br>${escapeHtml(plan.resources || '')}</p>
        <p><strong>Acessibilidade e diferenciação</strong><br>${escapeHtml(plan.accessibility || '')}</p>
        <div class="actions"><button class="btn primary" id="assistant-fill" type="button">Transferir para o editor</button></div>
        <p class="hint">Confira as informações e ajuste o planejamento. Nenhum dado é salvo automaticamente.</p>`;
      $('#assistant-fill', result).addEventListener('click', () => {
        const editor = document.getElementById('pf');
        if (!editor) { status.textContent = 'Abra o editor de planejamento para transferir a proposta.'; return; }
        const set = (name, value) => {
          const field = editor.elements.namedItem(name);
          if (field && value) { field.value = value; field.dispatchEvent(new Event('input', { bubbles: true })); }
        };
        set('subject', completePlan.subject);
        set('serieAno', completePlan.grade);
        set('title', completePlan.title || completePlan.theme);
        set('contents', completePlan.theme);
        set('skills', completePlan.skill || 'Habilidade curricular a conferir pelo professor.');
        set('methodology', completePlan.methodology);
        set('assessment', completePlan.assessment);
        set('notes', completePlan.notes);
        set('customContent', 'Objetivo geral: ' + (completePlan.objective || '') + '\n\nObjetivos específicos:\n- ' + objectiveList.join('\n- '));
        editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        editor.querySelector('[name="title"]')?.focus();
        status.textContent = 'Proposta transferida. Revise e salve no editor quando estiver pronta.';
      });
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = inputData();
      if (!String(data.theme || '').trim()) return;
      aiButton.disabled = true;
      aiButton.textContent = 'Gerando…';
      status.textContent = 'A IA está elaborando a proposta. Isso pode levar alguns segundos.';
      try {
        const plan = await generateWithAI(data);
        renderPlan(plan, 'Gerado por IA');
        status.textContent = 'Geração concluída. Revise a proposta antes de utilizar.';
      } catch (error) {
        status.textContent = error.message || 'Não foi possível gerar com IA.';
      } finally {
        aiButton.disabled = false;
        aiButton.textContent = 'Gerar com IA';
      }
    });

    $('#assistant-local', card).addEventListener('click', () => {
      const data = inputData();
      if (!String(data.theme || '').trim()) { status.textContent = 'Informe o tema da aula.'; return; }
      renderPlan(localPlan(data), 'Rascunho local · sem IA');
      status.textContent = 'Rascunho local pronto. Ele não utiliza serviço externo.';
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
  }
  new MutationObserver(install).observe(view, { childList: true, subtree: true });
  install();
})();