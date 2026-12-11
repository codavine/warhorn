#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { Command } from "commander";
import { config as loadDotEnv } from "dotenv";
import esbuild from "esbuild";
import { createRequire } from "node:module";
import type { WarhornConfig } from "@warhorn/core";
import {
  createWarhornApp,
  I18nResourceService,
  resolveWarhornConfig,
  TemplateRendererService,
  TemplatesDiscoveryService
} from "@warhorn/server";
import { createTemplateFile } from "./template.js";

const program = new Command();
program.name("warhorn").description("Local React Email Studio");

async function loadConfig(configPath: string, cwd: string): Promise<WarhornConfig> {
  const absolute = path.resolve(cwd, configPath);
  if (!fs.existsSync(absolute)) return {};
  const temp = path.join(os.tmpdir(), `warhorn-config-${process.pid}-${Date.now()}.cjs`);
  await esbuild.build({
    entryPoints: [absolute],
    outfile: temp,
    bundle: true,
    platform: "node",
    format: "cjs",
    packages: "bundle"
  });
  const required = createRequire(import.meta.url);
  delete required.cache?.[temp];
  const loaded = required(temp) as { default?: WarhornConfig };
  fs.unlinkSync(temp);
  return loaded.default ?? (loaded as unknown as WarhornConfig);
}

async function mergeConfig(
  cwd: string,
  configPath: string,
  flags: { dir?: string; port?: number }
): Promise<ReturnType<typeof resolveWarhornConfig>> {
  loadDotEnv({ path: path.join(cwd, ".env") });
  const config = await loadConfig(configPath, cwd);
  if (flags.dir) config.emailsDir = flags.dir;
  if (process.env.WARHORN_DEFAULT_FROM) config.defaultFrom = process.env.WARHORN_DEFAULT_FROM;
  return resolveWarhornConfig(config, cwd);
}

program.command("dev")
  .option("--dir <dir>", "Emails directory")
  .option("--port <port>", "Server port", "4321")
  .option("--config <path>", "Configuration file", "./warhorn.config.ts")
  .action(async (options: { dir?: string; port: string; config: string }) => {
    const cwd = process.cwd();
    const resolved = await mergeConfig(cwd, options.config, {
      dir: options.dir,
      port: Number(options.port)
    });
    const app = await createWarhornApp(resolved);
    await app.listen(Number(options.port), "0.0.0.0");
    console.log(`Warhorn Studio: http://localhost:${options.port}`);
  });

program.command("template")
  .description("Manage email templates")
  .command("add <name>")
  .description("Create a Tailwind-ready email template")
  .option("--dir <dir>", "Emails directory")
  .option("--config <path>", "Configuration file", "./warhorn.config.ts")
  .action(async (name: string, options: { dir?: string; config: string }) => {
    const cwd = process.cwd();
    const config = await mergeConfig(cwd, options.config, { dir: options.dir });
    const file = createTemplateFile(config.emailsDir, name);
    const relativeFile = path.relative(cwd, file);
    console.log(`Created template: ${relativeFile.startsWith("..") ? file : relativeFile}`);
  });

program.command("build")
  .option("--dir <dir>", "Emails directory")
  .option("--out <dir>", "Output directory", "./dist-emails")
  .option("--config <path>", "Configuration file", "./warhorn.config.ts")
  .action(async (options: { dir?: string; out: string; config: string }) => {
    const cwd = process.cwd();
    const resolved = await mergeConfig(cwd, options.config, { dir: options.dir });
    const app = await createWarhornApp(resolved);
    await app.init();
    const discovery = app.get(TemplatesDiscoveryService);
    const renderer = app.get(TemplateRendererService);
    const i18n = app.get(I18nResourceService);
    const out = path.resolve(cwd, options.out);
    fs.mkdirSync(out, { recursive: true });
    const locales = i18n.getAvailableLocales();
    const localesToBuild = locales.length ? locales : [resolved.i18n.defaultLocale];
    const manifest: Array<{ name: string; locale: string; html: string; text: string }> = [];

    for (const template of discovery.discover()) {
      for (const locale of localesToBuild) {
        const rendered = await renderer.render(template.file, {}, locale);
        const localeDir = path.join(out, locale);
        fs.mkdirSync(localeDir, { recursive: true });
        fs.writeFileSync(path.join(localeDir, `${template.name}.html`), rendered.html);
        fs.writeFileSync(path.join(localeDir, `${template.name}.txt`), rendered.text);
        manifest.push({
          name: template.name,
          locale,
          html: path.posix.join(locale, `${template.name}.html`),
          text: path.posix.join(locale, `${template.name}.txt`)
        });
      }
    }
    fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
    await app.close();
    console.log(`Built ${manifest.length} template outputs to ${out}`);
  });

program.command("i18n:extract")
  .option("--dir <dir>", "Emails directory")
  .option("--locales <dir>", "Locales directory")
  .action((options: { dir?: string; locales?: string }) => {
    const cwd = process.cwd();
    const emailsDir = path.resolve(cwd, options.dir ?? "./emails");
    const localesDir = path.resolve(cwd, options.locales ?? "./locales");
    const keys = new Set<string>();

    const walk = (directory: string): void => {
      if (!fs.existsSync(directory)) return;
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) walk(file);
        if (entry.isFile() && entry.name.endsWith(".tsx")) {
          const source = fs.readFileSync(file, "utf8");
          for (const match of source.matchAll(/\bt(?:rans)?\(\s*[`"']([^`"']+)[`"']/g)) {
            keys.add(match[1]);
          }
        }
      }
    };
    walk(emailsDir);

    let locales = fs.existsSync(localesDir)
      ? fs.readdirSync(localesDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
      : ["en"];
    if (!locales.length) locales = ["en"];
    for (const locale of locales) {
      const namespaceDir = path.join(localesDir, locale);
      fs.mkdirSync(namespaceDir, { recursive: true });
      const file = path.join(namespaceDir, "emails.json");
      const existing = fs.existsSync(file)
        ? JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>
        : {};
      for (const key of keys) {
        if (!(key in existing)) existing[key] = "";
      }
      fs.writeFileSync(file, JSON.stringify(existing, null, 2) + "\n");
    }
    console.log(`Extracted ${keys.size} translation keys.`);
  });

program.parseAsync().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
