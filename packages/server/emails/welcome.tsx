import React from "react";
import { useTranslation } from "react-i18next";
import { Html, Text, Button, Section } from "react-email";

export const PreviewProps = {
  name: "Ada",
  actionUrl: "http://localhost:4321"
};

export const Description = "A personalized welcome email with a call to action.";

export const PreviewPropsByLocale = {
  en: { name: "Ada" }
};

export const Subject = (context: { name: string; t: (key: string) => string }) =>
  context.t("welcome.subject");

export default function WelcomeEmail(props: { name: string; actionUrl: string }) {
  const { t } = useTranslation("emails");
  return (
    <Html>
      <Section>
        <Text>{t("welcome.greeting", { name: props.name })}</Text>
        <Button href={props.actionUrl}>{t("welcome.action")}</Button>
      </Section>
    </Html>
  );
}
