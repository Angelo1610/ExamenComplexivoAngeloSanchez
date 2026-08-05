-- =============================================================================
-- PELICULAS_DB (MySQL 8.0+) — peliculas-ms
--
-- IMPORTANTE: este script es un FALLBACK. La carga normal de datos de prueba
-- la realiza el seeder del microservicio al arrancar por primera vez
-- (peliculas-ms: seed.service.ts). Este .sql solo debe ejecutarse manualmente
-- si el seeder falla al iniciar la aplicación.
--
-- Las relaciones hacia otros microservicios (p.ej. desde reservas-ms hacia
-- funcion.id / asiento.id) son referencias LÓGICAS validadas vía REST, no
-- existen como FOREIGN KEY reales porque cada microservicio tiene su propia BD.
-- =============================================================================

DROP TABLE IF EXISTS funcion;
DROP TABLE IF EXISTS pelicula;
DROP TABLE IF EXISTS asiento;
DROP TABLE IF EXISTS fila;
DROP TABLE IF EXISTS seccion;
DROP TABLE IF EXISTS sala;

CREATE TABLE sala (
  id           CHAR(36) PRIMARY KEY,
  nombre       VARCHAR(100) NOT NULL,
  descripcion  VARCHAR(255),
  estado       ENUM('ACTIVA', 'INACTIVA') NOT NULL DEFAULT 'ACTIVA'
) ENGINE=InnoDB;

-- El precio de cada tipo de sección es FIJO (VIP=15, DBOX=10, GENERAL=5) y
-- nunca se acepta desde el cliente; se valida también a nivel de aplicación.
CREATE TABLE seccion (
  id           CHAR(36) PRIMARY KEY,
  sala_id      CHAR(36) NOT NULL,
  nombre       VARCHAR(100) NOT NULL,
  descripcion  VARCHAR(255),
  tipo         ENUM('VIP', 'DBOX', 'GENERAL') NOT NULL,
  precio       DECIMAL(10,2) NOT NULL,
  capacidad    INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_seccion_sala FOREIGN KEY (sala_id) REFERENCES sala(id) ON DELETE CASCADE,
  CONSTRAINT chk_seccion_precio_fijo CHECK (
    (tipo = 'VIP'     AND precio = 15.00) OR
    (tipo = 'DBOX'    AND precio = 10.00) OR
    (tipo = 'GENERAL' AND precio = 5.00)
  )
) ENGINE=InnoDB;

