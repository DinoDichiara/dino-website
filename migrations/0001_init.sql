-- Esquema inicial del sitio de Dino
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO settings (key, value) VALUES
 ('home_title','Hola, soy Dino.'),
 ('home_text','Fotografía, tecnología, autos, videos y lo que escribo, todo en un solo lugar.'),
 ('limit_ip_hour','5'),
 ('limit_email_day','10'),
 ('limit_global_day','300'),
 ('many_downloads','5');

CREATE TABLE albums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER REFERENCES albums(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '',
  taken_at TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  preview_key TEXT NOT NULL,
  thumb_key TEXT NOT NULL,
  original_key TEXT NOT NULL,
  wallpaper_key TEXT NOT NULL,
  zip_key TEXT NOT NULL,
  zip_size INTEGER NOT NULL DEFAULT 0,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  downloads INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX photos_album ON photos(album_id);

-- Una descarga cuenta una sola vez por correo y foto
CREATE TABLE photo_downloads (
  photo_id INTEGER NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  email_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (photo_id, email_hash)
);

-- Registro de solicitudes para limitar abusos
CREATE TABLE download_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  photo_id INTEGER NOT NULL,
  email_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX dr_ip ON download_requests(ip_hash, created_at);
CREATE INDEX dr_email ON download_requests(email_hash, created_at);
CREATE INDEX dr_created ON download_requests(created_at);

-- Enlaces de descarga temporales (cuando el zip no cabe en el correo)
CREATE TABLE download_links (
  token TEXT PRIMARY KEY,
  photo_id INTEGER NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  uses INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE subscribers (
  email TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

