-- Datos de prueba: usuarios, administrador y clientes. SOLO para desarrollo local.
-- Contraseñas guardadas como hash bcrypt (compatible con bcrypt/bcryptjs en Node).
--   admin@dchobbies.test      / Admin123!       (propietario)
--   empleado@dchobbies.test   / Empleado123!    (empleado, lo creó el propietario)
--   cliente@correo.test       / Cliente123!
--   presencial@correo.test    / Presencial123!
--   auditor@dchobbies.test    / Auditor123!     (auditor, lo creó el propietario)

INSERT INTO usuarios.usuario (correo, contrasena, nombre) VALUES
    ('admin@dchobbies.test',   crypt('Admin123!',      gen_salt('bf', 10)), 'Administración DC Hobbies'),
    ('empleado@dchobbies.test', crypt('Empleado123!',  gen_salt('bf', 10)), 'Empleado de Prueba'),
    ('cliente@correo.test',    crypt('Cliente123!',    gen_salt('bf', 10)), 'Cliente de Prueba'),
    ('presencial@correo.test', crypt('Presencial123!', gen_salt('bf', 10)), 'Comprador Presencial'),
    ('auditor@dchobbies.test', crypt('Auditor123!',    gen_salt('bf', 10)), 'Auditor de Prueba')
ON CONFLICT DO NOTHING;

-- Un solo propietario; el empleado es otra cuenta de administrador (016)
INSERT INTO admin.administrador (correo_usuario, es_propietario, creado_por) VALUES
    ('admin@dchobbies.test',    true,  NULL),
    ('empleado@dchobbies.test', false, 'admin@dchobbies.test')
ON CONFLICT DO NOTHING;

-- Perfil de solo lectura (027); no es administrador ni cliente
INSERT INTO admin.auditor (correo_usuario, creado_por) VALUES
    ('auditor@dchobbies.test', 'admin@dchobbies.test')
ON CONFLICT DO NOTHING;

-- fecha_aceptacion_terminos: cuándo aceptó los términos y condiciones (RF-38)
INSERT INTO clientes.cliente (correo_usuario, cedula, provincia, canton, distrito, direccion_exacta, fecha_aceptacion_terminos) VALUES
    ('cliente@correo.test',    '1-1111-1111', 'San José', 'Montes de Oca', 'San Pedro', 'Del Mall San Pedro 200 m norte, casa blanca de dos pisos', TIMESTAMPTZ '2026-09-01 10:00-06'),
    ('presencial@correo.test', '2-2222-2222', NULL,       NULL,            NULL,        NULL,                                                       TIMESTAMPTZ '2026-09-12 12:50-06')
ON CONFLICT DO NOTHING;

INSERT INTO clientes.cliente_telefono (correo_usuario, telefono) VALUES
    ('cliente@correo.test', '8888-0000'),
    ('cliente@correo.test', '2222-0000')
ON CONFLICT DO NOTHING;
