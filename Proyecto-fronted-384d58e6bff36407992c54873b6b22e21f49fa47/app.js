/* app.js · navegación, menú responsivo, renderizado global y sesión */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, $$, fullDate, rangeLabel } = TCP.utils;
  const S = TCP.store;

  const NAV = [
    { id: 'perfil', label: 'Perfil y presupuesto', short: 'Perfil', icon: 'user' },
    { id: 'prioridades', label: 'Prioridades', short: 'Prioridades', icon: 'target' },
    { id: 'agenda', label: 'Registro y planificador', short: 'Agenda', icon: 'calendar' },
    { id: 'auditoria', label: 'Auditoría semanal', short: 'Auditoría', icon: 'chart' },
    { id: 'revision', label: 'Revisión semanal', short: 'Revisión', icon: 'check' }
  ];

  // Llenar menú lateral (PC), desplegable (Tablet) e inferior (Celular)
  const link = (n, text) => `<a href="#${n.id}" data-view="${n.id}"><svg class="icon" aria-hidden="true"><use href="#i-${n.icon}"/></svg><span>${text}</span></a>`;
  $('#nav-side').innerHTML = NAV.map((n) => link(n, n.label)).join('');
  $('#nav-drawer').innerHTML = NAV.map((n) => link(n, n.label)).join('');
  $('#nav-bottom').innerHTML = NAV.map((n) => link(n, n.short)).join('');

  const menuBtn = $('#menu-btn'), drawer = $('#nav-drawer');
  function setMenu(open) {
    drawer.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  menuBtn.addEventListener('click', () => setMenu(drawer.hidden));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) { setMenu(false); menuBtn.focus(); }
  });

  let first = true;
  function route() {
    const id = location.hash.slice(1);
    const view = NAV.find((n) => n.id === id) || NAV[0];
    $$('.view').forEach((v) => { v.hidden = v.id !== 'view-' + view.id; });
    $$('[data-view]').forEach((a) => {
      if (a.dataset.view === view.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = `${view.label} · Tiempo con Propósito`;
    setMenu(false);
    if (!first) { window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
    first = false;
  }
  window.addEventListener('hashchange', route);

  function renderAll() {
    if (TCP.budget) TCP.budget.render();
    if (TCP.priorities) TCP.priorities.render();
    if (TCP.planner) TCP.planner.render();
    if (TCP.audit) TCP.audit.render();
    if (TCP.review) TCP.review.render();
    route();
  }

  $('#today-label').textContent = fullDate(new Date());
  $$('[data-range]').forEach((el) => { el.textContent = rangeLabel(S.week.startDate, S.week.endDate); });

  TCP.app = { renderAll, route };
  renderAll();
})(window);