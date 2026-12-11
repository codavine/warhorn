import { Inject, Injectable } from "@nestjs/common";
import fs from "node:fs";
import path from "node:path";
import type { ResolvedWarhornConfig } from "@warhorn/core";

export interface DiscoveredTemplate {
  name: string;
  file: string;
  relativeFile: string;
}

@Injectable()
export class TemplatesDiscoveryService {
  constructor(@Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig) {}

  discover(): DiscoveredTemplate[] {
    if (!fs.existsSync(this.config.emailsDir)) return [];
    const templates: DiscoveredTemplate[] = [];
    this.walk(this.config.emailsDir, templates);
    return templates.sort((a, b) => a.name.localeCompare(b.name));
  }

  resolveName(name: string): string {
    const requested = path.resolve(this.config.emailsDir, `${name}.tsx`);
    const relative = path.relative(this.config.emailsDir, requested);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new Error("Template path escapes the configured emails directory");
    }
    return requested;
  }

  private walk(directory: string, templates: DiscoveredTemplate[]): void {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name.startsWith("_") || entry.name.startsWith(".")) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) this.walk(file, templates);
      if (entry.isFile() && entry.name.endsWith(".tsx")) {
        const relativeFile = path.relative(this.config.emailsDir, file).replaceAll(path.sep, "/");
        templates.push({
          name: relativeFile.slice(0, -4),
          file,
          relativeFile
        });
      }
    }
  }
}
