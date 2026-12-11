import { Inject, Injectable, OnModuleDestroy } from "@nestjs/common";
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer
} from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import chokidar, { type FSWatcher } from "chokidar";
import type { ResolvedWarhornConfig } from "@warhorn/core";

@Injectable()
@WebSocketGateway({ cors: { origin: "*" } })
export class PreviewGateway implements OnGatewayConnection, OnModuleDestroy {
  @WebSocketServer()
  server!: Server;

  private watcher?: FSWatcher;

  constructor(@Inject("WARHORN_CONFIG") private readonly config: ResolvedWarhornConfig) {}

  onModuleInit(): void {
    this.watcher = chokidar.watch(
      [this.config.emailsDir, this.config.i18n.localesDir],
      { ignoreInitial: true }
    );
    this.watcher
      .on("add", (file) => this.fileChanged(file, "template:added"))
      .on("change", (file) => this.fileChanged(file,
        file.endsWith(".json") ? "locales:updated" : "template:updated"))
      .on("unlink", (file) => this.fileChanged(file,
        file.endsWith(".json") ? "locales:updated" : "template:removed"));
  }

  handleConnection(_client: Socket): void {}

  onModuleDestroy(): void {
    void this.watcher?.close();
  }

  private fileChanged(file: string, event: string): void {
    this.server?.emit(event, { file });
  }
}
