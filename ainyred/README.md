# Ainyred

**Anticipar · Comunicar · Coordinar · Crecer**

Ecosistema digital multisectorial para la comunicación, coordinación logística, articulación comercial y crecimiento de las MYPE de la región Cusco, Perú. Diseñado para operar ante interrupciones viales, emergencias climáticas y conectividad limitada.

> **Identificador técnico del proyecto:** `ainyred` · **Marca visible:** Ainyred.
>
> **Estado:** Fase 1 — prototipo funcional web/PWA con datos de demostración claramente etiquetados. No es un sistema en producción ni representa emergencias reales.

---

## 1. Qué está implementado

| Área | Estado |
|---|---|
| Identidad visual, logo y sistema de diseño | ✅ |
| Dashboard web personalizado por rol | ✅ |
| Registro, login demo, recuperación, roles múltiples | ✅ |
| Multilingüe ES / QU / EN con respaldo | ✅ (quechua = borrador) |
| Mapa interactivo esquemático + capas + fuentes | ✅ |
| Reporte de incidencias con GPS, foto y compresión (simulada) | ✅ |
| Validación de incidencias por entidad/administrador | ✅ |
| Solicitudes de transporte, ofertas, asignación, entregas | ✅ |
| Transporte compartido y comparación de ofertas | ✅ |
| Chat, grupos por sector/ruta, ubicación, emergencia, cola offline | ✅ |
| Directorio de proveedores y transportistas + documentos + niveles | ✅ |
| Mercado B2B/B2C, productos y necesidades comerciales | ✅ |
| Marketing: especialistas, cotizaciones, diagnóstico comercial | ✅ |
| Estadísticas medidas/estimadas, CSV/PDF con gating Premium | ✅ |
| Suscripciones freemium y estados | ✅ |
| Configuración, privacidad, exportación y eliminación de cuenta demo | ✅ |
| Panel administrativo azul/cian con CRUD de usuarios | ✅ |
| Fotos reales subidas y comprimidas (incidencias, perfil, productos) | ✅ (local) |
| Alertas sonoras + accesibilidad ampliada (texto, contraste, voz) | ✅ |
| Perfiles públicos de empresa y edición/portafolio del especialista | ✅ |
| Licitaciones, RNP, formalización e historial en Plan Plus | ✅ (demo) |
| Checkout demo con Yape, Plin, Interbank, BCP, BBVA, Scotiabank, Mercado Pago, Culqi y tarjeta | ✅ (simulado) |
| Red de productos: nodos, proveedores, distancias km y barras de cantidades | ✅ |
| Notificaciones de nuevas incidencias con sonido y aviso del sistema opcional | ✅ |
| Impacto acumulado, economía circular y logística inversa/colaborativa | ✅ |
| Referencias visuales ODS 13, 17 y 2 | ✅ (visual) |
| Base de datos Supabase + PostGIS + RLS (SQL) | ✅ (esquema listo) |
| PWA instalable (manifest + service worker en producción) | ✅ |
| Backend Supabase conectado al frontend | ⏳ adaptador local en Fase 1 |
| App nativa React Native/Expo | ⏳ siguiente entrega |
| Integraciones satelitales, WhatsApp y pagos reales | ⏳ requieren credenciales y validación |
| Modelo predictivo de riesgos | ⏳ no entrenado ni validado |

---

## 2. Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS 3.
- **Iconografía:** Lucide. Sin dependencias de UI externas (componentes propios accesibles).
- **Mapas:** MapLibre GL JS con imagen satelital de referencia (Esri World Imagery + etiquetas) y callejero OpenStreetMap; admite un estilo propio con `NEXT_PUBLIC_MAP_STYLE_URL`. Si las teselas no cargan, cae a la vista esquemática.
- **i18n:** diccionarios propios ES/QU/EN (compatibles conceptualmente con i18next).
- **Backend previsto:** Supabase (PostgreSQL + PostGIS, Auth, Storage, Realtime, RLS).
- **Procesamiento futuro:** Python/FastAPI + PyTorch para riesgo y detección de fraude.
- **Pruebas:** Vitest (dominio y datasets).

