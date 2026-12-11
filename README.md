# Warhorn

Warhorn is a local-first workspace for authoring React Email templates, previewing them in a browser, translating them, and sending test messages through SMTP. Templates are `.tsx` files, translations are JSON files, and no database is required.

> **Project status:** Warhorn is developed from a source fork; it is not currently a published npm application. You can run your fork locally or deploy it as a protected preview service. The live server does not yet include built-in authentication, so do not expose it publicly. See [Deployment](docs/deployment.md).

## Requirements

- Node.js `>=20.19`
- pnpm `12.23.0` (the workspace pins this version)
- Docker Compose, optional, to run the included Mailpit test inbox

## Get started

Fork and clone the repository. From the repository root, install dependencies and start Warhorn:

```bash
pnpm install
pnpm dev
```

`pnpm dev` builds the workspace, then starts the server using its project files in `packages/server/`. The Studio is at <http://localhost:4321>.

In another terminal, start Mailpit if you want to inspect test messages:

```bash
docker compose up mailpit
```

Mailpit's inbox is at <http://localhost:8025>. The Studio previews templates but does not edit their `.tsx` source files.

The server project includes:

- `packages/server/emails/welcome.tsx`: a small localized welcome message.
- `packages/server/emails/invoice.tsx`: an invoice with editable sample data, calculated totals, localized labels, and Tailwind classes.
- `packages/server/locales/en/emails.json`: English translation strings.
- `packages/server/warhorn.config.ts`: server configuration.

The Studio discovers `.tsx` templates under `packages/server/emails/`. Add templates directly to your fork there; the server watches template and locale files while running. Choose a template in the sidebar, edit its preview props, and use **Send Test Email** to send through the configured provider.

## Develop templates

Create a `.tsx` file under `packages/server/emails/` and default-export a React component. Use React Email components for email-compatible markup:

```tsx
import React from "react";
import { Body, Container, Html, Text } from "react-email";

export const PreviewProps = {
  name: "Ada"
};

export const Description = "A friendly introduction for new customers.";

export const Subject = "A message from Warhorn";

export default function ExampleEmail(props: { name: string }) {
  return (
    <Html>
      <Body>
        <Container>
          <Text>Hello, {props.name}.</Text>
        </Container>
      </Body>
    </Html>
  );
}
```

`Description` is optional, static template metadata shown in Studio and returned by `GET /api/templates`. `PreviewProps` seeds the Studio's props editor. Runtime props supplied by the editor or send request override these defaults. For a locale-specific starting value, export `PreviewPropsByLocale`, keyed by locale code. `Subject` can be a string or a function receiving the props plus `locale` and a translation function `t`.

### Tailwind

The invoice template uses `@react-email/components` and wraps the email in `<Tailwind>`. Use literal Tailwind class names so they can be converted into email-compatible inline styles during rendering:

```tsx
import { Body, Html, Tailwind, Text } from "@react-email/components";

export default function StyledEmail() {
  return (
    <Tailwind>
      <Html>
        <Body className="bg-slate-100 p-8 font-sans">
          <Text className="text-lg font-bold text-indigo-600">Hello</Text>
        </Body>
      </Html>
    </Tailwind>
  );
}
```

See [`invoice.tsx`](packages/server/emails/invoice.tsx) for a complete example and its sample data.

### Localization

Templates can call `useTranslation("emails")`. Add messages to `packages/server/locales/<locale>/emails.json`, for example:

```json
{
  "invoice.title": "Your invoice",
  "invoice.greeting": "Hi {{name}}"
}
```

Set configured locales and a default in `packages/server/warhorn.config.ts`. Add a JSON file for each locale using the same namespace filename (`emails.json`). The Studio locale selector appears when locales are available. The current `i18n:extract` command recognizes simple, statically written `t("key")` and `t('key')` calls; it is not a full TypeScript parser.

## Configure email and locales

