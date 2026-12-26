# Coolify deployment

PepPilot deploys from `compose.production.yaml`. Coolify builds the multi-stage `Dockerfile`; PostgreSQL is reachable only on the private Compose network and stores data in the persistent `peppilot_production_postgres_data` volume.

## Environment variables

Configure these in the Coolify resource before the first deployment. Mark the four secret values as **Secret** so Coolify masks them in its UI and logs.

| Variable | Value | Classification |
| --- | --- | --- |
| `POSTGRES_DB` | `peppilot` | Configuration |
| `POSTGRES_USER` | `peppilot` | Configuration |
| `POSTGRES_PASSWORD` | A unique high-entropy database password | **Secret** |
| `DATABASE_URL` | `postgresql://peppilot:<URL-encoded password>@database:5432/peppilot` | **Secret** |
| `BETTER_AUTH_SECRET` | A unique random value of at least 32 characters | **Secret** |
| `BETTER_AUTH_URL` | `https://protocols.weightpilot.uk` | Configuration |
| `EMAIL_FROM` | `PepPilot <noreply@weightpilot.uk>` | Configuration |
| `SMTP_HOST` | `smtp.resend.com` | Configuration |
| `SMTP_PORT` | `465` | Configuration |
| `SMTP_SECURE` | `true` | Configuration |
| `SMTP_USER` | `resend` | Configuration |
| `SMTP_PASSWORD` | A Resend API key permitted to send from `weightpilot.uk` | **Secret** |

`SMTP_PASSWORD` is the Resend API key; PepPilot does not use a separate `RESEND_API_KEY` variable. Keep the database password identical in `POSTGRES_PASSWORD` and the URL-encoded password portion of `DATABASE_URL`.

## Initial deployment

1. In Resend, verify `weightpilot.uk`, create a sending API key, and confirm `noreply@weightpilot.uk` is permitted as a sender.
2. In Coolify, create a Docker Compose resource from this repository and select `compose.production.yaml`.
3. Add the environment variables above. Do not paste secrets into build arguments, the repository, or deployment notes.
4. Assign `https://protocols.weightpilot.uk` to the `app` service on container port `3000`. Preserve the existing `track.weightpilot.uk` application and its configuration. Ensure the public request reaches Coolify as HTTPS.
5. Confirm the PostgreSQL service has the persistent `peppilot_production_postgres_data` volume and no published host port.
6. Take a database backup if this resource already contains data, then deploy.

Deployment order is enforced by Compose:

1. `database` becomes healthy.
2. `migrate` applies committed Drizzle migrations under a PostgreSQL advisory lock.
3. `seed` idempotently inserts only approved catalogue/reference data.
4. `app` starts only after both one-shot services exit successfully.

A migration or seed failure prevents the application from starting. Demo seeding is not copied into the production migrator image, is never invoked by production Compose, and remains blocked by `NODE_ENV=production` in local source.

## Verification

After deployment:

1. Confirm `database` and `app` are healthy and `migrate` and `seed` exited with status `0`.
2. Open `https://protocols.weightpilot.uk/api/health`; it must return `{"status":"ok"}`.
3. Request a magic link to a controlled address. Confirm the email sender is `PepPilot <noreply@weightpilot.uk>` and the link origin is exactly `https://protocols.weightpilot.uk`.
4. Complete sign-in and confirm the session cookie is `HttpOnly`, `Secure`, and `SameSite=Lax`.
5. Confirm PostgreSQL has no host/public port and that application logs contain no SMTP credentials, cookies, tokens, or magic-link URLs.

## Backup and rollback

Enable scheduled Coolify backups for `peppilot_production_postgres_data`. Before each application upgrade, also take an on-demand PostgreSQL custom-format backup from the resource terminal:

```sh
docker compose -f compose.production.yaml exec -T database \
  pg_dump -U peppilot -d peppilot -Fc > peppilot-before-deploy.dump
```

For an application-only rollback, select the previously working commit/image in Coolify and redeploy it. Migrations are forward-only: do not manually edit Drizzle's migration table or reverse a migration in place. If the old application is incompatible with the migrated schema, stop writes and restore the pre-deploy backup into a clean database/volume, verify it, then point the application at that restored database.

## Local production-stack validation

Copy `.env.production.example` to the ignored `.env.production.local`, replace every secret placeholder with a dummy local value, and do not submit the sign-in form. A temporary Compose project name keeps its database volume separate from development and production:

```sh
cp .env.production.example .env.production.local

docker compose --env-file .env.production.local -p peppilot-prod-validation \
  -f compose.production.yaml up --build --detach
docker compose --env-file .env.production.local -p peppilot-prod-validation \
  -f compose.production.yaml ps --all
docker compose --env-file .env.production.local -p peppilot-prod-validation \
  -f compose.production.yaml \
  exec -T app wget -qO- http://127.0.0.1:3000/api/health

docker compose --env-file .env.production.local -p peppilot-prod-validation \
  -f compose.production.yaml down --volumes
```