---

## 3. Inicio rápido

Requisitos: Node.js 20+ y npm.

```bash
cd ainyred
npm install
npm run dev
```

Abre <http://localhost:3000>. Serás redirigido a `/login`.

```bash
npm run typecheck   # TypeScript estricto
npm run lint        # ESLint (Next)
npm test            # Vitest — dominio, dataset y traducciones
npm run build       # build de producción
npm start           # servidor de producción

# Verificación end-to-end opcional (requiere Chrome instalado y el server en :3100)
npm run build
npx next start -p 3100
# en otra terminal:
npm run smoke       # inicia sesión demo y recorre los 13 módulos
npm run flows       # registro, incidencia, transporte y chat reales
```

`scripts/smoke.mjs` y `scripts/flows.mjs` usan `puppeteer-core` con Chrome del sistema. Puedes indicar otra ruta con `CHROME_PATH`.

> No se necesita `.env` para probar la demo. Copia `.env.example` a `.env.local` solo para integrar mapas, Supabase o servicios externos.

---

## 4. Cuentas de demostración

Cada rol tiene credenciales reales de demostración. La contraseña única es **`Ainyred2026!`**; los botones de la pantalla de login solo rellenan el correo y la contraseña (ya no inician sesión sin validar). Las contraseñas se derivan con **PBKDF2-SHA256 (120k iteraciones)** y la sesión usa un token aleatorio. En producción esta responsabilidad pasa a Supabase Auth.

| Rol | Nombre | Correo | Empresa |
|---|---|---|---|
| Empresario MYPE | María Quispe | maria@textilesqosqo.pe | Textiles Qosqo |
| Transportista | Julio Mamani | julio@transportesmamani.pe | Transportes Mamani |
| Proveedor | Rosa Huamán | rosa@agroandino.pe | Agro Andino |
| Productor | Celestino Auccapuma | celestino@cafequillabamba.pe | Café Quillabamba |
| Marketing | Diego Loayza | diego@estudiowari.pe | Estudio Wari |
| Entidad colaboradora | Lucía Ttito | lucia@muniurubamba.gob.pe | Muni. Urubamba |
| Administrador | Valeria Huamán | admin@ainyred.pe | Ainyred |

Los datos demo incluyen 50 MYPE adicionales, 20 transportistas, 30 proveedores, 15 especialistas, 10 solicitudes de transporte, 12 incidencias, 5 alertas climáticas, 14 empresas/marcas (formales e informales), 8 licitaciones, 8 postulaciones, historiales empresariales y 2 pagos Plus de demostración, con ubicaciones de Cusco, Urubamba, La Convención, Quispicanchi y alrededores. Las cuentas de María y administración tienen Plan Plus habilitado.

**Persistencia:** los cambios (reportes, mensajes, ofertas, documentos revisados, precios) se guardan en `localStorage` (`ainyred_state_v2`) y la sesión demo en una cookie `ainyred_session`. Puedes restablecer todo desde **Configuración → Restablecer datos de demostración**.

---

## 5. Módulos y rutas

