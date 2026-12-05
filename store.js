/* store.js · estado por usuario + persistencia en localStorage */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { toISO, addDays, mondayOf, uid } = TCP.utils;

  const BASE_KEY = 'tcp-v1';
  const SESSION_KEY = 'tcp-session-activa';
  const today = new Date();
  const weekStartDate = mondayOf(today);
  const week = {
    start: toISO(weekStartDate),
    end: toISO(addDays(weekStartDate, 6)),
    startDate: weekStartDate,
    endDate: addDays(weekStartDate, 6),
    today: toISO(today)
  };

  function activeEmail() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      const u = raw ? JSON.parse(raw) : null;
      return u && u.email ? u.email.toLowerCase() : 'invitado';
    } catch (e) {
      return 'invitado';
    }
  }

  let currentKey = `${BASE_KEY}-${activeEmail()}`;

  function seed() {
    const days = [0, 1, 2].map((i) => toISO(addDays(weekStartDate, i)));
    const acts = [];
    const add = (date, name, start, end, category, priorityId) =>
      acts.push({ id: uid(), name, date, start, end, category, priorityId: priorityId || '' });

    days.forEach((d) => {
      add(d, 'Trabajo', '09:00', '16:00', 'Compromiso fijo');
      add(d, 'Redes y video', '17:00', '18:00', 'Ocio digital');
      add(d, 'Caminar al aire libre', '18:00', '19:00', 'Bienestar', 'p1');
      add(d, 'Avanzar mi proyecto', '19:00', '20:00', 'Trabajo personal', 'p3');
      add(d, 'Tiempo en familia', '20:30', '21:00', 'Vínculos', 'p4');
      add(d, 'Lectura y práctica', '21:00', '21:50', 'Aprendizaje', 'p2');
      add(d, 'Redes y video', '22:00', '23:30', 'Ocio digital');
    });
    add(days[1], 'Avanzar mi proyecto', '08:00', '09:00', 'Trabajo personal', 'p3');

    return {
      version: 1,
      sleepHours: 8,
      commitments: [
        { id: uid(), name: 'Trabajo', minutes: 420 },
        { id: uid(), name: 'Comidas', minutes: 90 },
        { id: uid(), name: 'Traslados', minutes: 30 }
      ],
      priorities: [
        { id: 'p1', name: 'Cuidar mi salud', desc: 'Moverme 30 minutos al día y proteger mi descanso.', category: 'Bienestar', minutes: 210 },
        { id: 'p2', name: 'Seguir aprendiendo', desc: 'Leer y practicar algo nuevo, sin distracciones.', category: 'Aprendizaje', minutes: 180 },
        { id: 'p3', name: 'Avanzar mi proyecto', desc: 'Crear con foco, un bloque a la vez.', category: 'Trabajo personal', minutes: 300 },
        { id: 'p4', name: 'Conectar con los míos', desc: 'Compartir tiempo de calidad, sin pantallas.', category: 'Vínculos', minutes: 120 }
      ],
      activities: acts,
      decisions: { 'redes y video': { state: 'reducir', goal: 300 } },
      reflection: '',
      closedWeeks: []
    };
  }

  function loadFor(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.version === 1) return s;
      }
    } catch (e) { /* ignorar */ }
    const initial = seed();
    try { localStorage.setItem(key, JSON.stringify(initial)); } catch (e) {}
    return initial;
  }

  const store = {
    week,
    state: loadFor(currentKey),
    save() {
      try { localStorage.setItem(currentKey, JSON.stringify(store.state)); } catch (e) {}
    },
    switchUser(email) {
      currentKey = `${BASE_KEY}-${String(email || 'invitado').toLowerCase()}`;
      store.state = loadFor(currentKey);
    },
    reset() {
      store.state = seed();
      store.save();
    }
  };

  TCP.store = store;
})(window);