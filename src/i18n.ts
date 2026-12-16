// Idiomas del sitio público. El panel /admin queda en español.
export type Lang = 'es' | 'en';
export const LANGS: Lang[] = ['es', 'en'];

export const isLang = (v: unknown): v is Lang => v === 'es' || v === 'en';

/**
 * Elige el idioma: 1) ?lang= en la URL, 2) cookie "lang" (lo que el visitante eligió en el menú),
 * 3) idioma del dispositivo (Accept-Language). Español solo si el dispositivo lo prefiere; cualquier otro idioma ve inglés.
 */
export function pickLang(query: string | null | undefined, cookie: string | null | undefined, acceptLanguage: string | null | undefined): Lang {
  if (isLang(query)) return query;
  const m = /(?:^|;\s*)lang=(es|en)(?:;|$)/.exec(cookie || '');
  if (m) return m[1] as Lang;
  return fromAcceptLanguage(acceptLanguage);
}

export function fromAcceptLanguage(header: string | null | undefined): Lang {
  if (!header) return 'en';
  const prefs = header.slice(0, 500).split(',').slice(0, 20).map((part, i) => {
    const [tag, ...params] = part.trim().toLowerCase().split(';');
    const q = params.map((p) => /^\s*q=([0-9.]+)\s*$/.exec(p)).find(Boolean);
    return { base: tag.split('-')[0], q: q ? Number(q[1]) : 1, i };
  }).filter((p) => p.base && p.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  for (const p of prefs) {
    if (p.base === 'es') return 'es';
    if (p.base === 'en') return 'en';
  }
  return 'en';
}

const MONTHS: Record<Lang, string[]> = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
// Fecha "YYYY-MM-DD" → "16 de diciembre de 2026" / "December 16, 2026" sin depender de la zona horaria
export function fmtDateL(d: string, lang: Lang): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
  if (!m) return d || '';
  const day = parseInt(m[3], 10), month = MONTHS[lang][parseInt(m[2], 10) - 1] ?? '';
  return lang === 'en' ? `${month} ${day}, ${m[1]}` : `${day} de ${month} de ${m[1]}`;
}

// Texto del contenido que Dino escribe en el panel: usa la versión en inglés si existe, si no la española
export const pick = (lang: Lang, es: string | null | undefined, en: string | null | undefined) =>
  (lang === 'en' && en && en.trim() ? en : es) || '';

export const SECTION_TEXT: Record<string, Record<Lang, { title: string; blurb: string }>> = {
  home: { es: { title: 'Home', blurb: 'Inicio' }, en: { title: 'Home', blurb: 'Start here' } },
  fotografia: { es: { title: 'Fotografía', blurb: 'Mi álbum de fotos' }, en: { title: 'Photography', blurb: 'My photo album' } },
  videos: { es: { title: 'Videos', blurb: 'Producción propia' }, en: { title: 'Videos', blurb: 'My own productions' } },
  educacion: { es: { title: 'Educación', blurb: 'Tecnología explicada' }, en: { title: 'Education', blurb: 'Technology explained' } },
  blog: { es: { title: 'Blog', blurb: 'Lo que escribo' }, en: { title: 'Blog', blurb: 'What I write' } },
  proyectos: { es: { title: 'Proyectos tech', blurb: 'Lo que construyo' }, en: { title: 'Tech projects', blurb: 'What I build' } },
  cars: { es: { title: 'Cars', blurb: 'Mi pasión por los autos' }, en: { title: 'Cars', blurb: 'My passion for cars' } },
  about: { es: { title: 'About me', blurb: 'Quién soy' }, en: { title: 'About me', blurb: 'Who I am' } },
};