| Ruta | Descripción |
|---|---|
| `/login`, `/registro`, `/recuperar` | Acceso guiado, idioma, roles, sector, términos |
| `/app` | Dashboard por rol, KPIs, mapa, incidencias, accesos rápidos |
| `/app/mapa` | Capas, fuentes, leyenda, alertas, detalle de incidencias |
| `/app/comunicacion` | Chat directo/grupal/pedido, offline, ubicación, emergencia |
| `/app/transporte` | Solicitudes, ofertas, contraofertas, entregas, compartido |
| `/app/incidencias` | Resiliencia climática: reporte de riesgos, filtros, validación y denuncias |
| `/app/proveedores` | Transportistas y proveedores, niveles, documentos |
| `/app/mercado` | Catálogo, necesidades, publicación |
| `/app/nodos` | Mapa de red de productos, proveedores, distancias y cantidades ofertadas |
| `/app/marketing` | Especialistas, diagnóstico, cotizaciones, recursos |
| `/app/licitaciones` | Licitaciones públicas, postulaciones, RNP, marcas formales/informales e historial |
| `/app/estadisticas` | Indicadores, gráficos, exportación Premium |
| `/app/suscripciones` | Planes, estado, pagos demo |
| `/app/configuracion` | Perfil, roles, idioma, tema, GPS, datos |
| `/app/ayuda` | FAQ, guías, emergencia, estado de integraciones |
| `/app/admin` | Usuarios, documentos, niveles, moderación, planes, denuncias, auditoría, integraciones |

Los botones sin backend real muestran un aviso explícito (“función pendiente de integración”) en lugar de simular una operación exitosa.

---

## 6. Arquitectura del repositorio

```
ainyred/
├─ src/
│  ├─ app/
│  │  ├─ (auth)/{login,registro,recuperar}/
│  │  ├─ app/ (shell + 12 módulos)
│  │  ├─ layout.tsx · providers.tsx · globals.css · manifest.ts
│  ├─ components/
│  │  ├─ app/ (sidebar, header, search, map, charts, mobile tabbar)
│  │  ├─ auth/ · brand/ · ui/ (botones, tarjetas, modal, toast…)
│  ├─ lib/
│  │  ├─ types.ts · demo-data.ts · store.tsx (adaptador demo)
│  │  ├─ geo.ts · labels.ts · utils.ts · use-query.ts
│  │  ├─ i18n/{es,en,qu,index} · theme.tsx
│  └─ middleware.ts (protección de /app por cookie demo)
├─ public/
│  ├─ icons/ · vendor/maplibre-gl.css · sw.js
├─ supabase/
│  ├─ migrations/0001_init.sql (tablas, índices, RLS, helpers)
│  └─ seed.sql (datos de referencia y muestra demo)
├─ tests/core.test.ts
├─ .env.example
└─ README.md
```

**Decisión de diseño:** un único dominio y un único store compartido por todos los módulos. La app móvil (React Native/Expo) reutilizará tipos, validaciones y contratos de datos; la misma base Supabase servirá a ambas.

Diagrama lógico:

```
Web (Next.js) ─┐
               ├─ Capa de dominio (tipos/validaciones) ─ Supabase (Auth + Postgres/PostGIS + Storage + Realtime)
Móvil (Expo) ──┘                                             │
                                                             └─ FastAPI/PyTorch (riesgo, fraude) — futuro
```

---

## 7. Internacionalización

- Diccionarios independientes en `src/lib/i18n/{es,en,qu}.ts`.
- Español es el idioma predeterminado; el selector aparece en login, registro, encabezado y configuración.
- El quechua Cusco-Collao está **marcado como borrador** en la interfaz hasta su revisión por hablantes competentes (estado administrable en el panel).
- Los estados, rutas, alertas y términos de suscripción se traducen por clave; no hay textos de interfaz codificados en los componentes principales.
- Existe una prueba que verifica paridad de claves ES/EN y que ninguna clave quechua quede huérfana.

---

## 8. Datos, offline y conectividad

