import { esc } from '../lib/util';
import { icons } from './icons';
import { brandBadge } from './brand';

export function adminPage(email: string) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Panel · Dino Dichiara</title>
<link rel="icon" href="/static/icons/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/static/icons/favicon-32.png?v=2" type="image/png" sizes="32x32">
<link rel="stylesheet" href="/static/css/site.css?v=5">
<link rel="stylesheet" href="/static/css/admin.css?v=1">
</head>
<body class="adm">
<header class="top"><div class="wrap">
  <a class="logo" href="/admin">${brandBadge('mark')}<span>Panel de Dino</span></a>
  <span class="who">${esc(email)}</span>
  <a class="btn ghost small" href="/" target="_blank" rel="noopener">Ver sitio</a>
</div></header>
<main class="wrap adm-main">
  <nav class="tabs" role="tablist" aria-label="Secciones del panel">
    <button role="tab" data-tab="fotos" aria-selected="true">${icons.fotografia}Fotos</button>
    <button role="tab" data-tab="albumes" aria-selected="false">${icons.blog}Álbumes</button>
    <button role="tab" data-tab="inicio" aria-selected="false">${icons.home}Inicio</button>
    <button role="tab" data-tab="subs" aria-selected="false">${icons.about}Suscriptores</button>
    <button role="tab" data-tab="ajustes" aria-selected="false">${icons.wrench}Ajustes</button>
  </nav>

  <section class="panel" id="tab-fotos">
    <div class="stats" id="stats"></div>
    <div class="drop" id="drop" tabindex="0" role="button" aria-label="Agregar fotografías">
      ${icons.download}<b>Arrastra tus fotos aquí o haz clic para elegirlas</b>
      <span>JPG, PNG o WebP. Preparo la vista previa, la versión 9:16 y el zip aquí mismo en tu navegador.</span>
      <input type="file" id="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
    </div>
    <div id="queue" class="queue"></div>
    <div class="row-head"><h2>Tus fotografías</h2>
      <select id="filter-album" aria-label="Filtrar por álbum"><option value="">Todos los álbumes</option></select></div>
    <div class="plist" id="plist"></div>
  </section>

  <section class="panel" id="tab-albumes" hidden>
    <div class="two">
      <form class="box" id="album-form">
        <h2 id="album-form-title">Nuevo álbum</h2>
        <input type="hidden" id="al-id">
        <label for="al-name">Nombre</label><input type="text" id="al-name" maxlength="80" required>
        <label for="al-slug">Dirección (opcional)</label><input type="text" id="al-slug" maxlength="80" placeholder="se crea sola a partir del nombre">
        <label for="al-desc">Qué significa este álbum</label><textarea id="al-desc" rows="5" maxlength="2000"></textarea>
        <label for="al-name-en">Nombre en inglés (opcional)</label><input type="text" id="al-name-en" maxlength="80">
        <label for="al-desc-en">Qué significa, en inglés (opcional)</label><textarea id="al-desc-en" rows="4" maxlength="2000"></textarea>
        <label for="al-sort">Orden (número menor va primero)</label><input type="number" id="al-sort" value="0">
        <div class="modal-actions"><button class="btn" type="submit">Guardar álbum</button><button class="btn ghost" type="button" id="al-new">Limpiar</button></div>
      </form>
      <div><h2>Álbumes</h2><div class="alist" id="alist"></div></div>
    </div>
  </section>

  <section class="panel" id="tab-inicio" hidden>
    <form class="box narrow" id="home-form">
      <h2>Portada</h2>
      <label for="h-title">Título grande</label><input type="text" id="h-title" maxlength="120">
      <label for="h-text">Texto de bienvenida</label><textarea id="h-text" rows="4" maxlength="600"></textarea>
      <label for="h-title-en">Título grande en inglés</label><input type="text" id="h-title-en" maxlength="120">
      <label for="h-text-en">Texto de bienvenida en inglés</label><textarea id="h-text-en" rows="4" maxlength="600"></textarea>
      <p class="muted">Lo que dejes vacío en inglés se muestra en español a los visitantes en inglés.</p>
      <div class="modal-actions"><button class="btn" type="submit">Guardar portada</button></div>
    </form>
  </section>

  <section class="panel" id="tab-subs" hidden>
    <div class="two">
      <form class="box" id="notify-form">
        <h2>Avisar a suscriptores</h2>
        <p class="muted">Envía un correo a todas las personas suscritas cuando publiques algo nuevo.</p>
        <label for="n-title">Qué publicaste</label><input type="text" id="n-title" maxlength="140" placeholder="Nuevo álbum: Atardeceres">
        <label for="n-title-en">Lo mismo en inglés (para suscriptores en inglés)</label><input type="text" id="n-title-en" maxlength="140" placeholder="New album: Sunsets">
        <label for="n-section">Sección</label><select id="n-section"><option value="fotografia">Fotografía</option><option value="videos">Videos</option><option value="educacion">Educación</option><option value="blog">Blog</option><option value="proyectos">Proyectos tech</option><option value="cars">Cars</option></select>
        <label for="n-path">Ruta en el sitio</label><input type="text" id="n-path" value="/fotografia" maxlength="200">
        <div class="modal-actions"><button class="btn" type="submit" id="n-send">Enviar aviso</button></div>
        <p class="msg" id="n-msg" role="status"></p>
      </form>
      <div><div class="row-head"><h2>Suscriptores</h2><button class="btn ghost small" id="subs-copy" type="button">Copiar lista</button></div><div class="slist" id="slist"></div></div>
    </div>
  </section>

  <section class="panel" id="tab-ajustes" hidden>
    <form class="box narrow" id="settings-form">
      <h2>Protección contra abusos</h2>
      <p class="muted">Estos límites evitan descargas masivas y gastos inesperados de correo.</p>
      <label for="s-ip">Descargas por conexión en una hora</label><input type="number" id="s-ip" min="1" max="100">
      <label for="s-email">Descargas por correo en un día</label><input type="number" id="s-email" min="1" max="200">
      <label for="s-global">Descargas totales del sitio en un día</label><input type="number" id="s-global" min="1" max="3000">
      <label for="s-many">Mostrar "muchas descargas" a partir de más de</label><input type="number" id="s-many" min="0">
      <div class="modal-actions"><button class="btn" type="submit">Guardar ajustes</button></div>
    </form>
  </section>
