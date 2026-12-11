import { DynamicModule, Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ResolvedWarhornConfig } from "@warhorn/core";
import { PreviewController } from "./controllers/preview.controller.js";
import { TemplatesDiscoveryService } from "./discovery/templates-discovery.service.js";
import { I18nResourceService } from "./i18n/i18n-resource.service.js";
import { TemplateRendererService } from "./renderer/template-renderer.service.js";
import { MailDispatchService } from "./transport/mail-dispatch.service.js";
import { TransportRegistryService } from "./transport/transport-registry.service.js";
import { PreviewGateway } from "./gateway/preview.gateway.js";

const configToken = Symbol("WARHORN_CONFIG");

@Module({})
export class AppModule {
  static register(config: ResolvedWarhornConfig): DynamicModule {
    const publicDirectory = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "public"
    );
    const studioEnabled = config.studio.enabled;
    return {
      module: AppModule,
      imports: studioEnabled ? [ServeStaticModule.forRoot({ rootPath: publicDirectory })] : [],
      controllers: [PreviewController],
      providers: [
        ...(studioEnabled ? [PreviewGateway] : []),
        TemplatesDiscoveryService,
        I18nResourceService,
        TemplateRendererService,
        TransportRegistryService,
        MailDispatchService,
        { provide: "WARHORN_CONFIG", useValue: config },
        {
          provide: ResolvedWarhornConfigProvider,
          useValue: config
        }
      ],
      exports: [
        TemplateRendererService,
        TemplatesDiscoveryService,
        I18nResourceService
      ]
    };
  }
}

class ResolvedWarhornConfigProvider {}
