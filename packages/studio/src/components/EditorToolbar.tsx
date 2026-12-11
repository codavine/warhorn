import type { Tab, Viewport } from "../types.js";
import { Icon } from "./Icon.js";

interface EditorToolbarProps {
  tab: Tab;
  viewport: Viewport;
  direction: "ltr" | "rtl";
  onTabChange: (tab: Tab) => void;
  onViewportChange: (viewport: Viewport) => void;
  onDirectionToggle: () => void;
}

export function EditorToolbar({
  tab,
  viewport,
  direction,
  onTabChange,
  onViewportChange,
  onDirectionToggle
}: EditorToolbarProps) {
  return (
    <div className="editor-toolbar">
      <div className="view-tabs" role="tablist" aria-label="Preview format">
        {([
          ["preview", "Preview", "mail"],
          ["html", "HTML", "code"],
          ["text", "Plain text", "text"]
        ] as const).map(([value, label, icon]) => (
          <button
            key={value}
            className={tab === value ? "view-tab active" : "view-tab"}
            onClick={() => onTabChange(value)}
            role="tab"
            aria-selected={tab === value}
            type="button"
          >
            <Icon name={icon} size={15} />
            {label}
          </button>
        ))}
      </div>

      <div className="toolbar-spacer" />
      <span className="toolbar-label">VIEWPORT</span>
      <div className="segmented-control" aria-label="Preview viewport">
        <button
          className={viewport === "desktop" ? "segment active" : "segment"}
          onClick={() => onViewportChange("desktop")}
          title="Desktop width"
          type="button"
        >
          <Icon name="monitor" size={15} />
        </button>
        <button
          className={viewport === "mobile" ? "segment active" : "segment"}
          onClick={() => onViewportChange("mobile")}
          title="Mobile width"
          type="button"
        >
          <Icon name="phone" size={15} />
        </button>
      </div>
      <button
        className={direction === "rtl" ? "direction-button active" : "direction-button"}
        onClick={onDirectionToggle}
        title="Toggle text direction"
        type="button"
      >
        {direction.toUpperCase()}
      </button>
    </div>
  );
}
