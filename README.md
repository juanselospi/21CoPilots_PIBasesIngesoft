# Hobbies Cultura Geek Online

Plataforma de comercio electrónico para una tienda de cultura geek, con **módulo de inventario
único y compartido entre todos los canales de venta** como núcleo del sistema.

**Equipo** Twenty One CoPilots
**Curso** CI0128 Proyecto Integrador Inge-Bases
**Cliente / Stakeholder** Daniel Cabezas
**Marco de trabajo** Scrum (sprints de 2 semanas)
**Documento base** `Documentos/sprint_0.pdf`

### Integrantes

| Integrante             | Carné  | Rol Scrum        |
| Joaquín Rodríguez      | C4J075 | Product Owner    |
| Juan Loaiza            | B74200 | Scrum Master     |
| Agustín Soto           | C4K199 | Developer        |
| Jeferson Marín         | C24549 | Developer        |

---

## Stack tecnológico

> **Estado:** decisión del equipo.

| Capa               | Tecnología                 | Responsabilidades |
| **Frontend**       | React + Vite               | Catálogo, ficha de producto, carrito, login/registro, panel de usuario, checkout, panel administrativo |
| **Backend**        | Node.js + Express          | API REST, autenticación, lógica de negocio (motor de precios, inventario, niveles de fidelidad), gestión de usuarios, productos, carrito y órdenes |
| **Base de datos**  | PostgreSQL                 | Usuarios, clientes, administrador, productos, categorías, inventario, carrito, pedidos, detalles de pedido, pagos, historial de estados y bitácora de auditoría |

---

## Cómo instalarlo y ejecutarlo

Pasos para levantar el sistema completo desde cero: la base de datos, el servidor y la tienda.
Cada parte corre en su propia terminal.

### 1. Lo que necesita tener instalado

- **Git**
- **Node.js 22 LTS** (trae npm)
- **Docker** con Docker Compose (Docker Desktop en Windows y macOS)

Si le falta alguno, en [`database/guia.md`](database/guia.md#qué-necesita-tener-instalado) están los
pasos para Windows, macOS y Linux. Para comprobarlo: `git --version`, `node --version` (tiene que
empezar con `v22`) y `docker compose version`.

Los puertos que usa: **5433** (PostgreSQL), **3000** (servidor) y **5173** (tienda).

### 2. Clonar el repositorio

```bash
git clone https://github.com/juanselospi/21CoPilots_PIBasesIngesoft.git
cd 21CoPilots_PIBasesIngesoft
```

### 3. Base de datos (terminal 1)

```bash
cd database
cp .env.example .env        # en Windows (PowerShell): copy .env.example .env
npm ci
npm run db:up               # PostgreSQL 17 en Docker; la primera vez descarga la imagen
npm run db:reset            # crea las tablas y carga los datos de prueba
npm run db:test             # tiene que terminar con «292 prueba(s) aprobada(s).»
```

`db:reset` borra todo y lo vuelve a crear; sirve también para volver a empezar con los datos de
prueba. La guía completa de la base, con cómo conectarse con DBeaver o pgAdmin, está en
[`database/guia.md`](database/guia.md) y [`database/README.md`](database/README.md).

### 4. Servidor (terminal 2)

```bash
cd apps/server
cp .env.example .env
npm ci
npm run dev
```

Tiene que decir `API escuchando en http://localhost:3000`. Para comprobarlo, abra
<http://localhost:3000/api/salud>. Con `npm run dev` el servidor se reinicia solo al guardar un
archivo; `npm start` lo arranca sin eso.

El `.env` de ejemplo ya sirve tal cual. Lo que se puede cambiar:

| Variable | Para qué |
|---|---|
| `DB_*` | La conexión a la base; son los mismos valores de `database/.env` |
| `CORREO` | `simulado` (por defecto) escribe los correos en la terminal del servidor y no los manda. `smtp` los manda de verdad con `SMTP_USUARIO` y `SMTP_CONTRASENA`; con Gmail hace falta una contraseña de aplicación |
| `PASARELA_DE_PAGO` | `simulada` aprueba cualquier tarjeta salvo las que terminan en `0000`, que se rechazan. `no-disponible` simula que la pasarela no responde |
| `DURACION_SESION_MINUTOS`, `INTENTOS_DE_INICIO_MAXIMOS`… | Duración de la sesión y límite de intentos de inicio de sesión |

El `.env` nunca se sube a Git.

### 5. Tienda y panel (terminal 3)

```bash
cd apps/client
npm ci
npm run dev
```

Abra <http://localhost:5173>. La tienda le pasa al servidor todo lo que va a `/api`, así que
el servidor tiene que estar corriendo. El panel de administración se abre al iniciar sesión con una
cuenta de administrador.

### 6. Cuentas de prueba

Las crea `npm run db:reset`. Son solo para desarrollo.

| Correo | Contraseña | Qué es |
|---|---|---|
| `admin@dchobbies.test` | `Admin123!` | Administrador propietario: todo el panel, incluidas las cuentas de empleados |
| `empleado@dchobbies.test` | `Empleado123!` | Empleado: el panel, sin crear cuentas |
| `auditor@dchobbies.test` | `Auditor123!` | Auditor: solo ve la bitácora y los reportes |
| `cliente@correo.test` | `Cliente123!` | Cliente de la tienda |
| `cliente01@correo.test` … `cliente30@correo.test` | `Cliente123!` | Clientes con pedidos de septiembre a noviembre de 2026, para los reportes |

Para pagar en la tienda sirve cualquier número de tarjeta válido, como `4111 1111 1111 1111`,
con una fecha futura y cualquier CVV; uno que termine en `0000` se rechaza.

### 7. Pruebas

```bash
cd database && npm run db:test                        # base de datos
cd apps/server && npm test                            # servidor
cd apps/client && node --test $(find src -name "*.test.js") && npm run lint   # tienda
```

Algunas pruebas del servidor usan la base local: si está levantada con `db:reset` corren
contra ella (dentro de una transacción que se deshace, así que no la cambian); si no, se saltan.

### 8. Apagar

`Ctrl+C` en las terminales del servidor y de la tienda, y en `database/`:

```bash
npm run db:down             # apaga PostgreSQL; los datos se conservan
```

Para borrar también los datos: `docker compose down -v` dentro de `database/`.

### Problemas comunes

| Lo que pasa | Qué hacer |
|---|---|
| `EADDRINUSE` al arrancar el servidor o la tienda | Ya hay algo usando el puerto 3000 o 5173. Cierre la otra terminal o cambie `PUERTO` en `apps/server/.env` (y el proxy en `apps/client/vite.config.js`) |
| `password authentication failed` | El volumen de Docker guarda la clave con la que se creó la base. `docker compose down -v` en `database/`, luego `db:up` y `db:reset` |
| La tienda carga pero no muestra productos | El servidor no está corriendo o no llega a la base; revise su terminal |
| `npm ci` se queja de la versión de Node | Hace falta Node 22: `node --version` |

### Carpetas

| Carpeta | Contenido |
|---|---|
| `apps/client/` | Tienda y panel de administración (React + Vite) |
| `apps/server/` | API REST (Node.js + Express) |
| `database/` | Migraciones, semillas, pruebas y herramientas de la base. Guía completa en [`database/README.md`](database/README.md) |
| `documentos/diseño/` | [Arquitectura](documentos/diseño/arquitectura.md) y [modelo de datos](documentos/diseño/modelo-datos.md) |
