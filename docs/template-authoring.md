# Template authoring

Templates are trusted TypeScript React components that render email markup. Put `.tsx` files under the configured `emailsDir` (default `packages/server/emails/`). Nested directories are supported. Files and directories whose names begin with `_` or `.` are ignored during discovery.

## A basic template

```tsx
import React from "react";
import { Body, Button, Container, Html, Text } from "@react-email/components";

interface WelcomeProps {
  name: string;
  actionUrl: string;
}

export const PreviewProps: WelcomeProps = {
  name: "Ada",
  actionUrl: "https://example.com/account"
};

export const Description = "A welcome message with a link to the recipient's account.";

export const Subject = (context: { name: string }) => `Welcome, ${context.name}`;

export default function WelcomeEmail({ name, actionUrl }: WelcomeProps) {
  return (
    <Html>
      <Body style={{ backgroundColor: "#f5f6fa", fontFamily: "Arial, sans-serif" }}>
        <Container>
          <Text>Hello, {name}.</Text>
          <Button href={actionUrl}>Open your account</Button>
        </Container>
      </Body>
    </Html>
  );
}
```

Use the React Email components from `@react-email/components` or the supported `react-email` package already used by the project. Export a default component; the optional named exports below provide metadata and Studio defaults.

## Supported named exports

| Export | Purpose |
| --- | --- |
| `PreviewProps` | Default data for the Studio editor and static builds. |
| `PreviewPropsByLocale` | Optional per-locale defaults, shaped as `{ [locale]: props }`. |
| `Description` | Optional static description shown in Studio and returned by template metadata APIs. |
| `Subject` | Optional email subject, either a string or a function that receives merged props, `locale`, and `t`. |

Preview props are shallow-merged in this order:

1. `PreviewProps`
2. `PreviewPropsByLocale[locale]`
3. Props provided to the render or send request

Later values override earlier ones. Runtime props are not validated against the component's TypeScript interface at runtime, so validate data in the caller and handle optional values in the template.

`Subject` functions can use the provided translation function:

```tsx
export const Subject = (context: {
  invoiceNumber: string;
  t: (key: string, values?: Record<string, unknown>) => string;
}) => context.t("invoice.subject", { invoiceNumber: context.invoiceNumber });
```

If `Subject` is omitted, the renderer returns an empty subject. Sending callers may override it with the API's `subject` field.

## Email markup and styles

Email clients do not behave like modern browsers. Prefer simple, well-tested layouts and email-compatible components. The starter invoice demonstrates a Tailwind-based approach:

```tsx
import { Body, Html, Tailwind, Text } from "@react-email/components";

export default function StatusEmail() {
  return (
    <Tailwind>
      <Html>
        <Body className="bg-slate-100 p-8 font-sans">
          <Text className="text-lg font-bold text-indigo-600">Your status changed</Text>
        </Body>
      </Html>
    </Tailwind>
  );
}
```

Use literal Tailwind class names so they can be converted during rendering. Avoid relying on browser-only CSS behavior or dynamically assembled class names unless you have verified the generated output in the target clients. See [`packages/server/emails/invoice.tsx`](../packages/server/emails/invoice.tsx) for a complete example.

## Props and external data

- Keep preview props representative, deterministic, and safe to share with everyone who can access Studio.
- Use the same typed props contract for preview and delivery inputs.
- Treat API-provided props as untrusted data. Prefer React text nodes over raw HTML; do not inject unsanitized strings into markup, URLs, CSS, or attributes.
- Provide sensible fallbacks for optional values and verify URLs before using them in links or images.
- Keep template rendering deterministic; do not depend on network calls, browser globals, or side effects during render.

Templates execute as server-side code in the Warhorn process. Only load templates from a trusted source; the renderer is not a security sandbox for untrusted TSX.

## Preview and verify

The Studio supports a live preview, HTML source, and plain-text output. Use the same runtime props and locale that will be sent in production when you call the render/compile APIs. For delivery checks, send to a local test inbox such as Mailpit before using real recipients.

