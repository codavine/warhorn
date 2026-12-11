# Platform overview

Warhorn keeps email content in a developer-owned repository and provides tools around that source. It is not a hosted template marketplace or a database-backed campaign manager.

## Main components

| Component | Purpose |
| --- | --- |
| `packages/server/emails/` | React Email `.tsx` templates loaded by the server and CLI. |
| `packages/server/locales/` | JSON translation resources organized by locale and namespace. |
| `packages/server/warhorn.config.ts` | Template, localization, sender, transport, and Studio configuration. |
| `packages/server/` | NestJS API, renderer, SMTP transport, WebSocket file watcher, and optional Studio static hosting. |
| `packages/studio/` | Browser UI for selecting templates, editing preview props, inspecting output, and sending test messages. |
| `packages/cli/` | Commands to run the server, create templates, compile static outputs, and extract simple translation keys. |
| `packages/core/` | Shared configuration and API types. |

## Three ways to use Warhorn

1. **Interactive authoring:** edit `.tsx` and locale files in your editor, preview them in Studio, and send test messages through a configured SMTP server.
2. **Compile on demand:** call `POST /api/templates/:name/compile` from another service. It returns HTML and plain text without sending email or requiring SMTP credentials for that request.
3. **Static generation:** run `warhorn build` to generate HTML and text files by template and locale. Package those outputs with a separate delivery system.

## Data flow

```text
TSX templates + locale JSON + warhorn.config.ts
                    |
          discovery and rendering
            /        |        \
        Studio     HTTP API   CLI build
         preview   compile    HTML + text
         test send  send      manifest
```

The source files remain the system of record. The Studio and API read them from the configured directories. When enabled, the server watches template and locale changes and emits events so the Studio can refresh.

## Runtime behavior

- The default template directory is `./emails`; the default locale directory is `./locales`. These paths are resolved relative to the CLI's current working directory.
- A template is a `.tsx` file with a default-exported React component. Nested files are discovered. Entries whose names start with `_` or `.` are ignored.
- The server renders templates at request time. Static builds render with each template's `PreviewProps` for each available locale.
- If no transport is configured, Warhorn uses a local Mailpit-compatible SMTP transport at `localhost:1025`.
- The send log keeps at most 100 records in process memory; it is cleared when the process restarts.
- `studio.enabled: false` disables static Studio hosting and the WebSocket watcher. API routes remain available.

## What Warhorn is not yet

- It has no user accounts, authentication, role management, or authorization.
- SMTP is the only registered transport adapter. The shared type also describes HTTP transport configuration, but HTTP delivery is not implemented.
- It does not provide an in-browser `.tsx` editor or persist template changes to a database.
- The hosted server command currently uses the `dev` CLI command; it is not a hardened production runtime.

See [deployment](deployment.md) for the risks and controls required for any hosted preview.
