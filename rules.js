/* rules.js · reglas de negocio PURAS (no tocan el DOM, fáciles de probar) */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});

  const DAY_MIN = 1440;
  const MIN_PRIORITIES = 2;
  const MAX_PRIORITIES = 4;
  const FIXED = 'Compromiso fijo';
  const CATEGORIES = [
    { name: 'Trabajo personal', color: '#0F766E' },
    { name: 'Bienestar', color: '#15803D' },
    { name: 'Aprendizaje', color: '#C2410C' },
    { name: 'Vínculos', color: '#44403C' },
    { name: 'Ocio digital', color: '#A8A29E' },
    { name: FIXED, color: '#78716C' }
  ];
  const colorOf = (name) => (CATEGORIES.find((c) => c.name === name) || {}).color || '#A8A29E';

  const toMinutes = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
  const duration = (a) => toMinutes(a.end) - toMinutes(a.start);
  const overlaps = (s1, e1, s2, e2) => s1 < e2 && s2 < e1;

  function budget(sleepHours, commitments) {
    const sleep = Math.round((Number(sleepHours) || 0) * 60);
    const fixed = commitments.reduce((t, c) => t + (Math.max(0, Number(c.minutes)) || 0), 0);
    return { total: DAY_MIN, sleep, fixed, available: DAY_MIN - sleep - fixed };
  }

  function validateActivity(v, existing) {
    const errors = {};
    if (!String(v.name || '').trim()) errors.name = 'Escribe un nombre para la actividad.';
    if (!v.date) errors.date = 'Elige una fecha.';
    if (!v.start) errors.start = 'Indica la hora inicial.';
    if (!v.end) errors.end = 'Indica la hora final.';
    if (!v.category) errors.category = 'Selecciona una categoría.';

    let minutes = 0;
    if (v.start && v.end) {
      const s = toMinutes(v.start), e = toMinutes(v.end);
      minutes = e - s;
      if (!(e > s) || minutes <= 0) errors.end = 'La hora final debe ser posterior a la inicial.';
    }

    let conflicts = [];
    if (!errors.date && !errors.start && !errors.end) {
      const s = toMinutes(v.start), e = toMinutes(v.end);
      conflicts = existing.filter((a) => a.date === v.date && overlaps(s, e, toMinutes(a.start), toMinutes(a.end)));
    }
    return { errors, conflicts, minutes };
  }

  const canAddPriority = (list) => list.length < MAX_PRIORITIES;
  const canRemovePriority = (list) => list.length > MIN_PRIORITIES;

  function validateReduction(goal, current) {
    if (goal === '' || goal === null || goal === undefined) return 'Escribe la nueva meta en minutos.';
    const n = Number(goal);
    if (!Number.isInteger(n)) return 'Usa un número entero de minutos.';
    if (n <= 0) return 'La meta debe ser mayor que 0. Si quieres dejarla, elige Eliminar.';
    if (n >= current) return `La meta debe ser menor que ${current} min.`;
    return '';
  }

  const inWeek = (acts, weekStart, weekEnd) => acts.filter((a) => a.date >= weekStart && a.date <= weekEnd);
  function categoryTotals(acts) {
    return CATEGORIES.filter((c) => c.name !== FIXED).map((c) => ({
      name: c.name, color: c.color,
      minutes: acts.filter((a) => a.category === c.name).reduce((t, a) => t + duration(a), 0)
    }));
  }
  function priorityStats(priorities, acts) {
    return priorities.map((p) => {
      const done = acts.filter((a) => a.priorityId === p.id).reduce((t, a) => t + duration(a), 0);
      const planned = Number(p.minutes) || 0;
      return { id: p.id, name: p.name, planned, done, pct: planned ? Math.round((done / planned) * 100) : 0, diff: planned - done };
    });
  }

  TCP.rules = { DAY_MIN, MIN_PRIORITIES, MAX_PRIORITIES, FIXED, CATEGORIES, colorOf, toMinutes, duration, overlaps, budget, validateActivity, canAddPriority, canRemovePriority, validateReduction, inWeek, categoryTotals, priorityStats };
})(window);