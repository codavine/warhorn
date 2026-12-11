# Deployment

Warhorn has two deployment patterns with different responsibilities. A static build packages rendered email files; a running server provides Studio and HTTP APIs. Choose the smallest surface that meets your need.

## Option A: build static email files

Use this when a separate application owns delivery and can package or publish HTML and plain-text outputs:

```bash
pnpm -r build
cd packages/server
node ../cli/dist/index.js build --out ./dist-emails
```

The CLI renders every discovered template for each available locale using the template's default preview props. It writes files beneath `<out>/<locale>/` and a `manifest.json` containing template name, locale, and HTML/text paths. The command does not send email or upload files to a hosting provider.

Include the output directory in your delivery system's release artifact. If a message needs recipient-specific props, use an on-demand compile integration instead of relying on the static defaults.

## Option B: run the server and Studio

The server reads templates and translations from the filesystem. Build the workspace, then run the CLI from the server project:

**Build**

```bash
pnpm install --frozen-lockfile
pnpm -r build
```

**Start** (example for a hosting platform that supplies `PORT`)

```bash
cd packages/server
node ../cli/dist/index.js dev --port "$PORT"
```

The CLI listens on `0.0.0.0`. The default Studio and API port is `4321`. Configure the hosting environment's health check and routing for the selected port.

Deploy `packages/server/emails/`, `packages/server/locales/`, and `packages/server/warhorn.config.ts` with the application source. The Studio previews templates but does not edit their source. No database or persistent volume is required for templates.

## Configure delivery

Configure SMTP in `packages/server/warhorn.config.ts` and supply credentials through environment variables or your hosting platform's secret manager:

```ts
transports: {
  smtp: {
    type: "smtp",
    host: process.env.SMTP_HOST!,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER!,
      pass: process.env.SMTP_PASSWORD!
    }
  }
},
defaultTransport: "smtp",
defaultFrom: "Product updates <updates@example.com>"
```

The CLI loads `.env` from the current working directory. `WARHORN_DEFAULT_FROM` can override `defaultFrom`. Do not use the default Mailpit transport in a hosted environment; it is intended for local testing.

SMTP is the only implemented delivery adapter. HTTP transport is not currently implemented even though a shared configuration type exists for it.

## API-only mode

Set this in the config to disable static Studio serving and the Studio WebSocket watcher:

```ts
studio: { enabled: false }
```

Template, render, compile, send, provider, send-log, and OpenAPI routes remain available. Disabling Studio does **not** disable email sending or add access control.

## Security and production readiness

**Do not expose a Warhorn server directly to the public internet.** The current server has no built-in authentication or authorization, enables permissive CORS, and includes an endpoint that can send email. Template code also executes in the server process; rendering is not a security sandbox.

If you need a private preview deployment:

- Put it behind a trusted access-control layer that protects the Studio, REST API, Swagger/OpenAPI endpoints, and WebSocket connection.
- Restrict network reachability; do not rely on an unlisted URL as access control.
- Use a dedicated SMTP account with appropriate sending limits and verified sender domains.
- Store credentials in a deployment secret manager and rotate them according to your organization's policy.
- Keep template changes under code review and deploy only trusted revisions.
- Prefer static output when the server does not need to be reachable at runtime.

The current hosted command is the CLI's `dev` command, not a dedicated production server command. The project still needs built-in authentication/authorization, restrictive CORS and deployment-specific proxy handling, production lifecycle/health checks, and deployment integration tests before it should be considered a public production service.

The API reference is available at `/api/docs` and `/api/openapi.json`. The in-memory send log is capped at 100 entries and is lost on restart; it is not an audit or durable delivery record.
