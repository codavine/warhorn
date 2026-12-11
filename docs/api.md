# HTTP API

The HTTP API supports template discovery, rendering, compilation without delivery, and email delivery. Start the server with `pnpm dev`, then use the interactive reference at <http://localhost:4321/api/docs> or fetch the OpenAPI document from <http://localhost:4321/api/openapi.json>.

All API routes are available when `studio.enabled` is `false`.

## List templates

```http
GET /api/templates
```

Returns an array with each template's `name`, `file`, optional `description`, `subject`, `defaultProps`, and `availableLocales`. The request renders each template to resolve its metadata, so a template that fails to compile can cause this endpoint to return an error.

## Render a template

```http
POST /api/templates/:name/render
Content-Type: application/json
```

Request body:

```json
{
  "locale": "en",
  "props": {
    "customerName": "Ada Lovelace"
  }
}
```

Both fields are optional. The response includes rendered `html` and `text`, `defaultProps`, optional `description`, `subject`, the selected `locale`, and `availableLocales`. This endpoint is used for preview and returns a created response.

## Compile without sending

```http
POST /api/templates/:name/compile
Content-Type: application/json
```

It accepts the same body as `/render` and returns the same rendered result with HTTP 200. It **does not send email** and does not require SMTP credentials for the compile request. Use it when another service owns delivery:

```bash
curl -X POST http://localhost:4321/api/templates/invoice/compile \
  -H 'Content-Type: application/json' \
  -d '{"locale":"en","props":{"customerName":"Ada Lovelace"}}'
```

## Send an email

```http
POST /api/templates/:name/send
Content-Type: application/json
```

Example:

```bash
curl -X POST http://localhost:4321/api/templates/invoice/send \
  -H 'Content-Type: application/json' \
  -d '{"to":"you@example.com","locale":"en","props":{"customerName":"Ada Lovelace"}}'
```

Required field: `to` (a non-empty string or non-empty array of strings; format validation is delegated to the mail transport). Optional fields:

- `from` — overrides configured `defaultFrom`.
- `subject` — overrides the template subject.
- `props` — overrides preview defaults.
- `locale` — selects a locale.
- `provider` — selects a configured transport; otherwise `defaultTransport` is used.

The response contains `status`, `provider`, `locale`, `messageId`, and `durationMs`. Send requests dispatch real email through the configured provider; test with Mailpit or another controlled inbox before using real recipients.

## Providers and send log

- `GET /api/providers` returns configured provider connection status, default transport, and available/default locales.
- `GET /api/send-log` returns recent send results held in memory. Up to 100 records are kept; they are not persisted across restarts.

## Errors and limits

- Missing or empty `to` on `/send` returns a bad-request error.
- An unknown provider returns not found.
- Missing templates and template compile/render failures are reported as unprocessable errors by render, compile, and send operations.
- Template paths must resolve under the configured templates directory.
- There is no built-in authentication or authorization. The API can send messages and must not be exposed publicly without an access-control layer. See [deployment](deployment.md).

