# MiCine

Sistema de reservas de boletos de cine. El proyecto está dividido en 4 piezas independientes que
se comunican entre sí: un frontend en React y tres microservicios (usuarios, películas y
reservas). Cada uno vive en su propia carpeta y se levanta por separado con los comandos de su
propio framework — **sin API Gateway**. También se puede levantar todo junto con Docker Compose
(ver [más abajo](#también-se-puede-levantar-con-docker)).

## Stack por servicio

- `frontend/` → React + Vite + PrimeReact → corre en **5173**
- `backend/usuarios-ms/` (login, registro, usuarios, roles) → Spring Boot + PostgreSQL → corre en **8080**
- `backend/peliculas-ms/` (películas, funciones, salas, secciones, filas, asientos) → NestJS + MySQL → corre en **3000**
- `backend/reservas-ms/` (reservas, boletos con QR, reportes) → NestJS + MySQL → corre en **3001**

`reservas-ms` le pide datos a `peliculas-ms` (mapa de asientos, cambio de estado de asiento) y a
`usuarios-ms` (solo en su seed inicial, para tomar un `usuarioId` real de demo). Los 3 backends
validan tokens firmados con el mismo `JWT_SECRET`, porque quien los genera es únicamente
`usuarios-ms`.

## Antes de arrancar

Necesitas tener corriendo localmente:

- PostgreSQL → para `usuarios-ms`
- MySQL (o MariaDB) → para `peliculas-ms` y `reservas-ms`
- Node.js 20+ → frontend, `peliculas-ms`, `reservas-ms`
- Java 21 + Maven → `usuarios-ms`

Crea las 3 bases de datos vacías (las tablas las genera cada ORM solo al arrancar):

```sql
CREATE DATABASE usuarios_db;    -- Postgres, la usa usuarios-ms
CREATE DATABASE peliculas_db;   -- MySQL
CREATE DATABASE reservas_db;    -- MySQL
```

## usuarios-ms (Spring Boot)

Login, registro, usuarios, roles y clientes. Copia `backend/usuarios-ms/.env.example` a `.env` (o
exporta las mismas variables antes del comando) y ajusta host/usuario/contraseña de tu Postgres:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=usuarios_db
DB_USER=postgres
DB_PASSWORD=postgres

JWT_SECRET=IR2BYVObTV+thR89fNM5Y6AecCHyv4OT5n93nnptUGo=
CORS_ORIGIN=http://localhost:5173
MAIL_ENABLED=false
```

Al iniciar corre un seeder automático (`DataSeeder`) que deja creados estos usuarios de prueba:

- `carlos.andrade` / `Admin123*` → rol admin
- `maria.torres` / `Cliente123*` → rol cliente
- `juan.perez` / `Cliente123*` → rol cliente
- `usuario.mixto` / `Mixto123*` → admin + cliente (útil para probar los dos roles sin cambiar de cuenta)

Estas credenciales ya vienen **precargadas en el formulario de login** del frontend
(`usuario.mixto` / `Mixto123*`), así que no hace falta escribirlas a mano para entrar y probar el
sistema — solo hay que darle a "Ingresar".

Al registrarse un cliente nuevo desde `/registro`, el sistema genera su `username`/contraseña y los
"envía" por correo — con `MAIL_ENABLED=false` (default) las credenciales simplemente quedan en el
log del servicio en vez de salir por SMTP real, así corre sin ninguna configuración de correo.

```bash
cd backend/usuarios-ms
./mvnw spring-boot:run
```

## peliculas-ms (NestJS)

Películas, funciones, salas, secciones, filas y asientos. Necesita un `.env` propio en su carpeta:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=peliculas_db
PORT=3000
CORS_ORIGIN=http://localhost:5173

JWT_SECRET=IR2BYVObTV+thR89fNM5Y6AecCHyv4OT5n93nnptUGo=   # igual al de usuarios-ms
INTERNAL_API_KEY=1e43ada035c3ac4cf97fa1e4954e66db4d33eb8daf1f3e19
```

```bash
cd backend/peliculas-ms
npm install
npm run start:dev
```

También corre su propio seed al arrancar, dejando salas, secciones, filas, asientos y películas de
ejemplo (algunas en cartelera, otras "próximamente" — estas últimas no admiten reservas).

## reservas-ms (NestJS)

Reservas, boletos con QR y reportes. Depende de que `peliculas-ms` y `usuarios-ms` ya tengan datos,
así que conviene levantarlo al final. Su `.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=reservas_db
PORT=3001
CORS_ORIGIN=http://localhost:5173

JWT_SECRET=IR2BYVObTV+thR89fNM5Y6AecCHyv4OT5n93nnptUGo=   # igual al de usuarios-ms y peliculas-ms
INTERNAL_API_KEY=1e43ada035c3ac4cf97fa1e4954e66db4d33eb8daf1f3e19   # igual al de peliculas-ms
QR_SIGNING_SECRET=IgUr3E+6vlQ7hVL6SA18BEb/6Hk0GaXkmyWSkJtTjUM=

PELICULAS_MS_URL=http://localhost:3000
USUARIOS_MS_URL=http://localhost:8080
```

```bash
cd backend/reservas-ms
npm install
npm run start:dev
```

Aquí vive la regla de negocio del examen: máximo 6 boletos por reserva, no se pueden mezclar
boletos de distintas películas/funciones, y si una reserva queda `PENDIENTE` más de 5 minutos un
cron (cada minuto) la cancela y libera los asientos automáticamente. Al confirmar, genera un boleto
electrónico con código QR (firmado con `QR_SIGNING_SECRET`) por cada asiento.

## frontend

`.env` en la raíz de `frontend/`:

```env
VITE_USUARIOS_API_URL=http://localhost:8080
VITE_PELICULAS_API_URL=http://localhost:3000
VITE_RESERVAS_API_URL=http://localhost:3001
```

```bash
cd frontend
npm install
npm run dev
```

Queda disponible en http://localhost:5173. El login viene precargado con `usuario.mixto` para
poder alternar entre el panel de administrador y el de cliente sin volver a escribir credenciales.

## Orden para probarlo todo de una

1. Bases de datos creadas (`usuarios_db`, `peliculas_db`, `reservas_db`)
2. `usuarios-ms` arriba (`8080`)
3. `peliculas-ms` arriba (`3000`)
4. `reservas-ms` arriba (`3001`)
5. `frontend` arriba (`5173`) y ya puedes loguearte con cualquiera de los usuarios de prueba

Ojo: el `JWT_SECRET` tiene que ser exactamente el mismo (en base64) en los **tres** microservicios
— si no, los tokens no validan. El `INTERNAL_API_KEY` tiene que coincidir entre `peliculas-ms` y
`reservas-ms`. Y nada de contraseñas ni secretos reales van al repo — cada `.env` se queda solo en
tu máquina (usa `.env.example` como plantilla).

## También se puede levantar con Docker

Si tienes Docker y Docker Compose instalados, todo el stack (las 3 bases de datos + los 3
microservicios + el frontend) se levanta con un solo comando, sin instalar Postgres/MySQL/Java/Node
en tu máquina:

```bash
docker compose up --build
```

Queda disponible en las mismas URLs de siempre (`5173`, `8080`, `3000`, `3001`). Cada
microservicio espera (`healthcheck`) a que sus dependencias estén realmente listas antes de
arrancar, así que el primer `up` deja todo sembrado y funcionando sin pasos manuales. Los secretos
compartidos (`JWT_SECRET`, `INTERNAL_API_KEY`, `QR_SIGNING_SECRET`) ya vienen con valores de
desarrollo funcionando dentro de `docker-compose.yaml` — copia `.env.example` (raíz del repo) a
`.env` solo si quieres sobreescribirlos.

```bash
docker compose down        # baja el stack, conserva los datos
docker compose down -v     # baja el stack y borra también las bases de datos
```

## Documentación de cada API (Swagger/OpenAPI)

| Servicio | URL base | Docs |
|---|---|---|
| usuarios-ms | http://localhost:8080 | http://localhost:8080/swagger-ui.html |
| peliculas-ms | http://localhost:3000 | http://localhost:3000/api/docs |
| reservas-ms | http://localhost:3001 | http://localhost:3001/api/docs |

## Otros documentos del repo

- [`diagrama-er/modelo-er.puml`](diagrama-er/modelo-er.puml) — modelo entidad-relación completo, agrupado por microservicio/base de datos.
- [`diagrama-er/modelo-er-simple.puml`](diagrama-er/modelo-er-simple.puml) — versión resumida del modelo ER.
- [`diagrama-arquitectura/arquitectura.puml`](diagrama-arquitectura/arquitectura.puml) — diagrama de arquitectura de los 3 microservicios.
- [`sql/`](sql/) — script SQL de respaldo, un archivo por base de datos (`01_usuarios_db.sql`, `02_peliculas_db.sql`, `03_reservas_db.sql`). **Solo hace falta correrlos si el seeder de algún microservicio falla al iniciar** — normalmente cada servicio siembra sus propios datos de prueba solo.

## Simplificaciones conocidas (alcance del examen)

- **Sin pasarela de pago**: el enunciado excluye explícitamente pagos/facturación; "confirmar
  reserva" es una transición de estado, no una captura de pago.
- **Sin transacciones distribuidas**: el bloqueo de asientos entre `reservas-ms` y `peliculas-ms`
  usa compensación best-effort (revertir manualmente lo ya bloqueado si algo falla a mitad de
  camino), no un protocolo transaccional distribuido.
- **Contraseñas con BCrypt, no AES-256**: el enunciado sugiere AES-256 como ejemplo, pero AES es
  cifrado simétrico *reversible* — inadecuado para contraseñas. BCrypt (hashing de una vía) es la
  práctica estándar de la industria para este caso.
- **Campos denormalizados entre servicios** (p. ej. `Reserva.peliculaNombre`): evita que los
  reportes necesiten joins en vivo contra otro microservicio, a costa de no tener FK reales entre
  bases de datos distintas — inherente a cualquier arquitectura de microservicios con BD separada
  por servicio.
