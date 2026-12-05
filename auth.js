/* auth.js · Pantalla de inicio de sesión y registro por usuario */
(function (g) {
  'use strict';
  const TCP = (g.TCP = g.TCP || {});
  const { $, $$, toast } = TCP.utils || {
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => Array.from(r.querySelectorAll(s)),
    toast: (m) => alert(m)
  };

  const SESSION_KEY = 'tcp-session-activa';
  const USERS_KEY = 'tcp-users';

  const authScreen = $('#auth-screen');
  const appShell = $('.app');
  const bottomNav = $('#nav-bottom');
  const formLogin = $('#form-login');
  const formRegister = $('#form-register');
  const tabs = $$('[data-auth-tab]');

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch (e) { return []; }
  }
  function saveUsers(list) {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      const user = raw ? JSON.parse(raw) : null;
      if (!user || !user.email) return null;
      // Verificar que la cuenta siga existiendo en la lista de usuarios registrados
      const exists = getUsers().some((u) => u.email === user.email);
      return exists ? user : null;
    } catch (e) {
      return null;
    }
  }
  function setSession(user, remember) {
    const data = JSON.stringify({ name: user.name, email: user.email });
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, data);
  }

  function showApp(user) {
    if (authScreen) authScreen.hidden = true;
    if (appShell) appShell.hidden = false;
    if (bottomNav) bottomNav.hidden = false;
    $$('[data-user-name]').forEach((el) => { el.textContent = user.name; });

    // Cargar los datos exclusivos de este usuario en store.js
    if (TCP.store && TCP.store.switchUser) {
      TCP.store.switchUser(user.email);
    }

    const vistas = $$('.view');
    const hash = location.hash.slice(1);
    const existe = vistas.some((v) => v.id === 'view-' + hash);
    vistas.forEach((v, i) => {
      v.hidden = existe ? v.id !== 'view-' + hash : i !== 0;
    });

    if (TCP.app && TCP.app.renderAll) TCP.app.renderAll();
  }

  function showLogin() {
    if (authScreen) authScreen.hidden = false;
    if (appShell) appShell.hidden = true;
    if (bottomNav) bottomNav.hidden = true;
  }

  function switchTab(mode) {
    const isLogin = mode === 'login';
    if (formLogin) formLogin.hidden = !isLogin;
    if (formRegister) formRegister.hidden = isLogin;
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.authTab === mode)));
    clearErrors(formLogin);
    clearErrors(formRegister);
  }

  function clearErrors(form) {
    if (!form) return;
    $$('.error-campo, .field-error', form).forEach((el) => { el.textContent = ''; });
    $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
    const alert = $('.alerta-error, .alert-err', form);
    if (alert) { alert.hidden = true; alert.textContent = ''; }
  }

  function setFieldError(inputId, errId, msg) {
    const inp = $('#' + inputId), err = $('#' + errId);
    if (err) err.textContent = msg;
    if (inp) inp.setAttribute('aria-invalid', 'true');
  }

  function showAlert(form, msg) {
    const alert = $('.alerta-error, .alert-err', form);
    if (!alert) return;
    alert.textContent = msg;
    alert.hidden = false;
  }

  tabs.forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.authTab)));
  $$('[data-switch]').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.switch)));

  $$('[data-toggle-pass]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = $('#' + btn.dataset.togglePass);
      const hidden = inp.type === 'password';
      inp.type = hidden ? 'text' : 'password';
      btn.textContent = hidden ? 'Ocultar' : 'Mostrar';
      btn.setAttribute('aria-pressed', String(hidden));
    });
  });

  if (formLogin) {
    formLogin.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors(formLogin);
      const email = $('#l-email').value.trim().toLowerCase();
      const pass = $('#l-pass').value;
      let ok = true;

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('l-email', 'err-l-email', 'Ingresa un correo válido.');
        ok = false;
      }
      if (!pass) {
        setFieldError('l-pass', 'err-l-pass', 'Ingresa tu contraseña.');
        ok = false;
      }
      if (!ok) return;

      const users = getUsers();
      const found = users.find((u) => u.email === email);

      // Bloquear acceso si la cuenta no existe o la contraseña no coincide
      if (!found) {
        showAlert(formLogin, 'No existe una cuenta con ese correo. Crea una cuenta primero.');
        return;
      }
      if (found.pass !== pass) {
        showAlert(formLogin, 'Contraseña incorrecta.');
        return;
      }

      setSession(found, $('#l-remember').checked);
      showApp(found);
      toast(`Bienvenido, ${found.name}.`);
    });
  }

  if (formRegister) {
    formRegister.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors(formRegister);
      const name = $('#r-name').value.trim();
      const email = $('#r-email').value.trim().toLowerCase();
      const pass = $('#r-pass').value;
      const pass2 = $('#r-pass2').value;
      let ok = true;

      if (!name) { setFieldError('r-name', 'err-r-name', 'Escribe tu nombre.'); ok = false; }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('r-email', 'err-r-email', 'Ingresa un correo válido.');
        ok = false;
      }
      if (pass.length < 8 || !/[a-zA-Z]/.test(pass) || !/\d/.test(pass)) {
        setFieldError('r-pass', 'err-r-pass', 'Mínimo 8 caracteres con letras y números.');
        ok = false;
      }
      if (pass !== pass2) {
        setFieldError('r-pass2', 'err-r-pass2', 'Las contraseñas no coinciden.');
        ok = false;
      }
      if (!ok) return;

      const users = getUsers();
      if (users.some((u) => u.email === email)) {
        showAlert(formRegister, 'Este correo ya está registrado. Inicia sesión.');
        return;
      }

      const user = { name, email, pass };
      users.push(user);
      saveUsers(users);
      setSession(user, $('#r-remember').checked);
      showApp(user);
      toast(`Cuenta creada. ¡Hola, ${user.name}!`);
    });
  }

  $$('[data-logout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (TCP.store && TCP.store.save) TCP.store.save();
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (formLogin) formLogin.reset();
      showLogin();
      toast('Sesión cerrada.');
    });
  });

  const init = () => {
    const current = getSession();
    if (current) showApp(current);
    else showLogin();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);