# PROMPT MAESTRO — DESARROLLO DE LA APP MÓVIL AINYRED (ANDROID STUDIO)

Actúa como un equipo senior de ingeniería Android, arquitectura de software, UX/UI, Supabase, geolocalización, accesibilidad y producto. Entrega una aplicación **nativa para Android** que funcione, se compile y se ejecute desde **Android Studio**, conectada al mismo backend de Ainyred que ya tiene la plataforma web.

No entregues una maqueta, una landing ni pseudocódigo. Entrega un proyecto completo, compilable y navegable, con datos demo funcionales y preparado para producción.

---

## 1. Contexto del producto

**Nombre:** Ainyred  
**Concepto:** Anticipar · Comunicar · Coordinar · Crecer  
**Mercado:** MYPE de la región Cusco, Perú: turismo, agroindustria y textil.  
**Problema:** deficiente comunicación, coordinación logística y articulación comercial ante El Niño, interrupciones viales y conectividad limitada.  
**Usuarios de campo:** transportistas, productores, empresarios, proveedores y especialistas en marketing.

La app móvil comparte con la web:

- La misma base de datos Supabase/PostgreSQL + PostGIS.
- El mismo sistema de autenticación y roles.
- Las mismas reglas de negocio, estados y permisos.
- Los mismos datos de demostración.

**No crear un backend ni una base de datos independiente.** La app móvil es otro cliente de Ainyred.

**Identificador de aplicación:** `pe.ainyred.app`  
**Nombre visible:** Ainyred.

---

## 2. Reglas obligatorias del proyecto

1. Desarrollar en **Android Studio** con **Kotlin** y **Jetpack Compose**. No usar React Native, Expo ni Flutter.
2. Proyecto Gradle Kotlin DSL, abre y compila directamente en Android Studio.
3. `minSdk 26`, `compileSdk` y `targetSdk` según la versión estable actual de Android Studio (35 o superior).
4. JDK 17 o superior. Kotlin estable, Compose BOM estable, Material 3.
5. Arquitectura limpia y modular, pero sin sobreingeniería. Código idiomático, testeable y mantenible.
6. Todos los botones deben ejecutar una acción real o mostrar claramente “función pendiente de integración”. No simular APIs como si estuvieran conectadas.
7. No inventar endpoints, claves ni credenciales. Configurar `local.properties`/BuildConfig y documentar cada integración pendiente.
8. No presentar datos ficticios como reales. En modo demo, mostrar la etiqueta **DEMO**.
9. No afirmar que existe conectividad satelital, pagos reales, WhatsApp automático o un modelo predictivo si no están configurados y validados.
10. La app debe funcionar sin conexión para las operaciones críticas y sincronizar después.
11. Diseño consistente con Ainyred: azul corporativo, tarjetas blancas, modo claro/oscuro y panel administrativo azul profundo/cian.
12. Accesibilidad completa: objetivo **WCAG 2.2 AA** adaptado a Android y TalkBack.
13. Idiomas: **español (predeterminado), quechua Cusco-Collao e inglés**. El quechua debe marcarse como borrador pendiente de revisión por hablantes competentes.
14. Entregar también:
    - README de instalación.
    - `local.properties.example`.
    - Instrucciones para ejecutar en emulador y dispositivo.
    - Credenciales demo.
    - Migraciones/SQL reutilizados.
    - Pruebas unitarias e instrumentadas básicas.
    - APK debug funcional.

---

## 3. Stack técnico exigido

- **Lenguaje:** Kotlin.
- **UI:** Jetpack Compose + Material 3.
- **Arquitectura:** MVVM + Clean Architecture ligera, StateFlow, corrutinas, casos de uso.
- **DI:** Hilt.
- **Navegación:** Navigation Compose con rutas tipadas.
- **Red:** Retrofit + OkHttp + kotlinx.serialization, o Ktor Client. Usar Supabase Kotlin SDK para Auth/PostgREST/Storage/Realtime.
- **Imágenes:** Coil.
- **Persistencia local:** Room (SQLite) + DataStore.
- **Trabajo en segundo plano:** WorkManager.
- **Mapas:** MapLibre Native Android.
- **Cámara:** CameraX.
- **Ubicación:** Fused Location Provider.
- **Permisos:** Activity Result APIs; no librerías abandonadas.
- **Notificaciones:** Firebase Cloud Messaging si está configurado; si no, notificaciones locales y Realtime. Documentar configuración.
- **Almacenamiento seguro:** Android Keystore + EncryptedSharedPreferences o DataStore cifrado.
- **Testing:** JUnit, Turbine, Room testing, MockWebServer, Compose UI Test, pruebas instrumentadas.
- **Gradle:** Version catalog `libs.versions.toml`.

