// Esquema y datos FICTICIOS de la base de datos del laboratorio (SQLite vía sql.js).
// Las claves están en texto plano SOLO para simplificar el laboratorio de inyección SQL;
// en un sistema real se guardaría un hash lento con sal (Argon2id, bcrypt).

export const LAB_SCHEMA = `
CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY,
  usuario TEXT NOT NULL UNIQUE,
  clave TEXT NOT NULL,
  rol TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  email TEXT
);
INSERT INTO usuarios (usuario, clave, rol, activo, email) VALUES
  ('ana', 'Ana#Lab2026', 'cliente', 1, 'ana@tiendalab.test'),
  ('admin', 'Adm!n-Lab-9931', 'admin', 1, 'admin@tiendalab.test'),
  ('luis', 'Luis_2026', 'cliente', 0, 'luis@tiendalab.test'),
  ('o''higgins', 'Prócer#1818', 'cliente', 1, 'bernardo@tiendalab.test'),
  ('soporte', 'Verano2026', 'soporte', 1, 'soporte@tiendalab.test');
CREATE TABLE productos (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  precio INTEGER NOT NULL,
  stock INTEGER NOT NULL
);
INSERT INTO productos (nombre, precio, stock) VALUES
  ('Zapatillas trekking', 54990, 12),
  ('Mochila 30L', 32990, 4),
  ('Linterna frontal', 12990, 0),
  ('Botella térmica', 15990, 25);
CREATE TABLE pedidos (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  producto_id INTEGER NOT NULL REFERENCES productos(id),
  cantidad INTEGER NOT NULL
);
INSERT INTO pedidos (usuario_id, producto_id, cantidad) VALUES (1, 1, 1), (1, 4, 2), (4, 2, 1);
`;

export const SQLJS_WASM_URL = '/vendor/sqljs/sql-wasm.wasm';
