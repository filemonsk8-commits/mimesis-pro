'use strict';

/*
 * Leitura inicial e somente de consulta.
 * Não clica em salvar, não altera campos e não coleta credenciais.
 */
(() => {
  if (window.__MIMESIS_SIAP_READER__) return;
  window.__MIMESIS_SIAP_READER__ = true;

  const clean = value => String(value || '').replace(/\\s+/g, ' ').trim();
  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const textOf = el => clean(el?.innerText || el?.textContent || '');
  const labels = [...document.querySelectorAll('label, th, dt, .label, .form-label')]
    .filter(visible).map(textOf).filter(Boolean);

  function nearbyValue(labelText) {
    const target = labelText.toLocaleLowerCase('pt-BR');
    const candidates = [...document.querySelectorAll('label, th, dt, .label, .form-label')].filter(visible);
    const label = candidates.find(el => textOf(el).toLocaleLowerCase('pt-BR').includes(target));
    if (!label) return '';
    const forId = label.getAttribute('for');
    if (forId) {
      const input = document.getElementById(forId);
      if (input) return clean(input.value || textOf(input));
    }
    const cell = label.closest('td, th, .form-group, .field, .row') || label.parentElement;
    const control = cell?.querySelector('input, select, textarea');
    if (control) return clean(control.value || control.options?.[control.selectedIndex]?.text);
    const next = label.nextElementSibling;
    return textOf(next);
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
      hasSiapText: /siap|secretaria de estado da educação/i.test(bodyText),
      pageTitle: clean(document.title)
    }
  };

  const tables = [...document.querySelectorAll('table')].filter(visible);
  const studentTable = tables.find(table => {
    const header = textOf(table.querySelector('thead') || table.querySelector('tr'));
    return /aluno|estudante|matr[ií]cula|nome/i.test(header);
  });

  if (studentTable) {
    context.detected.hasStudentTable = true;
    const rows = [...studentTable.querySelectorAll('tbody tr')];
    for (const row of rows) {
      const cells = [...row.querySelectorAll('td')].map(textOf);
      if (cells.length < 2) continue;
      context.students.push({
        number: cells.find(v => /^\\d{1,12}$/.test(v)) || '',
        name: cells.find(v => /[A-Za-zÀ-ÿ]{2,}/.test(v)) || cells.join(' · '),
        rowText: cells.join(' | ')
      });
    }
  }

  chrome.runtime.sendMessage({ type: 'MIMESIS_SIAP_CONTEXT', payload: context });
})();