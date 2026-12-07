-- ============================================================================
-- Sistema de Base de Datos Relacional — Entrega Sumativa Final (UNIPAP)
-- Proyecto: Grupo Aduanero & Logístico Panamericano, C.A.
-- Módulo: Captura de Clientes, Servicios Aduaneros y Solicitudes de Crédito
-- Compatible con: MySQL 8.0+ / MariaDB / PostgreSQL (sintaxis estándar SQL)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS panamericano_aduana_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE panamericano_aduana_db;

-- ----------------------------------------------------------------------------
-- 1. Tabla de Clientes Corporativos y Naturales
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
  rif VARCHAR(14) NOT NULL,
  tipo_persona VARCHAR(20) NOT NULL,
  razon_social VARCHAR(120) NOT NULL,
  representante VARCHAR(80) NOT NULL,
  correo VARCHAR(120) NOT NULL,
  telefono VARCHAR(20) NOT NULL,
  sitio_web VARCHAR(150) DEFAULT NULL,
  direccion VARCHAR(200) NOT NULL,
  fecha_alta DATE NOT NULL DEFAULT (CURRENT_DATE),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (rif),
  UNIQUE KEY uq_clientes_correo (correo),
  CONSTRAINT chk_clientes_tipo CHECK (tipo_persona IN ('Jurídica', 'Natural', 'Pública'))
);

-- ----------------------------------------------------------------------------
-- 2. Catálogo de Servicios Aduaneros y Logísticos
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios_aduaneros (
  id_servicio INT NOT NULL AUTO_INCREMENT,
  codigo_servicio VARCHAR(20) NOT NULL,
  nombre_servicio VARCHAR(80) NOT NULL,
  categoria VARCHAR(40) NOT NULL,
  tarifa_base_usd DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (id_servicio),
  UNIQUE KEY uq_servicios_codigo (codigo_servicio),
  UNIQUE KEY uq_servicios_nombre (nombre_servicio)
);

-- ----------------------------------------------------------------------------
-- 3. Tabla de Solicitudes de Crédito y Registro Operativo
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS solicitudes_credito (
  folio VARCHAR(20) NOT NULL,
  cliente_rif VARCHAR(14) NOT NULL,
  id_servicio INT DEFAULT NULL,
  servicio VARCHAR(60) NOT NULL,
  fecha_registro DATE NOT NULL,
  tipo_gestion VARCHAR(40) NOT NULL,
  aduana VARCHAR(40) NOT NULL,
  monto_credito DECIMAL(12, 2) NOT NULL,
  plazo_dias INT NOT NULL,
  moneda VARCHAR(10) NOT NULL,
  fecha_embarque DATE NOT NULL,
  banco VARCHAR(50) NOT NULL,
  cuenta_ref VARCHAR(20) DEFAULT NULL,
  observaciones VARCHAR(400) DEFAULT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
  PRIMARY KEY (folio),
  KEY idx_solicitudes_cliente (cliente_rif),
  KEY idx_solicitudes_estado (estado),
  CONSTRAINT fk_solicitudes_cliente
    FOREIGN KEY (cliente_rif) REFERENCES clientes (rif)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_solicitudes_servicio
    FOREIGN KEY (id_servicio) REFERENCES servicios_aduaneros (id_servicio)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT chk_solicitudes_monto CHECK (monto_credito >= 500.00 AND monto_credito <= 250000.00),
  CONSTRAINT chk_solicitudes_plazo CHECK (plazo_dias IN (0, 15, 30, 45, 60)),
  CONSTRAINT chk_solicitudes_estado CHECK (estado IN ('Pendiente', 'En Revisión', 'Aprobada', 'Rechazada'))
);

-- ----------------------------------------------------------------------------
-- 4. Tabla de Documentos de Respaldo Consignados por Solicitud
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documentos_respaldo (
  id_documento INT NOT NULL AUTO_INCREMENT,
  folio_solicitud VARCHAR(20) NOT NULL,
  tipo_documento VARCHAR(60) NOT NULL,
  verificado BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_recepcion DATE NOT NULL DEFAULT (CURRENT_DATE),
  PRIMARY KEY (id_documento),
  KEY idx_documentos_folio (folio_solicitud),
  CONSTRAINT fk_documentos_solicitud
    FOREIGN KEY (folio_solicitud) REFERENCES solicitudes_credito (folio)
    ON UPDATE CASCADE
    ON DELETE CASCADE
);

