/* budget.js · Módulo 1: Perfil y presupuesto (1.440 min) */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, esc, fmtInt, uid, toast } = TCP.utils;
  const R = TCP.rules, S = TCP.store;

  const listEl = $('#commitments');
  const sleepEl = $('#sleep-hours');

  function renderBalance() {
    const st = S.state;
    const b = R.budget(st.sleepHours, st.commitments);
    const over = b.available < 0;
    const free = Math.max(0, b.available);

    $('#balance-card').classList.toggle('is-over', over);
    $('#bal-available').textContent = fmtInt(b.available);
    const h = Math.floor(free / 60), m = free % 60;
    $('#bal-hours').textContent = over
      ? `Te pasas por ${fmtInt(-b.available)} min. Ajusta el descanso o tus compromisos.`
      : `${h} ${h === 1 ? 'hora' : 'horas'}${m ? ` y ${m} min` : ''} para lo que te importa.`;

    const used = b.sleep + b.fixed;
    const scale = Math.max(R.DAY_MIN, used);
    $('#seg-sleep').style.width = (b.sleep / scale) * 100 + '%';
    $('#seg-fixed').style.width = (b.fixed / scale) * 100 + '%';
    $('#seg-free').style.width = (free / scale) * 100 + '%';

    const sh = st.sleepHours;
    $('#row-sleep-label').textContent = `Sueño · ${sh}${Number(sh) === 1 ? 'hora' : 'horas'}`;
    $('#row-sleep').textContent = `− ${fmtInt(b.sleep)} min`; $('#row-fixed').textContent = fmtInt(b.fixed); $('#row-free').textContent = fmtInt(b.available); $('#sleep-out').textContent = `${sh} ${Number(sh) === 1 ? 'hora' : 'horas'} ·${fmtInt(b.sleep)} min`;
  }

  function renderCommitments() {
    sleepEl.value = S.state.sleepHours;
    listEl.innerHTML = S.state.commitments.map((c, i) => `
      <div class="commit-row" data-id="${c.id}">
        <div class="field"><label for="c-name-${c.id}">Nombre</label>
          <input id="c-name-${c.id}" data-f="name" type="text" maxlength="40" value="${esc(c.name)}" autocomplete="off"></div>
        <div class="field"><label for="c-min-${c.id}">Minutos</label>
          <input id="c-min-${c.id}" data-f="minutes" type="number" min="0" max="1440" step="5" inputmode="numeric" value="${esc(c.minutes)}"></div>
        <button type="button" class="icon-btn" data-del="${c.id}" aria-label="Quitar compromiso ${i + 1}"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg></button>
      </div>`).join('');
  }

  function render() { renderCommitments(); renderBalance(); }

  sleepEl.addEventListener('input', () => {
    const v = parseFloat(sleepEl.value);
    const bad = isNaN(v) || v < 0 || v > 24;
    sleepEl.setAttribute('aria-invalid', bad ? 'true' : 'false');
    $('#err-sleep').textContent = bad ? 'Ingresa entre 0 y 24 horas.' : '';
    if (!bad) { S.state.sleepHours = v; S.save(); renderBalance(); }
  });

  listEl.addEventListener('input', (e) => {
    const f = e.target.dataset.f;
    const row = e.target.closest('.commit-row');
    if (!f || !row) return;
    const c = S.state.commitments.find((x) => x.id === row.dataset.id);
    c[f] = f === 'minutes' ? Math.max(0, Number(e.target.value) || 0) : e.target.value;
    S.save();
    renderBalance();
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    S.state.commitments = S.state.commitments.filter((c) => c.id !== btn.dataset.del);
    S.save(); render();
  });

  $('#btn-add-commit').addEventListener('click', () => {
    S.state.commitments.push({ id: uid(), name: '', minutes: 30 });
    S.save(); render();
    const inputs = listEl.querySelectorAll('input[data-f="name"]');
    inputs[inputs.length - 1].focus();
  });

  $('#btn-save-profile').addEventListener('click', () => {
    const err = $('#err-commit');
    const b = R.budget(S.state.sleepHours, S.state.commitments);
    const unnamed = S.state.commitments.some((c) => !String(c.name).trim());
    if (unnamed) { err.textContent = 'Cada compromiso necesita un nombre.'; return; }
    if (b.available < 0) { err.textContent = 'Tus compromisos superan los 1.440 minutos del día.'; return; }
    err.textContent = '';
    S.save();
    toast('Cambios guardados.');
  });

  $('#btn-reset').addEventListener('click', () => {
    if (!window.confirm('Se reemplazarán tus datos por los de ejemplo. ¿Continuar?')) return;
    S.reset();
    TCP.app.renderAll();
    toast('Datos de ejemplo restablecidos.');
  });

  TCP.budget = { render };
})(window);