import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveWarhornConfig } from "../src/config.js";
import { I18nResourceService } from "../src/i18n/i18n-resource.service.js";
import { TemplateRendererService } from "../src/renderer/template-renderer.service.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("TemplateRendererService", () => {
  it("includes the template description in metadata", async () => {
    const emailsDir = fs.mkdtempSync(path.join(os.tmpdir(), "warhorn-renderer-"));
    temporaryDirectories.push(emailsDir);
    const file = path.join(emailsDir, "example.tsx");
    fs.writeFileSync(
      file,
      `import React from "react";
export const Description = "A short email description.";
export const Subject = "Example subject";
export default function Example() {
  return React.createElement("html", null, React.createElement("body", null, "Hello"));
}
`
    );

    const config = resolveWarhornConfig(
      { emailsDir, i18n: { localesDir: path.join(emailsDir, "locales") } },
      emailsDir
    );
    const renderer = new TemplateRendererService(config, new I18nResourceService(config));

    await expect(renderer.metadata(file)).resolves.toMatchObject({
      name: "example",
      description: "A short email description.",
      subject: "Example subject"
    });
  });
});
