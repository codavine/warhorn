# Configuration

The server project config is `packages/server/warhorn.config.ts`. The CLI looks for `./warhorn.config.ts` relative to the current working directory unless you pass `--config` to a supported command. Config directory paths are also resolved from the CLI's current working directory.

## Local defaults

The starter config is a small local setup:

```ts
import { defineConfig } from "@warhorn/core";

export default defineConfig({
  emailsDir: "./emails",
  defaultFrom: "Warhorn <warhorn@localhost>",
  studio: { enabled: true },
  i18n: {
    localesDir: "./locales",
    locales: ["en"],
    defaultLocale: "en",
    defaultNamespace: "emails"
  }
});
```

With no `transports` configured, the server creates a default SMTP transport named `mailpit` pointing to `localhost:1025`. This is intended for local Mailpit use, not hosted email delivery.

## Configure SMTP

The following example uses environment variables for a configured SMTP account:

```ts
import { defineConfig } from "@warhorn/core";

const smtpUser = process.env.SMTP_USER;
const smtpPassword = process.env.SMTP_PASSWORD;

if (Boolean(smtpUser) !== Boolean(smtpPassword)) {
  throw new Error("Set both SMTP_USER and SMTP_PASSWORD, or neither.");
}

export default defineConfig({
  emailsDir: "./emails",
  defaultFrom: "Product updates <updates@example.com>",
  defaultTransport: "smtp",
  transports: {
    smtp: {
      type: "smtp",
      host: process.env.SMTP_HOST ?? "localhost",
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: smtpUser && smtpPassword
        ? { user: smtpUser, pass: smtpPassword }
        : undefined
    }
  },
  i18n: {
    localesDir: "./locales",
    locales: ["en"],
    defaultLocale: "en",
    defaultNamespace: "emails"
  }
});
```

Set the environment variables in the process environment or a `.env` file:

```dotenv
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=warhorn
SMTP_PASSWORD=replace-with-a-secret
```

The CLI loads `.env` from the current working directory. Do not commit credentials. `WARHORN_DEFAULT_FROM` is a supported override for `defaultFrom`; other environment variables are read by your config file.

## Configuration fields

| Field | Default | Meaning |
| --- | --- | --- |
| `emailsDir` | `./emails` | Directory scanned for `.tsx` templates. |
| `defaultFrom` | `Warhorn <warhorn@localhost>` | Sender used when `/send` does not provide `from`. |
| `defaultTransport` | `mailpit` | Name of the transport used when `/send` does not provide `provider`. |
| `transports` | Local `mailpit` SMTP config | Named SMTP transport definitions. SMTP is the only implemented adapter. |
| `i18n.localesDir` | `./locales` | Directory containing locale/namespace JSON resources. |
| `i18n.locales` | `[]` | Additional locales considered available by the application. |
| `i18n.defaultLocale` | `en` | Locale used when a request omits one. |
| `i18n.defaultNamespace` | `emails` | Namespace used for translation resources. |
| `studio.enabled` | `true` | Whether to serve Studio static files and start its WebSocket watcher. |

If `transports` is supplied, define the `defaultTransport` name in that map. `studio.enabled: false` disables the Studio and file watcher, but leaves API routes—including email sending—enabled.

## CLI overrides

- `dev`, `build`, and `template add` support `--config`; the default is `./warhorn.config.ts`.
- `dev`, `build`, and `template add` support `--dir` to override the template directory.
- `i18n:extract` has its own `--dir` and `--locales` options and does not load `warhorn.config.ts`.

See the [CLI guide](cli.md) for complete command usage.
