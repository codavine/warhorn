import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { ResolvedWarhornConfig } from "@warhorn/core";
import { AppModule } from "./app.module.js";
import { resolveWarhornConfig } from "./config.js";

export { AppModule } from "./app.module.js";
export { resolveWarhornConfig } from "./config.js";
export { TemplatesDiscoveryService } from "./discovery/templates-discovery.service.js";
export { I18nResourceService } from "./i18n/i18n-resource.service.js";
export { TemplateRendererService } from "./renderer/template-renderer.service.js";
export { TransportRegistryService } from "./transport/transport-registry.service.js";
export { MailDispatchService } from "./transport/mail-dispatch.service.js";

export async function createWarhornApp(
  config: ResolvedWarhornConfig
): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule.register(config), {
    cors: true
  });
  const openApiConfig = new DocumentBuilder()
    .setTitle("Warhorn API")
    .setDescription("Render, compile, and send Warhorn email templates.")
    .setVersion("0.1.0")
    .build();
  const document = SwaggerModule.createDocument(app, openApiConfig);
  SwaggerModule.setup("api/docs", app, document, {
    jsonDocumentUrl: "api/openapi.json"
  });
  return app;
}
