import React from "react";
import type { RenderResult, TemplateMetadata } from "@warhorn/core";
import { Icon } from "./Icon.js";

interface TemplateInspectorProps {
  width: number;
  selectedTemplate?: TemplateMetadata;
  rendered?: RenderResult;
  renderError: string;
  locale: string;
  propsText: string;
  onWidthChange: (width: number) => void;
  onResizingChange: (resizing: boolean) => void;
  onPropsChange: (value: string) => void;
  onReset: () => void;
}

export function TemplateInspector({
  width,
  selectedTemplate,
  rendered,
  renderError,
  locale,
  propsText,
  onWidthChange,
  onResizingChange,
  onPropsChange,
  onReset
}: TemplateInspectorProps) {
  const invalidJson = renderError.includes("valid JSON");
  const dragStart = React.useRef<{ x: number; width: number } | undefined>(undefined);

  const resizeTo = (nextWidth: number) => {
    onWidthChange(Math.max(280, Math.min(420, nextWidth)));
  };

  return (
    <aside className="inspector">
      <div
        className="inspector-resize-handle"
        role="separator"
        aria-label="Resize template data panel"
        aria-orientation="vertical"
        aria-valuemin={280}
        aria-valuemax={420}
        aria-valuenow={width}
        tabIndex={0}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragStart.current = { x: event.clientX, width };
          onResizingChange(true);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId) && dragStart.current) {
            resizeTo(dragStart.current.width + dragStart.current.x - event.clientX);
          }
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          dragStart.current = undefined;
          onResizingChange(false);
        }}
        onPointerCancel={() => {
          dragStart.current = undefined;
          onResizingChange(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            resizeTo(width + (event.key === "ArrowLeft" ? 16 : -16));
          } else if (event.key === "Home") {
            event.preventDefault();
            onWidthChange(280);
          } else if (event.key === "End") {
            event.preventDefault();
            onWidthChange(420);
          }
        }}
      />
      <div className="inspector-header">
        <div className="inspector-icon"><Icon name="code" size={17} /></div>
        <div>
          <strong>Template data</strong>
          <span>Shape this email with props</span>
        </div>
        <span className="inspector-menu">•••</span>
      </div>

      <div className="inspector-content">
        <div className="editor-label-row">
          <label htmlFor="props-editor">PREVIEW PROPS</label>
          <span className={invalidJson ? "json-status invalid" : "json-status"}>
            {invalidJson ? "Invalid JSON" : <><Icon name="check" size={12} /> JSON</>}
          </span>
        </div>
        <div className="code-editor">
          <div className="line-numbers" aria-hidden="true">
            {propsText.split("\n").map((_, index) => <span key={index}>{index + 1}</span>)}
          </div>
          <textarea
            id="props-editor"
            value={propsText}
            spellCheck={false}
            onChange={(event) => onPropsChange(event.target.value)}
            aria-label="Template props JSON"
          />
        </div>
        <div className="editor-hint">
          <span className="hint-key">⌘</span>
          <span>Changes are applied live</span>
        </div>
        <button className="reset-button" onClick={onReset} disabled={!selectedTemplate} type="button">
          <Icon name="refresh" size={14} />
          Reset to defaults
        </button>

        <div className="inspector-rule" />
        <div className="details-heading">MESSAGE DETAILS</div>
        {selectedTemplate?.description ? (
          <div className="detail-row">
            <span>Description</span>
            <strong>{selectedTemplate.description}</strong>
          </div>
        ) : null}
        <div className="detail-row">
          <span>Subject</span>
          <strong>{rendered?.subject || selectedTemplate?.subject || "—"}</strong>
        </div>
        <div className="detail-row">
          <span>Locale</span>
          <strong className="detail-locale">{locale || "—"}</strong>
        </div>
        <div className="detail-row">
          <span>Template</span>
          <strong className="detail-file">{selectedTemplate ? `${selectedTemplate.name}.tsx` : "—"}</strong>
        </div>
      </div>

      <div className="inspector-bottom">
        <div className="hint-card">
          <span className="hint-spark">✳</span>
          <div>
            <strong>Make it yours</strong>
            <span>Edit the TSX file in your server project to change layout and styles.</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