- **Fase 1 (web):** el store persiste en `localStorage`; la cola de mensajes pendientes se marca como `pendiente` cuando el estado de conectividad es “sin conexión” y se sincroniza con el botón correspondiente.
- **Móvil previsto:** Expo SQLite + FileSystem para mensajes, fotos, coordenadas y recorridos; sincronización idempotente con `client_id` único.
- El indicador de conectividad se puede simular desde el encabezado. **El modo satelital solo se activa tras confirmación explícita** y se muestra como demo; nunca se presenta como un enlace satelital real.
- Fotos: la compresión se ejecuta realmente en el navegador con canvas en tres niveles (alta, estándar, original). Se pueden subir fotos de incidencias, foto de perfil y foto de producto; se guardan como data URL comprimida en el almacenamiento local de la demo. En producción se sustituirá por Supabase Storage + URLs firmadas.
- Alertas: al registrar una incidencia o publicar una alerta oficial se muestra un aviso visual y suena un tono (Web Audio) si el usuario mantiene activas las alertas sonoras. En producción el aviso multiusuario se distribuirá con Supabase Realtime / push.
- WhatsApp: los enlaces `wa.me` permiten compartir manualmente incidencias, alertas y conversaciones. El envío automático sigue dependiendo de WhatsApp Cloud API y credenciales.
- La PWA cachea el shell en producción (`public/sw.js`). No sustituye a SQLite ni garantiza sincronización de datos.

---

## 9. Mapas y fuentes satelitales/climáticas

- El mapa principal usa **MapLibre** con teselas satelitales de referencia de **Esri World Imagery** y etiquetas, o **OpenStreetMap** cuando la capa satelital está desactivada. Se muestran atribuciones y se advierte que **no es una transmisión en tiempo real**. Si la red falla, la vista esquemática actúa como respaldo.
- Para un estilo propio/vectorial: define `NEXT_PUBLIC_MAP_STYLE_URL` con un proveedor autorizado. La app carga MapLibre de forma dinámica y añade marcadores de incidencias.
- La capa satelital es de **referencia**; la fecha exacta depende del proveedor. No se presenta como monitoreo continuo ni como alerta oficial.
- Fuentes previstas y mostradas con vigencia y origen: NASA GPM (precipitación), Sentinel-1/2 (radar/multiespectral), NASA SRTM (relieve), SENAMHI (avisos), OpenStreetMap (cartografía), GPS/GNSS (dispositivos).
- El modelo de Deep Learning **no está entrenado ni validado**; no se muestran predicciones como si lo estuvieran.

---

## 10. Supabase (conexión prevista)

1. Crea un proyecto y habilita PostGIS.
2. Aplica `supabase/migrations/0001_init.sql` y `0002_licitaciones_plus.sql` (`supabase db push` o `psql -f`). El segundo agrega Plan Plus, tenders, postulaciones, RNP e historial empresarial.
3. Carga `supabase/seed.sql` para datos de referencia y muestra demo.
4. Configura `.env.local` con URL y claves.
5. Crea los buckets de Storage indicados al final de la migración; los documentos de identidad y vehiculares **deben ser privados** y servirse con URLs firmadas.
6. Sustituye el adaptador demo (`src/lib/store.tsx`) por consultas Supabase/RPC, manteniendo las mismas firmas de acciones. Los kilómetros viajados y los niveles deben calcularse en el backend (funciones SQL o Edge Functions), nunca desde el cliente.
7. Endurece RLS antes de producción: revisa las políticas de confirmación comunitaria, mensajes y entregas con pruebas adversariales.

> El prototipo no incluye credenciales ni claves. No se inventan APIs funcionales.

---

## 11. Seguridad y privacidad

- Autenticación demo con contraseñas PBKDF2-SHA256, comparación de longitud constante y cookie de sesión con token aleatorio. La cookie y el almacenamiento local siguen siendo del navegador (no httpOnly) porque es un prototipo. **Producción:** Supabase Auth con cookies httpOnly mediante `@supabase/ssr`, rate limiting y MFA.
- RLS habilitado en todas las tablas; helpers `is_admin()`, `has_role()`, `is_conversation_member()`.
- Documentos privados fuera de URLs públicas; acceso mediante URLs firmadas y auditoría.
- Ubicación GPS: consentimiento explícito, revocable, compartida solo durante servicios autorizados. No se publica la ubicación privada de transportistas.
- Validación de formularios en cliente y validaciones previstas en base de datos; los reportes nuevos quedan “pendientes”.
- Campo `deleted_at` y flujo de eliminación; en producción se conserva lo exigido legalmente.
- Denuncias de usuarios, información falsa y reclamos con revisión administrativa.
- Registro de acciones administrativas (`audit_logs`).
- Copias de seguridad: activar backups/PITR en Supabase y probar restauraciones antes del piloto. La demo no sustituye una estrategia de respaldo.
- Límites de solicitudes: aplicar rate limiting en Edge Functions / Vercel para auth, reportes y webhooks en producción.
- Datos personales tratados según la **Ley N.° 29733** (Perú); revisar consentimiento, finalidad y plazos antes del piloto.

