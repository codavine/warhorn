# Warhorn documentation

Warhorn is a platform for developing email templates as source code and using them through an interactive Studio, an HTTP API, or a static build. Choose the guide that matches your task:

## Learn the platform

- [Platform overview](platform-overview.md) — components, workflows, source-of-truth, and current boundaries.
- [Getting started](getting-started.md) — run locally, open Studio, add a template, and run tests.
- [Configuration](configuration.md) — template paths, locales, SMTP, Studio, and environment variables.

## Build email templates

- [Template authoring](template-authoring.md) — template exports, preview data, subjects, descriptions, React Email, and Tailwind.
- [Localization](localization.md) — locale resources, translated subjects, locale-specific preview props, and key extraction.
- [Best practices](best-practices.md) — design, testing, security, and delivery recommendations.

## Integrate and operate

- [CLI guide](cli.md) — development server, template creation, static builds, and localization extraction.
- [HTTP API](api.md) — list, render, compile, send, inspect providers, and view the in-memory send log.
- [Deployment](deployment.md) — static output, hosted previews, configuration, and security constraints.
- [Troubleshooting](troubleshooting.md) — common local development and delivery issues.

## Current platform boundaries

- Warhorn is source-forkable software, not currently a published npm application.
- Template and locale files are loaded from disk; there is no database.
- SMTP is the only implemented delivery transport.
- The server has no built-in authentication or authorization. Do not expose it directly to the public internet.
- The Studio is a preview and test-send tool, not an in-browser source editor.

