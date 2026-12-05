/* audit.js · Módulo 4: Auditoría semanal y eliminación consciente */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, esc, fmtInt } = TCP.utils;
  const R = TCP.rules, S = TCP.store;

  const listEl = $('#decision-list');
  let groups = [];

  function weekActs() { return R.inWeek(S.state.activities, S.week.start, S.week.end); }

  function buildGroups() {
    const map = new Map();
    weekActs().filter((a) => a.category !== R.FIXED).forEach((a) => {
      const key = a.name.trim().toLowerCase();
      if (!map.has(key)) map.set(key, { key, name: a.name.trim(), category: a.category, minutes: 0 });
      map.get(key).minutes += R.duration(a);
    });
    return Array.from(map.values()).sort((a, b) => b.minutes - a.minutes);
  }

  function renderTotals() {
    const acts = weekActs().filter((a) => a.category !== R.FIXED);
    const totals = R.categoryTotals(acts);
    const sum = totals.reduce((t, c) => t + c.minutes, 0);
    const max = Math.max(1, ...totals.map((c) => c.minutes));
    $('#aud-total').textContent = fmtInt(sum);
    $('#aud-bars').innerHTML = totals.map((c) => `
      <div class="cat-row"><div><span>${esc(c.name)}</span><b>${fmtInt(c.minutes)} min</b></div>
        <div class="bar" aria-hidden="true" style="--c:${c.color}"><i style="width:${(c.minutes / max) * 100}%"></i></div></div>`).join('');
    const ids = new Set(S.state.priorities.map((p) => p.id));
    const purpose = acts.filter((a) => ids.has(a.priorityId)).reduce((t, a) => t + R.duration(a), 0);
    const box = $('#aud-callout');
    box.hidden = sum === 0;
    if (sum) {
      $('#aud-pct').textContent = `${Math.round((purpose / sum) * 100)} % con propósito`;
      $('#aud-pct-text').textContent = `${fmtInt(purpose)} minutos estuvieron alineados con tus ${S.state.priorities.length} prioridades. Cada pequeño ajuste cuenta.`;
    }
  }

  function renderDecisions() {
    groups = buildGroups();
    if (!groups.length) {
      listEl.innerHTML = '<li class="empty">Aún no registras actividades esta semana. Empieza en la <a href="#agenda">agenda</a>.</li>';
      $('#decision-summary').textContent = '';
      return;
    }
    listEl.innerHTML = groups.map((gr, i) => {
      const d = S.state.decisions[gr.key] || { state: 'mantener' };
      const err = d.state === 'reducir' && d.goal !== undefined && d.goal !== '' ? R.validateReduction(d.goal, gr.minutes) : '';
      const opt = (v, label) => `<label><input type="radio" name="dec-${i}" value="${v}"${d.state === v ? ' checked' : ''}><span>${label}</span></label>`;
      return `
      <li data-i="${i}">
        <div class="dec-head"><strong>${esc(gr.name)}</strong><span>${fmtInt(gr.minutes)} min</span></div>
        <p class="dec-cat">${esc(gr.category)}</p>
        <fieldset class="seg"><legend class="sr-only" style="position:absolute;left:-999px">Decisión para ${esc(gr.name)}</legend>
          ${opt('mantener', 'Mantener')}${opt('reducir', 'Reducir')}${opt('eliminar', 'Eliminar')}
        </fieldset>
        ${d.state === 'reducir' ? `
        <div class="goal field">
          <label for="goal-${i}">Nueva meta (min por semana) <span aria-hidden="true">*</span></label>
          <input id="goal-${i}" type="number" min="1" max="${gr.minutes - 1}" step="5" inputmode="numeric" required value="${d.goal === undefined ? '' : esc(d.goal)}"${err ? ' aria-invalid="true"' : ''} aria-describedby="goal-err-${i}">
          <p class="field-error" id="goal-err-${i}">${esc(err)}</p>
        </div>` : ''}
      </li>`;
    }).join('');
    renderSummary();
  }

  function renderSummary() {
    let saved = 0, n = 0;
    groups.forEach((gr) => {
      const d = S.state.decisions[gr.key];
      if (!d) return;
      if (d.state === 'eliminar') { saved += gr.minutes; n++; }
      if (d.state === 'reducir' && !R.validateReduction(d.goal, gr.minutes)) { saved += gr.minutes - Number(d.goal); n++; }
    });
    $('#decision-summary').textContent = n
      ? `Con ${n} ${n === 1 ? 'decisión' : 'decisiones'} recuperas ${fmtInt(saved)} min por semana.`
      : 'Aún no marcas actividades para reducir o eliminar.';
  }

  listEl.addEventListener('change', (e) => {
    const li = e.target.closest('li[data-i]');
    if (!li) return;
    const gr = groups[Number(li.dataset.i)];
    if (e.target.type === 'radio') {
      const prev = S.state.decisions[gr.key] || {};
      S.state.decisions[gr.key] = { state: e.target.value, goal: prev.goal };
      S.save(); renderDecisions();
      if (e.target.value === 'reducir') { const inp = $('#goal-' + li.dataset.i); if (inp) inp.focus(); }
    } else {
      const msg = R.validateReduction(e.target.value, gr.minutes);
      $('#goal-err-' + li.dataset.i).textContent = msg;
      if (msg) e.target.setAttribute('aria-invalid', 'true'); else e.target.removeAttribute('aria-invalid');
      renderSummary();
    }
  });
  listEl.addEventListener('input', (e) => {
    if (e.target.type !== 'number') return;
    const li = e.target.closest('li[data-i]');
    const gr = groups[Number(li.dataset.i)];
    S.state.decisions[gr.key].goal = e.target.value === '' ? '' : Number(e.target.value);
    S.save(); renderSummary();
  });

  function render() { renderTotals(); renderDecisions(); }
  TCP.audit = { render };
})(window);