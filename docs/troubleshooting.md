# Troubleshooting

## Studio does not load or cannot reach the API

- Start the server from the repository root with `pnpm dev`.
- Confirm the server is listening on the port shown by the CLI (default `4321`).
- If you changed the port, open that port's URL; the Studio's development Vite proxy defaults to API port `4321`.
- If Studio was built before a UI change, rerun `pnpm -r build`.
- For API-only mode, `studio: { enabled: false }` intentionally disables Studio static serving while leaving API routes enabled.

## A template is missing

- Confirm the file is under the configured `emailsDir` and ends in `.tsx`.
- Run the CLI from `packages/server`, or pass the correct `--dir`/`--config`.
- Names starting with `.` or `_` are ignored by discovery.
- Ensure the component is the file's default export. `template add` does not overwrite existing files.

## The template fails to render

- Read the Studio error and server output; compilation or component errors are returned as render errors.
- Confirm the file has a default-exported React component.
- Check imports and ensure project dependencies are installed.
- Confirm that preview props and runtime props match what the component expects. Static TypeScript types do not validate JSON sent through the API.
- Render the template using the same locale and props as the failing request.

## Preview props are invalid

The Studio props editor expects valid JSON. Check commas, quotes, and braces; JSON does not accept comments or trailing commas. Reset to defaults to restore the template's `PreviewProps` and locale-specific preview values.

## The locale selector is empty or a translation is missing

- Configure locale codes under `i18n.locales`, or create locale subdirectories under `i18n.localesDir`.
- Confirm resource files use `<namespace>.json` under each locale directory. The default namespace is `emails`.
- Check that the component uses the same namespace and translation key as the JSON file.
- Run `i18n:extract` for simple literal keys, then fill in the generated empty values. It cannot discover computed keys or translate strings automatically.
- The selector reflects available locale configuration/resources; adding a directory while the process is running may require refreshing the Studio.

## Mailpit or SMTP is unavailable

- For local development, start Mailpit with `docker compose up mailpit`.
- Confirm the SMTP host and port match your environment; the default is `localhost:1025`.
- For a hosted SMTP service, configure `host`, `port`, `secure`, and optional `auth` in `warhorn.config.ts`. Supply credentials through environment variables, not source control.
- Check the provider status from `GET /api/providers`. A false connection status indicates verification failed; it does not guarantee that a recipient will accept a message.
- Remember: `/compile` does not send; `/send` and Studio's **Send test** do.

## The CLI cannot find config or files

The CLI resolves `.env`, `warhorn.config.ts`, and relative directories from the current working directory. Run it from `packages/server` for the starter project, or provide an explicit `--config`/`--dir` where supported.

## Static output differs from Studio

The static CLI build uses each template's `PreviewProps` for each available locale. It does not accept per-recipient runtime props. If output depends on runtime values, pass those values to `/compile` or another render integration, or adjust the static template defaults.