---

## 12. Modelo de negocio

- **Normal (S/ 0):** registro, mapa de incidencias, alertas esenciales, comunicación y offline básico, directorio, solicitudes de transporte, los tres idiomas.
- **Premium (S/ 29.90 referencial):** perfil comercial avanzado, visibilidad identificada, estadísticas, reportes PDF/CSV, multi-usuario, historial ampliado, diagnóstico comercial y soporte prioritario.
- **Plan Plus (S/ 59.90 referencial):** todo Premium + licitaciones públicas, postulaciones con estado, RNP, formalización de marcas informales, historial empresarial y alertas de nuevas convocatorias.
- **Pagos de demostración:** checkout funcional con **Yape, Plin, Interbank, BCP, BBVA, Scotiabank, Mercado Pago, Culqi y tarjeta**; activa el plan y registra el pago con código de operación. No se cobra dinero real ni se almacenan tarjetas completas. La pasarela real requiere credenciales propias.
- **Las alertas esenciales de emergencia nunca se bloquean.**
- Precios, comisiones de marketing/logística y estados se configuran desde `/app/admin`.
- Checkout demo operativo con **Yape, Plin, Interbank, BCP, BBVA, Scotiabank, Mercado Pago, Culqi y tarjeta**: registra el pago de demostración, activa el plan y genera un código de operación. No se cobra dinero real ni se almacenan tarjetas completas.
- Pasarela real prevista: Culqi/Mercado Pago o APIs bancarias. Yape, Plin e Interbank aparecen como métodos de demostración hasta contar con credenciales y validación comercial.

---

## 13. Flujo experimental de WhatsApp

1. Un transportista envía texto, foto y ubicación a un número empresarial.
2. El backend recibe el webhook de WhatsApp Cloud API (verificación de token).
3. Se normaliza el mensaje y se crea una incidencia **pendiente de validación**.
4. La incidencia aparece en Ainyred y notifica a usuarios relevantes.

Sin `WHATSAPP_*` configurado, la interfaz muestra la integración como no configurada. No se simula una conexión activa.

---

## 14. Plan de validación satelital

1. Pruebas controladas de mensajes y coordenadas con Direct-to-Cell en campo (Entel / Starlink DTC según disponibilidad).
2. Validación de fotografías comprimidas y reintentos idempotentes.
3. Pruebas con internet satelital compartido (Starlink Mini) en puntos estratégicos y vehículos informantes.
4. Integración de WhatsApp Cloud API bajo conectividad satelital cuando el operador lo permita.
5. No se ofrecerá comercialmente hasta contar con resultados verificables y métricas documentadas.

**Estrategia de accesibilidad económica:** una red pequeña de transportistas informantes comparte reportes; no se exige a todas las MYPE contratar un operador satelital. La suscripción a Ainyred no incluye conectividad.

---

## 15. Identidad visual y logotipo

- **Concepto:** cuatro relevos/chevrones conectados forman una brújula-estrella; el centro es un nodo satelital. Representa cooperación, movimiento, monitoreo y crecimiento. Funciona como marca, favicon e icono de app.
- **Archivos:** `src/components/brand/logo.tsx`, `public/icons/icon.svg` e `icon-maskable.svg`. Para publicar en tiendas, exporta también PNG de 192×192 y 512×512 con la misma marca.
- **Tipografía:** Inter (Bold para títulos y cifras, Semibold para subtítulos, Medium para botones, Regular para texto).
- **Formas:** radios de 12–16 px, sombras suaves, espacios amplios, iconos Lucide, animaciones discretas y soporte claro/oscuro.

