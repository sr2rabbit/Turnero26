-- =============================================================================
-- 1. TABLAS DE AUTENTICACIÓN Y ROLES
-- =============================================================================
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- 'ADMIN', 'OPERADOR', 'RECEPCION'
);

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL, -- Contraseña encriptada con BCrypt
    nombre_completo VARCHAR(100) NOT NULL,
    rol_id INT NOT NULL,
    FOREIGN KEY (rol_id) REFERENCES roles(id)
);

-- =============================================================================
-- 2. TABLAS DE PARAMETRIZACIÓN DINÁMICA (REGLAS DE NEGOCIO EN CALIENTE)
-- =============================================================================
CREATE TABLE IF NOT EXISTS prioridades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE, -- 'DISCAPACIDAD', 'EMBARAZADA', 'ADULTO_MAYOR', 'REGULAR', 'NUEVA_CATEGORIA'
    peso INT NOT NULL, -- Mayor número = mayor prioridad (ej: 4, 3, 2, 1, 0)
    tiempo_maximo_espera_minutos INT NOT NULL -- Meta para el algoritmo de AGING
);

CREATE TABLE IF NOT EXISTS configuracion_fairness (
    id INT AUTO_INCREMENT PRIMARY KEY,
    clave VARCHAR(50) NOT NULL UNIQUE, -- 'RATIO_PRIORITARIOS', 'RATIO_REGULARES'
    valor INT NOT NULL
);

-- =============================================================================
-- 3. TABLAS DE SERVICIOS Y VENTANILLAS (RELACIÓN MUCHOS A MUCHOS)
-- =============================================================================
CREATE TABLE IF NOT EXISTS servicios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL, -- 'Información general', 'Radicación', 'Pagos'
    prefijo VARCHAR(10) NOT NULL UNIQUE, -- 'INF', 'RAD', 'PAG'
    duracion_estimada_minutos INT NOT NULL,
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ventanillas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_ventanilla INT NOT NULL UNIQUE,
    estado VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE' -- 'DISPONIBLE', 'OCUPADA', 'PAUSADA'
);

-- Tabla intermedia (Ventanilla_Servicio) requerida por el Punto 7
CREATE TABLE IF NOT EXISTS ventanilla_servicio (
    ventanilla_id INT NOT NULL,
    servicio_id INT NOT NULL,
    PRIMARY KEY (ventanilla_id, servicio_id),
    FOREIGN KEY (ventanilla_id) REFERENCES ventanillas(id) ON DELETE CASCADE,
    FOREIGN KEY (servicio_id) REFERENCES servicios(id) ON DELETE CASCADE
);

-- =============================================================================
-- 4. TABLA CENTRAL DE TURNOS Y AUDITORÍA
-- =============================================================================
CREATE TABLE IF NOT EXISTS turnos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE, -- Ejemplo: RAD-20260609-001
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE', -- 'PENDIENTE', 'LLAMADO', 'EN_ATENCION', 'FINALIZADO', 'CANCELADO', 'NO_PRESENTADO', 'REPROGRAMADO'
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_llamado TIMESTAMP NULL,
    fecha_inicio_atencion TIMESTAMP NULL,
    fecha_finalizacion TIMESTAMP NULL,
    ultima_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
  
    servicio_id INT NOT NULL,
    prioridad_id INT NOT NULL,
    ventanilla_id INT NULL,
    usuario_responsable_id INT NULL,
    
    FOREIGN KEY (servicio_id) REFERENCES servicios(id),
    FOREIGN KEY (prioridad_id) REFERENCES prioridades(id),
    FOREIGN KEY (ventanilla_id) REFERENCES ventanillas(id),
    FOREIGN KEY (usuario_responsable_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS historial_turnos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    turno_id INT NOT NULL,
    estado_anterior VARCHAR(20) NULL,
    estado_nuevo VARCHAR(20) NOT NULL,
    fecha_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    usuario_id INT NULL, 
    observacion VARCHAR(255) NULL,
    FOREIGN KEY (turno_id) REFERENCES turnos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- =============================================================================
-- 5. INSERCIÓN DE DATOS INICIALES (SEMILLERO DE PRUEBA)
-- =============================================================================
-- Roles mínimos exigidos
INSERT INTO roles (nombre) VALUES ('ADMIN'), ('OPERADOR'), ('RECEPCION');

-- Usuarios iniciales de prueba (Contraseña por defecto en texto plano: 'password123', luego le meteremos BCrypt)
INSERT INTO usuarios (username, password, nombre_completo, rol_id) VALUES 
('admin_juan', 'password123', 'Juan Pablo', 1),
('operador_carlos', 'password123', 'Carlos Gómez', 2),
('recepcion_ana', 'password123', 'Ana Martínez', 3);

-- Servicios obligatorios sugeridos
INSERT INTO servicios (nombre, prefijo, duracion_estimada_minutos, activo) VALUES 
('Información general', 'INF', 10, TRUE),
('Radicación de solicitudes', 'RAD', 15, TRUE),
('Pagos y Trámites especiales', 'PAG', 20, TRUE);

-- Ventanillas físicas disponibles
INSERT INTO ventanillas (numero_ventanilla, estado) VALUES (1, 'DISPONIBLE'), (2, 'DISPONIBLE'), (3, 'DISPONIBLE');

-- Mapeo de compatibilidad: Ventanilla 1 atiende INF y RAD. Ventanilla 2 atiende RAD y PAG. Ventanilla 3 atiende todos.
INSERT INTO ventanilla_servicio (ventanilla_id, servicio_id) VALUES 
(1, 1), (1, 2),
(2, 2), (2, 3),
(3, 1), (3, 2), (3, 3);

-- Categorías obligatorias y la categoría adicional exigida por la profesora
INSERT INTO prioridades (nombre, peso, tiempo_maximo_espera_minutos) VALUES 
('DISCAPACIDAD', 4, 10),
('EMBARAZADA', 3, 12),
('ADULTO_MAYOR', 2, 15),
('CITA_PREVIA', 1, 20), -- <--- Categoría adicional definida por el estudiante
('REGULAR', 0, 30);

-- Parámetros del ratio Fairness (Punto 6: Máximo 3 prioritarios por cada 1 regular)
INSERT INTO configuracion_fairness (clave, valor) VALUES 
('RATIO_PRIORITARIOS', 3),
('RATIO_REGULARES', 1);
