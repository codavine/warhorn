export type Tab = "preview" | "html" | "text";
export type Viewport = "desktop" | "mobile";
export type ThemePreference = "system" | "light" | "dark";

export interface ProviderInfo {
  name: string;
  connected: boolean;
}

export interface ProvidersResult {
  providers: ProviderInfo[];
  defaultTransport: string;
  i18n: {
    locales: string[];
    defaultLocale: string;
  };
}
