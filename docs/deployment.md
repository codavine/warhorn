# Deployment

Warhorn currently has two distinct outputs. They have different deployment status.

## Deploy rendered email files

Use the static build when another service or team needs pre-rendered email HTML and plain text:

```bash
cd packages/server
node ../cli/dist/index.js build --out ./dist-emails
```

The output contains:

```text
dist-emails/
├── manifest.json
└── en/
    ├── invoice.html
    ├── invoice.txt
    ├── welcome.html
    └── welcome.txt
```

Upload or package this directory with the system that sends your emails. The build does not deliver messages or publish the files to a hosting provider. It renders configured locales (or the default locale when none are configured) using each template's `PreviewProps`.

For on-demand compilation through the running server, call `POST /api/templates/:name/compile` with optional `props` and `locale`. It returns rendered HTML/text and subject metadata as JSON without dispatching mail. This can be used by an external email delivery service; no SMTP credentials are required for the compile request.

## Run your fork in a hosting environment

The live server loads templates and translations directly from `packages/server/`. Add templates under `packages/server/emails/`, translations under `packages/server/locales/`, and configure them in `packages/server/warhorn.config.ts`. Commit those files to your fork and deploy that revision. The Studio previews templates; it does not provide an in-browser `.tsx` editor.

For a hosting platform that supports Node.js and pnpm, use the repository root as the build context:

**Build command**

```bash
pnpm install --frozen-lockfile && pnpm -r build
```

**Start command** (run from the repository root; the hosting platform should provide `PORT`):

```bash
cd packages/server && node ../cli/dist/index.js dev --port "$PORT"
```

The server serves the Studio bundle created by the workspace build. Configure a real SMTP transport in `packages/server/warhorn.config.ts` and set its credentials as hosting environment variables. Set `WARHORN_DEFAULT_FROM` if you want to override the configured sender. Do not use the default Mailpit transport in a hosted environment; Mailpit is only a local test inbox.

The interactive API reference is available at `/api/docs`, and the OpenAPI JSON document is at `/api/openapi.json`. These routes are independent of Studio serving and remain available when `studio.enabled` is `false`.

The Studio is enabled by default. Set `studio: { enabled: false }` in `packages/server/warhorn.config.ts` to run an API-only service; static Studio serving and the Studio WebSocket watcher are omitted, but template and provider APIs remain enabled.

Templates and locale files are part of the deployed source revision, so editing them means committing and deploying an updated fork. No database or persistent volume is required for templates. The send log is currently in memory and will not persist across restarts or instances.

### Access control and production readiness

**Do not expose the live service directly to the public internet.** The current API has no built-in authentication or authorization, CORS is permissive, and the send endpoint can dispatch mail. A publicly reachable instance could therefore be abused.

A protected internal or preview deployment is reasonable only when the hosting platform or a trusted proxy enforces access control for the Studio, REST API, and WebSocket connection, and network access is restricted. Use a dedicated SMTP account with appropriate sending limits. These external controls do not make Warhorn a supported public production service.

Before offering the live service as a public production application, Warhorn still needs:

- Built-in authentication and authorization, especially for email sending.
- Restrictive CORS and deployment-specific host/proxy configuration.
- A production server command separate from `dev`, with lifecycle and health checks.
- Secret management and operational logging appropriate to the deployment.
- Deployment and integration tests for supported runtime/container platforms.

SMTP is the only transport adapter currently implemented. Although the shared config type also describes HTTP transports, HTTP dispatch is not implemented yet.