Dependencias adicionales permitidas si aportan valor: Paging 3, Accompanist solo si sigue vigente, Supabase Realtime, WorkManager Hilt, MapLibre offline manager.

---

## 4. Modos de ejecución

Implementar dos modos controlados por build flavor o BuildConfig:

### `demo`
- Datos y autenticación de demostración locales.
- Permite probar toda la app sin credenciales externas.
- Datos claramente etiquetados.
- Repositorio local Room con seeds equivalentes a la web.
- Las operaciones se guardan localmente y se simula la sincronización.

### `production`
- Supabase Auth, PostgREST, Storage y Realtime reales.
- Variables desde `local.properties` o variables de entorno:
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
- Nunca incluir `service_role` en la app.
- Sin usuarios ni contraseñas hardcodeadas en release.
- Sin bypass de login.

**Cuentas demo:** contraseña única `Ainyred2026!`.
Correos:
- `maria@textilesqosqo.pe` (Empresaria, Plan Plus)
- `julio@transportesmamani.pe` (Transportista)
- `rosa@agroandino.pe` (Proveedora)
- `celestino@cafequillabamba.pe` (Productor)
- `diego@estudiowari.pe` (Marketing)
- `lucia@muniurubamba.gob.pe` (Entidad colaboradora)
- `admin@ainyred.pe` (Administrador, Plan Plus)

En producción, estas cuentas deben existir en Supabase con contraseñas creadas por seed seguro o invitación. No usar PBKDF2 local como autenticación de producción.

---

## 5. Identidad visual y sistema de diseño

- **Marca:** Ainyred, logotipo de cuatro relevos conectados en forma de brújula/estrella, nodo satelital central. Fondo azul oscuro y blanco.
- **Tipografía:** Inter incluida como recurso local (Bold, SemiBold, Medium, Regular).
- **Paleta:**
  - Azul corporativo profundo `#0A2A5E`
  - Azul principal `#1350A6`
  - Azul tecnológico `#2F80ED`
  - Azul claro `#C7DDFB`
  - Cian de acento `#22D3EE`
  - Fondo `#F2F6FC`
  - Tarjetas `#FFFFFF`
  - Texto principal `#0F172A`
  - Texto secundario `#64748B`
  - Bordes `#E2E8F0`
  - Éxito `#16A34A`
  - Advertencia `#EAB308`
  - Emergencia `#DC2626`
  - No verificado `#94A3B8`
  - Premium `#CA8A04`
- **Componentes:** radios 12–16 dp, sombras suaves, espacios 8/16/24 dp, iconos Material/Lucide equivalentes, botones grandes.
- **Tema oscuro** completo.
- **Logo adaptativo** para launcher, splash screen y notificaciones.
- **Panel administrador:** azul profundo/cian, visualmente diferenciado.
- No usar degradados excesivos ni animaciones innecesarias.
- Respetar `prefers-reduced-motion` en Android mediante configuración de animaciones.

---

## 6. Roles y accesos

Implementar roles múltiples:

- Empresario MYPE.
- Transportista.
- Productor.
- Proveedor.
- Especialista en marketing.
- Entidad colaboradora.
- Administrador general.

Cada rol tiene navegación y acciones específicas. Un usuario puede tener varios roles.

**Reglas:**
- Solo administración puede moderar usuarios, documentos, licitaciones globales, planes y denuncias.
- Entidad colaboradora puede validar incidencias y publicar alertas oficiales.
- Transportista puede ofertar transporte y registrar recorridos.
- Solo Plan Plus puede postular a licitaciones y gestionar RNP.
- Administración puede gestionar todo.
- Validar permisos también en Supabase con RLS; no confiar solo en la UI.
- Proteger rutas y acciones; mostrar mensajes claros si falta permiso o plan.