const es = {
  skip: 'Saltar al contenido',
  menu: 'Menú',
  sections: 'Secciones',
  footerNav: 'Pie de página',
  homeLabel: 'Dino Dichiara, ir al inicio',
  langLabel: 'Idioma',
  langSwitch: 'Read in English',
  siteDesc: 'Sitio personal de Dino Dichiara: fotografía, videos, educación, blog, proyectos tech y autos.',
  homeTitle: 'Hola, soy Dino.',
  homeText: 'Fotografía, tecnología, autos, videos y lo que escribo, todo en un solo lugar.',
  seePhotos: 'Ver fotografías',
  aboutMe: 'Sobre mí',
  explore: 'Explora',
  soon: 'Pronto',
  latestPhotos: 'Últimas fotografías',
  seeAll: 'Ver todas →',
  photo: 'Fotografía',
  untitled: 'Sin título',
  underConstruction: 'está en construcción',
  constructionTitle: '(en construcción)',
  constructionText: 'Estoy preparando esta sección con cariño. Vuelve pronto, mientras tanto puedes ver mis fotografías.',
  goPhotos: 'Ir a Fotografía',
  page: 'Página',
  notFoundTitle: 'Esta página no existe',
  notFoundText: 'Puede que el enlace esté mal escrito o que la página se haya movido.',
  notFoundShort: 'Página no encontrada',
  backHome: 'Volver al inicio',
  errorTitle: 'Algo salió mal',
  errorText: 'Hubo un error inesperado. Intenta de nuevo en unos minutos.',
  restrictedTitle: 'Acceso restringido',
  restrictedText: 'Esta zona es solo para el administrador del sitio.',
  galleryIntro: 'Recorre la sala completa o entra a un álbum. Haz clic en cualquier obra para verla de cerca y llevártela en su calidad máxima.',
  albums: 'Álbumes',
  all: 'Todas',
  emptyHall: 'La sala todavía está vacía. Pronto colgaré las primeras fotografías.',
  galleryDesc: 'Álbum de fotografías de Dino Dichiara. Descarga las imágenes en calidad máxima.',
  viewLarge: 'Ver {t} en grande',
  manyDownloads: 'Esta imagen tiene muchas descargas',
  viewer: 'Visor de fotografías',
  prev: 'Foto anterior',
  next: 'Foto siguiente',
  others: 'Otras fotografías',
  closeViewer: 'Cerrar visor',
  download1: 'descarga',
  downloadN: 'descargas',
  downloadBtn: 'Descargar foto',
  of: 'de',
  dlTitle: 'Recibe la foto por correo',
  dlIntro: 'Te enviaré un archivo comprimido con dos versiones de {t}: la original en calidad máxima y otra en formato 9:16 para fondo de pantalla.',
  thisPhoto: 'esta fotografía',
  yourEmail: 'Tu correo electrónico',
  emailPh: 'tu@correo.com',
  dontFill: 'No llenar',
  subscribe: 'Quiero recibir un aviso cuando publique algo nuevo en el blog, fotografía, videos y demás secciones.',
  noSpam: 'No haré spam. Tu correo solo se usa para enviarte este archivo.',
  subNotice: 'Te avisaré solo cuando haya publicaciones nuevas. Puedes darte de baja cuando quieras con un clic.',
  send: 'Enviarme la foto',
  sent: 'Enviado',
  sending: 'Enviando…',
  cancel: 'Cancelar',
  badEmail: 'Escribe un correo electrónico válido.',
  genericError: 'Algo salió mal. Intenta de nuevo.',
  offline: 'Sin conexión. Revisa tu internet e intenta de nuevo.',
  // API
  badRequest: 'Solicitud no válida.',
  doneCheck: 'Listo. Revisa tu correo.',
  badPhoto: 'Fotografía no válida.',
  tooMany: 'Demasiadas solicitudes. Intenta de nuevo en un minuto.',
  captcha: 'Completa la verificación antes de enviar.',
  captchaFail: 'No pudimos verificar que eres una persona. Recarga la página e intenta otra vez.',
  gone: 'Esa fotografía ya no está disponible.',
  dup: 'Ya te enviamos esta foto hace poco. Revisa tu bandeja de entrada o la carpeta de spam.',
  limIp: 'Has pedido varias fotos seguidas. Intenta de nuevo en una hora.',
  limEmail: 'Este correo alcanzó el límite de descargas de hoy. Intenta mañana.',
  limGlobal: 'Hoy hubo muchísimas descargas. Intenta de nuevo mañana.',
  mailFail: 'No pudimos enviar el correo en este momento. Intenta de nuevo más tarde.',
  okSent: '¡Listo! Te envié la foto. Revisa tu correo (y la carpeta de spam por si acaso).',
  internal: 'Error interno. Intenta de nuevo.',
  linkExpiredTitle: 'Enlace vencido',
  linkExpiredText: 'Este enlace de descarga ya no es válido. Puedes pedir la foto otra vez desde la sección de Fotografía.',
  unsubTitle: 'Darme de baja',
  unsubQ: '¿Dejar de recibir avisos?',
  unsubText: 'Ya no te enviaré correos cuando publique algo nuevo.',
  unsubBtn: 'Sí, darme de baja',
  unsubDoneTitle: 'Listo',
  unsubDone: 'Te diste de baja. No recibirás más avisos.',
  // Correo
  mailPhoto: 'tu fotografía',
  mailSubject: 'Tu fotografía: {t}',
  mailZip: 'Aquí tienes {t} en su calidad máxima. El archivo comprimido adjunto trae dos versiones: la original y una en formato 9:16 para usar como fondo de pantalla.',
  mailLink: 'Aquí tienes {t} en su calidad máxima. Como el archivo es grande, puedes descargarlo desde este enlace durante los próximos 7 días:',
  mailLinkBtn: 'Descargar fotografía',
  mailLinkNote: 'Incluye la versión original y una en formato 9:16 para fondo de pantalla.',
  mailSubFooter: 'Te suscribiste para recibir avisos de nuevas publicaciones.',
  mailUnsub: 'Darme de baja',
  mailOnly: 'Usamos tu correo solo para enviarte este archivo. No recibirás spam.',
};
export type Dict = typeof es;

