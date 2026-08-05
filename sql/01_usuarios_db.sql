-- =============================================================================
-- USUARIOS_DB (PostgreSQL) — usuarios-ms
--
-- IMPORTANTE: este script es un FALLBACK. La carga normal de datos de prueba
-- la realiza el seeder del microservicio al arrancar por primera vez
-- (usuarios-ms: DataSeeder.java). Este .sql solo debe ejecutarse manualmente
-- si el seeder falla al iniciar la aplicación.
-- =============================================================================

DROP TABLE IF EXISTS cliente;
DROP TABLE IF EXISTS usuario_rol;
DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS rol;

CREATE TABLE rol (
  id            UUID PRIMARY KEY,
  nombre        VARCHAR(50)  NOT NULL UNIQUE,
  descripcion   TEXT,
  estado        VARCHAR(10)  NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'INACTIVO')),
  created_at    TIMESTAMP    NOT NULL DEFAULT now(),
  updated_at    TIMESTAMP
);

CREATE TABLE usuario (
  id                     UUID PRIMARY KEY,
  primer_nombre          VARCHAR(50)  NOT NULL,
  segundo_nombre         VARCHAR(50),
  apellido               VARCHAR(50)  NOT NULL,
  dni                    VARCHAR(20)  NOT NULL UNIQUE,
  nacionalidad           VARCHAR(50)  NOT NULL,
  direccion              VARCHAR(150) NOT NULL,
  telefono               VARCHAR(20)  NOT NULL,
  correo_electronico     VARCHAR(100) NOT NULL UNIQUE,
  username               VARCHAR(50)  NOT NULL UNIQUE,
  password_hash          VARCHAR(100) NOT NULL,
  estado                 VARCHAR(10)  NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'INACTIVO')),
  ultima_fecha_conexion  TIMESTAMP,
  token_version          BIGINT       NOT NULL DEFAULT 0,
  created_at             TIMESTAMP    NOT NULL DEFAULT now(),
  updated_at             TIMESTAMP
);

CREATE TABLE usuario_rol (
  usuario_id   UUID NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  rol_id       UUID NOT NULL REFERENCES rol(id) ON DELETE CASCADE,
  estado       VARCHAR(10) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'INACTIVO')),
  assigned_at  TIMESTAMP NOT NULL DEFAULT now(),
  PRIMARY KEY (usuario_id, rol_id)
);

CREATE TABLE cliente (
  id              UUID PRIMARY KEY,
  usuario_id      UUID NOT NULL UNIQUE REFERENCES usuario(id) ON DELETE CASCADE,
  fecha_registro  TIMESTAMP NOT NULL DEFAULT now()
);

-- Roles
INSERT INTO rol (id, nombre, descripcion, estado) VALUES
  ('10000000-0000-0000-0000-000000000001', 'ADMIN',   'Administrador con acceso completo al sistema', 'ACTIVO'),
  ('10000000-0000-0000-0000-000000000002', 'CLIENTE', 'Cliente que puede reservar boletos de películas', 'ACTIVO');

-- Usuarios (contraseñas de ejemplo, ya cifradas con BCrypt — NO usar en producción)
-- admin       -> password de ejemplo: Admin123*
-- cliente1/2  -> password de ejemplo: Cliente123*
INSERT INTO usuario (id, primer_nombre, segundo_nombre, apellido, dni, nacionalidad, direccion, telefono, correo_electronico, username, password_hash, estado, ultima_fecha_conexion, token_version) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Carlos', 'Andrés', 'Andrade', '1710034567', 'Ecuatoriana', 'Av. Amazonas N34-56, Quito', '0991234567', 'admin@cines.ec',    'carlos.andrade',  '$2b$10$A.Bg.DZDwZAVxH0TtLLcDOyBUvu5ug5dUZSvBiVbOi2bwTnyT04CK', 'ACTIVO', NULL, 0),
  ('20000000-0000-0000-0000-000000000002', 'María',  'Fernanda', 'Torres', '1723456789', 'Ecuatoriana', 'Calle Larga 12-45, Cuenca', '0987654321', 'maria.torres@correo.com', 'maria.torres',    '$2b$10$nKbK7B7uWkspb3AbqqQib.8ktWqEVQwvX3im6IF99P3aF.bC5Z1Tu', 'ACTIVO', NULL, 0),
  ('20000000-0000-0000-0000-000000000003', 'Juan',   'Sebastián', 'Pérez', '0912345678', 'Ecuatoriana', 'Av. 9 de Octubre 100, Guayaquil', '0976543210', 'juan.perez@correo.com', 'juan.perez', '$2b$10$nKbK7B7uWkspb3AbqqQib.8ktWqEVQwvX3im6IF99P3aF.bC5Z1Tu', 'ACTIVO', NULL, 0);

INSERT INTO usuario_rol (usuario_id, rol_id, estado) VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'ACTIVO'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'ACTIVO'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'ACTIVO');

INSERT INTO cliente (id, usuario_id, fecha_registro) VALUES
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', now()),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', now());

-- Fin del script.
