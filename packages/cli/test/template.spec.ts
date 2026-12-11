import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createTemplateFile } from "../src/template.js";

const temporaryDirectories: string[] = [];

function createTemporaryDirectory(): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "warhorn-cli-template-"));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("createTemplateFile", () => {
  it("creates nested Tailwind email templates with preview props", () => {
    const emailsDir = createTemporaryDirectory();
    const file = createTemplateFile(emailsDir, "receipts/annual-report");
    const source = fs.readFileSync(file, "utf8");

    expect(file).toBe(path.join(emailsDir, "receipts", "annual-report.tsx"));
    expect(source).toContain("export const PreviewProps");
    expect(source).toContain('export const Description = "Annual Report email template."');
    expect(source).toContain("<Tailwind>");
    expect(source).toContain("function AnnualReport");
  });

  it("rejects hidden names and parent path traversal", () => {
    const emailsDir = createTemporaryDirectory();

    expect(() => createTemplateFile(emailsDir, "../outside")).toThrow();
    expect(() => createTemplateFile(emailsDir, "_partials/footer")).toThrow();
    expect(fs.existsSync(path.resolve(emailsDir, "../outside.tsx"))).toBe(false);
  });

  it("does not overwrite an existing template", () => {
    const emailsDir = createTemporaryDirectory();
    const existing = path.join(emailsDir, "invoice.tsx");
    fs.writeFileSync(existing, "existing");

    expect(() => createTemplateFile(emailsDir, "invoice")).toThrow();
    expect(fs.readFileSync(existing, "utf8")).toBe("existing");
  });
});