---

## 7. Navegación móvil

**Bottom navigation:** Inicio · Mapa · Comunicación · Servicios · Perfil.  
**FAB central/destacado:** Reportar incidencia.

**Servicios** agrupa Transporte, Proveedores, Mercado, Marketing y Licitaciones.  
**Perfil** agrupa Configuración, Suscripción, Ayuda, Administración (si aplica) y accesibilidad.

**Pantallas mínimas:**

1. Splash + verificación de sesión.
2. Login.
3. Registro guiado en 3 pasos.
4. Recuperación de contraseña.
5. Inicio / dashboard.
6. Mapa.
7. Comunicación: lista y conversación.
8. Incidencias: lista, reporte y detalle.
9. Transporte: solicitudes, detalle, ofertas, viaje.
10. Proveedores y reputación.
11. Mercado: productos, detalle, publicación.
12. Marketing: especialistas, perfil, diagnóstico, solicitudes.
13. Licitaciones y RNP (Plan Plus).
14. Suscripciones y checkout.
15. Configuración y accesibilidad.
16. Notificaciones.
17. Ayuda y protocolo de emergencia.
18. Administración esencial: documentos, incidencias, licitaciones/RNP, denuncias y usuarios.

**Reglas UI:**
- Sin pantallas vacías: estados vacíos con instrucciones.
- Estados de carga: skeletons o shimmer.
- Manejo de errores visible.
- Confirmaciones para acciones destructivas.
- Pull to refresh donde corresponda.
- Deep links: `ainyred://incidencias/{id}`, `ainyred://licitaciones/{id}`, `ainyred://chat/{id}`.
- No usar WebView para módulos principales; sí para checkout hosted si se decide.

---

## 8. Módulos funcionales

### 8.1 Autenticación y registro
- Login con correo/contraseña mediante Supabase Auth.
- Registro: nombre, correo o teléfono si está configurado, contraseña, empresa, sector, rol, idioma y términos.
- Recuperación de contraseña real (Supabase).
- Selector ES/QU/EN en login, registro y configuración.
- Persistencia segura del token.
- Refresh automático y logout.
- No permitir autoregistro como administrador.

### 8.2 Inicio / dashboard
- Saludo personalizado y rol.
- Estado de conectividad.
- KPIs por rol: alertas, incidencias cercanas, transportes, ofertas, entregas, proveedores, RNP/licitaciones si Plus.
- Mapa resumido.
- Alertas e incidencias recientes.
- Accesos rápidos: reportar, solicitar transporte, buscar proveedor, marketing, licitaciones.
- Reportes pendientes de sincronización.
- Servicios activos.

### 8.3 Mapa
- MapLibre Native.
- Estilo con imagen satelital de referencia y callejero OSM, con atribución visible.
- Capas: carreteras, satélite, precipitaciones, relieve, pendientes, zonas de deslizamiento, incidencias, alertas, transportistas, rutas alternativas.
- Fuente, fecha y vigencia por capa.
- Diferenciar riesgo estimado, incidencia reportada, verificada y alerta oficial.
- No presentar como transmisión continua en tiempo real.
- Marcadores por estado; detalle al tocar.
- Cache de zonas vistas y fallback visual si no hay red.
- No mostrar satélite activo si no hay teselas cargadas.

### 8.4 Incidencias
- Formulario en pocos pasos: tipo, gravedad, ruta, lugar, descripción, foto CameraX, GPS, compresión.
- Medidor de completitud: tipo, descripción, ruta, lugar, GPS, foto, gravedad y confirmación final.
- Confirmación explícita “información completa y segura”.
- Estados: pendiente, comunidad, confirmada, validada, resuelta, desactualizada.
- Confirmaciones de la comunidad y denuncia de información falsa.
- Fotografías con 3 niveles: alta 20–50 KB, estándar 100–200 KB, original.
- Guardar en cola offline con coordenadas y fotos.
- Sincronizar automáticamente con WorkManager.
- Al registrar una incidencia: sonido/sirena si el usuario lo tiene activo + notificación local + aviso visual. Respetar modo silencio y accesibilidad.
- Compartir por WhatsApp con enlace `wa.me` y texto de alerta. No simular envío automático.
- Mapa y detalle con foto, coordenadas, estado y completitud.

