# CLI guide

The Warhorn CLI is built from this repository; it is not currently published as a standalone npm package. Build the workspace first (`pnpm -r build`) or use `pnpm dev`, which builds before starting the server.

Run CLI commands from `packages/server` unless you intentionally want to use another project directory. The CLI reads `.env` and resolves the config, template, locale, and output paths relative to the current working directory.

```bash
cd packages/server
node ../cli/dist/index.js --help
```

## `dev`

Start the API and, unless disabled in config, the Studio:

```bash
node ../cli/dist/index.js dev --port 4321
```

Options:

- `--port <port>` — server port; default `4321`.
- `--dir <dir>` — override the configured email templates directory.
- `--config <path>` — config file; default `./warhorn.config.ts`.

The server listens on `0.0.0.0`. Review [deployment security](deployment.md) before running it anywhere accessible to other machines.

## `template add`

Generate a starter template:

```bash
node ../cli/dist/index.js template add billing/payment-reminder
```

Nested names create nested directories. The command accepts names made of path segments with letters, numbers, hyphens, and underscores; hidden and parent paths are rejected. It does not overwrite existing files.

Options:

- `--dir <dir>` — override the configured template directory.
- `--config <path>` — config file; default `./warhorn.config.ts`.

Generated files include a React Email component, Tailwind markup, `Description`, `Subject`, and editable `PreviewProps`. Edit the generated component before using it for real messages.

## `build`

Render every discovered template for each available locale:

```bash
node ../cli/dist/index.js build --out ./dist-emails
```

Options:

- `--dir <dir>` — override the configured template directory.
- `--out <dir>` — output directory; default `./dist-emails`.
- `--config <path>` — config file; default `./warhorn.config.ts`.

The output contains `<out>/<locale>/<template>.html`, `<out>/<locale>/<template>.txt`, and `manifest.json`. The manifest records each template name, locale, and output paths. If no locales are available, the default locale is built. Rendering uses each template's defaults and does not send mail or upload the output.

## `i18n:extract`

Scan template source for simple literal translation calls and add missing keys as empty strings:

```bash
node ../cli/dist/index.js i18n:extract
```

Options:

- `--dir <dir>` — templates directory; default `./emails`.
- `--locales <dir>` — locale resources directory; default `./locales`.

The extractor always writes `emails.json`, does not parse TypeScript, and does not produce translations. See [localization](localization.md) for its supported pattern and limitations.

## Config and environment

The CLI loads `.env` from the current working directory before loading `warhorn.config.ts`. Config paths default to `./warhorn.config.ts`; paths in config are resolved from that same current working directory. `WARHORN_DEFAULT_FROM` overrides `defaultFrom`. Other environment variables are available to the config module through `process.env`.

