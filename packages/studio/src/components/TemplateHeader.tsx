import type { TemplateMetadata } from "@warhorn/core";
import { Icon } from "./Icon.js";
import { templateLabel } from "../utils.js";
import type { ThemePreference } from "../types.js";

interface TemplateHeaderProps {
  activeName: string;
  selectedTemplate?: TemplateMetadata;
  locales: string[];
  locale: string;
  themePreference: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  onLocaleChange: (locale: string) => void;
  onSendTest: () => void;
}

export function TemplateHeader({
  activeName,
  selectedTemplate,
  locales,
  locale,
  themePreference,
  onThemeChange,
  onLocaleChange,
  onSendTest
}: TemplateHeaderProps) {
  return (
    <>
      <header className="topbar">
        <div className="breadcrumbs">
          <span>Templates</span><b>/</b>
          <strong>{activeName || "Select a template"}</strong>
        </div>
        <div className="topbar-right">
          <span className="local-pill"><span /> Local environment</span>
          <label className="theme-control">
            <Icon name="moon" size={14} />
            <select
              aria-label="Studio appearance"
              value={themePreference}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "system" || value === "light" || value === "dark") onThemeChange(value);
              }}
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
            <span className="select-chevron"><Icon name="chevron" size={12} /></span>
          </label>
        </div>
      </header>

      <div className="page-heading">
        <div>
          <div className="eyebrow">EMAIL TEMPLATE</div>
          <div className="title-line">
            <h1>{selectedTemplate ? templateLabel(selectedTemplate.name) : "Choose a template"}</h1>
            {selectedTemplate ? <span className="tsx-pill">.tsx</span> : null}
          </div>
          <p>
            {selectedTemplate?.description ||
              selectedTemplate?.subject ||
              "Select a template to preview and edit its props."}
          </p>
        </div>
        <div className="heading-actions">
          {locales.length > 0 ? (
            <label className="locale-control">
              <Icon name="globe" size={15} />
              <select value={locale} onChange={(event) => onLocaleChange(event.target.value)} aria-label="Preview locale">
                {locales.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
              <span className="select-chevron"><Icon name="chevron" size={12} /></span>
            </label>
          ) : null}
          <button className="primary-button" disabled={!activeName} onClick={onSendTest} type="button">
            <Icon name="send" size={15} />
            <span>Send test</span>
          </button>
        </div>
      </div>
    </>
  );
}
