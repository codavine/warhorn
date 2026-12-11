# Localization

Warhorn uses `i18next` resources stored as JSON under the configured `i18n.localesDir` (default `packages/server/locales/`). A common layout is:

```text
locales/
├── en/
│   └── emails.json
└── fr/
    └── emails.json
```

The filename is the namespace. With the default namespace `emails`, templates can use `useTranslation("emails")`.

## Configure locales

```ts
export default defineConfig({
  i18n: {
    localesDir: "./locales",
    locales: ["en", "fr"],
    defaultLocale: "en",
    defaultNamespace: "emails"
  }
});
```

Available locales are combined from the configured locale list and locale subdirectories on disk. Keep both in sync so the Studio selector and build output reflect the locales you intend to support. The default locale is used when a request omits `locale`.

## Add and use messages

`packages/server/locales/en/emails.json`:

```json
{
  "welcome.subject": "Welcome, {{name}}",
  "welcome.greeting": "Hello, {{name}}"
}
```

`packages/server/locales/fr/emails.json`:

```json
{
  "welcome.subject": "Bienvenue, {{name}}",
  "welcome.greeting": "Bonjour, {{name}}"
}
```

In the email component:

```tsx
import { Html, Text } from "@react-email/components";
import { useTranslation } from "react-i18next";

export default function WelcomeEmail({ name }: { name: string }) {
  const { t } = useTranslation("emails");
  return (
    <Html>
      <Text>{t("welcome.greeting", { name })}</Text>
    </Html>
  );
}
```

The `Subject` function also receives `t` and `locale`, so subject lines can be localized as well. Translation resources are loaded from disk when templates are rendered.

## Locale-specific preview data

Use `PreviewPropsByLocale` when preview values should differ by locale:

```tsx
export const PreviewProps = { name: "Ada", actionUrl: "https://example.com" };
export const PreviewPropsByLocale = {
  en: { name: "Ada" },
  fr: { name: "Adèle" }
};
```

The locale-specific values override `PreviewProps`; request props override both. A caller can explicitly set `locale` in render, compile, or send requests.

## Extract keys

From `packages/server/`, run:

```bash
node ../cli/dist/index.js i18n:extract
```

The command scans non-ignored `.tsx` files for simple literal calls such as `t("welcome.greeting")` or `trans('welcome.greeting')`. It adds missing keys with empty string values to `emails.json` for each discovered locale, or creates an English locale directory when no locale directories exist.

This is a convenience scanner, not a TypeScript parser: it does not resolve computed keys, template expressions, aliases, or arbitrary namespaces. Review the extracted files and provide real translations; empty strings are not translations. The extractor writes the `emails` namespace filename, so projects using a different `defaultNamespace` should create and maintain that namespace's JSON resources separately.

## Localization checklist

- Keep key names consistent across every locale.
- Include all interpolation variables in translations.
- Translate subjects, preheaders, calls to action, and text alternatives, not only body copy.
- Preview each locale in Studio and compile it through the API or CLI.
- Avoid machine-generated or empty strings in customer-facing output.

