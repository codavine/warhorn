# Getting started

This guide starts Warhorn locally and walks through creating and previewing a template.

## Prerequisites

- Node.js `>=20.19`
- pnpm `12.23.0` (pinned by the workspace)
- Docker Compose, optional, for the included Mailpit test inbox

## Install and start

Fork the repository, clone your fork, and run these commands from its root:

```bash
git clone <your-fork-url> warhorn
cd warhorn
pnpm install
pnpm dev
```

`pnpm dev` builds all workspace packages before starting the server. Open the Studio at <http://localhost:4321>. The API reference is at <http://localhost:4321/api/docs>.

To run Mailpit locally, open another terminal at the repository root:

```bash
docker compose up mailpit
```

Mailpit's inbox is at <http://localhost:8025>. The default SMTP config points to `localhost:1025`, the Mailpit SMTP port. You can preview and compile templates without Mailpit; it is needed only to verify actual test delivery through the default transport.

## Add your first template

The server project is the default working directory for template commands because it contains `warhorn.config.ts`, `emails/`, and `locales/`.

```bash
cd packages/server
node ../cli/dist/index.js template add account/welcome-back
```

This creates `packages/server/emails/account/welcome-back.tsx` without overwriting an existing file. Open the file in your editor and adapt its content. The server watches the template directory, so Studio refreshes when files are added or changed.

Choose the template from the Studio's searchable template picker. The Studio can edit preview props and show the rendered preview, HTML, and plain text. It does not edit the `.tsx` file itself.

Use **Studio appearance** in the top bar to choose light, dark, or system appearance. The choice is saved in your browser; system is the default and follows your device's color scheme. The email preview retains its own styling.

For the supported template exports and email-design guidance, see [template authoring](template-authoring.md).

## Check your changes

```bash
# Build and type-check the workspace
pnpm -r build

# Run server tests
pnpm --filter ./packages/server test

# Run CLI tests
pnpm --filter ./packages/cli test
```

Run package commands from the repository root. The CLI's runtime commands use the current working directory to find the config, `.env`, template directory, and locale directory; run those commands from `packages/server` unless you deliberately provide another config and directory.

## Next steps

- Configure preview values and a useful description in [template authoring](template-authoring.md).
- Configure paths, locales, and SMTP in [configuration](configuration.md).
- Add translations using [localization](localization.md).
- Use [CLI workflows](cli.md) or integrate the [HTTP API](api.md).
- Review [best practices](best-practices.md) before sending to real recipients or hosting the server.