CREATE TABLE fila (
  id          CHAR(36) PRIMARY KEY,
  seccion_id  CHAR(36) NOT NULL,
  letra       VARCHAR(2) NOT NULL,
  orden       INT NOT NULL,
  CONSTRAINT fk_fila_seccion FOREIGN KEY (seccion_id) REFERENCES seccion(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE asiento (
  id       CHAR(36) PRIMARY KEY,
  fila_id  CHAR(36) NOT NULL,
  numero   INT NOT NULL,
  estado   ENUM('DISPONIBLE', 'RESERVADO', 'OCUPADO') NOT NULL DEFAULT 'DISPONIBLE',
  CONSTRAINT fk_asiento_fila FOREIGN KEY (fila_id) REFERENCES fila(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE pelicula (
  id                CHAR(36) PRIMARY KEY,
  nombre            VARCHAR(150) NOT NULL,
  descripcion       TEXT NOT NULL,
  duracion_minutos  INT NOT NULL,
  clasificacion     VARCHAR(10) NOT NULL,
  estado            ENUM('CARTELERA', 'PROXIMAMENTE', 'FINALIZADA') NOT NULL DEFAULT 'CARTELERA',
  poster_url        VARCHAR(500)
) ENGINE=InnoDB;

CREATE TABLE funcion (
  id            CHAR(36) PRIMARY KEY,
  pelicula_id   CHAR(36) NOT NULL,
  sala_id       CHAR(36) NOT NULL,
  fecha         DATE NOT NULL,
  hora_inicio   TIME NOT NULL,
  hora_fin      TIME NOT NULL,
  estado        ENUM('PROGRAMADA', 'CANCELADA', 'FINALIZADA') NOT NULL DEFAULT 'PROGRAMADA',
  CONSTRAINT fk_funcion_pelicula FOREIGN KEY (pelicula_id) REFERENCES pelicula(id) ON DELETE CASCADE,
  CONSTRAINT fk_funcion_sala FOREIGN KEY (sala_id) REFERENCES sala(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Salas
INSERT INTO sala (id, nombre, descripcion, estado) VALUES
  ('40000000-0000-0000-0000-000000000001', 'Sala 1', 'Sala estándar con pantalla panorámica', 'ACTIVA'),
  ('40000000-0000-0000-0000-000000000002', 'Sala 2', 'Sala premium con asientos DBOX', 'ACTIVA');

-- Secciones (todas las salas comparten la misma estructura física: VIP/DBOX/GENERAL)
INSERT INTO seccion (id, sala_id, nombre, descripcion, tipo, precio, capacidad) VALUES
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'VIP Sala 1',     'Asientos reclinables cerca de la pantalla', 'VIP',     15.00, 6),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001', 'General Sala 1', 'Asientos estándar', 'GENERAL', 5.00,  6),
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000002', 'DBOX Sala 2',    'Asientos con movimiento sincronizado', 'DBOX',    10.00, 6),
  ('50000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000002', 'General Sala 2', 'Asientos estándar', 'GENERAL', 5.00,  6);

-- Filas (2 por sección, identificadas por letra)
INSERT INTO fila (id, seccion_id, letra, orden) VALUES
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'A', 1),
  ('60000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'B', 2),
  ('60000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000002', 'A', 1),
  ('60000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000002', 'B', 2),
  ('60000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000003', 'A', 1),
  ('60000000-0000-0000-0000-000000000006', '50000000-0000-0000-0000-000000000003', 'B', 2),
  ('60000000-0000-0000-0000-000000000007', '50000000-0000-0000-0000-000000000004', 'A', 1),
  ('60000000-0000-0000-0000-000000000008', '50000000-0000-0000-0000-000000000004', 'B', 2);

-- Asientos (3 por fila; algunos marcados RESERVADO/OCUPADO para mostrar los 3 estados posibles)
INSERT INTO asiento (id, fila_id, numero, estado) VALUES
  (UUID(), '60000000-0000-0000-0000-000000000001', 1, 'OCUPADO'),
  (UUID(), '60000000-0000-0000-0000-000000000001', 2, 'RESERVADO'),
  (UUID(), '60000000-0000-0000-0000-000000000001', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000002', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000002', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000002', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000003', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000003', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000003', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000004', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000004', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000004', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000005', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000005', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000005', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000006', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000006', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000006', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000007', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000007', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000007', 3, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000008', 1, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000008', 2, 'DISPONIBLE'),
  (UUID(), '60000000-0000-0000-0000-000000000008', 3, 'DISPONIBLE');

-- Películas
INSERT INTO pelicula (id, nombre, descripcion, duracion_minutos, clasificacion, estado, poster_url) VALUES
  ('70000000-0000-0000-0000-000000000001', 'El Último Horizonte', 'Una tripulación espacial debe decidir entre volver a casa o explorar lo desconocido.', 148, 'PG-13', 'CARTELERA', NULL),
  ('70000000-0000-0000-0000-000000000002', 'Risas en Cadena',     'Una comedia sobre una familia disfuncional que hereda un negocio inesperado.', 102, 'PG', 'CARTELERA', NULL),
  ('70000000-0000-0000-0000-000000000003', 'Sombras del Pasado',  'Un detective investiga un caso que remueve secretos familiares del pasado.', 115, 'R', 'PROXIMAMENTE', NULL);

-- Funciones (fecha/hora de ejemplo, ajustar según se requiera)
INSERT INTO funcion (id, pelicula_id, sala_id, fecha, hora_inicio, hora_fin, estado) VALUES
  ('80000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '2026-08-05', '18:00:00', '20:28:00', 'PROGRAMADA'),
  ('80000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', '2026-08-06', '21:00:00', '23:28:00', 'PROGRAMADA'),
  ('80000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001', '2026-08-05', '15:00:00', '16:42:00', 'PROGRAMADA'),
  ('80000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000002', '2026-08-12', '19:30:00', '21:25:00', 'PROGRAMADA');

-- Fin del script.
