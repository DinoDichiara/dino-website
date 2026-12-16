(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let S = { albums: [], photos: [], settings: {} };

  // ---------- utilidades ----------
  let toastT;
  function toast(text, err) {
    const t = $('toast');
    t.textContent = text; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, 3200);
  }
  async function api(method, path, body) {
    const r = await fetch('/api/admin' + path, {
      method, headers: { 'x-dino-admin': '1', ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin',
    });
    const j = await r.json().catch(() => ({ ok: false, error: r.status === 403 ? 'Tu sesión venció. Recarga la página.' : 'Error del servidor.' }));
    if (!j.ok) throw new Error(j.error || 'Error');
    return j;
  }
  const albumOptions = (sel, withNone) => (withNone ? '<option value="">Sin álbum</option>' : '') +
    S.albums.map((a) => `<option value="${a.id}"${String(a.id) === String(sel ?? '') ? ' selected' : ''}>${esc(a.name)}</option>`).join('');

  // ---------- pestañas ----------
  const tabs = [...document.querySelectorAll('.tabs button')];
  function go(name) {
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== 'tab-' + name; });
    if (name === 'subs') loadSubs();
  }
  tabs.forEach((b) => b.addEventListener('click', () => go(b.dataset.tab)));

  // ---------- estado ----------
  async function load() {
    try {
      S = await api('GET', '/state');
    } catch (e) { toast(e.message, true); return; }
    renderStats(); renderPhotos(); renderAlbums(); fillForms();
    document.querySelectorAll('.q-album').forEach((s) => { const v = s.value; s.innerHTML = albumOptions(v, true); });
  }
  function renderStats() {
    const total = S.photos.reduce((n, p) => n + p.downloads, 0);
    const sent = (S.last24h.find((x) => x.status === 'sent') || {}).n || 0;
    const limited = (S.last24h.find((x) => x.status === 'limited') || {}).n || 0;
    $('stats').innerHTML = [
      ['Fotos', S.photos.length], ['Álbumes', S.albums.length], ['Descargas totales', total],
      ['Enviadas (24 h)', sent], ['Bloqueadas por límite (24 h)', limited], ['Suscriptores', S.subscribers],
    ].map(([k, v]) => `<div><b>${v}</b>${k}</div>`).join('');
  }
  function renderPhotos() {
    const f = $('filter-album');
    const cur = f.value;
    f.innerHTML = '<option value="">Todos los álbumes</option><option value="none">Sin álbum</option>' + albumOptions(cur, false);
    f.value = cur;
    const list = S.photos.filter((p) => !cur || (cur === 'none' ? !p.album_id : String(p.album_id) === cur));
    $('plist').innerHTML = list.length ? list.map((p) => `<button class="pcard${p.published ? '' : ' off'}" type="button" data-id="${p.id}">
      <img src="${esc(p.thumb_url)}" alt="" loading="lazy"><span><b>${esc(p.title || 'Sin título')}</b>
      <small>${p.downloads} descargas${p.published ? '' : ' · oculta'}</small></span></button>`).join('') : '<p class="empty">No hay fotos todavía.</p>';
  }
  $('filter-album').addEventListener('change', renderPhotos);
  $('plist').addEventListener('click', (e) => { const b = e.target.closest('.pcard'); if (b) openEdit(Number(b.dataset.id)); });

  // ---------- editar foto ----------
  let editing = null;
  function openEdit(id) {
    const p = S.photos.find((x) => x.id === id); if (!p) return;
    editing = p;
    $('ed-img').src = p.preview_url;
    $('ed-t').value = p.title; $('ed-te').value = p.title_en || ''; $('ed-xe').value = p.description_en || ''; $('ed-d').value = p.taken_at; $('ed-l').value = p.location; $('ed-x').value = p.description;
    $('ed-a').innerHTML = albumOptions(p.album_id, true); $('ed-s').value = p.sort; $('ed-p').checked = !!p.published;
    $('ed-n').textContent = `${p.downloads} descargas · zip de ${(p.zip_size / 1048576).toFixed(1)} MB${p.zip_size > 20 * 1048576 ? ' (se envía como enlace)' : ' (se envía adjunto)'}`;
    $('edit').classList.add('open'); $('ed-t').focus();
  }
  const closeEdit = () => { $('edit').classList.remove('open'); editing = null; };
  $('ed-cancel').addEventListener('click', closeEdit);
  $('edit').addEventListener('click', (e) => { if (e.target.id === 'edit') closeEdit(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('edit').classList.contains('open')) closeEdit(); });
  $('edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('PUT', `/photos/${editing.id}`, {
        title: $('ed-t').value, taken_at: $('ed-d').value, location: $('ed-l').value, description: $('ed-x').value,
        title_en: $('ed-te').value, description_en: $('ed-xe').value,
        album_id: $('ed-a').value || null, sort: $('ed-s').value, published: $('ed-p').checked,
      });
      toast('Cambios guardados'); closeEdit(); load();
    } catch (err) { toast(err.message, true); }
  });
  $('ed-reset').addEventListener('click', async () => {
    if (!confirm('¿Reiniciar el contador de descargas de esta foto a 0?')) return;
    try { await api('POST', `/photos/${editing.id}/reset-downloads`); toast('Contador reiniciado'); closeEdit(); load(); } catch (err) { toast(err.message, true); }
  });
  $('ed-del').addEventListener('click', async () => {
    if (!confirm('¿Eliminar esta foto para siempre? También se borran sus archivos.')) return;
    try { await api('DELETE', `/photos/${editing.id}`); toast('Foto eliminada'); closeEdit(); load(); } catch (err) { toast(err.message, true); }
  });

  // ---------- subir fotos (todo se prepara en el navegador) ----------
  const drop = $('drop'), file = $('file');
  drop.addEventListener('click', () => file.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); });
  file.addEventListener('change', () => { addFiles(file.files); file.value = ''; });

  function exifDate(buf) {
    // Lee DateTimeOriginal del EXIF de un JPEG (si existe)
    try {
      const v = new DataView(buf);
      if (v.getUint16(0) !== 0xffd8) return '';
      let o = 2;
      while (o < v.byteLength - 4) {
        const marker = v.getUint16(o), size = v.getUint16(o + 2);
        if (marker === 0xffe1 && v.getUint32(o + 4) === 0x45786966) {
          const t = o + 10, le = v.getUint16(t) === 0x4949;
          const u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
          const scan = (ifd) => {
            const n = u16(t + ifd);
            for (let i = 0; i < n; i++) {
              const e = t + ifd + 2 + i * 12, tag = u16(e);
              if (tag === 0x9003 || tag === 0x0132) {
                const s = String.fromCharCode(...new Uint8Array(buf, t + u32(e + 8), 19));
                const m = s.match(/^(\d{4}):(\d{2}):(\d{2})/); if (m && tag === 0x9003) return `${m[1]}-${m[2]}-${m[3]}`;
              }
              if (tag === 0x8769) { const r = scan(u32(e + 8)); if (r) return r; }
            }
            return '';
          };
          return scan(u32(t + 4));
        }
        if ((marker & 0xff00) !== 0xff00) break;
        o += 2 + size;
      }
    } catch {}
    return '';
  }
  const toBlob = (cv, type, q) => new Promise((res) => cv.toBlob((b) => res(b), type, q));
  async function encode(cv, wantWebp, q) {
    if (wantWebp) { const b = await toBlob(cv, 'image/webp', q); if (b && b.type === 'image/webp') return b; }
    return toBlob(cv, 'image/jpeg', q);
  }
  function drawScaled(bmp, maxSide) {
    const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
    const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    return cv;
  }
  function cropRect(bmp, pos) {
    // Recorte 9:16 en la resolución completa; pos (0–100) mueve el recorte
    let w = Math.round(bmp.height * 9 / 16), h = bmp.height;
    if (w > bmp.width) { w = bmp.width; h = Math.round(w * 16 / 9); }
    const x = Math.round((bmp.width - w) * pos / 100), y = Math.round((bmp.height - h) * pos / 100);
    return { x, y, w, h };
  }
  function drawCrop(bmp, r, maxH) {
    const s = maxH ? Math.min(1, maxH / r.h) : 1;
    const cv = document.createElement('canvas');
    cv.width = Math.round(r.w * s); cv.height = Math.round(r.h * s);
    const cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high';
    cx.drawImage(bmp, r.x, r.y, r.w, r.h, 0, 0, cv.width, cv.height);
    return cv;
  }

  let qn = 0;
  async function addFiles(list) {
    for (const f of Array.from(list)) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast(`${f.name}: usa JPG, PNG o WebP`, true); continue; }
      if (f.size > 45 * 1048576) { toast(`${f.name}: máximo 45 MB por foto`, true); continue; }
      const id = 'q' + (++qn);
      const buf = await f.arrayBuffer();
      let bmp;
      try { bmp = await createImageBitmap(new Blob([buf], { type: f.type }), { imageOrientation: 'from-image' }); }
      catch { toast(`${f.name}: no se pudo leer la imagen`, true); continue; }
      const el = document.createElement('div');
      el.className = 'qitem'; el.id = id;
      const date = exifDate(buf) || '';
      const name = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 140);
      el.innerHTML = `<div><div class="previews"><img class="main-prev" alt=""><img class="wall-prev" alt="Recorte 9:16"></div>
        <label>Posición del fondo 9:16</label><input type="range" class="q-pos" min="0" max="100" value="50" aria-label="Posición del recorte 9:16">
        <small class="muted">${bmp.width} × ${bmp.height} px · ${(f.size / 1048576).toFixed(1)} MB</small></div>
        <div><div class="fields">
          <div class="full"><label>Título</label><input type="text" class="q-title" maxlength="140" value="${esc(name)}"></div>
          <div class="full"><label>Título en inglés (opcional)</label><input type="text" class="q-title-en" maxlength="140"></div>
          <div><label>Fecha</label><input type="date" class="q-date" value="${esc(date)}"></div>
          <div><label>Ubicación</label><input type="text" class="q-loc" maxlength="140"></div>
          <div class="full"><label>Álbum</label><select class="q-album">${albumOptions($('filter-album').value && $('filter-album').value !== 'none' ? $('filter-album').value : '', true)}</select></div>
          <div class="full"><label>Texto extra (opcional)</label><textarea class="q-text" rows="3" maxlength="3000"></textarea></div>
          <div class="full"><label>Texto extra en inglés (opcional)</label><textarea class="q-text-en" rows="3" maxlength="3000"></textarea></div>
        </div>
        <div class="modal-actions"><button class="btn q-up" type="button">Subir foto</button><button class="btn ghost q-rm" type="button">Quitar</button></div>
        <div class="bar"><i></i></div><p class="msg q-msg"></p></div>`;
      $('queue').prepend(el);
      const prev = drawScaled(bmp, 900);
      el.querySelector('.main-prev').src = prev.toDataURL('image/jpeg', .8);
      const wallPrev = () => { el.querySelector('.wall-prev').src = drawCrop(bmp, cropRect(bmp, Number(el.querySelector('.q-pos').value)), 300).toDataURL('image/jpeg', .8); };
      wallPrev();
      el.querySelector('.q-pos').addEventListener('input', wallPrev);
      el.querySelector('.q-rm').addEventListener('click', () => { bmp.close?.(); el.remove(); });
      el.querySelector('.q-up').addEventListener('click', () => upload(el, f, buf, bmp));
    }
  }

  async function upload(el, f, buf, bmp) {
    const btn = el.querySelector('.q-up'), msg = el.querySelector('.q-msg'), bar = el.querySelector('.bar i');
    btn.disabled = true; msg.className = 'msg q-msg'; msg.textContent = 'Preparando versiones…';
    try {
      const preview = await encode(drawScaled(bmp, 1800), true, .86);
      const thumb = await encode(drawCrop(bmp, (() => { const s = Math.min(bmp.width, bmp.height); return { x: (bmp.width - s) / 2, y: (bmp.height - s) / 2, w: s, h: s }; })(), 480), true, .8);
      const wall = await toBlob(drawCrop(bmp, cropRect(bmp, Number(el.querySelector('.q-pos').value))), 'image/jpeg', .95);
      const base = (el.querySelector('.q-title').value || 'foto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'foto';
      const ext = f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpg';
      msg.textContent = 'Creando el archivo zip…';
      const zip = fflate.zipSync({
        [`${base}-original.${ext}`]: [new Uint8Array(buf), { level: 0 }],
        [`${base}-fondo-9x16.jpg`]: [new Uint8Array(await wall.arrayBuffer()), { level: 0 }],
      });
      const fd = new FormData();
      fd.append('meta', JSON.stringify({
        title: el.querySelector('.q-title').value, taken_at: el.querySelector('.q-date').value, location: el.querySelector('.q-loc').value,
        description: el.querySelector('.q-text').value, title_en: el.querySelector('.q-title-en').value, description_en: el.querySelector('.q-text-en').value, album_id: el.querySelector('.q-album').value || null, width: bmp.width, height: bmp.height, published: true,
      }));
      fd.append('original', new File([buf], `original.${ext}`, { type: f.type }));
      fd.append('wallpaper', new File([wall], 'wallpaper.jpg', { type: 'image/jpeg' }));
      fd.append('preview', new File([preview], 'preview', { type: preview.type }));
      fd.append('thumb', new File([thumb], 'thumb', { type: thumb.type }));
      fd.append('zip', new File([zip], 'foto.zip', { type: 'application/zip' }));
      msg.textContent = 'Subiendo…';
      const res = await new Promise((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open('POST', '/api/admin/photos');
        x.setRequestHeader('x-dino-admin', '1');
        x.upload.onprogress = (e) => { if (e.lengthComputable) bar.style.width = (e.loaded / e.total * 100).toFixed(1) + '%'; };
        x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} j.ok ? resolve(j) : reject(new Error(j.error || `Error ${x.status}`)); };
        x.onerror = () => reject(new Error('Se perdió la conexión.'));
        x.send(fd);
      });
      msg.className = 'msg q-msg ok'; msg.textContent = '¡Foto publicada!';
      toast('Foto subida');
      setTimeout(() => { bmp.close?.(); el.remove(); }, 1200);
      load();
      return res;
    } catch (err) {
      msg.className = 'msg q-msg err'; msg.textContent = err.message || 'No se pudo subir.';
      btn.disabled = false; bar.style.width = '0';
    }
  }

  // ---------- álbumes ----------
  function renderAlbums() {
    $('alist').innerHTML = S.albums.length ? S.albums.map((a) => `<div class="aitem"><div><b>${esc(a.name)}</b><small>/fotografia/album/${esc(a.slug)} · ${a.count} fotos</small></div>
      <div class="acts"><button class="btn ghost small" data-edit="${a.id}" type="button">Editar</button><button class="btn danger small" data-del="${a.id}" type="button">Borrar</button></div></div>`).join('')
      : '<p class="empty">Aún no hay álbumes.</p>';
  }
  function resetAlbum() { $('al-id').value = ''; $('al-name').value = ''; $('al-slug').value = ''; $('al-desc').value = ''; $('al-name-en').value = ''; $('al-desc-en').value = ''; $('al-sort').value = 0; $('album-form-title').textContent = 'Nuevo álbum'; }
  $('al-new').addEventListener('click', resetAlbum);
  $('alist').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (ed) {
      const a = S.albums.find((x) => x.id === Number(ed.dataset.edit));
      $('al-id').value = a.id; $('al-name').value = a.name; $('al-slug').value = a.slug; $('al-desc').value = a.description; $('al-name-en').value = a.name_en || ''; $('al-desc-en').value = a.description_en || ''; $('al-sort').value = a.sort;
      $('album-form-title').textContent = 'Editar álbum'; $('al-name').focus();
    }
    if (del && confirm('¿Borrar este álbum? Las fotos no se borran, quedan sin álbum.')) {
      try { await api('DELETE', `/albums/${del.dataset.del}`); toast('Álbum borrado'); resetAlbum(); load(); } catch (err) { toast(err.message, true); }
    }
  });
  $('album-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('al-id').value;
    const body = { name: $('al-name').value, slug: $('al-slug').value, description: $('al-desc').value, name_en: $('al-name-en').value, description_en: $('al-desc-en').value, sort: $('al-sort').value };
    try { await api(id ? 'PUT' : 'POST', id ? `/albums/${id}` : '/albums', body); toast('Álbum guardado'); resetAlbum(); load(); } catch (err) { toast(err.message, true); }
  });

  // ---------- portada y ajustes ----------
  function fillForms() {
    const s = S.settings;
    $('h-title').value = s.home_title || ''; $('h-text').value = s.home_text || '';
    $('h-title-en').value = s.home_title_en || ''; $('h-text-en').value = s.home_text_en || '';
    $('s-ip').value = s.limit_ip_hour; $('s-email').value = s.limit_email_day; $('s-global').value = s.limit_global_day; $('s-many').value = s.many_downloads;
  }
  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      await api('PUT', '/settings', {
        home_title: $('h-title').value, home_text: $('h-text').value, home_title_en: $('h-title-en').value, home_text_en: $('h-text-en').value, limit_ip_hour: $('s-ip').value,
        limit_email_day: $('s-email').value, limit_global_day: $('s-global').value, many_downloads: $('s-many').value,
      });
      toast('Guardado'); load();
    } catch (err) { toast(err.message, true); }
  };
  $('home-form').addEventListener('submit', saveSettings);
  $('settings-form').addEventListener('submit', saveSettings);

  // ---------- suscriptores ----------
  let subs = [];
  async function loadSubs() {
    try { subs = (await api('GET', '/subscribers')).subscribers; } catch (err) { toast(err.message, true); return; }
    $('slist').innerHTML = subs.length ? subs.map((s) => `<div class="sitem"><span>${esc(s.email)}<small>${esc(s.created_at)}</small></span><button class="btn danger small" type="button" data-email="${esc(s.email)}">Quitar</button></div>`).join('')
      : '<p class="empty">Todavía no hay suscriptores.</p>';
  }
  $('slist').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-email]');
    if (b && confirm(`¿Quitar a ${b.dataset.email}?`)) {
      try { await api('DELETE', '/subscribers', { email: b.dataset.email }); loadSubs(); load(); } catch (err) { toast(err.message, true); }
    }
  });
  $('subs-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(subs.map((s) => s.email).join('\n')); toast('Lista copiada'); } catch { toast('No se pudo copiar', true); }
  });
  $('notify-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!confirm(`¿Enviar el aviso a ${S.subscribers} suscriptores?`)) return;
    const btn = $('n-send'), msg = $('n-msg');
    btn.disabled = true;
    let after = '', sent = 0, failed = 0;
    try {
      do {
        const r = await api('POST', '/notify', { title: $('n-title').value, title_en: $('n-title-en').value, section: $('n-section').value, path: $('n-path').value, after });
        sent += r.sent; failed += r.failed; after = r.next;
        msg.textContent = `Enviados: ${sent}${failed ? ` · fallidos: ${failed}` : ''}…`;
      } while (after);
      msg.className = 'msg ok'; msg.textContent = `Listo. Enviados: ${sent}${failed ? ` · fallidos: ${failed}` : ''}.`;
    } catch (err) { msg.className = 'msg err'; msg.textContent = err.message; }
    btn.disabled = false;
  });

  load();
})();