</main>

<div class="modal" id="edit" role="dialog" aria-modal="true" aria-labelledby="ed-title">
  <form class="modal-box wide" id="edit-form">
    <h2 id="ed-title">Editar fotografía</h2>
    <div class="ed-grid">
      <img id="ed-img" alt="">
      <div>
        <label for="ed-t">Título</label><input type="text" id="ed-t" maxlength="140">
        <label for="ed-d">Fecha</label><input type="date" id="ed-d">
        <label for="ed-l">Ubicación</label><input type="text" id="ed-l" maxlength="140">
        <label for="ed-a">Álbum</label><select id="ed-a"></select>
        <label for="ed-x">Texto extra</label><textarea id="ed-x" rows="4" maxlength="3000"></textarea>
        <label for="ed-te">Título en inglés (opcional)</label><input type="text" id="ed-te" maxlength="140">
        <label for="ed-xe">Texto extra en inglés (opcional)</label><textarea id="ed-xe" rows="3" maxlength="3000"></textarea>
        <label for="ed-s">Orden (número menor va primero)</label><input type="number" id="ed-s">
        <label class="check"><input type="checkbox" id="ed-p"> Publicada (visible en el sitio)</label>
        <p class="muted" id="ed-n"></p>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn" type="submit">Guardar cambios</button>
      <button class="btn ghost" type="button" id="ed-cancel">Cancelar</button>
      <button class="btn ghost" type="button" id="ed-reset">Reiniciar contador</button>
      <button class="btn danger" type="button" id="ed-del">Eliminar foto</button>
    </div>
  </form>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="/static/vendor/fflate.js"></script>
<script src="/static/js/admin.js?v=2"></script>
</body>
</html>`;
}
