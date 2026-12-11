# Best practices

These recommendations apply whether you use Studio, compile through the API, or package static builds.

## Keep source and configuration reviewable

- Treat template and locale files as application source; review changes and deploy them with the same controls as code.
- Keep the template component's props contract typed. Validate request data at the integration boundary; TypeScript types do not validate API JSON at runtime.
- Keep `Description` useful for developers selecting a template, and make `PreviewProps` representative but non-sensitive.
- Store configuration in `warhorn.config.ts`; read provider secrets from environment variables or your deployment's secret manager.
- Never commit SMTP passwords, API keys, real recipient data, or sensitive customer content.

## Design for email clients

- Use React Email components and simple, resilient structures. Email clients vary in CSS support; verify the generated result rather than assuming browser behavior.
- Prefer inline styles or literal Tailwind classes within `<Tailwind>`. Avoid dynamically generated class names that the renderer cannot discover at build time.
- Keep layouts readable on narrow screens. Use clear text, adequate contrast, descriptive link text, and useful text output.
- Provide meaningful image alternatives and avoid making critical instructions available only in an image.
- Make links and content configurable through props rather than hard-coding environment-specific values.

## Make output predictable

- Keep rendering components pure and deterministic. Do not perform network requests or side effects during render.
- Provide defaults for optional values, and test the edge cases your callers can send.
- Avoid raw HTML injection. Treat all runtime props as untrusted; use React's text escaping and validate URLs before rendering them as links.
- Use `Subject` functions for subjects that depend on props or locale, and provide locale-specific preview values where they improve review.
- Keep translation keys and interpolation variables consistent across locales.

## Test before delivery

1. Preview every supported locale in Studio.
2. Inspect both HTML and plain-text output.
3. Compile with the real input props through the CLI or `/compile`.
4. Send test messages to Mailpit or another controlled inbox.
5. Test actual target clients before a broad production send.

Compilation is not delivery. Conversely, `/send` dispatches email; treat it as a side-effecting operation.

## Protect hosted instances

- Do not expose the current service directly to the public internet. There is no built-in authentication, and `/send` can dispatch mail.
- If you run a private preview service, put access control in a trusted gateway or proxy and protect the Studio, REST API, and WebSocket connection together.
- Restrict network reachability, configure a dedicated SMTP account with appropriate sending limits, and use deployment-managed secrets.
- Disable Studio with `studio: { enabled: false }` when only the API is needed, but remember this does not add authentication or disable email-sending routes.
- Treat template source as trusted code. Rendering TSX is not an isolation boundary.
- Use static builds when you only need generated files and do not need a reachable Warhorn server.

See [deployment](deployment.md) for the current readiness boundaries.