### 8.5 Comunicación
- Chat 1:1, grupos por sector, rutas, pedidos y emergencia.
- Mensajes de texto, imagen, audio y ubicación.
- Prioridad de emergencia y coordenadas.
- Confirmación de envío y recepción.
- Cola offline en Room, idempotencia con `clientId`, reintentos y sin duplicados.
- Búsqueda, historial, bloqueo y denuncia.
- Bloquear/reportar con acciones reales o aviso claro si requiere backend.
- Realtime con Supabase cuando esté configurado.
- WhatsApp como complemento manual; integración automática solo mediante backend y API oficial.
- Notificaciones de nuevos mensajes.

### 8.6 Transporte
- Solicitud: origen, destino, fecha/hora, tipo, carga, peso, volumen, pasajeros, precio, descripción y transporte compartido.
- Ofertas de transportistas: precio, ETA, nota, aceptar/rechazar/contraoferta.
- Comparación por precio, reputación, nivel y vehículo.
- Inicio de servicio, recogida, seguimiento GPS autorizado, distancia, llegada, entrega, evidencia fotográfica y calificación.
- Seguimiento solo con consentimiento y durante el servicio; notificación persistente si hay ubicación en segundo plano.
- Registro de kilometraje verificado desde backend; nunca sumar km desde el cliente.
- Transporte compartido y consolidación de cargas.
- Cálculo de distancia aproximada y visualización.

### 8.7 Proveedores y reputación
- Directorio de transportistas, proveedores y servicios.
- Perfil público, especialidad, servicios, precios referenciales, documentación verificada, experiencia y calificaciones.
- Niveles 0 a 5: Registrado, Verificado, Bronce, Plata, Oro, Élite.
- Los niveles no se compran; dependen de RNP/documentos y km verificados.
- Mostrar progreso al siguiente nivel.
- Diferenciar verificación documental de reputación comercial.
- Adjuntar documentos con permisos, cámara/archivo y almacenamiento privado.
- Administración revisa documentos.
- Contacto directo por chat.

### 8.8 Mercado empresarial
- Catálogo de productos y servicios por sector.
- Filtros por ubicación, categoría, precio, disponibilidad y reputación.
- Publicar/editar/retirar productos propios.
- Subida de foto comprimida.
- Perfil público de empresa.
- Solicitudes de compra.
- Contacto por chat.
- Mostrar perfiles patrocinados identificados.

### 8.9 Marketing
- Directorio de especialistas con foto, especialidad, experiencia, portafolio, paquetes, precio desde, modalidad, sectores y rating.
- Diagnóstico comercial breve y recomendaciones.
- Solicitar cotización.
- “Mis solicitudes”.
- Perfil de especialista editable y portafolio (si el usuario es marketing).
- Recursos educativos.
- Distinguir patrocinados.

### 8.10 Licitaciones y RNP — Plan Plus
- Módulo bloqueado para Normal/Premium con vista previa y CTA a Plan Plus.
- Cupos: ver licitaciones por estado, entidad, monto, fecha límite, requisitos y RNP obligatorio.
- Postular solo si la empresa es formal, tiene RNP vigente y plan Plus.
- Formulario de oferta: monto y propuesta.
- Mis postulaciones con estados.
- Directorio de empresas/marcas formales, informales y en proceso.
- Registrar RNP por empresa.
- Solicitar formalización y permitir a administración validarla.
- Historial empresarial por empresa.
- Alertas de nuevas licitaciones.
- Administración: CRUD de licitaciones, requisitos, estados, revisión de RNP y formalización.
- Validar también en backend/RLS; no confiar en el cliente.
- No prometer que la formalización es automática; requiere documentación y revisión.

### 8.11 Suscripciones y pagos
- Planes Normal, Premium y Plus con precios desde settings.
- Estado: activa, pendiente, vencida, cancelada, prueba.
- Checkout de demostración con métodos: Yape, Plin, Interbank, BCP, BBVA, Scotiabank, Mercado Pago, Culqi y tarjeta.
- Usar representaciones visuales de logos en demo; para producción, assets autorizados.
- Pagos:
  - No procesar cobros reales en modo demo.
  - En producción, abrir checkout alojado/WebView del proveedor o SDK oficial según corresponda.
  - No almacenar datos completos de tarjeta.
  - Registrar pago, estado y comprobante en Supabase.
  - Yape/Plin: mostrar QR, validar código de operación y conciliar por backend. No simular pago real.
