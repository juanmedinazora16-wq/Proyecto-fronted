# Tiempo con Propósito · Edición Web Interactiva

Aplicación Front-End en HTML5, CSS3 y JavaScript puro (sin librerías ni build).

## Cómo abrirla
Doble clic en `index.html` (funciona sin servidor). Los datos se guardan en el navegador (localStorage).

## Estructura
```
index.html          Vistas semánticas (header, nav, main, section, article, aside)
css/styles.css      Variables :root, Flexbox/Grid y media queries (768 px y 1024 px)
js/utils.js         Formato de números y fechas, helpers del DOM, avisos
js/auth.js          Registro, inicio y cierre de sesión (cuentas en localStorage)
js/rules.js         Reglas de negocio puras (sin DOM)
js/store.js         Estado único + localStorage + datos de ejemplo
js/budget.js        Módulo 1 · Perfil y presupuesto (1.440 min)
js/priorities.js    Módulo 2 · Prioridades semanales (2 a 4)
js/planner.js       Módulo 3 · Registro de actividades y planificador
js/audit.js         Módulo 4 · Auditoría y eliminación consciente
js/review.js        Módulo 5 · Revisión semanal
js/app.js           Navegación por hash, menú responsivo, render global
```

## Reglas de negocio (dónde están)
| Regla | Archivo |
|---|---|
| 1. Constante de 1.440 min y saldo en vivo | `rules.js` (`budget`) · `budget.js` |
| 2. Campos obligatorios | `rules.js` (`validateActivity`) |
| 3. Hora final > hora inicial y duración > 0 | `rules.js` (`validateActivity`) |
| 4. Entre 2 y 4 prioridades | `rules.js` (`canAddPriority`, `canRemovePriority`) · `priorities.js` |
| 5. Cruces de horario | `rules.js` (`overlaps`) · `planner.js` |
| 6. Meta obligatoria al elegir Reducir | `rules.js` (`validateReduction`) · `audit.js` |

## Probar rápido
En **Registro y planificador** usa los botones *Campo vacío*, *Hora inválida* y *Cruce*.
En **Prioridades** intenta agregar una quinta. En **Auditoría** elige *Reducir* sin meta.

## Registro e inicio de sesión
Al abrir la app aparece la pantalla de acceso. Se crea una cuenta (nombre, correo, contraseña de 8+ caracteres con letras y números) o se inicia sesión; el botón **Cerrar sesión** está en la barra superior.
- Cada usuario guarda sus datos aparte (`tcp-v1:<id>`). La primera cuenta que se registre conserva los datos que ya existían en el navegador.
- La contraseña se guarda como hash PBKDF2 con sal, nunca en claro. Hay bloqueo de 30 s tras 5 intentos fallidos.
- Limitación: al ser solo front-end, las cuentas existen únicamente en este navegador. Para cuentas reales haría falta un backend.
