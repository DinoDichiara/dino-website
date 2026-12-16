-- Textos en inglés (opcionales). Si quedan vacíos, el sitio muestra el texto en español.
ALTER TABLE albums ADD COLUMN name_en TEXT NOT NULL DEFAULT '';
ALTER TABLE albums ADD COLUMN description_en TEXT NOT NULL DEFAULT '';
ALTER TABLE photos ADD COLUMN title_en TEXT NOT NULL DEFAULT '';
ALTER TABLE photos ADD COLUMN description_en TEXT NOT NULL DEFAULT '';
INSERT OR IGNORE INTO settings (key, value) VALUES
 ('home_title_en', 'Hi, I''m Dino.'),
 ('home_text_en', 'Photography, technology, cars, videos and my writing, all in one place.');
ALTER TABLE subscribers ADD COLUMN lang TEXT NOT NULL DEFAULT 'es';
