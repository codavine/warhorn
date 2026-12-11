import React from "react";
import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Tailwind,
  Text
} from "@react-email/components";
import { useTranslation } from "react-i18next";

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

interface InvoiceProps {
  customerName: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  items: InvoiceItem[];
  taxRate: number;
  paymentUrl: string;
}

export const PreviewProps: InvoiceProps = {
  customerName: "Ada Lovelace",
  invoiceNumber: "WH-2026-1042",
  issueDate: "December 1, 2026",
  dueDate: "December 15, 2026",
  currency: "USD",
  items: [
    { description: "Email Studio - Pro", quantity: 1, unitPrice: 48 },
    { description: "Additional team seat", quantity: 2, unitPrice: 12 }
  ],
  taxRate: 0.08,
  paymentUrl: "https://example.com/pay/WH-2026-1042"
};

export const Description = "An itemized invoice email with payment details.";

export const Subject = (context: {
  invoiceNumber: string;
  t: (key: string, values?: Record<string, unknown>) => string;
}) => context.t("invoice.subject", { invoiceNumber: context.invoiceNumber });

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);

export default function InvoiceEmail(props: InvoiceProps) {
  const { t } = useTranslation("emails");
  const subtotal = props.items.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
  const tax = subtotal * props.taxRate;
  const total = subtotal + tax;

  return (
    <Tailwind>
      <Html>
        <Head />
        <Preview>
          {t("invoice.preview", { invoiceNumber: props.invoiceNumber, total: money(total, props.currency) })}
        </Preview>
        <Body className="bg-slate-100 py-10 font-sans text-slate-800">
          <Container className="mx-auto max-w-xl rounded-xl bg-white p-8 shadow-sm">
            <Section>
              <Text className="m-0 text-sm font-semibold uppercase tracking-widest text-indigo-600">
                Warhorn
              </Text>
              <Heading className="mb-2 mt-6 text-2xl font-bold text-slate-900">
                {t("invoice.title")}
              </Heading>
              <Text className="m-0 text-sm leading-6 text-slate-600">
                {t("invoice.greeting", { name: props.customerName })}
              </Text>
            </Section>

            <Section className="mt-6 rounded-lg bg-slate-50 p-4">
              <Row>
                <Column>
                  <Text className="m-0 text-xs uppercase text-slate-500">{t("invoice.number")}</Text>
                  <Text className="mb-0 mt-1 font-semibold">{props.invoiceNumber}</Text>
                </Column>
                <Column>
                  <Text className="m-0 text-xs uppercase text-slate-500">{t("invoice.issueDate")}</Text>
                  <Text className="mb-0 mt-1 font-semibold">{props.issueDate}</Text>
                </Column>
              </Row>
              <Text className="mb-0 mt-4 text-sm text-slate-600">
                {t("invoice.dueDate", { date: props.dueDate })}
              </Text>
            </Section>

            <Section className="mt-6">
              <Row>
                <Column><Text className="m-0 text-xs font-semibold uppercase text-slate-500">{t("invoice.description")}</Text></Column>
                <Column className="w-16 text-right"><Text className="m-0 text-xs font-semibold uppercase text-slate-500">{t("invoice.quantity")}</Text></Column>
                <Column className="w-24 text-right"><Text className="m-0 text-xs font-semibold uppercase text-slate-500">{t("invoice.amount")}</Text></Column>
              </Row>
              {props.items.map((item) => (
                <Row key={item.description}>
                  <Column><Text className="mb-0 mt-3 text-sm">{item.description}</Text></Column>
                  <Column className="w-16 text-right"><Text className="mb-0 mt-3 text-sm">{item.quantity}</Text></Column>
                  <Column className="w-24 text-right"><Text className="mb-0 mt-3 text-sm">{money(item.quantity * item.unitPrice, props.currency)}</Text></Column>
                </Row>
              ))}
            </Section>

            <Hr className="my-6 border-slate-200" />

            <Section>
              <Row>
                <Column><Text className="m-0 text-right text-sm text-slate-600">{t("invoice.subtotal")}</Text></Column>
                <Column className="w-28 text-right"><Text className="m-0 text-sm">{money(subtotal, props.currency)}</Text></Column>
              </Row>
              <Row>
                <Column><Text className="mb-0 mt-2 text-right text-sm text-slate-600">{t("invoice.tax", { rate: props.taxRate * 100 })}</Text></Column>
                <Column className="w-28 text-right"><Text className="mb-0 mt-2 text-sm">{money(tax, props.currency)}</Text></Column>
              </Row>
              <Row>
                <Column><Text className="mb-0 mt-3 text-right font-semibold">{t("invoice.total")}</Text></Column>
                <Column className="w-28 text-right"><Text className="mb-0 mt-3 text-lg font-bold text-slate-900">{money(total, props.currency)}</Text></Column>
              </Row>
            </Section>

            <Section className="mt-8 text-center">
              <Link
                href={props.paymentUrl}
                className="rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white no-underline"
              >
                {t("invoice.payNow")}
              </Link>
              <Text className="mb-0 mt-6 text-xs leading-5 text-slate-500">
                {t("invoice.footer")}
              </Text>
            </Section>
          </Container>
        </Body>
      </Html>
    </Tailwind>
  );
}
