import React from "react";
import type { TemplateMetadata } from "@warhorn/core";
import { Icon } from "./Icon.js";
import type { ProviderInfo, ProvidersResult } from "../types.js";
import { templateLabel } from "../utils.js";

interface StudioSidebarProps {
  templates: TemplateMetadata[];
  activeName: string;
  connectedProvider?: ProviderInfo;
  providerInfo?: ProvidersResult;
  loadingTemplates: boolean;
  collapsed: boolean;
  width: number;
  onSelectTemplate: (name: string) => void;
  onCollapsedChange: (collapsed: boolean) => void;
  onWidthChange: (width: number) => void;
  onResizingChange: (resizing: boolean) => void;
}

export function StudioSidebar({
  templates,
  activeName,
  connectedProvider,
  providerInfo,
  loadingTemplates,
  collapsed,
  width,
  onSelectTemplate,
  onCollapsedChange,
  onWidthChange,
  onResizingChange
}: StudioSidebarProps) {
  const [templatePickerOpen, setTemplatePickerOpen] = React.useState(false);
  const [templateQuery, setTemplateQuery] = React.useState("");
  const templatePickerRef = React.useRef<HTMLDivElement>(null);
  const templateSearchRef = React.useRef<HTMLInputElement>(null);
  const templateTriggerRef = React.useRef<HTMLButtonElement>(null);
  const selectedTemplate = templates.find((template) => template.name === activeName);
  const filteredTemplates = templates.filter((template) => {
    const searchableText = `${template.name} ${template.description ?? ""}`.toLowerCase();
    return searchableText.includes(templateQuery.trim().toLowerCase());
  });

  React.useEffect(() => {
    if (templatePickerOpen) templateSearchRef.current?.focus();
  }, [templatePickerOpen]);

  React.useEffect(() => {
    if (!templatePickerOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !templatePickerRef.current?.contains(event.target)) {
        setTemplatePickerOpen(false);
        setTemplateQuery("");
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [templatePickerOpen]);

  const resizeSidebarTo = (nextWidth: number) => {
    onWidthChange(Math.max(180, Math.min(360, nextWidth)));
  };

  const closeTemplatePicker = (returnFocus = false) => {
    setTemplatePickerOpen(false);
    setTemplateQuery("");
    if (returnFocus) templateTriggerRef.current?.focus();
  };

  const selectTemplate = (name: string) => {
    onSelectTemplate(name);
    closeTemplatePicker(true);
  };

  return (
    <aside className={collapsed ? "sidebar is-collapsed" : "sidebar"}>
      <div className="brand-lockup">
        <img className="brand-mark" src="/warhorn-mark.svg" alt="" aria-hidden="true" />
        <div className="brand-copy">
          <strong>Warhorn</strong>
          <span>EMAIL STUDIO</span>
        </div>
        <span className="brand-badge">LOCAL</span>
        <button
          className="sidebar-collapse"
          type="button"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          onClick={() => onCollapsedChange(!collapsed)}
        >
          <Icon name="chevron" size={14} />
        </button>
      </div>

      <div className="template-section">
        <div className="section-heading">
          <span>Your templates</span>
          <span className="section-count">{String(templates.length).padStart(2, "0")}</span>
        </div>
        <div className="template-picker" ref={templatePickerRef}>
          <button
            ref={templateTriggerRef}
            className="template-picker-trigger"
            type="button"
            aria-label={selectedTemplate ? `Select template, current: ${selectedTemplate.name}` : "Select a template"}
            aria-expanded={templatePickerOpen}
            aria-controls="template-picker-options"
            onClick={() => {
              if (templatePickerOpen) closeTemplatePicker();
              else setTemplatePickerOpen(true);
            }}
          >
            <span className="template-picker-icon"><Icon name="mail" size={15} /></span>
            <span className="template-picker-copy">
              <strong>{selectedTemplate ? templateLabel(selectedTemplate.name) : loadingTemplates ? "Loading templates…" : "Select a template"}</strong>
              <small>{selectedTemplate?.name ?? "Choose an email template"}</small>
            </span>
            <Icon name="chevron" size={14} />
          </button>
          {templatePickerOpen ? (
            <div className="template-picker-popover" role="dialog" aria-label="Choose a template">
              <label className="template-picker-search">
                <Icon name="search" size={14} />
                <input
                  ref={templateSearchRef}
                  type="search"
                  value={templateQuery}
                  placeholder="Search templates…"
                  aria-label="Search templates"
                  onChange={(event) => setTemplateQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") closeTemplatePicker(true);
                  }}
                />
              </label>
              <div className="template-picker-options" id="template-picker-options">
                {filteredTemplates.map((template) => (
                  <button
                    key={template.name}
                    className={template.name === activeName ? "template-picker-option active" : "template-picker-option"}
                    type="button"
                    aria-current={template.name === activeName ? "true" : undefined}
                    onClick={() => selectTemplate(template.name)}
                  >
                    <span className="template-picker-option-icon"><Icon name="mail" size={14} /></span>
                    <span className="template-picker-option-copy">
                      <strong>{templateLabel(template.name)}</strong>
                      <small>{template.name}.tsx</small>
                    </span>
                    {template.name === activeName ? <span className="template-picker-option-check"><Icon name="check" size={13} /></span> : null}
                  </button>
                ))}
                {filteredTemplates.length === 0 ? (
                  <div className="template-picker-empty">
                    {loadingTemplates ? "Loading templates…" : templates.length === 0 ? "Your email templates will show up here." : "No matching templates."}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="sidebar-spacer" />
      <div className="transport-card">
        <div className="transport-card-top">
          <span className="transport-icon"><Icon name="send" size={15} /></span>
          <span className="transport-label">MAIL TRANSPORT</span>
          <span className={connectedProvider ? "connection-dot connected" : "connection-dot"} />
        </div>
        <strong>{connectedProvider?.name ?? (providerInfo ? "Offline" : "Connecting…")}</strong>
        <span className="transport-caption">
          {connectedProvider ? "Ready for test delivery" : "Check your SMTP connection"}
        </span>
      </div>
      <div className="sidebar-footer">
        <span className="footer-orbit">✳</span>
        <span>Built for thoughtful emails</span>
        <span className="footer-version">v0.1</span>
      </div>
      {!collapsed ? (
        <div
          className="sidebar-resize-handle"
          role="separator"
          aria-label="Resize sidebar"
          aria-orientation="vertical"
          aria-valuemin={180}
          aria-valuemax={360}
          aria-valuenow={width}
          tabIndex={0}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            onResizingChange(true);
            resizeSidebarTo(event.clientX);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              resizeSidebarTo(event.clientX);
            }
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            onResizingChange(false);
          }}
          onPointerCancel={() => onResizingChange(false)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              onWidthChange(Math.max(180, Math.min(360, width + (event.key === "ArrowRight" ? 16 : -16))));
            } else if (event.key === "Home") {
              event.preventDefault();
              onWidthChange(180);
            } else if (event.key === "End") {
              event.preventDefault();
              onWidthChange(360);
            }
          }}
        />
      ) : null}
    </aside>
  );
}
