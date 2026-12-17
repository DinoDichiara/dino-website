export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  EMAIL: SendEmail;
  SITE_URL: string;
  SITE_NAME: string;
  MAIL_FROM: string;
  ADMIN_EMAIL: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET?: string;
  HASH_SALT?: string;
  DEV_ADMIN_BYPASS?: string;
  RL?: RateLimit;
}

import type { Lang } from './i18n';
export type AppEnv = { Bindings: Env; Variables: { adminEmail: string; nonce: string; lang: Lang } };

export interface SectionDef { slug: string; path: string; title: string; blurb: string; icon: string; built: boolean; hidden?: boolean }
// Secciones del sitio. "built: false" muestra el cartel de "en construcción".
// "hidden: true" la oculta por completo (menú, home, pie, sitemap) y su ruta da 404.
// Para volver a mostrarla, basta con quitar "hidden: true".
export const SECTIONS: SectionDef[] = [
  { slug: 'home', path: '/', title: 'Home', blurb: 'Inicio', icon: 'home', built: true },
  { slug: 'fotografia', path: '/fotografia', title: 'Fotografía', blurb: 'Mi álbum de fotos', icon: 'fotografia', built: true },
  { slug: 'videos', path: '/videos', title: 'Videos', blurb: 'Producción propia', icon: 'videos', built: false },
  { slug: 'educacion', path: '/educacion', title: 'Educación', blurb: 'Tecnología explicada', icon: 'educacion', built: false },
  { slug: 'blog', path: '/blog', title: 'Blog', blurb: 'Lo que escribo', icon: 'blog', built: false },
  { slug: 'proyectos', path: '/proyectos-tech', title: 'Proyectos tech', blurb: 'Lo que construyo', icon: 'proyectos', built: false, hidden: true },
  { slug: 'cars', path: '/cars', title: 'Cars', blurb: 'Mi pasión por los autos', icon: 'cars', built: false, hidden: true },
  { slug: 'about', path: '/about', title: 'About me', blurb: 'Quién soy', icon: 'about', built: true },
];

// Secciones que el visitante puede ver y encontrar.
export const VISIBLE_SECTIONS: SectionDef[] = SECTIONS.filter((s) => !s.hidden);

export interface Album { id: number; slug: string; name: string; description: string; name_en?: string; description_en?: string; sort: number }
export interface Photo {
  id: number; album_id: number | null; title: string; taken_at: string; location: string; description: string;
  title_en?: string; description_en?: string;
  preview_key: string; thumb_key: string; original_key: string; wallpaper_key: string; zip_key: string;
  zip_size: number; width: number; height: number; downloads: number; published: number; sort: number;
}