`packages/server/warhorn.config.ts` exports a config created with `defineConfig`:

```ts
import { defineConfig } from "@warhorn/core";

export default defineConfig({
  emailsDir: "./emails",
  defaultFrom: "Invoices <invoices@example.com>",
  defaultTransport: "smtp",
  studio: {
    enabled: true
  },
  transports: {
    smtp: {
      type: "smtp",
      host: process.env.SMTP_HOST ?? "localhost",
      port: Number(process.env.SMTP_PORT ?? 1025),
      secure: process.env.SMTP_SECURE === "true",
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASSWORD
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
          : undefined
    }
  },
  i18n: {
    localesDir: "./locales",
    locales: ["en", "fr"],
    defaultLocale: "en",
    defaultNamespace: "emails"
  }
});
```

The CLI loads `.env` from the current project directory before loading the config. For local testing, omit `transports` and Warhorn defaults to Mailpit on `localhost:1025`. For a real provider, configure SMTP and store credentials in environment variables; never commit secrets. `WARHORN_DEFAULT_FROM` can override `defaultFrom`.

The current transport registry implements SMTP. Although the shared config type also describes HTTP transports, HTTP dispatch is not implemented yet.

The Studio is enabled by default. For an API-only deployment, set `studio: { enabled: false }` in `packages/server/warhorn.config.ts`; this disables Studio static serving and its WebSocket watcher while leaving the template, render, send, and provider API routes available.

## CLI commands

The root `pnpm dev` command starts the server after building the workspace. To run individual CLI commands, use the server directory as the working directory so the CLI finds its config, templates, and locales:

```bash
cd packages/server

# Start the API and Studio
node ../cli/dist/index.js dev --port 4321

# Render every template for each configured locale
node ../cli/dist/index.js build --out ./dist-emails

# Find simple static translation keys and add missing entries
node ../cli/dist/index.js i18n:extract

# Add a new nested template under emails/
node ../cli/dist/index.js template add billing/payment-reminder
```

`template add` creates a `.tsx` file in the configured emails directory with Tailwind markup, a `Description`, a `Subject`, and editable `PreviewProps`. Nested names create subdirectories; existing files are never overwritten. It accepts `--dir` and `--config`. The new template is picked up by the running server's watcher.

`dev` accepts `--dir`, `--port`, and `--config`. `build` accepts `--dir`, `--out`, and `--config`. `i18n:extract` accepts `--dir` and `--locales`. The static build writes HTML and plain-text files under `<out>/<locale>/` and a `manifest.json`; it does not send emails or deploy files.

## API quick check

With the server running, browse the interactive Swagger UI at <http://localhost:4321/api/docs> or fetch the OpenAPI JSON at <http://localhost:4321/api/openapi.json>. Both are available even if Studio serving is disabled.

Try the endpoints directly:

```bash
curl http://localhost:4321/api/templates

curl -X POST http://localhost:4321/api/templates/invoice/render \
  -H 'Content-Type: application/json' \
  -d '{"locale":"en"}'

curl -X POST http://localhost:4321/api/templates/invoice/compile \
  -H 'Content-Type: application/json' \
  -d '{"locale":"en","props":{"customerName":"Ada Lovelace"}}'
```

The compile endpoint returns the rendered `html`, `text`, `subject`, and locale metadata as JSON. It never sends email, so another delivery service can consume its output without SMTP credentials.

Send a test email through the default provider:

```bash
curl -X POST http://localhost:4321/api/templates/invoice/send \
  -H 'Content-Type: application/json' \
  -d '{"to":"you@example.com","locale":"en"}'
```

The `/send` endpoint uses the template's subject and configured `defaultFrom` unless the request overrides them. `GET /api/providers` lists providers and locales.

## Deployment

Read [docs/deployment.md](docs/deployment.md) for both static email builds and running your fork in a hosting environment. A private, access-controlled preview deployment is possible; the server's own API is not yet safe to expose publicly.
