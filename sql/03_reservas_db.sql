-- =============================================================================
-- RESERVAS_DB (MySQL 8.0+) — reservas-ms
--
-- IMPORTANTE: este script es un FALLBACK. La carga normal de datos de prueba
-- la realiza el seeder del microservicio al arrancar por primera vez
-- (reservas-ms: seed.service.ts). Este .sql solo debe ejecutarse manualmente
-- si el seeder falla al iniciar la aplicación.
--
-- Las relaciones hacia otros microservicios (cliente_id, funcion_id,
-- pelicula_id, asiento_id) son referencias LÓGICAS validadas vía REST, no
-- existen como FOREIGN KEY reales porque cada microservicio tiene su propia
-- BD. Los valores usados abajo para esas columnas son ilustrativos (coinciden
-- con los IDs sembrados en 01_usuarios_db.sql y 02_peliculas_db.sql).
-- =============================================================================

DROP TABLE IF EXISTS boleto;
DROP TABLE IF EXISTS detalle_reserva;
DROP TABLE IF EXISTS reserva;

CREATE TABLE reserva (
  id                    CHAR(36) PRIMARY KEY,
  cliente_id            CHAR(36) NOT NULL COMMENT 'Ref. lógica a usuarios-ms.cliente.id (sin FK real, otra BD)',
  funcion_id            CHAR(36) NOT NULL COMMENT 'Ref. lógica a peliculas-ms.funcion.id (sin FK real, otra BD)',
  pelicula_id           CHAR(36) NOT NULL COMMENT 'Ref. lógica a peliculas-ms.pelicula.id (sin FK real, otra BD) — permite filtrar reservas por película',
  codigo_reserva        VARCHAR(20) NOT NULL UNIQUE,
  pelicula_nombre       VARCHAR(150) NOT NULL,
  sala_nombre           VARCHAR(100) NOT NULL,
  funcion_fecha         DATE NOT NULL,
  funcion_hora_inicio   TIME NOT NULL,
  estado                ENUM('PENDIENTE', 'CONFIRMADA', 'CANCELADA', 'EXPIRADA') NOT NULL DEFAULT 'PENDIENTE',
  cantidad_boletos      INT NOT NULL,
  monto_total           DECIMAL(10,2) NOT NULL,
  fecha_creacion        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_en             DATETIME NULL,
  CONSTRAINT chk_reserva_max_boletos CHECK (cantidad_boletos BETWEEN 1 AND 6)
) ENGINE=InnoDB;

CREATE TABLE detalle_reserva (
  id               CHAR(36) PRIMARY KEY,
  reserva_id       CHAR(36) NOT NULL,
  asiento_id       CHAR(36) NOT NULL COMMENT 'Ref. lógica a peliculas-ms.asiento.id (sin FK real, otra BD)',
  fila_letra       VARCHAR(2) NOT NULL,
  numero_asiento   INT NOT NULL,
  seccion_nombre   VARCHAR(100) NOT NULL,
  seccion_tipo     ENUM('VIP', 'DBOX', 'GENERAL') NOT NULL,
  precio_unitario  DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_detalle_reserva FOREIGN KEY (reserva_id) REFERENCES reserva(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE boleto (
  id                   CHAR(36) PRIMARY KEY,
  reserva_id           CHAR(36) NOT NULL,
  detalle_reserva_id   CHAR(36) NOT NULL UNIQUE,
  codigo_boleto        VARCHAR(20) NOT NULL UNIQUE,
  qr_data_uri          MEDIUMTEXT NOT NULL COMMENT 'data:image/png;base64,... generado por la aplicación (aquí placeholder)',
  estado               ENUM('ACTIVO', 'USADO', 'CANCELADO') NOT NULL DEFAULT 'ACTIVO',
  fecha_emision        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_boleto_reserva FOREIGN KEY (reserva_id) REFERENCES reserva(id) ON DELETE CASCADE,
  CONSTRAINT fk_boleto_detalle FOREIGN KEY (detalle_reserva_id) REFERENCES detalle_reserva(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Reserva 1: CONFIRMADA, 2 boletos (cliente María Torres, función "El Último Horizonte" en Sala 1)
INSERT INTO reserva (id, cliente_id, funcion_id, pelicula_id, codigo_reserva, pelicula_nombre, sala_nombre, funcion_fecha, funcion_hora_inicio, estado, cantidad_boletos, monto_total, fecha_creacion, expira_en) VALUES
  ('90000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', 'RSV-000001', 'El Último Horizonte', 'Sala 1', '2026-08-05', '18:00:00', 'CONFIRMADA', 2, 30.00, '2026-08-01 10:00:00', NULL);

INSERT INTO detalle_reserva (id, reserva_id, asiento_id, fila_letra, numero_asiento, seccion_nombre, seccion_tipo, precio_unitario) VALUES
  ('a0000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'A', 1, 'VIP Sala 1', 'VIP', 15.00),
  ('a0000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'A', 2, 'VIP Sala 1', 'VIP', 15.00);

INSERT INTO boleto (id, reserva_id, detalle_reserva_id, codigo_boleto, qr_data_uri, estado, fecha_emision) VALUES
  ('b0000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'BOL-000001', 'data:image/png;base64,PLACEHOLDER_GENERADO_EN_TIEMPO_DE_EJECUCION', 'ACTIVO', '2026-08-01 10:02:00'),
  ('b0000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 'BOL-000002', 'data:image/png;base64,PLACEHOLDER_GENERADO_EN_TIEMPO_DE_EJECUCION', 'ACTIVO', '2026-08-01 10:02:00');

-- Reserva 2: PENDIENTE, sin confirmar todavía (cliente Juan Pérez, función en Sala 2) — expira 5 min después de creada
INSERT INTO reserva (id, cliente_id, funcion_id, pelicula_id, codigo_reserva, pelicula_nombre, sala_nombre, funcion_fecha, funcion_hora_inicio, estado, cantidad_boletos, monto_total, fecha_creacion, expira_en) VALUES
  ('90000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', '80000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', 'RSV-000002', 'El Último Horizonte', 'Sala 2', '2026-08-06', '21:00:00', 'PENDIENTE', 1, 10.00, '2026-08-01 11:00:00', '2026-08-01 11:05:00');

INSERT INTO detalle_reserva (id, reserva_id, asiento_id, fila_letra, numero_asiento, seccion_nombre, seccion_tipo, precio_unitario) VALUES
  ('a0000000-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000003', 'A', 1, 'DBOX Sala 2', 'DBOX', 10.00);

-- Fin del script.
