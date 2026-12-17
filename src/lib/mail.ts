import type { Env } from '../types';
import { fill, t, type Lang } from '../i18n';
import { esc } from './util';

const wrap = (env: Env, lang: Lang, body: string, footer = '') => `<!doctype html><html lang="${lang}"><body style="margin:0;background:#190F06;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#EDE4D8">
<div style="max-width:560px;margin:0 auto;background:#231C16;border-radius:14px;padding:28px">
<div style="text-align:center;padding:6px 0 22px;margin:0 0 22px;border-bottom:1px solid #302C28"><img src="${esc(env.SITE_URL)}/static/brand/logo-email.png" width="240" height="77" alt="${esc(env.SITE_NAME)}" style="display:block;margin:0 auto 12px;border:0;outline:none;width:240px;height:auto"><p style="font-size:13px;letter-spacing:5px;text-transform:uppercase;margin:0;color:#EBC77E">${esc(env.SITE_NAME)}</p></div>${body}
<p style="font-size:12px;color:#796D63;margin-top:28px">${footer}</p></div></body></html>`;

const button = (href: string, text: string) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#796D63;color:#190F06;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(text)}</a></p>`;

export async function sendPhotoMail(env: Env, opts: {
  to: string; lang: Lang; photoTitle: string; zip?: { data: ArrayBuffer; name: string }; link?: string; unsubscribe?: string;
}) {
  const L = t(opts.lang);
  const title = opts.photoTitle || L.mailPhoto;
  const bold = `<b>${esc(title)}</b>`;
  const body = opts.zip
    ? `<p>${fill(esc(L.mailZip), bold)}</p>`
    : `<p>${fill(esc(L.mailLink), bold)}</p>${button(opts.link || '', L.mailLinkBtn)}<p>${esc(L.mailLinkNote)}</p>`;
  const footer = opts.unsubscribe
    ? `${esc(L.mailSubFooter)} <a href="${esc(opts.unsubscribe)}" style="color:#796D63">${esc(L.mailUnsub)}</a>.`
    : esc(L.mailOnly);
  await env.EMAIL.send({
    to: opts.to,
    from: env.MAIL_FROM,
    subject: fill(L.mailSubject, title),
    html: wrap(env, opts.lang, body, footer),
    attachments: opts.zip ? [{ content: opts.zip.data, filename: opts.zip.name, type: 'application/zip', disposition: 'attachment' }] : undefined,
  } as any);
}

const NOTICE = {
  es: { intro: 'Hay algo nuevo en', see: 'Verlo ahora', subject: 'Nuevo en', footer: 'Recibes este aviso porque te suscribiste.' },
  en: { intro: "There's something new in", see: 'See it now', subject: 'New in', footer: "You're receiving this because you subscribed." },
};

export async function sendNotice(env: Env, opts: { to: string; lang: Lang; title: string; url: string; section: string; unsubscribe: string }) {
  const N = NOTICE[opts.lang];
  const body = `<p>${esc(N.intro)} <b>${esc(opts.section)}</b>:</p><p style="font-size:18px"><b>${esc(opts.title)}</b></p>${button(opts.url, N.see)}`;
  await env.EMAIL.send({
    to: opts.to, from: env.MAIL_FROM, subject: `${N.subject} ${opts.section}: ${opts.title}`,
    html: wrap(env, opts.lang, body, `${esc(N.footer)} <a href="${esc(opts.unsubscribe)}" style="color:#796D63">${esc(t(opts.lang).mailUnsub)}</a>.`),
  } as any);
}
