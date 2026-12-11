# Project Plan: Warhorn — Local React Email Studio (NestJS + BYOEP + i18next)

## Context & Architectural Guardrails
Build **Warhorn**, an open-source, zero-database, local-first developer studio for authoring, localizing, previewing, and test-sending React Email (`.tsx`) templates backed by NestJS and a Bring-Your-Own-Email-Provider (BYOEP) transport layer.

### Technical Baseline & Constraints
- **Runtime:** Node.js `>= 20.19` (ESM/CJS interop ready), TypeScript `strict: true`.
- **Backend:** NestJS `v12` (with `@nestjs/platform-express`, `@nestjs/websockets`, `@nestjs/serve-static`, `class-validator`, `class-transformer`).
- **Templating:** `react-email` `v6+` (`render`, `toPlainText`) + `esbuild` for on-the-fly `.tsx` bundling in memory.
- **Localization:** `i18next` + `react-i18next` using isolated per-render `i18next.createInstance()` contexts and JSON resource files on disk (compatible with `i18next-parser` and external translation tools like Crowdin, Lokalise, Phrase, or locize).
- **No Database:** Developers fork the repository and add templates under `packages/server/emails/*.tsx`, translation resources under `packages/server/locales/{{lng}}/{{ns}}.json`, and configuration in `packages/server/warhorn.config.ts`. Fixtures use `PreviewProps`; send logs stay in-memory.
- **Package Manager:** `pnpm` workspaces.

---

## Monorepo Structure
Create the following workspace layout:

```text
warhorn/
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
├── docker-compose.yml              # Mailpit local SMTP catch-all (ports 1025 & 8025)
├── packages/
│   ├── core/                       # @warhorn/core: types, MailTransportStrategy, defineConfig()
│   ├── server/                     # @warhorn/server: NestJS app, templates, locales, config, renderer, watcher, transports
│   ├── studio/                     # @warhorn/studio: Vite + React + Tailwind preview UI
│   └── cli/                        # warhorn: CLI binary (`init`, `dev`, `build`, `i18n:extract`)
```

---

## Implementation Phases (Execute Sequentially)

### Phase 1: Workspace & `@warhorn/core`
1. Initialize `pnpm-workspace.yaml` and `tsconfig.base.json` (`target: "ES2022"`, `moduleResolution: "NodeNext"`, `jsx: "react-jsx"`, `strict: true`).
2. Create `packages/core` (`@warhorn/core`) with:
   - `SendMailPayload`: `{ from: string; to: string | string[]; subject: string; html: string; text: string }`.
   - `MailTransportStrategy` interface: `readonly name: string`, `send(payload: SendMailPayload): Promise<{ messageId: string }>`, `verifyConnection?(): Promise<boolean>`.
   - `TransportConfig` union type (`SmtpTransportConfig`, extensible for HTTP adapters).
   - `I18nConfig` interface: `{ localesDir?: string; locales?: string[]; defaultLocale?: string; defaultNamespace?: string }`.
   - `WarhornConfig` interface (including `emailsDir`, `defaultFrom`, `defaultTransport`, `transports`, `i18n?: I18nConfig`) & `defineConfig(config: WarhornConfig)` identity helper.
   - `TemplateMetadata` & `RenderResult` (`{ html, text, defaultProps, subject, locale, availableLocales }`) DTO contracts shared between `@warhorn/server` and `@warhorn/studio`.
3. Create root `docker-compose.yml` running `axllent/mailpit` (SMTP `:1025`, Web UI `:8025`).

### Phase 2: `@warhorn/server` — Template Discovery, `i18next` Loader & `esbuild` Renderer
1. Scaffold NestJS `v12` inside `packages/server` (`@warhorn/server`) with an `AppModule.register(options: ResolvedWarhornConfig)` factory so the CLI can boot NestJS programmatically.
2. Implement `TemplatesDiscoveryService`:
   - Recursively scan `emailsDir` for `.tsx` files.
   - Ignore files or directories starting with `_` or `.` (e.g., `_components/`, `_layouts/`).
   - Enforce strict path resolution (`path.resolve`) inside `emailsDir` to prevent `../` path traversal.
3. Implement `I18nResourceService`:
   - Scan `i18n.localesDir` (default `./locales`) following the `{{lng}}/{{ns}}.json` convention (default namespace `'emails'`).
   - Expose `getResources()`, `getAvailableLocales()`, and `createScopedInstance(locale: string)` which builds an isolated `i18next.createInstance()` initialized with loaded JSON resources and `lng: locale` (preventing concurrent render collisions).
4. Implement `TemplateRendererService`:
   - Bundle target `.tsx` file via `esbuild.build({ bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', external: ['react', 'react-dom', 'react-email', 'i18next', 'react-i18next'] })`.
   - Resolve `react`, `react-dom`, `react-email`, `i18next`, and `react-i18next` from the target project's `node_modules` first (using `createRequire`) before falling back to Warhorn's dependencies so `useTranslation()` hooks inside user templates read the same React context.
   - Evaluate bundled CJS code via `vm.runInNewContext` (avoiding `require.cache` leaks).
   - Extract `default` component, optional `PreviewProps`, optional `PreviewPropsByLocale`, and optional `Subject` (string or `(ctx: { ...props, t, locale }) => string`).
   - Shallow-merge `{ ...PreviewProps, ...(PreviewPropsByLocale?.[locale] ?? {}), ...runtimeProps }`.
   - Wrap the evaluated React element in `<I18nextProvider i18n={scopedI18n}>` before calling `react-email`'s `render()`, then generate plain text via `toPlainText(html)`.
   - Catch `esbuild` and runtime render errors cleanly and throw structured `UnprocessableEntityException` payloads containing `{ message, file, line, column }` without crashing NestJS.

