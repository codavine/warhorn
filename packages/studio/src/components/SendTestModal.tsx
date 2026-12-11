import type { ProviderInfo } from "../types.js";
import { Icon } from "./Icon.js";

interface SendTestModalProps {
  templateName?: string;
  subject?: string;
  locales: string[];
  providers: ProviderInfo[];
  locale: string;
  provider: string;
  recipient: string;
  sender: string;
  onLocaleChange: (locale: string) => void;
  onProviderChange: (provider: string) => void;
  onRecipientChange: (recipient: string) => void;
  onSenderChange: (sender: string) => void;
  onClose: () => void;
  onSend: () => void;
}

export function SendTestModal({
  templateName,
  subject,
  locales,
  providers,
  locale,
  provider,
  recipient,
  sender,
  onLocaleChange,
  onProviderChange,
  onRecipientChange,
  onSenderChange,
  onClose,
  onSend
}: SendTestModalProps) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div className="modal-icon"><Icon name="send" size={19} /></div>
          <button className="modal-close" onClick={onClose} aria-label="Close dialog" type="button">
            <Icon name="close" size={17} />
          </button>
          <h2 id="send-modal-title">Send a test email</h2>
          <p>Send <strong>{templateName}</strong> to your inbox to check it in a real client.</p>
        </div>
        <div className="modal-fields">
          <label>
            <span>Recipient <b>*</b></span>
            <input
              type="email"
              value={recipient}
              onChange={(event) => onRecipientChange(event.target.value)}
              placeholder="you@company.com"
              autoFocus
            />
          </label>
          <label>
            <span>From address</span>
            <input value={sender} onChange={(event) => onSenderChange(event.target.value)} placeholder="Use configured sender" />
          </label>
          <label>
            <span>Subject line</span>
            <input value={subject ?? ""} readOnly />
          </label>
          <div className="modal-select-row">
            <label>
              <span>Locale</span>
              <select value={locale} onChange={(event) => onLocaleChange(event.target.value)}>
                {locales.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>Provider</span>
              <select value={provider} onChange={(event) => onProviderChange(event.target.value)}>
                {providers.map((item) => (
                  <option key={item.name} value={item.name}>{item.name}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="modal-actions">
          <button className="secondary-button" onClick={onClose} type="button">Cancel</button>
          <button className="primary-button" onClick={onSend} disabled={!recipient} type="button">
            <Icon name="send" size={15} /> Send test
          </button>
        </div>
      </section>
    </div>
  );
}

export function StatusToast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="toast" role="status">
      <Icon name="check" size={16} />
      <span>{message}</span>
      <button onClick={onDismiss} aria-label="Dismiss notification" type="button"><Icon name="close" size={14} /></button>
    </div>
  );
}
