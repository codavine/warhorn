import {
  Body,
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnprocessableEntityResponse
} from "@nestjs/swagger";
import type {
  ResolvedWarhornConfig,
  SendMailRequest,
  SendMailResponse,
  TemplateMetadata
} from "@warhorn/core";
import { TemplatesDiscoveryService } from "../discovery/templates-discovery.service.js";
import { I18nResourceService } from "../i18n/i18n-resource.service.js";
import { TemplateRendererService } from "../renderer/template-renderer.service.js";
import { TransportRegistryService } from "../transport/transport-registry.service.js";
import { MailDispatchService } from "../transport/mail-dispatch.service.js";

interface RenderTemplateRequest {
  props?: Record<string, unknown>;
  locale?: string;
}

const renderRequestSchema = {
  type: "object" as const,
  properties: {
    props: { type: "object", additionalProperties: true },
    locale: { type: "string", example: "en" }
  }
};

const renderResultSchema = {
  type: "object" as const,
  properties: {
    html: { type: "string" },
    text: { type: "string" },
    defaultProps: { type: "object", additionalProperties: true },
    description: { type: "string" },
    subject: { type: "string" },
    locale: { type: "string" },
    availableLocales: { type: "array", items: { type: "string" } }
  }
};

@ApiTags("Preview API")
@Controller("/api")
export class PreviewController {
  constructor(
    @Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig,
    private readonly discovery: TemplatesDiscoveryService,
    private readonly i18n: I18nResourceService,
    private readonly renderer: TemplateRendererService,
    private readonly transports: TransportRegistryService,
    private readonly mail: MailDispatchService
  ) {}

  @Get("templates")
  @ApiOperation({ summary: "List discovered email templates" })
  @ApiOkResponse({
    description: "Templates with subjects, preview props, and available locales.",
    schema: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", example: "invoice" },
          file: { type: "string" },
          description: { type: "string" },
          subject: { type: "string" },
          defaultProps: { type: "object", additionalProperties: true },
          availableLocales: { type: "array", items: { type: "string" } }
        }
      }
    }
  })
  async getTemplates(): Promise<TemplateMetadata[]> {
    const result: TemplateMetadata[] = [];
    for (const template of this.discovery.discover()) {
      result.push(await this.renderer.metadata(template.file));
    }
    return result;
  }

  @Post("templates/:name/render")
  @ApiOperation({ summary: "Render a template for Studio preview" })
  @ApiParam({ name: "name", description: "Template name without the .tsx extension." })
  @ApiBody({ schema: renderRequestSchema })
  @ApiCreatedResponse({ description: "Rendered email output.", schema: renderResultSchema })
  @ApiUnprocessableEntityResponse({
    description: "Template was not found, or compilation/rendering failed."
  })
  async renderTemplate(
    @Param("name") name: string,
    @Body() body: RenderTemplateRequest
  ) {
    return this.renderTemplateOutput(name, body);
  }

  @Post("templates/:name/compile")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Compile a template without sending it" })
  @ApiParam({ name: "name", description: "Template name without the .tsx extension." })
  @ApiBody({ schema: renderRequestSchema })
  @ApiOkResponse({
    description: "Compiled HTML and plain text with subject and locale metadata. No email is sent.",
    schema: renderResultSchema
  })
  @ApiUnprocessableEntityResponse({
    description: "Template was not found, or compilation/rendering failed."
  })
  async compileTemplate(
    @Param("name") name: string,
    @Body() body: RenderTemplateRequest
  ) {
    return this.renderTemplateOutput(name, body);
  }

  @Post("templates/:name/send")
  @ApiOperation({ summary: "Render and send a test email" })
  @ApiParam({ name: "name", description: "Template name without the .tsx extension." })
  @ApiBody({
    schema: {
      type: "object",
      required: ["to"],
      properties: {
        to: {
          oneOf: [
            { type: "string", example: "person@example.com" },
            { type: "array", items: { type: "string" } }
          ]
        },
        from: { type: "string" },
        subject: { type: "string" },
        props: { type: "object", additionalProperties: true },
        locale: { type: "string", example: "en" },
        provider: { type: "string" }
      }
    }
  })
  @ApiCreatedResponse({
    description: "Email was sent.",
    schema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["sent"] },
        provider: { type: "string" },
        locale: { type: "string" },
        messageId: { type: "string" },
        durationMs: { type: "number" }
      }
    }
  })
  @ApiBadRequestResponse({ description: "Recipient address is required." })
  @ApiNotFoundResponse({ description: "Configured email provider was not found." })
  @ApiUnprocessableEntityResponse({
    description: "Template was not found, or compilation/rendering failed."
  })
  async sendTemplate(
    @Param("name") name: string,
    @Body() body: SendMailRequest
  ): Promise<SendMailResponse> {
    if (!body.to || (Array.isArray(body.to) && body.to.length === 0)) {
      throw new BadRequestException('The "to" field is required');
    }
    const file = this.discovery.resolveName(name);
    const locale = body.locale ?? this.config.i18n.defaultLocale;
    const rendered = await this.renderer.render(file, body.props, locale);
    const result = await this.mail.dispatch({
      from: body.from ?? this.config.defaultFrom,
      to: body.to,
      subject: body.subject ?? rendered.subject,
      html: rendered.html,
      text: rendered.text
    }, body.provider, locale);
    return { status: "sent", ...result };
  }

  @Get("providers")
  @ApiOperation({ summary: "List email providers and localization settings" })
  @ApiOkResponse({
    description: "Configured providers, default transport, and available locales.",
    schema: {
      type: "object",
      properties: {
        providers: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              connected: { type: "boolean" }
            }
          }
        },
        defaultTransport: { type: "string" },
        i18n: {
          type: "object",
          properties: {
            locales: { type: "array", items: { type: "string" } },
            defaultLocale: { type: "string" }
          }
        }
      }
    }
  })
  async getProviders() {
    return {
      providers: await this.transports.listProviders(),
      defaultTransport: this.transports.getDefaultName(),
      i18n: {
        locales: this.i18n.getAvailableLocales(),
        defaultLocale: this.config.i18n.defaultLocale
      }
    };
  }

  @Get("send-log")
  @ApiOperation({ summary: "List recent in-memory send results" })
  @ApiOkResponse({
    description: "Recent send records; these are not persisted across restarts.",
    schema: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          provider: { type: "string" },
          locale: { type: "string" },
          to: {
            oneOf: [
              { type: "string" },
              { type: "array", items: { type: "string" } }
            ]
          },
          from: { type: "string" },
          subject: { type: "string" },
          messageId: { type: "string" },
          durationMs: { type: "number" },
          sentAt: { type: "string", format: "date-time" }
        }
      }
    }
  })
  getSendLog() {
    return this.mail.log;
  }

  private renderTemplateOutput(name: string, body: RenderTemplateRequest) {
    const file = this.discovery.resolveName(name);
    return this.renderer.render(file, body.props, body.locale);
  }
}
