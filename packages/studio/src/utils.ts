export async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers }
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function errorMessage(reason: unknown): string {
  if (!(reason instanceof Error)) return String(reason);
  try {
    const response = JSON.parse(reason.message) as { message?: string };
    return response.message ?? reason.message;
  } catch {
    return reason.message;
  }
}

export function templateLabel(name: string): string {
  return name.split("/").at(-1) ?? name;
}
