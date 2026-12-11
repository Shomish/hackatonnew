-- =============================================================================
-- Ainyred — SEMILLAS DE DEMOSTRACIÓN
-- Independiente de las migraciones. Todo dato es ficticio y está etiquetado
-- como demostración. No representa emergencias reales.
--
-- Nota: el prototipo web de Fase 1 usa un adaptador de datos local con 50 MYPE,
-- 20 transportistas, 30 proveedores y 15 especialistas. Este archivo siembra la
-- base de referencia y una muestra geográfica para el entorno Supabase.
-- Los perfiles de auth.users se crean al registrarse desde la app.
-- =============================================================================

insert into public.sectors (id, name, description, sort_order) values
  ('turismo', 'Turismo', 'Agencias, operadores, guías, hospedajes y restaurantes.', 1),
  ('agroindustria', 'Agroindustria y agropecuario', 'Café, cacao, frutas, insumos y productos procesados.', 2),
  ('textil', 'Textil', 'Fibra de alpaca, artesanías, prendas y confección.', 3)
on conflict (id) do nothing;

insert into public.roles (key, name, description) values
  ('empresario', 'Empresario MYPE', 'Contrata servicios y gestiona pedidos.'),
  ('transportista', 'Transportista', 'Recibe solicitudes, oferta precios y registra recorridos.'),
  ('productor', 'Productor', 'Publica productos y coordina entregas.'),
  ('proveedor', 'Proveedor', 'Publica servicios y gestiona solicitudes.'),
  ('marketing', 'Especialista en marketing', 'Ofrece servicios digitales y recibe cotizaciones.'),
  ('entidad', 'Entidad colaboradora', 'Valida incidencias y publica alertas oficiales.'),
  ('admin', 'Administrador general', 'Gestiona usuarios, documentos, planes y denuncias.')
on conflict (key) do nothing;

insert into public.plans (id, name, price, features) values
  ('normal', 'Normal', 0, '["subs.freeFeature1","subs.freeFeature2","subs.freeFeature3","subs.freeFeature4","subs.freeFeature5"]'::jsonb),
  ('premium', 'Premium Empresarial', 29.90, '["subs.premiumFeature1","subs.premiumFeature2","subs.premiumFeature3","subs.premiumFeature4","subs.premiumFeature5"]'::jsonb),
  ('plus', 'Plus Licitaciones', 59.90, '["subs.plusFeature1","subs.plusFeature2","subs.plusFeature3","subs.plusFeature4","subs.plusFeature5","subs.plusFeature6"]'::jsonb)
on conflict (id) do update set price = excluded.price, features = excluded.features;

insert into public.driver_levels (level, name, km_required, trips_required, min_rating) values
  (0, 'Registrado', 0, 0, 0.0),
  (1, 'Verificado', 50, 0, 0.0),
  (2, 'Bronce', 50, 1, 3.5),
  (3, 'Plata', 500, 10, 4.0),
  (4, 'Oro', 2000, 40, 4.3),
  (5, 'Élite', 5000, 100, 4.6)
on conflict (level) do update
  set name = excluded.name,
      km_required = excluded.km_required,
      trips_required = excluded.trips_required,
      min_rating = excluded.min_rating;

insert into public.app_settings (key, value) values
  ('commission_marketing', '{"percent": 8}'::jsonb),
  ('commission_logistics', '{"percent": 5}'::jsonb),
  ('quechua_review_status', '{"status": "borrador"}'::jsonb),
  ('whatsapp_connected', '{"enabled": false}'::jsonb),
  ('satellite_test_mode', '{"mode": "no_iniciado"}'::jsonb)
on conflict (key) do nothing;

insert into public.companies (name, sector_id, address, location, verified) values
  ('Textiles Qosqo', 'textil', 'Cusco', ST_SetSRID(ST_MakePoint(-71.9675, -13.5319), 4326)::geography, true),
  ('Café Valle Sagrado', 'agroindustria', 'Urubamba', ST_SetSRID(ST_MakePoint(-72.1161, -13.3042), 4326)::geography, true),
  ('Agencia Inka Trails', 'turismo', 'Cusco', ST_SetSRID(ST_MakePoint(-71.9780, -13.5220), 4326)::geography, false)
