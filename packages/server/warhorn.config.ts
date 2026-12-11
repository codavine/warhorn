import { defineConfig } from "@warhorn/core";

export default defineConfig({
  emailsDir: "./emails",
  defaultFrom: "Warhorn <warhorn@localhost>",
  studio: {
    enabled: true
  },
  i18n: {
    localesDir: "./locales",
    locales: ["en"],
    defaultLocale: "en",
    defaultNamespace: "emails"
  }
});