| Uso | HEX |
|---|---|
| Azul corporativo profundo | `#0A2A5E` |
| Azul principal | `#1350A6` |
| Azul tecnológico | `#2F80ED` |
| Azul claro / acento | `#C7DDFB` |
| Cian de acento (admin/satelital) | `#22D3EE` |
| Fondo | `#F2F6FC` |
| Tarjetas | `#FFFFFF` |
| Texto principal | `#1E293B` |
| Texto secundario | `#64748B` |
| Bordes | `#E2E8F0` |
| Satelital | `#2563EB` |
| Éxito | `#16A34A` |
| Advertencia | `#EAB308` |
| Emergencia | `#DC2626` |
| Sin verificar | `#94A3B8` |
| Premium | `#CA8A04` |

Moneda: **PEN (S/)** · Zona horaria: **America/Lima** · Idioma por defecto: **español**.

## 16. Accesibilidad y diseño

- Objetivo **WCAG 2.2 AA**: contraste, foco visible, navegación por teclado, etiquetas ARIA, iconos con texto, estados que no dependen solo del color.
- Botones y objetivos táctiles amplios; barra móvil inferior y botón flotante de reporte.
- Modo claro/oscuro; respeto a `prefers-reduced-motion`.
- Skip link, jerarquía de encabezados, diálogos con `role="dialog"`, región de mensajes con `aria-live`.
- Paleta: azul corporativo `#0A2A5E`, principal `#1350A6`, tecnológico `#2F80ED`, acento cian `#22D3EE`, fondo `#F2F6FC`, alertas verde/amarillo/rojo, azul satelital y dorado Premium. El **panel administrativo** usa una variante azul profunda/cian.
- Panel de accesibilidad: tamaño de texto (100/112/125 %), alto contraste, reducción de movimiento, subrayado de enlaces, lectura por voz, alertas sonoras y permiso para notificaciones del sistema.
- Las nuevas incidencias se detectan globalmente, reproducen el sonido de alerta y, si el navegador lo autoriza, muestran una notificación del sistema con el título y ubicación.
- CRUD disponible: productos (crear/editar/retirar), perfil y portafolio del especialista, perfiles públicos de empresa y usuarios desde administración.

---

## 17. Pruebas

```bash
npm test
```

Cobertura actual (19 pruebas): volúmenes del dataset demo, licitaciones/RNP/empresas, impacto acumulado y pagos, coherencia de sectores y niveles, distancias, colores de estados, exportación CSV, paridad de traducciones ES/EN, verificación PBKDF2 de las credenciales demo y cálculo de completitud de incidencias. Las pruebas de integración contra Supabase quedan para la siguiente fase.

---

## 18. Despliegue

- **Vercel** para el frontend (plan adecuado a uso comercial). Define las variables de entorno por separado para preview/producción.
- **Supabase** para base de datos, Auth, Storage y Realtime.
- **FastAPI/PyTorch** (cuando exista) en un host compatible con Python.
- No uses el modo demo en producción: desactiva los botones de credenciales de demostración, el adaptador local y las cuentas sembradas antes del piloto.

---

## 19. Limitaciones conocidas

