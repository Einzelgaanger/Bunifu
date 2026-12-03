export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[<>]/g, "")
    .replace(/javascript:/gi, "")
    .trim()
    .slice(0, maxLen);
}

export function pickFields<T extends Record<string, unknown>>(
  payload: Record<string, unknown>,
  allowed: (keyof T)[]
): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const key of allowed) {
    if (payload[key as string] !== undefined) {
      result[key as string] = payload[key as string];
    }
  }
  return result as Partial<T>;
}
