import type { Env } from '../types';
import { esc } from './util';

const wrap = (env: Env, body: string, footer = '') => `<!doctype html><html><body style="margin:0;background:#190F06;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#EDE4D8">
<div style="max-width:560px;margin:0 auto;background:#231C16;border-radius:14px;padding:28px">
<p style="font-size:22px;margin:0 0 16px;color:#EDE4D8">${esc(env.SITE_NAME)}</p>${body}
<p style="font-size:12px;color:#796D63;margin-top:28px">${footer}</p></div></body></html>`;

export async function sendPhotoMail(env: Env, opts: {
  to: string; photoTitle: string; zip?: { data: ArrayBuffer; name: string }; link?: string; unsubscribe?: string;
}) {
  const title = opts.photoTitle || 'tu fotografía';
  const body = opts.zip
    ? `<p>Aquí tienes <b>${esc(title)}</b> en su calidad máxima. El archivo comprimido adjunto trae dos versiones: la original y una en formato 9:16 para usar como fondo de pantalla.</p>`
    : `<p>Aquí tienes <b>${esc(title)}</b> en su calidad máxima. Como el archivo es grande, puedes descargarlo desde este enlace durante los próximos 7 días:</p>
       <p><a href="${esc(opts.link)}" style="display:inline-block;background:#796D63;color:#190F06;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Descargar fotografía</a></p>
       <p>Incluye la versión original y una en formato 9:16 para fondo de pantalla.</p>`;
  const footer = opts.unsubscribe
    ? `Te suscribiste para recibir avisos de nuevas publicaciones. <a href="${esc(opts.unsubscribe)}" style="color:#796D63">Darme de baja</a>.`
    : 'Usamos tu correo solo para enviarte este archivo. No recibirás spam.';
  await env.EMAIL.send({
    to: opts.to,
    from: env.MAIL_FROM,
    subject: `Tu fotografía: ${title}`,
    html: wrap(env, body, footer),
    attachments: opts.zip ? [{ content: opts.zip.data, filename: opts.zip.name, type: 'application/zip', disposition: 'attachment' }] : undefined,
  } as any);
}

export async function sendNotice(env: Env, opts: { to: string; title: string; url: string; section: string; unsubscribe: string }) {
  const body = `<p>Hay algo nuevo en <b>${esc(opts.section)}</b>:</p><p style="font-size:18px"><b>${esc(opts.title)}</b></p>
  <p><a href="${esc(opts.url)}" style="display:inline-block;background:#796D63;color:#190F06;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Verlo ahora</a></p>`;
  await env.EMAIL.send({
    to: opts.to, from: env.MAIL_FROM, subject: `Nuevo en ${opts.section}: ${opts.title}`,
    html: wrap(env, body, `Recibes este aviso porque te suscribiste. <a href="${esc(opts.unsubscribe)}" style="color:#796D63">Darme de baja</a>.`),
  } as any);
}
