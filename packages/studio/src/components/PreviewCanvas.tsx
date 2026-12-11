import React from "react";
import type { RenderResult } from "@warhorn/core";
import type { Tab, Viewport } from "../types.js";
import { errorMessage } from "../utils.js";
import { Icon } from "./Icon.js";

interface PreviewCanvasProps {
  activeName: string;
  apiError: string;
  direction: "ltr" | "rtl";
  locale: string;
  loadingTemplates: boolean;
  rendering: boolean;
  renderError: string;
  rendered?: RenderResult;
  tab: Tab;
  templateCount: number;
  viewport: Viewport;
  onRefreshTemplates: () => void;
  onRender: () => void;
}

export function PreviewCanvas({
  activeName,
  apiError,
  direction,
  locale,
  loadingTemplates,
  rendering,
  renderError,
  rendered,
  tab,
  templateCount,
  viewport,
  onRefreshTemplates,
  onRender
}: PreviewCanvasProps) {
  const [formattedHtml, setFormattedHtml] = React.useState("");
  const [htmlFormatError, setHtmlFormatError] = React.useState("");
  const [formattingHtml, setFormattingHtml] = React.useState(false);

  React.useEffect(() => {
    const html = rendered?.html;
    if (tab !== "html" || html === undefined) {
      setFormattedHtml("");
      setHtmlFormatError("");
      setFormattingHtml(false);
      return;
    }

    let cancelled = false;
    setFormattingHtml(true);
    setHtmlFormatError("");
    void (async () => {
      try {
        const [prettier, htmlPlugin] = await Promise.all([
          import("prettier/standalone"),
          import("prettier/plugins/html")
        ]);
        const formatted = await prettier.format(html, {
          parser: "html",
          plugins: [htmlPlugin],
          printWidth: 100,
          tabWidth: 2,
          singleAttributePerLine: true,
          htmlWhitespaceSensitivity: "ignore"
        });
        if (!cancelled) setFormattedHtml(formatted);
      } catch (reason) {
        if (!cancelled) {
          setFormattedHtml(html);
          setHtmlFormatError(`Could not format the HTML: ${errorMessage(reason)}`);
        }
      } finally {
        if (!cancelled) setFormattingHtml(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [rendered?.html, tab]);

  return (
    <main className="canvas-scroll">
      {apiError ? (
        <div className="api-alert" role="alert">
          <span className="alert-dot" />
          <span>{apiError}</span>
          <button onClick={onRefreshTemplates} type="button">Retry</button>
        </div>
      ) : null}
      <div className="canvas-caption">
        <div className="canvas-caption-title">
          <span className="live-indicator" />
          <strong>Live preview</strong>
          <span className="caption-separator">·</span>
          <span>{locale || "default locale"}</span>
        </div>
        <div className="canvas-caption-state">
          {rendering ? (
            <><span className="mini-spinner" /> Updating preview</>
          ) : rendered ? (
            <><Icon name="check" size={14} /> Up to date</>
          ) : (
            <><Icon name="refresh" size={14} /> Waiting for template</>
          )}
        </div>
      </div>

      <div className="preview-stage">
        {loadingTemplates && templateCount === 0 ? (
          <div className="stage-empty">
            <span className="empty-spinner" />
            <strong>Loading templates</strong>
            <span>Finding templates and preparing your preview…</span>
          </div>
        ) : !activeName ? (
          <div className="stage-empty">
            <div className="empty-icon"><Icon name="mail" size={24} /></div>
            <strong>No templates yet</strong>
            <span>Add a template in <code>packages/server/emails</code> to see it here.</span>
          </div>
        ) : renderError ? (
          <div className="render-error" role="alert">
            <div className="error-mark">!</div>
            <strong>Couldn’t render this email</strong>
            <pre>{renderError}</pre>
            <button className="secondary-button" onClick={onRender} type="button">
              <Icon name="refresh" size={14} /> Try again
            </button>
          </div>
        ) : (
          <div className="preview-wrap">
            {tab === "preview" ? (
              <>
                <div className="email-window-bar">
                  <div className="window-lights"><i /><i /><i /></div>
                  <span className="window-title">Message preview</span>
                  <span className="window-dimension">
                    {viewport === "mobile" ? "375 px" : "Responsive"}
                  </span>
                </div>
                <div
                  className={viewport === "mobile" ? "email-paper mobile" : "email-paper"}
                  style={{ width: viewport === "mobile" ? "375px" : "min(100%, 720px)" }}
                >
                  <iframe
                    title={`${activeName} email preview`}
                    sandbox="allow-same-origin"
                    srcDoc={rendered?.html ?? ""}
                    dir={direction}
                  />
                </div>
              </>
            ) : (
              <div className="source-window">
                <div className="source-window-header">
                  <span><Icon name={tab === "html" ? "code" : "text"} size={14} /> {tab === "html" ? "Rendered HTML" : "Plain text output"}</span>
                  <span>{tab === "html" ? "HTML" : "TEXT"}</span>
                </div>
                {tab === "html" && htmlFormatError ? (
                  <div className="source-format-error" role="alert">{htmlFormatError} Showing unformatted output.</div>
                ) : null}
                <pre
                  className={tab === "html" ? "source html-source" : "source text-source"}
                  aria-busy={tab === "html" && formattingHtml}
                >
                  {tab === "html"
                    ? formattingHtml ? "Formatting HTML…" : formattedHtml || rendered?.html || ""
                    : rendered?.text || ""}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="canvas-footer">
        <span>Rendered with React Email</span>
        <span className="canvas-footer-dot" />
        <span>Props update automatically</span>
      </div>
    </main>
  );
}