- La activación del plan debe ocurrir en backend tras confirmación del pago.
- Historial de pagos.
- Alertas esenciales nunca se bloquean.
- No usar textos “pago exitoso” si el pago no fue validado.

### 8.12 Estadísticas
- Vista móvil resumida: incidentes, entregas, km, costos, puntualidad, proveedores, ahorros estimados.
- Diferenciar medido vs estimado.
- Gráficos ligeros (línea, barra, dona).
- Filtros de período/sector/ubicación.
- Exportación Premium: compartir PDF/CSV generado o abrir enlace firmado.
- No inventar datos de producción.

### 8.13 Configuración y privacidad
- Foto de perfil.
- Datos personales y empresa.
- Roles múltiples.
- Idioma.
- Tema.
- Fuente de texto, alto contraste, reducción de movimiento, alertas sonoras, lectura por voz (TTS).
- Consentimiento GPS y revocación.
- Notificaciones.
- Exportación de datos.
- Eliminación de cuenta con confirmación.
- Cierre de sesión.
- Política de privacidad y términos.
- Gestión de sesiones.

### 8.14 Administración móvil esencial
- Usuarios y roles.
- Revisión de documentos y RNP.
- Moderación de incidencias.
- Licitaciones/CRUD.
- Denuncias.
- Planes y precios solo lectura o edición según permisos.
- Auditoría básica.
- Las funciones avanzadas de contenido/traducciones pueden quedar en web, con enlaces.

### 8.15 Ayuda y emergencia
- FAQ.
- Guías rápidas.
- Instrucciones de emergencia y números oficiales de Perú.
- Estado de integraciones: WhatsApp, mapas, satélite, pagos.
- No usar la app durante la conducción.
- Reportar solo si es seguro.

---

## 9. Funcionamiento offline y sincronización

Requisitos obligatorios:

- Room como fuente local de verdad para las operaciones en campo.
- Las pantallas críticas deben abrir sin conexión: inicio, incidencias, mensajes, viajes, mapa cacheado, datos descargados.
- Cola local con:
  - `localId`, `serverId`, `entity`, `operation`, `payload`, `status`, `attempts`, `lastError`, `createdAt`, `updatedAt`, `clientId`.
- Idempotencia mediante UUID por operación para evitar duplicados.
- WorkManager con restricciones de red, backoff exponencial y reintentos manuales.
- Prioridad: emergencias, coordenadas y texto antes que fotos/audios grandes.
- Sincronización de imágenes a Supabase Storage; guardar ruta y URL firmada, no base64 en la base.
- Compresión real con CameraX/ImageDecoder/Android Graphics; conservar calidad suficiente.
- Mostrar claramente:
  - Pendiente de envío.
  - Enviado.
  - Entregado.
  - Fallo con reintento.
- Fecha/hora de última sincronización.
- Resolver conflictos de forma determinista; no sobrescribir silenciosamente datos de servidor.
- No perder datos si la app se cierra o reinicia.
- Pruebas de avión: activar modo avión, crear incidencia con foto, escribir mensaje, cerrar app, abrir, recuperar conexión y verificar sincronización sin duplicados.

---

## 10. Conectividad y satélite

Mostrar uno de estos estados, sin falsear:

1. **Internet convencional** (Wi-Fi/4G/5G).
2. **Satelital confirmado** solo si el usuario/operador confirma técnicamente el enlace.
3. **Conexión limitada**.
4. **Sin conexión**.

Reglas:
- No detectar “satélite” por estar en Wi-Fi o por usar Starlink Mini: debe existir confirmación de enlace.
- Direct-to-Cell: modo experimental. No afirmar que funciona hasta pruebas reales con operador compatible.
- Priorizar texto, coordenadas y mensajes compactos.
- Reducir payload y llamadas.
- Reintentos y confirmaciones.
- Permitir modo “reportante estratégico” y conectividad compartida.
- No exigir a todas las MYPE contratar satélite.
- Documentar el plan de pruebas de campo y un interruptor de configuración.

