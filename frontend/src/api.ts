export const operators = {
  add: "+",
  subtract: "−",
  multiply: "×",
  divide: "÷",
  power: "^",
} as const;

export type Binary = keyof typeof operators;
export function isBinary(key: string): key is Binary {
  return Object.hasOwn(operators, key);
}

export type Calculation =
  { operation: Binary; a: number; b: number } | { operation: "sqrt" | "percent"; a: number };

const base = (import.meta.env.VITE_API_BASE || "/api/v1").replace(/\/$/, "");

export class CalculationError extends Error {}

export async function calculate(input: Calculation, signal: AbortSignal): Promise<number> {
  const response = await fetch(`${base}/calculate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !Number.isFinite(data?.result)) {
    const message = data?.error?.message;
    if (typeof message === "string" && message) {
      throw new CalculationError(message.charAt(0).toUpperCase() + message.slice(1));
    }
    throw new CalculationError("Invalid server response. Try again.");
  }
  return data.result;
}