- Sin backend conectado: la sincronización multiusuario real, el envío de correos/SMS, los pagos y las notificaciones push no están operativos.
- Las ubicaciones y distancias son demostrativas; el mapa por defecto es esquemático.
- Las imágenes se comprimen realmente y quedan en el navegador (data URL). No se comparten entre dispositivos hasta conectar Supabase Storage. El envío automático por WhatsApp sigue pendiente de la API oficial; los enlaces `wa.me` funcionan de forma manual.
- Los niveles de reputación se muestran y configuran, pero el cálculo antifraude definitivo debe ejecutarse en el servidor.
- El quechua requiere revisión lingüística.
- Las fotografías de referencia de la demo provienen de Unsplash y pravatar; en producción deben reemplazarse por material propio con derechos y consentimiento.
- Los métodos de pago Yape/Plin/Interbank/BCP/BBVA/Scotiabank y los logos son una representación de demostración. El cobro real requiere contrato y credenciales del banco o pasarela; la validación del Plan Plus y del RNP debe ejecutarse en backend/RLS antes de aceptar postulaciones.
- La imagen satelital usa teselas públicas de referencia de Esri/OpenStreetMap; revisar sus términos de uso antes de un despliegue comercial y preferir un estilo propio (`NEXT_PUBLIC_MAP_STYLE_URL`).
- Direct-to-Cell, WhatsApp y pasarelas de pago requieren configuración y validación externa.

---

## 20. Próximos pasos (roadmap)

- **Fase 2:** ofertas en tiempo real, seguimiento GPS, entregas, pagos, reputación transaccional.
- **Fase 3:** fuentes climáticas, capas satelitales, compresión real, pruebas DTC/Starlink, WhatsApp Cloud API.
- **Fase 4:** modelos de riesgo validados, recomendaciones comerciales, detección de fraude, expansión regional.
- **Móvil:** app Expo con Expo Router, Camera, Location, Image Manipulator, SQLite, FileSystem, Notifications y Localization.

---

## 21. Criterios de evaluación (foto analizada)

La captura compartida corresponde a una rúbrica de **Evaluación y premios en efectivo** (escala 1–5). Puntúa: comprensión y relevancia de la problemática **20 %**, innovación y creatividad **20 %**, impacto potencial y resiliencia **25 %**, viabilidad técnica y económica **20 %**, calidad de la solución y pitch **15 %**. Premios: S/ 2,000 (1.º), S/ 1,200 (2.º), S/ 800 (3.º), total S/ 4,000.

| Criterio | Cómo responde Ainyred | Estado honesto |
|---|---|---|
| Comprensión y relevancia (20 %) | MYPE de Cusco, rutas críticas, Fenómeno El Niño, conectividad limitada, tres sectores y alertas validadas por entidad. | Fuerte, basado en el problema planteado. |
| Innovación y creatividad (20 %) | Chat offline con prioridad de emergencia, reputación por km verificables, mapa satelital de referencia, diagnóstico comercial, multi-idioma ES/QU/EN y accesibilidad. | Funcional en demo; falta validación de campo. |
| Impacto y resiliencia (25 %) | Anticipa riesgos, coordina transporte compartido, articula mercado B2B y reduce costos logísticos. | Buena hipótesis; requiere piloto medido con MYPE reales. |
| Viabilidad técnica/económica (20 %) | Next.js/PWA + Supabase/PostGIS preparado, freemium S/ 0 y S/ 29.90, comisiones configurables. | Alta en arquitectura; backend real y pagos aún no conectados. |
| Calidad de la solución y pitch (15 %) | Sistema navegable con 13 módulos, pruebas y datos demo; identidad azul/cian; panel admin. | Sólido para demo; presentar resultados del piloto y guion de 5 minutos. |

**Conclusión:** la solución ya cubre la mayor parte de la rúbrica como prototipo demostrable. Para competir por los premios debe cerrarse la brecha de **validación real** (Supabase, pruebas satelitales, métricas de impacto y pitch con evidencia).

## 22. Aviso

Prototipo de demostración. Salvo indicación expresa, todos los nombres, empresas, transportistas, incidencias, alertas, pagos y conversaciones son ficticios. No deben usarse para decisiones de seguridad ni como fuente oficial de emergencias. Para emergencias reales, utiliza los números oficiales del Perú (105, 106, 116, 115).