---

## 11. Notificaciones y alertas

- NotificationChannels:
  - Emergencia (alta importancia, sonido, vibración).
  - Incidencias.
  - Transporte.
  - Comercial.
  - Sistema.
- Sonido al registrar incidencia y al recibir una alerta oficial si el usuario lo permite.
- Notificación visible y accesible, no solo sonido.
- Acción “Ver” y “Silenciar”.
- Respetar no molestar, volumen y ajustes del sistema.
- Usar FCM con backend/Edge Function si se configura.
- Si no hay FCM, usar Supabase Realtime + notificaciones locales.
- Programar recordatorios de viajes/licitaciones con WorkManager.
- No simular notificaciones de emergencia reales.

---

## 12. WhatsApp

- Compartir incidencias, alertas y conversaciones con `Intent.ACTION_SEND` y enlaces `wa.me`.
- WhatsApp Business API automática solo en backend/Edge Function con:
  - Token verificado.
  - Webhook.
  - Plantillas aprobadas.
- Mostrar “No configurado” si faltan credenciales.
- No declarar integración activa sin pruebas.

---

## 13. Accesibilidad — objetivo WCAG 2.2 AA

- TalkBack: etiquetas, roles, estados y orden lógico.
- Objetivos táctiles de al menos 48 dp.
- Texto escalable en `sp`, sin alturas fijas que rompan el layout.
- Contraste suficiente en claro/oscuro.
- No depender solo del color: texto + icono + estado.
- Soporte de fuente grande del sistema.
- Botones con contenido descriptivo y `contentDescription`.
- Formularios con errores anunciados (`liveRegion`/semantics).
- Navegación por teclado/switch access en lo posible.
- Animaciones reducibles y respeto a configuración del sistema.
- Alertas sonoras y hápticas configurables.
- Lectura por TTS opcional.
- Subtítulos/transcripción para audios si se implementa (o indicar pendiente).
- Modo claro/oscuro.
- Todos los estados vacíos, de carga y error accesibles.
- Pruebas con TalkBack y tamaño de fuente 200 %.

---

## 14. Internacionalización

- `values/strings.xml` (español).
- `values-en/strings.xml`.
- `values-qu/strings.xml` (borrador, revisión pendiente).
- No hardcodear textos de UI.
- Fechas, números y moneda PEN con `Locale`/`NumberFormat`.
- Zona horaria `America/Lima`.
- Selector de idioma persistente.
- Cambio de idioma sin reiniciar toda la app si es posible.
- Traducir estados, botones, errores, notificaciones, alertas y checkout.
- Mostrar aviso cuando se use quechua en borrador.

---

## 15. Seguridad y privacidad

- Supabase Auth con tokens seguros; refresh y logout.
- Almacenamiento cifrado con Keystore/EncryptedSharedPreferences.
- Nunca guardar `service_role` en la app.
- Variables de entorno en `local.properties`, no en Git.
- RLS en todas las tablas; validar permisos en servidor.
- URLs firmadas para documentos y fotos privadas.
- Ubicación solo con consentimiento explícito y durante servicios autorizados.
- Foreground service para ubicación en segundo plano, con notificación clara.
- Revocación de permisos.
- Límite de tamaño/tipo de archivos.
- Comprimir imágenes antes de subir.
- Sanitizar textos y validar formularios.
- No registrar datos sensibles en logs.
- Protección contra capturas en pantallas sensibles si aplica.
- Eliminación de cuenta y exportación de datos.
- Cumplir Ley peruana N.° 29733 y buenas prácticas de Play Store.
- No almacenar datos completos de tarjetas.
- No simular pagos reales.
- Bloqueo de usuarios y denuncias.
- Copias de seguridad/restauración documentadas.

---

## 16. Arquitectura y estructura sugerida

