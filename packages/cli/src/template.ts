import fs from "node:fs";
import path from "node:path";

export function createTemplateFile(emailsDir: string, inputName: string): string {
  const name = inputName.endsWith(".tsx") ? inputName.slice(0, -4) : inputName;
  const segments = name.split(/[\\/]/);
  if (
    !name ||
    segments.some((segment) => !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(segment))
  ) {
    throw new Error(
      "Template name must be a path of letters, numbers, hyphens, or underscores; hidden and parent paths are not allowed"
    );
  }

  const root = path.resolve(emailsDir);
  const file = path.resolve(root, ...segments) + ".tsx";
  const relative = path.relative(root, file);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Template path escapes the configured emails directory");
  }

  const leafName = segments.at(-1)!;
  const words = leafName.match(/[A-Za-z0-9]+/g) ?? [];
  let componentName = words.map((word) => word[0].toUpperCase() + word.slice(1)).join("");
  if (/^[0-9]/.test(componentName)) componentName = `Email${componentName}`;
  const title = words
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

  const source = `import React from "react";
import { Body, Container, Html, Tailwind, Text } from "@react-email/components";

interface ${componentName}Props {
  recipient: string;
}

export const PreviewProps: ${componentName}Props = {
  recipient: "there"
};

export const Description = "${title} email template.";

export const Subject = "${title} from Warhorn";

export default function ${componentName}(props: ${componentName}Props) {
  return (
    <Tailwind>
      <Html>
        <Body className="bg-slate-100 p-8 font-sans text-slate-800">
          <Container className="rounded-xl bg-white p-8">
            <Text className="text-lg font-semibold">
              Hello, {props.recipient}.
            </Text>
          </Container>
        </Body>
      </Html>
    </Tailwind>
  );
}
`;

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, source, { encoding: "utf8", flag: "wx" });
  return file;
}