on conflict do nothing;

insert into public.providers (sector_id, specialty, price_from, price_unit, years_experience, services_completed, rating, reviews_count, verified, available) values
  ('agroindustria', 'Café de especialidad', 32, 'por kg', 6, 48, 4.8, 21, true, true),
  ('textil', 'Fibra de alpaca', 120, 'por kg', 9, 63, 4.7, 34, true, true),
  ('turismo', 'Operador turístico', 120, 'por persona', 4, 27, 4.6, 15, false, true)
on conflict do nothing;

insert into public.products (sector_id, title, category, price, unit, quantity_available, location, available) values
  ('agroindustria', 'Café orgánico de Quillabamba', 'Café', 32, 'kg', 450, ST_SetSRID(ST_MakePoint(-72.6931, -12.8633), 4326)::geography, true),
  ('textil', 'Chompas de alpaca', 'Prendas textiles', 180, 'unidad', 24, ST_SetSRID(ST_MakePoint(-72.0494, -13.3926), 4326)::geography, true),
  ('turismo', 'Tours Valle Sagrado', 'Operadores', 120, 'por persona', 30, ST_SetSRID(ST_MakePoint(-72.1161, -13.3042), 4326)::geography, true)
on conflict do nothing;

insert into public.weather_alerts (title, area, level, source, location, valid_from, valid_until, is_official) values
  ('Lluvia intensa en La Convención (DEMO)', 'La Convención', 'naranja', 'SENAMHI (demo)',
    ST_SetSRID(ST_MakePoint(-72.6931, -12.8633), 4326)::geography, now() - interval '1 hour', now() + interval '20 hours', false),
  ('Precipitaciones moderadas en el Valle Sagrado (DEMO)', 'Urubamba', 'amarillo', 'NASA GPM (demo)',
    ST_SetSRID(ST_MakePoint(-72.1161, -13.3042), 4326)::geography, now() - interval '2 hours', now() + interval '16 hours', false),
  ('Riesgo de deslizamientos en ladera (DEMO)', 'Quispicanchi', 'amarillo', 'SENAMHI (demo)',
    ST_SetSRID(ST_MakePoint(-71.6028, -13.5886), 4326)::geography, now() - interval '4 hours', now() + interval '14 hours', false),
  ('Riesgo alto en ruta a Santa Teresa (DEMO)', 'Santa Teresa', 'rojo', 'Entidad colaboradora (demo)',
    ST_SetSRID(ST_MakePoint(-72.5942, -13.1297), 4326)::geography, now() - interval '1 hour', now() + interval '8 hours', false),
  ('Neblina en zona altoandina (DEMO)', 'Paucartambo', 'amarillo', 'SENAMHI (demo)',
    ST_SetSRID(ST_MakePoint(-71.5917, -13.3167), 4326)::geography, now() - interval '6 hours', now() + interval '10 hours', false)
on conflict do nothing;