```
ainyred-android/
├─ app/
│  ├─ build.gradle.kts
│  └─ src/main/
│     ├─ AndroidManifest.xml
│     ├─ java/pe/ainyred/app/
│     │  ├─ AinyredApp.kt
│     │  ├─ MainActivity.kt
│     │  ├─ core/ (auth, network, database, datastore, design, media, location, sync)
│     │  ├─ data/ (repositorios, dto, mappers)
│     │  ├─ domain/ (modelos, casos de uso)
│     │  ├─ feature/ (auth, dashboard, map, incidents, chat, transport,
│     │  │            providers, market, marketing, tenders, payments,
│     │  │            settings, admin, help)
│     │  └─ navigation/
│     └─ res/ (drawable, mipmap, values, values-en, values-qu, font)
├─ gradle/libs.versions.toml
├─ local.properties.example
├─ README.md
└─ docs/
```

Reglas:

- Una sola app Android.
- Módulos feature separados por paquete; no hace falta multi-módulo Gradle inicial.
- Repositorios por dominio.
- Modelos de dominio sin dependencias de Android.
- Room solo para lo necesario offline.
- DTOs de Supabase separados de modelos de UI.
- Errores tipados (`AppError`), no mensajes sueltos.
- Estado de UI inmutable.
- Sin lógica de negocio en Composables.
- Sin llamadas de red desde la UI.
- Inyección con Hilt.
- Feature flags para Plus, pagos reales, WhatsApp, satélite y mapas.

---

## 17. Backend y contratos

- Usar el esquema SQL existente de Ainyred:
  - `supabase/migrations/0001_init.sql`
  - `supabase/migrations/0002_licitaciones_plus.sql`
- Tablas principales ya definidas: profiles, roles, user_roles, companies, drivers, vehicles, incidencias, transport, providers, products, marketing, tenders, tender_bids, company_rnp_records, company_history_events, conversations, messages, payments, subscriptions, disputes, audit_logs, app_settings.
- No inventar tablas si ya existen; si falta un campo, crear migración nueva documentada.
- Storage buckets:
  - avatars (público)
  - incident-media (público o firmado según política)
  - driver-documents (privado)
  - provider-documents (privado)
  - portfolios (público)
  - rnp-documents (privado)
- URLs firmadas para documentos privados.
- Edge Functions necesarias (documentar si faltan):
  - WhatsApp webhook.
  - Verificación de postulación Plus/formal/RNP.
  - Confirmación de pago.
  - Cálculo de niveles/km.
  - Notificaciones push.
- RLS consistente con la web.
- No usar claves secretas en la app.
- Si no hay credenciales, modo demo funcional y avisos explícitos.

---

## 18. Datos demo

Debe existir una semilla local para modo demo con:

- 7 usuarios/roles.
- 50 MYPE.
- 20 transportistas.
- 30 proveedores.
- 15 especialistas.
- 10 solicitudes de transporte.
- 12 incidencias con fotos de referencia.
- 5 alertas climáticas.
- 14 empresas/marcas formales e informales.
- 8 licitaciones.
- 8 postulaciones.
- Historiales por empresa.
- Conversaciones y mensajes.
- Productos, solicitudes comerciales.
- Pagos Plus demo.
- Planes Normal, Premium y Plus.

Ubicaciones: Cusco, Urubamba, Ollantaytambo, Pisac, Calca, Quillabamba, Santa Teresa, Sicuani, Quispicanchi, Paucartambo.

Todo dato ficticio debe llevar marca DEMO y no representar emergencias reales.

---

## 19. Criterios de aceptación obligatorios

La app se considera terminada solo si:

