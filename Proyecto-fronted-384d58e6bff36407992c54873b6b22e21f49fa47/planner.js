/* planner.js · Módulo 3: Registro de actividades y planificador */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, esc, longDate, addDays, toISO, fmtDuration, toast } = TCP.utils;
  const R = TCP.rules, S = TCP.store;

  const form = $('#activity-form');
  const F = { name: $('#a-name'), date: $('#a-date'), start: $('#a-start'), end: $('#a-end'), category: $('#a-category'), priority: $('#a-priority') };
  const alertEl = $('#planner-alert');
  const fCat = $('#f-cat'), fPrio = $('#f-prio');
  let conflictIds = new Set();

  const values = () => ({ name: F.name.value, date: F.date.value, start: F.start.value, end: F.end.value, category: F.category.value, priorityId: F.priority.value });

  function setAlert(type, html) {
    alertEl.hidden = !html;
    alertEl.className = 'alert' + (type ? ' alert-' + type : '');
    alertEl.innerHTML = html || '';
  }
  function showErrors(errors) {
    ['name', 'date', 'start', 'end', 'category'].forEach((k) => {
      $('#err-' + k).textContent = errors[k] || '';
      if (errors[k]) F[k].setAttribute('aria-invalid', 'true'); else F[k].removeAttribute('aria-invalid');
    });
  }
  function conflictMessage(conflicts) {
    const items = conflicts.slice(0, 3).map((a) => `«${esc(a.name)}» (${a.start}–${a.end})`).join(', ');
    return `<strong>Cruce de horario.</strong> Este bloque se solapa con ${items}. Elige otro horario para reservarlo.`;
  }

  function fillOptions() {
    const keepCat = F.category.value, keepPrio = F.priority.value;
    F.category.innerHTML = '<option value="">Selecciona una categoría</option>' + R.CATEGORIES.map((c) => `<option>${esc(c.name)}</option>`).join('');
    F.priority.innerHTML = '<option value="">Sin prioridad asociada</option>' + S.state.priorities.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    F.category.value = keepCat;
    F.priority.value = S.state.priorities.some((p) => p.id === keepPrio) ? keepPrio : '';
    const fc = fCat.value, fp = fPrio.value;
    fCat.innerHTML = '<option value="">Todas</option>' + R.CATEGORIES.map((c) => `<option>${esc(c.name)}</option>`).join('');
    fPrio.innerHTML = '<option value="">Todas</option><option value="none">Sin prioridad</option>' + S.state.priorities.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    fCat.value = fc; fPrio.value = Array.from(fPrio.options).some((o) => o.value === fp) ? fp : '';
  }

  function renderAgenda() {
    const date = F.date.value || S.week.today;
    $('#agenda-title').textContent = longDate(date);
    $('#agenda-today').hidden = date !== S.week.today;
    const day = S.state.activities.filter((a) => a.date === date).sort((a, b) => R.toMinutes(a.start) - R.toMinutes(b.start));
    const list = $('#agenda-list');
    if (!day.length) {
      list.innerHTML = '<li class="empty">Aún no hay bloques este día. Reserva el primero con el formulario.</li>';
      $('#agenda-pause').hidden = true;
      return;
    }
    $('#agenda-pause').hidden = false;
    list.innerHTML = day.map((a) => `
      <li class="slot">
        <time>${a.start}</time>
        <div class="block${conflictIds.has(a.id) ? ' is-conflict' : ''}" style="--c:${R.colorOf(a.category)}">
          <div><strong>${esc(a.name)}</strong><span>${a.start} – ${a.end} · ${esc(a.category)}</span></div>
          <button type="button" class="icon-btn" data-del="${a.id}" aria-label="Eliminar ${esc(a.name)}"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg></button>
        </div>
      </li>`).join('');
  }

  function renderWeek() {
    let acts = R.inWeek(S.state.activities, S.week.start, S.week.end);
    if (fCat.value) acts = acts.filter((a) => a.category === fCat.value);
    if (fPrio.value === 'none') acts = acts.filter((a) => !a.priorityId);
    else if (fPrio.value) acts = acts.filter((a) => a.priorityId === fPrio.value);
    acts.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    $('#week-count').textContent = `${acts.length} ${acts.length === 1 ? 'actividad' : 'actividades'}`;
    const prioName = (id) => (S.state.priorities.find((p) => p.id === id) || {}).name;
    $('#week-list').innerHTML = acts.length ? acts.map((a) => `
      <li><strong>${esc(a.name)}</strong><b>${fmtDuration(R.duration(a))}</b>
        <span>${longDate(a.date)} · ${a.start}–${a.end} · ${esc(a.category)}${prioName(a.priorityId) ? ' · ' + esc(prioName(a.priorityId)) : ''}</span></li>`).join('')
      : '<li class="empty">No hay actividades con ese filtro.</li>';
  }

  function liveCheck() {
    const v = values();
    const r = R.validateActivity(v, S.state.activities);
    $('#err-end').textContent = v.start && v.end && r.errors.end ? r.errors.end : '';
    if (v.start && v.end && r.errors.end) F.end.setAttribute('aria-invalid', 'true'); else F.end.removeAttribute('aria-invalid');
    conflictIds = new Set(r.conflicts.map((a) => a.id));
    setAlert(r.conflicts.length ? 'warn' : '', r.conflicts.length ? conflictMessage(r.conflicts) : '');
    renderAgenda();
  }
  ['date', 'start', 'end'].forEach((k) => F[k].addEventListener('input', liveCheck));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = values();
    const r = R.validateActivity(v, S.state.activities);
    showErrors(r.errors);
    const firstBad = Object.keys(r.errors)[0];
    if (firstBad) { setAlert('err', '<strong>Revisa los campos marcados.</strong> Faltan datos o el horario no es válido.'); F[firstBad].focus(); return; }
    if (r.conflicts.length) {
      conflictIds = new Set(r.conflicts.map((a) => a.id));
      setAlert('warn', conflictMessage(r.conflicts));
      renderAgenda();
      return;
    }
    S.state.activities.push({ id: TCP.utils.uid(), name: v.name.trim(), date: v.date, start: v.start, end: v.end, category: v.category, priorityId: v.priorityId });
    S.save();
    conflictIds = new Set();
    setAlert('ok', `Actividad guardada: ${fmtDuration(r.minutes)} reservados.`);
    F.name.value = '';
    TCP.app.renderAll();
    const inWeek = v.date >= S.week.start && v.date <= S.week.end;
    toast(inWeek ? 'Actividad guardada.' : 'Guardada, pero está fuera de la semana actual.');
  });

  $('#agenda-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    S.state.activities = S.state.activities.filter((a) => a.id !== btn.dataset.del);
    S.save();
    TCP.app.renderAll();
    liveCheck();
    toast('Actividad eliminada.');
  });

  const prioByName = (txt) => (S.state.priorities.find((p) => p.name.toLowerCase().includes(txt)) || {}).id || '';
  const demos = {
    vacio() { Object.assign(F.name, { value: '' }); F.date.value = S.week.today; F.start.value = ''; F.end.value = ''; F.category.value = ''; },
    hora() { F.name.value = 'Leer 20 páginas'; F.date.value = S.week.today; F.start.value = '20:30'; F.end.value = '20:00'; F.category.value = 'Aprendizaje'; },
    cruce() { F.name.value = 'Revisar proyecto'; F.date.value = S.week.start; F.start.value = '19:30'; F.end.value = '20:30'; F.category.value = 'Trabajo personal'; F.priority.value = prioByName('proyecto'); },
    valido() { F.name.value = 'Leer 20 páginas'; F.date.value = S.week.today; F.start.value = '20:00'; F.end.value = '20:30'; F.category.value = 'Aprendizaje'; F.priority.value = prioByName('aprendiendo'); }
  };
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-demo]');
    if (!b) return;
    demos[b.dataset.demo]();
    setAlert('', '');
    showErrors({});
    if (b.dataset.demo === 'valido') { liveCheck(); return; }
    liveCheck();
    form.requestSubmit();
  });

  [fCat, fPrio].forEach((el) => el.addEventListener('change', renderWeek));

  function render() { fillOptions(); renderAgenda(); renderWeek(); }

  fillOptions();
  demos.valido();

  TCP.planner = { render };
})(window);