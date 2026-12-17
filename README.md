# Dino website

Sitio personal de Dino Dichiara: **dinodichiara.com**.
Corre completo en Cloudflare: Workers (sitio y API), D1 (base de datos), R2 (fotos), Email Service (envío de fotos) y Zero Trust (protección de `/admin`).

## Qué hay hoy

| Ruta | Estado |
| --- | --- |
| `/` | Home |
| `/fotografia` y `/fotografia/album/<álbum>` | Galería tipo museo, visor con flechas, descarga por correo |
| `/videos`, `/educacion`, `/blog` | Cartel de "en construcción" |
| `/proyectos-tech`, `/cars` | Ocultas por ahora (404). Se reactivan quitando `hidden: true` en `src/types.ts` |
| `/admin` | Panel (solo Dino, vía Zero Trust) |

Para marcar una sección como terminada se cambia `built: true` en `src/types.ts` cuando su página exista.

### Idiomas (español e inglés)
- El sitio elige el idioma del dispositivo del visitante (español si lo prefiere; cualquier otro idioma ve inglés).
- El selector **ES / EN** del menú cambia el idioma y lo recuerda (cookie `lang`). También sirve `?lang=es` o `?lang=en` en cualquier dirección.
- Los textos fijos están en `src/i18n.ts`. Lo que escribes en el panel (portada, álbumes, fotos) tiene campos opcionales en inglés; si quedan vacíos se muestra el texto en español.
- Los correos se envían en el idioma del visitante; los suscriptores guardan su idioma para los avisos.
- El panel `/admin` sigue en español.

### Cómo funciona una descarga
1. El visitante pide la foto con su correo (y opcionalmente se suscribe a los avisos).
2. El Worker valida el correo, revisa los límites anti-abuso y envía un zip con la **original** y la versión **9:16** para fondo de pantalla.
3. Si el zip pesa más de 20 MB, el correo lleva un enlace que vence en 7 días y sirve 5 veces.
4. El contador sube una sola vez por persona y foto. Con más de 5 descargas aparece la banda gris "muchas descargas" (el número se cambia en Ajustes).

### Protección contra abusos
- Límite por conexión (5 por hora), por correo (10 por día) y total del sitio (300 por día). Se ajustan en `/admin` → Ajustes.
- Límite de 10 peticiones por minuto por IP en la API (binding `RL`).
- Campo trampa para bots, Turnstile opcional, cuerpo máximo de 4 KB, validaciones estrictas.
- Las fotos originales nunca son públicas: solo se entregan por correo o enlace temporal.
- El mismo correo no recibe la misma foto dos veces en 24 horas.
- Cabeceras de seguridad (CSP, HSTS, nosniff, sin iframes) y escape de todo el texto.
- `/admin` exige Zero Trust **y** el Worker verifica la firma del token de Access y el correo del administrador.

## Desarrollo local

```bash
npm install
cp .dev.vars.example .dev.vars   # permite entrar a /admin en tu computadora
npm run db:local
npm run dev                       # http://localhost:8787
npm test && npm run check
```
En local los correos no se envían: Wrangler los guarda en `.wrangler/tmp/email/`.

## Despliegue (una sola vez)

1. **Plan Workers Paid** (5 USD/mes) en Cloudflare → Workers & Pages → Plans. Es necesario para enviar correos a cualquier persona.
2. `npx wrangler login`
3. **Base de datos:** `npx wrangler d1 create dino-website` y copia el `database_id` en `wrangler.jsonc`. Luego `npm run db:remote`.
4. **Fotos:** `npx wrangler r2 bucket create dino-website-media`
5. **Correo:** en el panel de Cloudflare → Email Service → *Onboard domain* → `dinodichiara.com`. El remitente es `fotos@dinodichiara.com`.
6. **Secretos:**
   ```bash
   npx wrangler secret put HASH_SALT          # un texto largo y aleatorio
   npx wrangler secret put TURNSTILE_SECRET   # opcional, ver paso 9
   ```
7. **Zero Trust para /admin:** Zero Trust → Access → Applications → *Add* → *Self-hosted*.
   - Dominio: `dinodichiara.com`, rutas `/admin` y `/api/admin`.
   - Política: *Allow* → *Emails* → el correo de Dino. Método de entrada: código por correo (One-time PIN) o Google.
   - Copia el **Application Audience (AUD) Tag** en `ACCESS_AUD` y tu dominio de equipo (`xxxx.cloudflareaccess.com`) en `ACCESS_TEAM_DOMAIN` dentro de `wrangler.jsonc`.
8. **Publicar:** `npm run deploy` (conecta `dinodichiara.com` y `www` automáticamente).
9. **Turnstile (recomendado):** Turnstile → *Add widget* para `dinodichiara.com`; pon la *site key* en `TURNSTILE_SITE_KEY` y la *secret* con el paso 6.
10. **Redirigir dichiaradino.com:** agrega el dominio a Cloudflare, crea registros DNS `A @ 192.0.2.1` y `A www 192.0.2.1` con la nube naranja (proxied), y en Rules → Redirect Rules crea una regla para todo el tráfico:
    `concat("https://dinodichiara.com", http.request.uri.path)` con código 301 y conservando la query string.
11. **Opcional:** en WAF → Rate limiting rules, limita `/api/download` a 5 peticiones cada 10 segundos por IP.