1. Abre en Android Studio y compila con `./gradlew assembleDebug`.
2. Se instala y ejecuta en emulador y/o dispositivo.
3. Login demo con los 7 roles funciona.
4. Modo demo funciona sin Supabase.
5. Modo producción se conecta a Supabase si hay credenciales.
6. Registro, recuperación y logout funcionan.
7. Dashboard muestra datos según rol.
8. Mapa carga con atribución y capas; fallback si no hay red; no afirma satélite falso.
9. Se reporta una incidencia con foto real, GPS y compresión.
10. La incidencia queda completa al 100 % cuando se confirma.
11. Suena/vibra la alerta al reportar si está activo.
12. En modo avión se guarda incidencia + foto; al reconectar sincroniza sin duplicados.
13. Chat envía texto, imagen, audio y ubicación; cola offline; sin duplicados.
14. Transporte: solicitud, oferta, aceptación, viaje, entrega y calificación.
15. Proveedores/reputación y niveles visibles.
16. Mercado: publicar, editar, retirar producto con foto.
17. Marketing: perfil, diagnóstico, cotización.
18. Licitaciones: Normal/Premium bloqueado; Plus permite postular; RNP y formalización; historial.
19. RNP: CRUD con estados y documento privado.
20. Checkout demo Yape/Plin/Interbank/BCP/BBVA/Scotiabank/Mercado Pago/Culqi/tarjeta activa plan y registra pago.
21. Checkout real no simula cobro sin proveedor; muestra configuración pendiente.
22. Idiomas ES/QU/EN sin textos hardcodeados.
23. TalkBack, fuente grande y alto contraste funcionan.
24. Permisos de cámara/ubicación/notificaciones se solicitan en contexto y pueden revocarse.
25. No hay secretos en el repositorio.
26. Tests unitarios e instrumentados pasan; README permite ejecutar desde cero.
27. Todos los botones tienen acción o aviso de integración pendiente.
28. No hay crashes en flujos críticos.

---

## 20. Entrega esperada

Entrega:

- Código completo del proyecto Android Studio.
- `app/build.gradle.kts` y version catalog.
- AndroidManifest con permisos justificados.
- Recursos de marca, logo adaptativo, splash y fuente Inter.
- Strings ES/QU/EN.
- Room schema + seeds demo.
- Repositorios Supabase y modo demo.
- WorkManager + sincronización.
- MapLibre + cámara + GPS + compresión.
- Notificaciones y alertas sonoras.
- Checkout demo y estructura de pago real.
- Módulo de licitaciones/RNP.
- Panel admin esencial.
- Tests.
- README con:
  - Requisitos.
  - Cómo abrir en Android Studio.
  - Cómo configurar `local.properties`.
  - Cómo ejecutar demo.
  - Cómo conectar Supabase.
  - Cómo probar sin conexión.
  - Limitaciones y pendientes.
- `.gitignore` correcto.
- APK debug de demostración.

---

## 21. Orden de implementación

1. Proyecto Gradle + Compose + tema Ainyred + navegación + strings.
2. Modo demo + Room + seeds + autenticación demo.
3. Supabase Auth y repositorios production.
4. Dashboard, navegación y perfil.
5. Incidencias con cámara, GPS, compresión, offline y sonido.
6. Comunicación con cola offline.
7. Mapa MapLibre con capas y fallback.
8. Transporte y seguimiento.
9. Proveedores, reputación, mercado y marketing.
10. Licitaciones/RNP + Plan Plus.
11. Suscripciones/checkout demo + estructura de pago real.
12. Administración esencial.
13. Accesibilidad, TalkBack y pruebas.
14. Optimización, documentación y APK.

Implementa por fases funcionales. Después de cada fase, compila y corrige. No dejes pantallas de maqueta.

---

## 22. Prohibiciones explícitas

- No React Native, Expo, Flutter ni web wrapper como app principal.
- No backend alternativo.
- No otra base de datos para producción.
- No hardcodear credenciales de producción.
- No simular pagos reales.
- No afirmar conexión satelital sin confirmación técnica.
- No afirmar WhatsApp automático sin API oficial configurada.
- No afirmar que un modelo de IA está entrenado/validado si no lo está.
- No almacenar datos completos de tarjetas.
- No publicar documentos privados con URLs públicas.
- No inventar endpoints, tokens ni respuestas de API.
- No usar datos ficticios como reales.
- No dejar botones sin acción o sin aviso.
- No ignorar accesibilidad ni los tres idiomas.
- No ignorar el funcionamiento offline.

---

## 23. Instrucción final

Comienza entregando la arquitectura Android, el modelo de datos local, la estructura de paquetes, el sistema de diseño y la navegación. Luego implementa el modo demo funcional y el flujo crítico de incidencias offline. Continúa con el resto de módulos, validando permisos, Plan Plus, RNP/licitaciones, pagos demo, accesibilidad y conectividad.

El resultado debe ser **Ainyred para Android**: una app nativa profesional, moderna, accesible, funcional y lista para una prueba piloto en Cusco.
