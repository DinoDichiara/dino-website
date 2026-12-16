(() => {
  const dataEl = document.getElementById('photo-data');
  if (!dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gallery = $('gallery'), empty = $('empty'), info = $('album-info');
  let albumId = data.current;
  let list = [];
  let idx = -1;
  let lastFocus = null;

  const filtered = () => (albumId ? data.photos.filter((p) => p.a === albumId) : data.photos);

  const tile = (p) => {
    const meta = [p.l, p.df].filter(Boolean).map(esc).join(' · ');
    const ratio = p.w && p.h ? ` width="${p.w}" height="${p.h}"` : '';
    return `<figure class="art" id="foto-${p.id}"><a class="frame" href="#foto-${p.id}" data-id="${p.id}" aria-label="Ver ${esc(p.t || 'fotografía')} en grande">` +
      `<img src="${esc(p.p)}" alt="${esc(p.t)}" loading="lazy" decoding="async"${ratio}>` +
      (p.n > data.many ? '<span class="hot">Esta imagen tiene muchas descargas</span>' : '') +
      `</button><figcaption class="placard"><b>${esc(p.t || 'Sin título')}</b>${meta ? `<span>${meta}</span>` : ''}</figcaption></figure>`;
  };

  // ----- Filtro por álbum sin recargar la página -----
  function showAlbum(id, push) {
    albumId = id || null;
    const album = data.albums.find((a) => a.id === albumId) || null;
    const items = filtered();
    gallery.innerHTML = items.map(tile).join('');
    empty.hidden = items.length > 0;
    if (album) {
      info.hidden = false;
      info.innerHTML = `<h2>${esc(album.name)}</h2>${album.description ? `<p>${esc(album.description)}</p>` : ''}`;
    } else { info.hidden = true; info.innerHTML = ''; }
    document.querySelectorAll('.albums .chip').forEach((ch) => {
      const on = String(ch.dataset.album || '') === String(albumId || '');
      if (on) ch.setAttribute('aria-current', 'page'); else ch.removeAttribute('aria-current');
    });
    document.title = (album ? `${album.name} · Fotografía` : 'Fotografía') + ' · Dino Dichiara';
    if (push) history.pushState({ albumId }, '', album ? `/fotografia/album/${encodeURIComponent(album.slug)}` : '/fotografia');
  }
  document.querySelectorAll('.albums .chip').forEach((ch) => ch.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    showAlbum(ch.dataset.album ? Number(ch.dataset.album) : null, true);
  }));
  window.addEventListener('popstate', () => {
    const m = location.pathname.match(/^\/fotografia\/album\/([^/]+)/);
    const a = m ? data.albums.find((x) => x.slug === decodeURIComponent(m[1])) : null;
    showAlbum(a ? a.id : null, false);
  });

  // ----- Visor -----
  const lb = $('lb'), img = $('lb-img'), thumbs = $('lb-thumbs');
  function renderThumbs() {
    thumbs.innerHTML = list.map((p, i) => `<button type="button" data-i="${i}" aria-label="${esc(p.t || 'Fotografía ' + (i + 1))}"><img src="${esc(p.th)}" alt="" loading="lazy"></button>`).join('');
  }
  function show(i) {
    if (!list.length) return;
    idx = (i + list.length) % list.length;
    const p = list[idx];
    img.src = p.p;
    img.alt = p.t || 'Fotografía';
    $('lb-title').textContent = p.t || 'Sin título';
    $('lb-n').textContent = p.n; $('lb-nw').textContent = p.n === 1 ? 'descarga' : 'descargas';
    $('lb-date').hidden = !p.df; $('lb-date').querySelector('span').textContent = p.df;
    $('lb-loc').hidden = !p.l; $('lb-loc').querySelector('span').textContent = p.l;
    $('lb-text').textContent = p.x || '';
    $('lb-pos').textContent = `${idx + 1} de ${list.length}`;
    thumbs.querySelectorAll('button').forEach((b, j) => {
      b.setAttribute('aria-current', String(j === idx));
      if (j === idx) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
    [list[idx + 1], list[idx - 1]].forEach((n) => { if (n) { const im = new Image(); im.src = n.p; } });
    history.replaceState(history.state, '', `${location.pathname}#foto-${p.id}`);
  }
  function open(id) {
    list = filtered();
    const i = list.findIndex((p) => p.id === id);
    if (i < 0) return;
    lastFocus = document.activeElement;
    renderThumbs();
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    show(i);
    $('lb-close').focus();
  }
  function close() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    history.replaceState(history.state, '', location.pathname);
    if (lastFocus) lastFocus.focus();
  }
  gallery.addEventListener('click', (e) => {
    const b = e.target.closest('.frame');
    if (b) { e.preventDefault(); open(Number(b.dataset.id)); }
  });
  thumbs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(Number(b.dataset.i)); });
  $('lb-prev').addEventListener('click', () => show(idx - 1));
  $('lb-next').addEventListener('click', () => show(idx + 1));
  $('lb-close').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target.classList.contains('lb-img')) close(); });
  document.addEventListener('keydown', (e) => {
    if (dl.classList.contains('open')) { if (e.key === 'Escape') closeDl(); else trap(e, dl); return; }
    if (!lb.classList.contains('open')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    else if (e.key === 'Escape') close();
    else trap(e, lb);
  });
  // Deslizar con el dedo en el celular
  let sx = null;
  img.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });
  function trap(e, root) {
    if (e.key !== 'Tab') return;
    const f = [...root.querySelectorAll('button,input,a[href],iframe')].filter((x) => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // ----- Descarga por correo -----
  const dl = $('dl'), form = $('dl-form'), msg = $('dl-msg'), send = $('dl-send'), sub = $('dl-sub');
  const notice = () => {
    $('dl-notice').textContent = sub.checked
      ? 'Te avisaré solo cuando haya publicaciones nuevas. Puedes darte de baja cuando quieras con un clic.'
      : 'No haré spam. Tu correo solo se usa para enviarte este archivo.';
  };
  sub.addEventListener('change', notice);
  function openDl() {
    const p = list[idx];
    $('dl-photo').textContent = p.t || 'esta fotografía';
    msg.textContent = ''; msg.className = 'msg';
    send.disabled = false;
    dl.classList.add('open');
    $('dl-email').focus();
  }
  function closeDl() { dl.classList.remove('open'); $('lb-dl').focus(); }
  $('lb-dl').addEventListener('click', openDl);
  $('dl-cancel').addEventListener('click', closeDl);
  dl.addEventListener('click', (e) => { if (e.target === dl) closeDl(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('dl-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = 'Escribe un correo electrónico válido.'; msg.className = 'msg err'; $('dl-email').focus(); return; }
    const p = list[idx];
    const ts = form.querySelector('[name="cf-turnstile-response"]');
    send.disabled = true;
    msg.textContent = 'Enviando…'; msg.className = 'msg';
    try {
      const r = await fetch('/api/download', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ photoId: p.id, email, subscribe: sub.checked, website: $('dl-web').value, turnstile: ts ? ts.value : '' }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        msg.textContent = j.message; msg.className = 'msg ok';
        if (typeof j.downloads === 'number' && j.downloads !== p.n) {
          p.n = j.downloads;
          $('lb-n').textContent = p.n; $('lb-nw').textContent = p.n === 1 ? 'descarga' : 'descargas';
          const fig = document.getElementById(`foto-${p.id}`);
          if (fig) fig.outerHTML = tile(p);
        }
        send.disabled = false;
        send.textContent = 'Enviado';
        setTimeout(() => { send.textContent = 'Enviarme la foto'; }, 4000);
      } else {
        msg.textContent = j.error || 'Algo salió mal. Intenta de nuevo.'; msg.className = 'msg err';
        send.disabled = false;
      }
    } catch {
      msg.textContent = 'Sin conexión. Revisa tu internet e intenta de nuevo.'; msg.className = 'msg err';
      send.disabled = false;
    }
    if (window.turnstile) try { window.turnstile.reset(); } catch {}
  });

  // Abrir directamente una foto desde un enlace (#foto-12)
  const m = location.hash.match(/^#foto-(\d+)$/);
  if (m) open(Number(m[1]));
})();
