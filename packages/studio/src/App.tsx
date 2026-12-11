import React from "react";
import { io } from "socket.io-client";
import type { RenderResult, TemplateMetadata } from "@warhorn/core";
import { StudioSidebar } from "./components/StudioSidebar.js";
import { TemplateHeader } from "./components/TemplateHeader.js";
import { EditorToolbar } from "./components/EditorToolbar.js";
import { PreviewCanvas } from "./components/PreviewCanvas.js";
import { TemplateInspector } from "./components/TemplateInspector.js";
import { SendTestModal, StatusToast } from "./components/SendTestModal.js";
import type { ProvidersResult, Tab, ThemePreference, Viewport } from "./types.js";
import { api, errorMessage } from "./utils.js";

const themeStorageKey = "warhorn-studio-theme";

function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch (error) {
    console.warn("Could not read the Studio theme preference.", error);
  }
  return "system";
}

export function App() {
  const [themePreference, setThemePreference] = React.useState<ThemePreference>(readThemePreference);
  const [systemDark, setSystemDark] = React.useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const [templates, setTemplates] = React.useState<TemplateMetadata[]>([]);
  const [sidebarWidth, setSidebarWidth] = React.useState(248);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [sidebarResizing, setSidebarResizing] = React.useState(false);
  const [inspectorWidth, setInspectorWidth] = React.useState(326);
  const [inspectorResizing, setInspectorResizing] = React.useState(false);
  const [activeName, setActiveName] = React.useState("");
  const [providerInfo, setProviderInfo] = React.useState<ProvidersResult>();
  const [rendered, setRendered] = React.useState<RenderResult>();
  const [propsText, setPropsText] = React.useState("{}");
  const [locale, setLocale] = React.useState("");
  const [tab, setTab] = React.useState<Tab>("preview");
  const [viewport, setViewport] = React.useState<Viewport>("desktop");
  const [direction, setDirection] = React.useState<"ltr" | "rtl">("ltr");
  const [renderError, setRenderError] = React.useState("");
  const [apiError, setApiError] = React.useState("");
  const [loadingTemplates, setLoadingTemplates] = React.useState(true);
  const [rendering, setRendering] = React.useState(false);
  const [sendOpen, setSendOpen] = React.useState(false);
  const [sendTo, setSendTo] = React.useState("");
  const [sendFrom, setSendFrom] = React.useState("");
  const [sendProvider, setSendProvider] = React.useState("");
  const [toast, setToast] = React.useState("");
  const lastSelectedName = React.useRef("");

  const selectedTemplate = templates.find((template) => template.name === activeName);
  const connectedProvider = providerInfo?.providers.find((provider) => provider.connected);
  const theme = themePreference === "system" ? (systemDark ? "dark" : "light") : themePreference;

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", updateSystemTheme);
    return () => media.removeEventListener("change", updateSystemTheme);
  }, []);

  const changeTheme = (preference: ThemePreference) => {
    setThemePreference(preference);
    try {
      localStorage.setItem(themeStorageKey, preference);
    } catch (error) {
      console.warn("Could not save the Studio theme preference.", error);
    }
  };

  const refreshTemplates = React.useCallback(async () => {
    setLoadingTemplates(true);
    try {
      setTemplates(await api<TemplateMetadata[]>("/api/templates"));
      setApiError("");
    } catch (reason) {
      setApiError(errorMessage(reason));
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  const renderActive = React.useCallback(async () => {
    if (!activeName) return;
    let props: Record<string, unknown>;
    try {
      props = JSON.parse(propsText);
      setRenderError("");
    } catch {
      setRenderError("Props must be valid JSON before preview can update.");
      return;
    }

    setRendering(true);
    try {
      const result = await api<RenderResult>(
        `/api/templates/${encodeURIComponent(activeName)}/render`,
        {
          method: "POST",
          body: JSON.stringify({ props, locale: locale || undefined })
        }
      );
      setRendered(result);
      setRenderError("");
    } catch (reason) {
      setRenderError(errorMessage(reason));
    } finally {
      setRendering(false);
    }
  }, [activeName, locale, propsText]);

  React.useEffect(() => {
    void refreshTemplates();
    void api<ProvidersResult>("/api/providers")
      .then((info) => {
        setProviderInfo(info);
        setLocale(info.i18n.defaultLocale);
        setSendProvider(info.defaultTransport);
      })
      .catch((reason: unknown) => setApiError(errorMessage(reason)));
  }, [refreshTemplates]);

  React.useEffect(() => {
    if (!activeName && templates.length > 0) {
      setActiveName(templates[0].name);
      return;
    }
    if (activeName && !templates.some((template) => template.name === activeName)) {
      setActiveName(templates[0]?.name ?? "");
    }
  }, [activeName, templates]);

  React.useEffect(() => {
    if (!activeName || lastSelectedName.current === activeName) return;
    lastSelectedName.current = activeName;
    const template = templates.find((item) => item.name === activeName);
    setPropsText(JSON.stringify(template?.defaultProps ?? {}, null, 2));
    setRendered(undefined);
    setRenderError("");
  }, [activeName, templates]);

  React.useEffect(() => {
    if (!activeName) return;
    const timer = window.setTimeout(() => void renderActive(), 250);
    return () => window.clearTimeout(timer);
  }, [propsText, locale, activeName, renderActive]);

  const latestRender = React.useRef(renderActive);
  React.useEffect(() => {
    latestRender.current = renderActive;
  }, [renderActive]);

  React.useEffect(() => {
    const socket = io();
    const refresh = () => {
      void refreshTemplates();
      void latestRender.current();
    };
    socket.on("template:updated", refresh);
    socket.on("template:added", refresh);
    socket.on("template:removed", refresh);
    socket.on("locales:updated", refresh);
    return () => {
      socket.disconnect();
    };
  }, [refreshTemplates]);

  React.useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const resetProps = () => {
    setPropsText(JSON.stringify(selectedTemplate?.defaultProps ?? {}, null, 2));
    setRenderError("");
  };

  const sendTest = async () => {
    if (!sendTo || !activeName) return;
    try {
      const result = await api<{ messageId: string }>(
        `/api/templates/${encodeURIComponent(activeName)}/send`,
        {
          method: "POST",
          body: JSON.stringify({
            to: sendTo,
            from: sendFrom || undefined,
            subject: rendered?.subject,
            locale,
            provider: sendProvider,
            props: JSON.parse(propsText)
          })
        }
      );
      setSendOpen(false);
      setToast(`Test email sent · ${result.messageId}`);
    } catch (reason) {
      setToast(errorMessage(reason));
    }
  };

  return (
    <main
      className={sidebarResizing || inspectorResizing ? "app-shell is-resizing" : "app-shell"}
      data-theme={theme}
      style={{
        "--sidebar-width": `${sidebarCollapsed ? 68 : sidebarWidth}px`,
        "--inspector-width": `${inspectorWidth}px`
      } as React.CSSProperties & { "--sidebar-width": string; "--inspector-width": string }}
    >
      <StudioSidebar
        templates={templates}
        activeName={activeName}
        connectedProvider={connectedProvider}
        providerInfo={providerInfo}
        loadingTemplates={loadingTemplates}
        collapsed={sidebarCollapsed}
        width={sidebarWidth}
        onSelectTemplate={setActiveName}
        onCollapsedChange={setSidebarCollapsed}
        onWidthChange={setSidebarWidth}
        onResizingChange={setSidebarResizing}
      />
      <section className="main-column">
        <TemplateHeader
          activeName={activeName}
          selectedTemplate={selectedTemplate}
          locales={providerInfo?.i18n.locales ?? []}
          locale={locale}
          themePreference={themePreference}
          onThemeChange={changeTheme}
          onLocaleChange={setLocale}
          onSendTest={() => setSendOpen(true)}
        />
        <EditorToolbar
          tab={tab}
          viewport={viewport}
          direction={direction}
          onTabChange={setTab}
          onViewportChange={setViewport}
          onDirectionToggle={() => setDirection((current) => current === "ltr" ? "rtl" : "ltr")}
        />
        <PreviewCanvas
          activeName={activeName}
          apiError={apiError}
          direction={direction}
          locale={locale}
          loadingTemplates={loadingTemplates}
          rendering={rendering}
          renderError={renderError}
          rendered={rendered}
          tab={tab}
          templateCount={templates.length}
          viewport={viewport}
          onRefreshTemplates={() => void refreshTemplates()}
          onRender={() => void renderActive()}
        />
      </section>
      <TemplateInspector
        width={inspectorWidth}
        selectedTemplate={selectedTemplate}
        rendered={rendered}
        renderError={renderError}
        locale={locale}
        propsText={propsText}
        onWidthChange={setInspectorWidth}
        onResizingChange={setInspectorResizing}
        onPropsChange={setPropsText}
        onReset={resetProps}
      />
      {sendOpen ? (
        <SendTestModal
          templateName={selectedTemplate?.name}
          subject={rendered?.subject}
          locales={providerInfo?.i18n.locales ?? []}
          providers={providerInfo?.providers ?? []}
          locale={locale}
          provider={sendProvider}
          recipient={sendTo}
          sender={sendFrom}
          onLocaleChange={setLocale}
          onProviderChange={setSendProvider}
          onRecipientChange={setSendTo}
          onSenderChange={setSendFrom}
          onClose={() => setSendOpen(false)}
          onSend={() => void sendTest()}
        />
      ) : null}
      {toast ? <StatusToast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