const en: Dict = {
  skip: 'Skip to content',
  menu: 'Menu',
  sections: 'Sections',
  footerNav: 'Footer',
  homeLabel: 'Dino Dichiara, go to home page',
  langLabel: 'Language',
  langSwitch: 'Leer en español',
  siteDesc: "Dino Dichiara's personal website: photography, videos, education, blog, tech projects and cars.",
  homeTitle: "Hi, I'm Dino.",
  homeText: 'Photography, technology, cars, videos and my writing, all in one place.',
  seePhotos: 'See photos',
  aboutMe: 'About me',
  explore: 'Explore',
  soon: 'Soon',
  latestPhotos: 'Latest photos',
  seeAll: 'See all →',
  photo: 'Photo',
  untitled: 'Untitled',
  underConstruction: 'is under construction',
  constructionTitle: '(under construction)',
  constructionText: "I'm putting this section together with care. Come back soon; in the meantime, take a look at my photos.",
  goPhotos: 'Go to Photography',
  page: 'Page',
  notFoundTitle: "This page doesn't exist",
  notFoundText: 'The link may be mistyped, or the page may have moved.',
  notFoundShort: 'Page not found',
  backHome: 'Back to home',
  errorTitle: 'Something went wrong',
  errorText: 'An unexpected error happened. Please try again in a few minutes.',
  restrictedTitle: 'Restricted area',
  restrictedText: 'This area is only for the site administrator.',
  galleryIntro: 'Walk through the whole gallery or step into an album. Click any piece to see it up close and take it home in full quality.',
  albums: 'Albums',
  all: 'All',
  emptyHall: 'The gallery is still empty. The first photos will be up soon.',
  galleryDesc: "Dino Dichiara's photo album. Download the images in full quality.",
  viewLarge: 'View {t} larger',
  manyDownloads: 'This image has many downloads',
  viewer: 'Photo viewer',
  prev: 'Previous photo',
  next: 'Next photo',
  others: 'Other photos',
  closeViewer: 'Close viewer',
  download1: 'download',
  downloadN: 'downloads',
  downloadBtn: 'Download photo',
  of: 'of',
  dlTitle: 'Get the photo by email',
  dlIntro: "I'll send you a zip file with two versions of {t}: the original in full quality and a 9:16 version to use as a wallpaper.",
  thisPhoto: 'this photo',
  yourEmail: 'Your email',
  emailPh: 'you@email.com',
  dontFill: 'Do not fill',
  subscribe: 'Let me know when something new is posted on the blog, photography, videos and other sections.',
  noSpam: 'No spam. Your email is only used to send you this file.',
  subNotice: "I'll only write when there's something new. You can unsubscribe anytime with one click.",
  send: 'Send me the photo',
  sent: 'Sent',
  sending: 'Sending…',
  cancel: 'Cancel',
  badEmail: 'Enter a valid email address.',
  genericError: 'Something went wrong. Please try again.',
  offline: 'No connection. Check your internet and try again.',
  badRequest: 'Invalid request.',
  doneCheck: 'Done. Check your email.',
  badPhoto: 'Invalid photo.',
  tooMany: 'Too many requests. Please try again in a minute.',
  captcha: 'Please complete the verification before sending.',
  captchaFail: "We couldn't verify that you're human. Reload the page and try again.",
  gone: 'That photo is no longer available.',
  dup: 'We sent you this photo recently. Check your inbox or spam folder.',
  limIp: "You've requested several photos in a row. Please try again in an hour.",
  limEmail: 'This email has reached today\'s download limit. Please try again tomorrow.',
  limGlobal: 'There have been a lot of downloads today. Please try again tomorrow.',
  mailFail: "We couldn't send the email right now. Please try again later.",
  okSent: 'Done! I sent you the photo. Check your email (and your spam folder, just in case).',
  internal: 'Internal error. Please try again.',
  linkExpiredTitle: 'Link expired',
  linkExpiredText: 'This download link is no longer valid. You can request the photo again from the Photography section.',
  unsubTitle: 'Unsubscribe',
  unsubQ: 'Stop receiving updates?',
  unsubText: "I won't email you anymore when I post something new.",
  unsubBtn: 'Yes, unsubscribe me',
  unsubDoneTitle: 'Done',
  unsubDone: "You're unsubscribed. You won't receive more updates.",
  mailPhoto: 'your photo',
  mailSubject: 'Your photo: {t}',
  mailZip: 'Here is {t} in full quality. The attached zip file has two versions: the original and a 9:16 one to use as a wallpaper.',
  mailLink: "Here is {t} in full quality. Since the file is large, you can download it from this link for the next 7 days:",
  mailLinkBtn: 'Download photo',
  mailLinkNote: 'It includes the original version and a 9:16 one for your wallpaper.',
  mailSubFooter: 'You subscribed to get updates about new posts.',
  mailUnsub: 'Unsubscribe',
  mailOnly: "We only use your email to send you this file. You won't get spam.",
};

export const T: Record<Lang, Dict> = { es, en };
export const t = (lang: Lang) => T[lang];
// Reemplaza {t} en un texto ya escapado o plano
export const fill = (s: string, v: string) => s.replace('{t}', v);
