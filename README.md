<img src="packages/studio/public/warhorn-mark.svg" alt="Warhorn logo" width="72" height="72" />

# Warhorn

Warhorn is a source-forkable React Email preview and HTML email compiler. Build and localize email templates in TypeScript, preview them in Studio, and compile HTML and plain text through an email template API or CLI. Send test emails through SMTP, or use your own delivery service.

Templates are `.tsx` files and translations are JSON files; no database is required.

> **Project status:** Warhorn is developed from a source fork and is not currently a published npm application. The live server has no built-in authentication and must not be exposed directly to the public internet. See the [security and deployment guidance](docs/deployment.md).

![Invoice template preview in Warhorn Studio, switching between desktop and mobile widths](docs/assets/invoice-studio.gif)

## Features

- **React Email preview:** inspect desktop and mobile layouts, HTML source, and plain-text output in Studio.
- **Email template API:** render or compile templates with props and locale without sending email.
- **Static email builds:** generate HTML and plain-text files for your delivery workflow.
- **Localization and test delivery:** preview translated templates and send test messages through SMTP.

## Get started

Fork and clone the repository. Requirements: Node.js `>=20.19`, pnpm `12.23.0`, and optionally Docker Compose for Mailpit.

```bash
pnpm install
pnpm dev
```

The Studio and API start at <http://localhost:4321>. To inspect test messages locally, run `docker compose up mailpit` in another terminal and open <http://localhost:8025>.

The server project and example templates are under `packages/server/`. The Studio previews templates but does not edit their source files.

## Choose a workflow

- **Author and test interactively:** use the Studio and send test messages to a local inbox such as Mailpit.
- **Compile on demand:** call the API compile endpoint from your own delivery service; compilation does not send email.
- **Build static email files:** use the CLI to generate HTML and plain-text outputs for each locale, then package them with your delivery system.

## Documentation

Start at the [documentation index](docs/index.md). It links to the platform overview, getting started guide, template authoring, localization, CLI, API, deployment, best practices, and troubleshooting.

The interactive API reference is available at <http://localhost:4321/api/docs> while the server is running.
