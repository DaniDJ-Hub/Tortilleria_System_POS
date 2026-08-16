# Tortilleria Comercializadora — POS (Next.js 15 edition)

Migración completa del proyecto original (Vite + React + React Router + Firebase)
a **Next.js 15 + React 19 + Tailwind CSS v4**, con modo claro/oscuro adaptativo
y sin ninguna dependencia externa de datos (adiós Firebase).

## Qué cambió

- **Vite → Next.js 15 (App Router).** Un solo proyecto, un solo `npm run dev`.
- **React Router → navegación por pestañas dentro de una sola página** (igual que
  el original: es un sistema tipo POS de una sola pantalla, no un sitio con rutas).
- **Firebase Firestore → Next.js maneja los datos él mismo.**
  - `app/api/system/route.js`, `app/api/sales/route.js`, `app/api/stock-entries/route.js`
    son *Route Handlers* de Next.js que leen/escriben `data/db.json` en el servidor.
  - `lib/db.js` es el único punto que toca el archivo en disco (con una cola simple
    para evitar corrupción si llegan escrituras al mismo tiempo).
  - `lib/dataService.js` conserva exactamente las mismas funciones que ya usaban
    las páginas (`loadSystemData`, `savePartial`, `saveSale`, etc.), pero ahora
    hacen `fetch()` a las rutas de arriba en vez de hablarle a Firestore.
  - El *realtime* de Firestore (`onSnapshot`) se reemplazó por *polling* cada 4s
    contra las mismas rutas — mismo efecto para este tipo de negocio, cero
    servicios externos, cero llaves, cero cuentas que configurar.
- **Modo claro/oscuro adaptativo.** `next-themes` detecta el tema del sistema
  operativo por defecto (`system`), y hay un botón 🌙/☀️/🖥️ en el header y en
  el login para forzar claro, oscuro o automático. Todas las pantallas
  (login, ventas, almacén, reportes, etc.) tienen variantes `dark:`.

## Cómo correrlo

```bash
npm install
npm run dev
```

Abre http://localhost:3000 — usuario `Admin` / contraseña `Admin` para entrar
como administrador, o `sucursal uno` / `1234` como empleado (mismos usuarios
de prueba que traía el proyecto original, editables desde la pestaña Usuarios).

Para producción:

```bash
npm run build
npm run start
```

## Sobre los datos (`data/db.json`)

Como pediste, **los datos ya no dependen de un servicio externo** — Next.js
los maneja él mismo con un archivo JSON en `data/db.json` que se lee/escribe
desde las Route Handlers. Esto es perfecto para correrlo en tu propia
máquina/VPS/Docker. Un par de cosas a tener en cuenta si más adelante lo
subes a una plataforma *serverless* (Vercel, etc.):

- El sistema de archivos en esas plataformas es de solo lectura fuera de
  `/tmp`, así que las escrituras a `data/db.json` no persistirían entre
  despliegues.
- Si llegas a ese punto, lo único que hay que cambiar es `lib/db.js`
  (las funciones `readDB`/`writeDB`) para que apunten a Postgres/SQLite/etc.
  en vez del archivo — el resto de la app (rutas API, `dataService.js`,
  todas las pantallas) no necesita tocarse porque ya habla con esas dos
  funciones únicamente.

## Estructura

```
app/
  layout.jsx          Root layout, fuente, ThemeProvider
  page.jsx             Entrada de la app (antes App.jsx + main.jsx)
  globals.css          Tailwind v4 + estilos globales + modo oscuro
  api/
    system/route.js     GET/PUT/PATCH del documento del sistema
    sales/route.js       GET/POST/DELETE de ventas
    stock-entries/route.js  GET/POST/DELETE de entradas de stock
components/
  Header.jsx, Login.jsx, TabsNav.jsx, ProductModal.jsx, ...
  ui/                  Modal, Toast, ThemeToggle, ThemeProvider
  tabs/                Las 10 pestañas del sistema (Punto de Venta, Ventas
                        del Día, Almacén, Inventario, Reportes, Usuarios,
                        Calendario, Cierre Mensual...)
context/AppContext.jsx  Mismo Context API de siempre
lib/
  dataService.js       Antes hablaba con Firebase, ahora con /api/*
  db.js                Server-only: lee/escribe data/db.json
  helpers.js           Igual que antes (tickets, WhatsApp, folios...)
data/db.json           "Base de datos" en JSON — productos, usuarios,
                        ventas, entradas de inventario
```

## Notas

- Se removieron `firebase` y `react-router-dom` de las dependencias — ya no
  se usan.
- Las tarjetas de producto usan colores dinámicos (`from-${color}-100`, etc.)
  igual que en el proyecto original; `lib/tailwind-safelist.js` existe solo
  para que el compilador de Tailwind genere esas clases (nunca se importa
  en ningún componente, es puro "safelist").
- El logo y las imágenes de producto se siguen sirviendo desde Supabase
  Storage tal como en el original — no se movieron a este repo.
# Tortilleria_System_POS