### Phase 3: `@warhorn/server` — BYOEP Transports & REST/WS APIs
1. Implement `SmtpTransportAdapter` in `src/transport/adapters/smtp.adapter.ts` using `nodemailer`.
2. Implement `TransportRegistryService`:
   - Instantiate named transports from `WarhornConfig.transports` (defaulting to a local `mailpit` SMTP transport on `localhost:1025` if none configured).
   - Expose `get(name?: string): MailTransportStrategy` and `listProviders()` with connection status.
3. Implement `MailDispatchService` & `PreviewController`:
   - `GET /api/templates` — returns discovered template list, metadata, and available locales.
   - `POST /api/templates/:name/render` — accepts `{ props?: Record<string, any>; locale?: string }`, returns `{ html, text, defaultProps, subject, locale }`.
   - `POST /api/templates/:name/send` — validates DTO (`to`, optional `from`, `subject`, `props`, `locale`, `provider`), renders localized template, dispatches via `TransportRegistryService`, records an in-memory send log entry, and returns `{ status: 'sent', provider, locale, messageId, durationMs }`.
   - `GET /api/providers` — returns configured transport names, default transport, and `i18n` config (`locales`, `defaultLocale`).
4. Implement `TemplatesWatcherService` (`chokidar`) + `PreviewGateway` (`@WebSocketGateway()`):
   - Watch both `emailsDir` (including `_components` partials) and `i18n.localesDir` (so external translation tool updates trigger instant UI reloads).
   - Emit `template:added`, `template:updated`, `template:removed`, and `locales:updated` events to connected studio clients.
5. Configure `ServeStaticModule` to serve `packages/studio/dist` when present.

### Phase 4: `@warhorn/studio` — Preview Web UI
1. Scaffold Vite + React + TypeScript + Tailwind CSS inside `packages/studio`.
2. Build a clean three-pane layout:
   - **Left Sidebar:** Tree/list of discovered templates from `GET /api/templates` + connection status badge.
   - **Top Toolbar:** **Locale Switcher dropdown** (when locales are configured), **Desktop (`100%`) / Mobile (`375px`)** viewport toggles, **LTR / RTL direction override**, and tabs for **Preview**, **HTML Source**, and **Plain Text**.
   - **Center Stage:** Sandboxed `<iframe srcDoc={html} sandbox="allow-same-origin" />` + structured error overlay when compilation or rendering fails.
   - **Right Panel:** JSON Props editor (pre-filled with `defaultProps`, debounced 250ms re-render on valid JSON) and **"Send Test Email"** modal (`to`, `from`, localized auto-filled `subject`, `locale`, `provider` dropdown, result toast with `messageId`).
3. Subscribe to WebSocket events (`template:updated`, `template:added`, `template:removed`, `locales:updated`) to auto-refresh the active template preview when either `.tsx` files or translation JSON files change.
4. Configure Vite build output to copy/emit into `packages/server/dist/public` so NestJS serves everything on a single port.

### Phase 5: `warhorn` CLI & Forkable Server Project
1. Create `packages/cli` with `bin: { "warhorn": "./dist/index.js" }` using `commander`.
2. Implement commands:
   - Root `pnpm dev`: Builds the workspace and runs the CLI against `packages/server`, where developers add templates, locales, and configuration in their fork.
   - `warhorn dev [--dir ./emails] [--port 4321] [--config ./warhorn.config.ts]`: Loads `warhorn.config.ts` (via `esbuild` + `vm`), merges CLI flags and `.env`, boots `@warhorn/server`, and logs the Studio URL.
   - `warhorn template add <name>`: Creates a Tailwind-ready `.tsx` template in the configured emails directory without overwriting existing files.
   - `warhorn build [--dir ./emails] [--out ./dist-emails]`: Renders all non-ignored `.tsx` templates across every configured locale (or default locale if unconfigured), outputting `<out>/<locale>/<name>.html`, `<out>/<locale>/<name>.txt`, and `manifest.json`.
   - `warhorn i18n:extract [--dir ./emails] [--locales ./locales]`: Scans `.tsx` templates for `t('...')` keys using `i18next-parser` (or Babel AST extraction) and updates source and target locale JSON files with missing keys ready for external translation tools.
3. Add unit/integration tests for `TemplateRendererService` (valid render, `i18next` translation lookup, locale switching, prop merging, syntax error handling, path traversal rejection) and `SmtpTransportAdapter`.

---

## Execution Rules for Copilot
- Generate one package at a time starting with **Phase 1 (`@warhorn/core`)** and verify `pnpm -r build` succeeds before moving to the next phase.
- Use explicit TypeScript interfaces—avoid `any` outside dynamic template `props` dictionaries.
- Keep all transport adapters strictly decoupled from React Email (`MailTransportStrategy` only accepts `SendMailPayload`).
- Ensure `i18next` instances are created per render request so concurrent previews or sends across different locales never share mutable language state.