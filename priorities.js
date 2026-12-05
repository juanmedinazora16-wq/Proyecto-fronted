/* priorities.js · Módulo 2: Propósito y prioridades (entre 2 y 4 activas) */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, esc, pad, uid, toast } = TCP.utils;
  const R = TCP.rules, S = TCP.store;

  const form = $('#priority-form');
  const msg = $('#priority-msg');
  const listEl = $('#priority-list');

  function say(text, type) {
    msg.hidden = !text;
    msg.className = 'alert' + (type ? ' alert-' + type : '');
    msg.textContent = text || '';
  }

  function render() {
    const list = S.state.priorities;
    $('#priority-count').textContent = `${list.length} de ${R.MAX_PRIORITIES}`;
    listEl.innerHTML = list.map((p, i) => `
      <li class="card prio">
        <span class="num" aria-hidden="true">${pad(i + 1)}</span>
        <h3>${esc(p.name)}</h3>
        <button type="button" class="icon-btn" data-del="${p.id}" aria-label="Quitar prioridad ${esc(p.name)}"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg></button>
        ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
        <p class="meta"><span>${esc(p.category)}</span><strong>${esc(p.minutes)} min / semana</strong></p>
      </li>`).join('');
    $('#p-category').innerHTML = '<option value="">Selecciona una categoría</option>' +
      R.CATEGORIES.filter((c) => c.name !== R.FIXED).map((c) => `<option>${esc(c.name)}</option>`).join('');
  }

  $('#btn-add-priority').addEventListener('click', () => {
    if (!R.canAddPriority(S.state.priorities)) {
      form.hidden = true;
      say(`Ya tienes ${R.MAX_PRIORITIES} prioridades activas. Quita una para agregar otra: así te enfocas en lo esencial.`, 'warn');
      return;
    }
    say('');
    form.hidden = !form.hidden;
    if (!form.hidden) $('#p-name').focus();
  });

  $('#btn-cancel-priority').addEventListener('click', () => { form.hidden = true; form.reset(); clearErrors(); });

  function clearErrors() {
    ['name', 'category', 'minutes'].forEach((k) => { $('#err-p-' + k).textContent = ''; $('#p-' + k).removeAttribute('aria-invalid'); });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();
    if (!R.canAddPriority(S.state.priorities)) { form.hidden = true; say(`Máximo ${R.MAX_PRIORITIES} prioridades activas.`, 'warn'); return; }
    const name = $('#p-name').value.trim(), category = $('#p-category').value, minutes = Number($('#p-minutes').value);
    const errs = {};
    if (!name) errs.name = 'Escribe el nombre de la prioridad.';
    if (!category) errs.category = 'Selecciona una categoría.';
    if (!Number.isInteger(minutes) || minutes <= 0) errs.minutes = 'Indica los minutos semanales (mayor que 0).';
    Object.keys(errs).forEach((k) => { $('#err-p-' + k).textContent = errs[k]; $('#p-' + k).setAttribute('aria-invalid', 'true'); });
    if (Object.keys(errs).length) { $('#p-' + Object.keys(errs)[0]).focus(); return; }

    S.state.priorities.push({ id: uid(), name, desc: $('#p-desc').value.trim(), category, minutes });
    S.save();
    form.reset(); form.hidden = true;
    TCP.app.renderAll();
    toast('Prioridad agregada.');
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    if (!R.canRemovePriority(S.state.priorities)) {
      say(`Necesitas mantener al menos ${R.MIN_PRIORITIES} prioridades activas.`, 'warn');
      return;
    }
    const id = btn.dataset.del;
    S.state.priorities = S.state.priorities.filter((p) => p.id !== id);
    S.state.activities.forEach((a) => { if (a.priorityId === id) a.priorityId = ''; });
    S.save(); say('');
    TCP.app.renderAll();
    toast('Prioridad quitada.');
  });

  TCP.priorities = { render };
})(window);