'use strict';

/*
 * MÍMESIS PRO — leitura inicial do SIAP.
 * Somente consulta: não clica, não altera campos e não salva dados.
 */
(() => {
  if (window.__MIMESIS_SIAP_READER__) return;
  window.__MIMESIS_SIAP_READER__ = true;

  const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const textOf = el => clean(el?.innerText || el?.textContent || '');
  const norm = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  const isHeader = value => /^(aluno|estudante|nome|matricula|nº|numero|ordem|situacao|status|frequencia)$/i.test(norm(value));

  const labelSelector = 'label, th, dt, .label, .form-label';
  const labels = [...document.querySelectorAll(labelSelector)]
    .filter(visible).map(textOf).filter(Boolean);

  function nearbyValue(labelText) {
    const target = norm(labelText);
    const candidates = [...document.querySelectorAll(labelSelector)].filter(visible);
    const label = candidates.find(el => norm(textOf(el)).includes(target));
    if (!label) return '';
    const forId = label.getAttribute('for');
    if (forId) {
      const input = document.getElementById(forId);
      if (input) return clean(input.value || textOf(input));
    }
    const cell = label.closest('td, th, .form-group, .field, .row') || label.parentElement;
    const control = cell?.querySelector('input, select, textarea');
    if (control) return clean(control.value || control.options?.[control.selectedIndex]?.text);
    return textOf(label.nextElementSibling);
  }

  function cellsOf(row) {
    return [...row.querySelectorAll(':scope > td, :scope > th')].map(textOf);
  }

  function parseTable(table) {
    const rows = [...table.querySelectorAll('tr')].filter(visible);
    if (rows.length < 2) return null;

    let headerIndex = -1;
    let headerCells = [];
    for (let i = 0; i < Math.min(rows.length, 5); i++) {
      const cells = cellsOf(rows[i]);
      const joined = norm(cells.join(' '));
      if (/(aluno|estudante|matricula|nome)/.test(joined)) {
        headerIndex = i;
        headerCells = cells;
        break;
      }
    }
    const allText = norm(rows.slice(0, 5).map(textOf).join(' '));
    const hasStudentHeader = /(aluno|estudante|matricula|nome)/.test(allText);
    if (!hasStudentHeader) return null;

    const nameIndex = headerCells.findIndex(cell => /^(aluno|estudante|nome)$/.test(norm(cell)));
    const numberIndex = headerCells.findIndex(cell => /^(matricula|nº|numero|ordem)$/.test(norm(cell)));
    const students = [];

    for (let i = Math.max(0, headerIndex + 1); i < rows.length; i++) {
      const cells = cellsOf(rows[i]);
      if (cells.length < 2) continue;
      const joined = cells.join(' | ');
      if (!joined || /(aluno|estudante|matricula|nome do aluno)/i.test(joined) && cells.every(isHeader)) continue;

      let name = nameIndex >= 0 ? cells[nameIndex] : '';
      if (!name || isHeader(name)) {
        name = cells.find(value =>
          /[A-Za-zÀ-ÿ]{2,}/.test(value) &&
          !isHeader(value) &&
          !/^(editar|excluir|visualizar|detalhes|selecionar)$/i.test(norm(value))
        ) || '';
      }
      if (!name || !/[A-Za-zÀ-ÿ]{2,}/.test(name)) continue;

      const number = numberIndex >= 0
        ? (cells[numberIndex] || '')
        : (cells.find(value => /^\d{1,12}$/.test(value)) || '');

      students.push({ number, name, rowText: joined });
    }

    return students.length ? {
      students,
      tableId: table.id || '',
      tableClass: typeof table.className === 'string' ? table.className : '',
      rowCount: rows.length,
      headerIndex
    } : null;
  }

  const bodyText = textOf(document.body);
  const context = {
    page: location.pathname,
    school: nearbyValue('escola') || nearbyValue('unidade escolar'),
    className: nearbyValue('turma'),
    grade: nearbyValue('série') || nearbyValue('ano'),
    shift: nearbyValue('turno'),
    subject: nearbyValue('disciplina') || nearbyValue('componente curricular'),
    term: nearbyValue('bimestre'),
    evaluation: nearbyValue('avaliação'),
    labels: labels.slice(0, 100),
    students: [],
    detected: {
      hasStudentTable: false,
      hasSiapText: /siap|secretaria de estado da educacao/i.test(norm(bodyText)),
      pageTitle: clean(document.title),
      tableCount: document.querySelectorAll('table').length,
      candidateTable: '',
      candidateRows: 0,
      frameCount: window.frames.length,
      isTopFrame: window === window.top,
      frameUrl: location.href,
      iframeCount: document.querySelectorAll('iframe').length,
      iframeSources: [...document.querySelectorAll('iframe')].map(frame => { try { return new URL(frame.src, location.href).host; } catch { return 'origem não identificada'; } }).slice(0, 10)
    }
  };

  // Mapeamento específico já confirmado para NotasModeloEdicao.aspx.
  // A tela usa componentes próprios do SIAP, não necessariamente uma tabela HTML.
  if (/^\\/NotasModeloEdicao\\.aspx$/i.test(location.pathname)) {
    const readControl = suffix => {
      const el = document.querySelector(
        '[id="cphFuncionalidade_cphCampos_txt' + suffix + '"], ' +
        '[id$="cphCampos_txt' + suffix + '"], ' +
        '[id="ddl' + suffix + '"], [id$="ddl' + suffix + '"]'
      );
      if (!el) return '';
      if (el.tagName === 'SELECT') return clean(el.options?.[el.selectedIndex]?.text || el.value);
      return clean(el.value || textOf(el));
    };
    const readLabel = id => textOf(document.getElementById(id));

    context.school = readLabel('cphFuncionalidade_lblNomeEntidade') ||
      readLabel('lblNomeEntidade') || context.school;
    context.grade = readControl('Serie') || context.grade;
    context.subject = readControl('Disciplina') || context.subject;
    context.className = readControl('Turma') || context.className;
    context.shift = readControl('Turno') || context.shift;
    context.detected.composition = readControl('Composicao');
    context.term = readControl('Bimestre') || readLabel('lblBimestre') || context.term;
    context.detected.schoolSource = document.getElementById('lblNomeEntidade') ? 'lblNomeEntidade' : '';
    context.detected.userLabelPresent = !!document.getElementById('lblNomeUsuario');
    context.detected.schoolLabelPresent = !!document.getElementById('lblNomeEntidade');
    context.detected.academicYear = readControl('AnoBase');
    context.detected.semester = readControl('Semestre');

    // Estrutura confirmada em diagnóstico anterior do SIAP (01/12/2026):
    // 43 alunos em .item .aluno; notas em duas .listaDeNotas separadas.
    const studentNodes = [...document.querySelectorAll('.item .aluno')].filter(visible);
    const mappedStudents = studentNodes.map((node, index) => {
      const item = node.closest('.item');
      const raw = textOf(node);
      const match = raw.match(/^\\s*(\\d+)\\s*[-–]\\s*(.+?)\\s*$/);
      return {
        number: clean(item?.getAttribute('data-matricula') || (match ? match[1] : '')),
        name: clean(match ? match[2] : raw),
        rowText: raw,
        position: index,
        situationCode: item?.getAttribute('data-codigosituacao') || '',
        blocked: item?.getAttribute('data-bloqueado') || '',
        situation: item?.getAttribute('data-descricaosituacao') || ''
      };
    }).filter(student => student.name);

    if (mappedStudents.length) {
      context.students = mappedStudents.slice(0, 500);
      context.detected.hasStudentTable = true;
      context.detected.candidateTable = '.item .aluno';
      context.detected.candidateRows = mappedStudents.length;
      context.detected.studentSource = 'mapeamento SIAP anterior: .item .aluno';
    }

    const noteLists = [...document.querySelectorAll('.listaDeNotas')].filter(visible);
    context.detected.noteGroups = noteLists.map((list, groupIndex) => {
      const items = [...list.querySelectorAll(':scope > .item')];
      const fields = [...list.querySelectorAll('input.seeTextField')];
      return {
        groupIndex,
        listClass: typeof list.className === 'string' ? list.className : '',
        title: clean(list.querySelector('h1,h2,h3,h4,.titulo,.title')?.textContent || ''),
        itemCount: items.length,
        fieldCount: fields.length,
        itemClass: items[0] && typeof items[0].className === 'string' ? items[0].className : '',
        fieldClass: fields[0]?.className || ''
      };
    });
    context.detected.noteFieldCount = document.querySelectorAll('input.seeTextField').length;
    context.detected.studentItemCount = studentNodes.length;
    context.detected.siapPageMap = true;
  }

  const tables = [...document.querySelectorAll('table')].filter(visible);
  const parsed = tables.map(parseTable).filter(Boolean)
    .sort((a, b) => b.students.length - a.students.length);

  if (parsed.length) {
    const best = parsed[0];
    context.students = best.students.slice(0, 500);
    context.detected.hasStudentTable = true;
    context.detected.candidateTable = best.tableId || best.tableClass;
    context.detected.candidateRows = best.rowCount;
  }

  // Fallback para listas acessíveis que não usam uma tabela HTML convencional.
  if (!context.students.length) {
    const rowSelector = '[role="row"], .list-group-item, .student-row, .aluno-row';
    const rows = [...document.querySelectorAll(rowSelector)].filter(visible);
    const candidates = rows.map(row => {
      const value = textOf(row);
      return { value, row };
    }).filter(item =>
      item.value.length >= 3 &&
      /[A-Za-zÀ-ÿ]{2,}/.test(item.value) &&
      !/^(aluno|estudante|nome|matricula)$/i.test(norm(item.value))
    );

    if (candidates.length >= 2) {
      context.students = candidates.slice(0, 500).map(({ value }) => ({
        number: (value.match(/\b\d{1,12}\b/) || [''])[0],
        name: value,
        rowText: value
      }));
      context.detected.hasStudentTable = true;
      context.detected.candidateTable = 'lista acessível/role';
      context.detected.candidateRows = candidates.length;
    }
  }


  // Diagnóstico estrutural sem copiar nomes, matrículas ou textos dos estudantes.
  const countVisible = selector => {
    try { return [...document.querySelectorAll(selector)].filter(visible).length; }
    catch { return 0; }
  };
  const structuralSelectors = [
    'table','tr','tbody','[role="table"]','[role="grid"]','[role="row"]',
    'form','input','select','textarea','ul','ol','li',
    '[id*="grid" i]','[class*="grid" i]','[id*="list" i]','[class*="list" i]',
    '[id*="aluno" i]','[class*="aluno" i]','[id*="nota" i]','[class*="nota" i]'
  ];
  context.detected.domCounts = {};
  for (const selector of structuralSelectors) {
    context.detected.domCounts[selector] = countVisible(selector);
  }
  context.detected.bodyTextLength = bodyText.length;
  context.detected.bodyChildCount = document.body?.children?.length || 0;
  context.detected.structuralCandidates = [...document.querySelectorAll(
    '[role="table"],[role="grid"],[role="rowgroup"],[id*="grid" i],[class*="grid" i],[id*="list" i],[class*="list" i],[id*="aluno" i],[class*="aluno" i]'
  )].filter(visible).slice(0, 20).map(el => ({
    tag: el.tagName.toLowerCase(),
    id: String(el.id || '').slice(0, 100),
    className: (typeof el.className === 'string' ? el.className : '').slice(0, 140),
    role: el.getAttribute('role') || '',
    childCount: el.children?.length || 0,
    textLength: textOf(el).length
  }));

  context.detected.studentCount = context.students.length;
  chrome.runtime.sendMessage({ type: 'MIMESIS_SIAP_CONTEXT', payload: context });
})();