/* review.js · Módulo 5: Revisión semanal (planeado vs. ejecutado) */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, esc, fmtInt, fmtDec, fmtDuration, toast } = TCP.utils;
  const R = TCP.rules, S = TCP.store;

  const reflection = $('#rev-reflection');
  const closeBtn = $('#btn-close-week');

  function render() {
    const acts = R.inWeek(S.state.activities, S.week.start, S.week.end);
    const stats = R.priorityStats(S.state.priorities, acts);
    const planned = stats.reduce((t, s) => t + s.planned, 0);
    const done = stats.reduce((t, s) => t + s.done, 0);
    const pct = planned ? (done / planned) * 100 : 0;

    $('#rev-planned').textContent = `${fmtInt(planned)} min`;
    $('#rev-planned-sub').textContent = fmtDuration(planned);
    $('#rev-done').textContent = `${fmtInt(done)} min`;
    $('#rev-done-sub').textContent = `${fmtDuration(done)} con intención`;
    $('#rev-pct').textContent = `${fmtDec(pct)} %`;

    const scale = Math.max(300, ...stats.map((s) => Math.max(s.planned, s.done)));
    $('#rev-scale').textContent = `Minutos por prioridad · escala de 0 a ${fmtInt(scale)} min`;
    $('#rev-bars').innerHTML = stats.map((s) => `
      <div class="rev-item">
        <div class="top"><strong>${esc(s.name)}</strong><span>${s.pct} %</span></div>
        <div class="rev-line"><div class="bar rev-plan" aria-hidden="true"><i style="width:${(s.planned / scale) * 100}%"></i></div><small>${fmtInt(s.planned)} min</small></div>
        <div class="rev-line"><div class="bar" aria-hidden="true"><i style="width:${Math.min(100, (s.done / scale) * 100)}%"></i></div><small>${fmtInt(s.done)} min</small></div>
        <p class="rev-diff">${s.diff > 0 ? `${fmtInt(s.diff)} min de diferencia` : s.diff < 0 ? `${fmtInt(-s.diff)} min por encima de lo planeado` : 'Cumpliste lo planeado'}</p>
      </div>`).join('');

    $('#rev-msg').textContent = done
      ? `Dedicaste ${fmtInt(done)} minutos a lo que te importa. No es perfección: es progreso.`
      : 'Aún no hay minutos registrados en tus prioridades. Reserva el primer bloque en la agenda.';

    const worst = stats.filter((s) => s.diff > 0).sort((a, b) => b.diff - a.diff)[0];
    $('#rev-tip').innerHTML = worst
      ? `<strong>Un ajuste pequeño</strong><p>«${esc(worst.name)}» tuvo ${fmtInt(worst.diff)} min menos de lo previsto. Prueba bloques más cortos y fáciles de cumplir.</p>`
      : '<strong>Buen ritmo</strong><p>Cumpliste lo planeaste. Mantén el ritmo y cuida tu margen.</p>';

    reflection.value = S.state.reflection || '';
    const closed = S.state.closedWeeks.includes(S.week.start);
    closeBtn.disabled = closed;
    closeBtn.textContent = closed ? 'Semana cerrada' : 'Cerrar semana';
  }

  reflection.addEventListener('input', () => { S.state.reflection = reflection.value; S.save(); });
  closeBtn.addEventListener('click', () => {
    if (!S.state.closedWeeks.includes(S.week.start)) S.state.closedWeeks.push(S.week.start);
    S.state.reflection = reflection.value;
    S.save(); render();
    toast('Semana cerrada. Buen trabajo.');
  });

  TCP.review = { render };
})(window);