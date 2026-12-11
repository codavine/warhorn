import { Inject, Injectable, UnprocessableEntityException } from "@nestjs/common";
import type { ReactElement } from "react";
import esbuild from "esbuild";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import type { ResolvedWarhornConfig, RenderResult, TemplateMetadata } from "@warhorn/core";
import { I18nResourceService } from "../i18n/i18n-resource.service.js";

interface TemplateModule {
  default: React.ComponentType<Record<string, unknown>>;
  PreviewProps?: Record<string, unknown>;
  PreviewPropsByLocale?: Record<string, Record<string, unknown>>;
  Description?: string;
  Subject?: string | ((context: Record<string, unknown> & { locale: string }) => string);
}

interface TemplateRuntime {
  React: typeof import("react");
  I18nextProvider: typeof import("react-i18next").I18nextProvider;
  render: typeof import("react-email").render;
  toPlainText: typeof import("react-email").toPlainText;
}

@Injectable()
export class TemplateRendererService {
  constructor(
    @Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig,
    private readonly i18n: I18nResourceService
  ) {}

  async metadata(file: string): Promise<TemplateMetadata> {
    const locale = this.i18nLocale();
    const result = await this.render(file, {}, locale);
    const name = path.relative(this.config.emailsDir, file).replaceAll(path.sep, "/").slice(0, -4);
    return {
      name,
      file,
      description: result.description,
      subject: result.subject,
      defaultProps: result.defaultProps,
      availableLocales: result.availableLocales
    };
  }

  async render(
    file: string,
    runtimeProps: Record<string, unknown> = {},
    requestedLocale?: string
  ): Promise<RenderResult> {
    const availableLocales = this.i18n.getAvailableLocales();
    const locale = requestedLocale ?? this.config.i18n.defaultLocale;
    try {
      const module = await this.evaluate(file);
      const Component = module.default;
      if (!Component) throw new Error("Template must have a default exported React component");

      const localeProps = module.PreviewPropsByLocale?.[locale] ?? {};
      const defaultProps = {
        ...(module.PreviewProps ?? {}),
        ...localeProps
      };
      const props = { ...defaultProps, ...runtimeProps };
      const scopedI18n = await this.i18n.createScopedInstance(locale);
      const runtime = this.resolveRuntime(file);
      const subjectContext = {
        ...props,
        locale,
        t: scopedI18n.t.bind(scopedI18n)
      };
      const subject =
        typeof module.Subject === "function"
          ? module.Subject(subjectContext)
          : typeof module.Subject === "string"
            ? module.Subject
            : "";

      const element = runtime.React.createElement(Component, props) as ReactElement;
      const localizedElement = runtime.React.createElement(runtime.I18nextProvider, {
        i18n: scopedI18n,
        children: element
      });
      const html = await runtime.render(localizedElement);
      const text = runtime.toPlainText(html);
      return {
        html,
        text,
        defaultProps,
        description: module.Description,
        subject,
        locale,
        availableLocales
      };
    } catch (error) {
      this.throwRenderError(error, file);
    }
  }

  private i18nLocale(): string {
    return this.config.i18n.defaultLocale;
  }

  private resolveRuntime(file: string): TemplateRuntime {
    const projectRequire = createRequire(file);
    const baseRequire = createRequire(import.meta.url);
    const resolve = (specifier: string): unknown => {
      try {
        return projectRequire(specifier);
      } catch {
        return baseRequire(specifier);
      }
    };
    const React = resolve("react") as typeof import("react");
    const I18nextProvider = (
      resolve("react-i18next") as typeof import("react-i18next")
    ).I18nextProvider;
    const reactEmail = resolve("react-email") as typeof import("react-email");
    return {
      React,
      I18nextProvider,
      render: reactEmail.render,
      toPlainText: reactEmail.toPlainText
    };
  }

  private async evaluate(file: string): Promise<TemplateModule> {
    if (!fs.existsSync(file)) throw new Error(`Template not found: ${file}`);
    const result = await esbuild.build({
      entryPoints: [file],
      bundle: true,
      write: false,
      format: "cjs",
      platform: "node",
      jsx: "automatic",
      external: [
        "react",
        "react/*",
        "react-dom",
        "react-dom/*",
        "react-email",
        "react-email/*",
        "i18next",
        "react-i18next"
      ],
      sourcemap: "inline"
    });
    const output = result.outputFiles[0]?.text;
    if (!output) throw new Error("esbuild produced no output");

    const projectRequire = createRequire(file);
    const baseRequire = createRequire(import.meta.url);
    const localRequire = (specifier: string): unknown => {
      try {
        return projectRequire(specifier);
      } catch {
        return baseRequire(specifier);
      }
    };
    const module = { exports: {} as Record<string, unknown> };
    const context = vm.createContext({
      module,
      exports: module.exports,
      require: localRequire,
      __filename: file,
      __dirname: path.dirname(file),
      console,
      process,
      Buffer,
      structuredClone,
      setTimeout,
      clearTimeout
    });
    vm.runInContext(output, context, { filename: file });
    return module.exports as unknown as TemplateModule;
  }

  private throwRenderError(error: unknown, file: string): never {
    const original = error instanceof Error ? error : new Error(String(error));
    const lineMatch = original.stack?.match(/:(\d+):(\d+)/);
    throw new UnprocessableEntityException({
      message: original.message,
      file,
      line: lineMatch ? Number(lineMatch[1]) : undefined,
      column: lineMatch ? Number(lineMatch[2]) : undefined
    });
  }
}
