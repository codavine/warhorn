import React, { type ReactNode } from "react";
import { Html, Section } from "react-email";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <Html>
      <Section>{children}</Section>
    </Html>
  );
}