-- ============================================================================
-- Carga Inicial de Datos (Seed)
-- ============================================================================

INSERT INTO servicios_aduaneros (codigo_servicio, nombre_servicio, categoria, tarifa_base_usd) VALUES
  ('ADU-IMP-01', 'Importación Definitiva', 'Agenciamiento Aduanal', 450.00),
  ('ADU-EXP-02', 'Exportación', 'Agenciamiento Aduanal', 380.00),
  ('ADU-TRA-03', 'Tránsito Aduanero', 'Agenciamiento Aduanal', 520.00),
  ('LOG-TER-04', 'Transporte Terrestre', 'Logística y Transporte', 650.00),
  ('LOG-ALM-05', 'Almacenaje Fiscal', 'Logística y Transporte', 300.00),
  ('LOG-LCL-06', 'Carga Consolidada', 'Logística y Transporte', 290.00);

INSERT INTO clientes (rif, tipo_persona, razon_social, representante, correo, telefono, sitio_web, direccion, fecha_alta) VALUES
  ('J-30458192-7', 'Jurídica', 'Importadora Industrial Carabobo, C.A.', 'Carlos Mendoza', 'finanzas@indcarabobo.com.ve', '+58 414 4521098', 'https://www.indcarabobo.com.ve', 'Zona Industrial Castillito, Galpón 14, Valencia, Edo. Carabobo', '2026-12-01'),
  ('J-41209384-1', 'Jurídica', 'Agroexportadora del Centro, S.A.', 'María Fernanda Silva', 'operaciones@agrocentro.com', '+58 412 8893412', NULL, 'Av. Bolívar Norte, Torre Empresarial Piso 6, Puerto Cabello', '2026-12-05');

INSERT INTO solicitudes_credito (folio, cliente_rif, id_servicio, servicio, fecha_registro, tipo_gestion, aduana, monto_credito, plazo_dias, moneda, fecha_embarque, banco, cuenta_ref, observaciones, estado) VALUES
  ('SOL-2026-0001', 'J-30458192-7', 1, 'Importación Definitiva', '2026-12-01', 'Solicitud de Crédito', 'Puerto Cabello', 25000.00, 30, 'USD', '2026-12-18', 'Banesco', '0134008812', 'Importación mensual de 4 contenedores FCL de materia prima.', 'Aprobada'),
  ('SOL-2026-0002', 'J-41209384-1', 2, 'Exportación', '2026-12-05', 'Nuevo Cliente', 'Puerto Cabello', 12000.00, 15, 'Mixta', '2026-12-22', 'Mercantil', '0105442190', 'Primer embarque de exportación agrícola hacia el Caribe.', 'En Revisión');

INSERT INTO documentos_respaldo (folio_solicitud, tipo_documento, verificado) VALUES
  ('SOL-2026-0001', 'RIF Vigente', TRUE),
  ('SOL-2026-0001', 'Registro Mercantil', TRUE),
  ('SOL-2026-0001', 'Estados Financieros', TRUE),
  ('SOL-2026-0002', 'RIF Vigente', TRUE),
  ('SOL-2026-0002', 'Registro Mercantil', FALSE);

-- ============================================================================
-- Vistas y Consultas de Control Gerencial
-- ============================================================================

CREATE OR REPLACE VIEW vw_cartera_creditos AS
SELECT
  s.folio,
  c.rif,
  c.razon_social,
  c.representante,
  s.tipo_gestion,
  s.servicio,
  s.aduana,
  s.monto_credito,
  s.plazo_dias,
  s.moneda,
  s.estado,
  s.fecha_registro
FROM solicitudes_credito s
INNER JOIN clientes c ON s.cliente_rif = c.rif;

-- Consulta resumen por estado de solicitud:
-- SELECT estado, COUNT(*) AS total_solicitudes, SUM(monto_credito) AS monto_total_usd
-- FROM solicitudes_credito
-- GROUP BY estado;