The final command removes only the isolated validation project and its temporary volume. It does not affect the normal local-development or Coolify volumes.


### Magic-link confirmation

Email links open a confirmation page. GET and HEAD requests leave the token unused.
The user presses **Sign in to PepPilot** to submit a same-origin POST. Better Auth
then consumes the hashed token once and sets the session cookie. Links expire after
10 minutes. Link requests allow three attempts per minute, while verification allows
20 per minute. Keep `BETTER_AUTH_URL` set to `https://protocols.weightpilot.uk` so
form origins, redirects and secure cookies agree.

After deployment, request a fresh link and test confirmation in Gmail on Android,
Chrome and Samsung Internet. Refreshing the confirmation page must leave the link
usable. Reusing a confirmed link must offer a new sign-in link.

## Optional PepPilot Telegram bot

The dedicated **PepPilot Assistant** supports `/start` and `/help` only. Login,
injection reminders and journal check-ins are future work. There is no Nova
integration, account linking, scheduler, or change to existing sign-in.

Set these **runtime secrets** on the Coolify app resource:

| Variable | Value |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | The dedicated PepPilot bot's token from BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | An independently generated random secret, preferably 32+ characters using `A-Z`, `a-z`, `0-9`, `_`, `-` (maximum 256) |

Both Compose files forward these optional values only to the app. Missing or invalid
credentials make `POST /api/telegram/webhook` return 503; other application features
continue normally. Never place tokens in build arguments, source files, command-line
arguments, request/access logs, or monitoring URLs. Disable URL capture for outgoing
Telegram requests in any external tracing service because the API URL includes the token.

### Register after deployment, with inspection first

1. Deploy the application with both secrets and verify normal application health.
   Do not register a local development endpoint using the production bot.
2. In a trusted terminal, supply the secrets through its environment without printing
   them. Run the snippet below first with no activation variables. It calls only
   `getMe` and `getWebhookInfo`. Check that the username belongs to the dedicated
   PepPilot bot. An existing webhook belonging to Nova or another service must be
   preserved; use a different dedicated bot/token instead.
3. Only after inspection, run the same snippet with `TELEGRAM_ACTIVATE=yes` and
   `TELEGRAM_EXPECTED_USERNAME` set to the confirmed PepPilot bot username (without
   `@`). These two controls are terminal-only; they are not app/Coolify configuration.
   The script rechecks identity and refuses to replace a different existing URL.

```sh
node --input-type=module <<'JS'
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const target = 'https://protocols.weightpilot.uk/api/telegram/webhook';
async function api(method, body = {}) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!response.ok || data.ok !== true) throw new Error('Telegram request failed');
  return data.result;
}
try {
  if (!token || !/^\d+:[A-Za-z0-9_-]+$/.test(token)) throw new Error('Missing/invalid bot token');
  const bot = await api('getMe');
  const info = await api('getWebhookInfo');
  console.log({ username: bot.username, webhookConfigured: Boolean(info.url),
    webhookOrigin: info.url ? new URL(info.url).origin : null,
    matchesPepPilotEndpoint: info.url === target, pendingUpdates: info.pending_update_count });
  if (process.env.TELEGRAM_ACTIVATE === 'yes') {
    if (!process.env.TELEGRAM_EXPECTED_USERNAME || bot.username !== process.env.TELEGRAM_EXPECTED_USERNAME)
      throw new Error('Dedicated bot identity was not confirmed');
    if (info.url && info.url !== target) throw new Error('Existing webhook preserved; registration refused');
    if (!secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) throw new Error('Missing/invalid webhook secret');
    await api('setWebhook', { url: target, secret_token: secret,
      allowed_updates: ['message'], drop_pending_updates: false });
    console.log('PepPilot webhook registered');
  }
} catch {
  console.error('Telegram setup failed. Check credentials, bot identity and current webhook configuration.');
  process.exitCode = 1;
}
JS
```

4. Repeat inspection to confirm the endpoint, then send `/start` and `/help` from a
   controlled Telegram account. Requests without the secret header must return 401.
   Telegram retries failed deliveries; command replies are informational and may be
   repeated on redelivery. Durable update deduplication is required before adding
   account-changing actions or scheduled work. This foundation stores no chat IDs,
   message contents, or account associations.

Webhook registration is never performed during application startup or build.
See Telegram's [webhook setup](https://core.telegram.org/bots/api#setwebhook) and
[configuration inspection](https://core.telegram.org/bots/api#getwebhookinfo).