insert into public.incidents (type, title, description, route, place, location, severity, status, official) values
  ('derrumbe', 'Derrumbe en la vía a Quillabamba (DEMO)', 'Piedras y lodo sobre la calzada. Paso restringido a un carril.', 'Cusco → Quillabamba', 'Abra Malaga, km 112',
    ST_SetSRID(ST_MakePoint(-72.4500, -13.1500), 4326)::geography, 'alta', 'comunidad', false),
  ('huaico', 'Huaico en el sector Chaullay (DEMO)', 'Alerta oficial simulada. No transitar de noche.', 'Quillabamba → Santa Teresa', 'Chaullay',
    ST_SetSRID(ST_MakePoint(-72.6100, -13.1400), 4326)::geography, 'alta', 'validada', true),
  ('inundacion', 'Inundación parcial en puente (DEMO)', 'Agua sobre la vía, transitabilidad lenta en horas de lluvia.', 'Cusco → Pisac', 'Puente Pisac',
    ST_SetSRID(ST_MakePoint(-71.8483, -13.4222), 4326)::geography, 'media', 'confirmada', false),
  ('accidente', 'Accidente de carga pesada (DEMO)', 'Vehículo retirado de la vía. Circulación normal.', 'Cusco → Urubamba', 'Ollantaytambo',
    ST_SetSRID(ST_MakePoint(-72.2636, -13.2586), 4326)::geography, 'media', 'resuelta', false),
  ('bloqueo', 'Bloqueo por obras de mantenimiento (DEMO)', 'Cierre programado de 06:00 a 10:00 por mantenimiento.', 'Cusco → Sicuani', 'San Pedro',
    ST_SetSRID(ST_MakePoint(-71.5000, -13.7000), 4326)::geography, 'media', 'confirmada', true),
  ('deslizamiento', 'Deslizamiento de talud (DEMO)', 'Reporte de material suelto en la vía. Pendiente de validación.', 'Quillabamba → Santa Teresa', 'Santa María',
    ST_SetSRID(ST_MakePoint(-72.6200, -13.2000), 4326)::geography, 'alta', 'pendiente', false),
  ('restringida', 'Vía restringida por lluvias (DEMO)', 'Restricción nocturna vigente por incremento de caudales.', 'Cusco → Paucartambo', 'Paucartambo',
    ST_SetSRID(ST_MakePoint(-71.5917, -13.3167), 4326)::geography, 'media', 'validada', true),
  ('habilitada', 'Vía habilitada tras limpieza (DEMO)', 'Maquinaria municipal despejó la calzada. Circulación normal.', 'Cusco → Urubamba', 'Calca',
    ST_SetSRID(ST_MakePoint(-71.9667, -13.3333), 4326)::geography, 'baja', 'validada', true),
  ('climatica', 'Lluvias intensas en el valle (DEMO)', 'Precipitaciones moderadas a intensas durante la tarde.', 'Cusco → Urubamba', 'Valle Sagrado',
    ST_SetSRID(ST_MakePoint(-72.0500, -13.3500), 4326)::geography, 'media', 'confirmada', true),
  ('otra', 'Poste caído en la berma (DEMO)', 'Poste de alumbrado caído en la berma; no bloquea la vía.', 'Cusco → San Jerónimo', 'San Jerónimo',
    ST_SetSRID(ST_MakePoint(-71.8908, -13.5414), 4326)::geography, 'baja', 'pendiente', false),
  ('bloqueo', 'Protesta y bloqueo intermitente (DEMO)', 'Reporte sin confirmación reciente. Circular con precaución.', 'Cusco → Sicuani', 'Urcos',
    ST_SetSRID(ST_MakePoint(-71.6225, -13.6869), 4326)::geography, 'media', 'desactualizada', false),
  ('derrumbe', 'Derrumbe menor en carretera (DEMO)', 'Material menor en la berma. Paso libre.', 'Cusco → Paucartambo', 'Puente Mapacho',
    ST_SetSRID(ST_MakePoint(-71.6500, -13.3000), 4326)::geography, 'baja', 'comunidad', false)
on conflict do nothing;

insert into public.commercial_requests (sector_id, title, description, quantity, budget, deadline, status) values
  ('agroindustria', 'Compra de café para cafetería (DEMO)', 'Buscamos café tostado con entrega mensual en Cusco.', '150 kg mensuales', 6000, current_date + interval '9 days', 'abierta'),
  ('textil', 'Proveedor de mantas para hotel (DEMO)', 'Mantas de alpaca con diseño corporativo para 20 habitaciones.', '60 unidades', 5400, current_date + interval '7 days', 'en_negociacion'),
  ('turismo', 'Operador para paquetes de 2 días (DEMO)', 'Buscamos operador local para Valle Sagrado y Machupicchu.', '8 salidas mensuales', 9000, current_date + interval '17 days', 'abierta')
on conflict do nothing;
