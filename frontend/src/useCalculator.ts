import { useEffect, useRef, useState } from "react";
import {
  type Binary,
  type Calculation,
  CalculationError,
  calculate,
  isBinary,
  operators,
} from "./api";

// Strings are editable input. Numbers are results, replaced by the next digit.
type Entry = string | number;
export type DigitChange = "insert" | "delete";

type Draft = {
  change?: DigitChange;
  entry: Entry;
  binary?: { left: Entry; operation: Binary };
  equation?: string;
};

type Digit = `${number}`;
export function isDigit(key: string): key is Digit {
  return /^\d$/.test(key);
}

export type Key =
  Binary | "sqrt" | "percent" | "sign" | "clear" | "backspace" | "equals" | "." | Digit;

const empty: Draft = { entry: "" };
const maxDigits = 15;

function append(entry: string, key: string) {
  if (key === ".") {
    if (entry.includes(".")) return entry;
    return entry === "" || entry === "-" ? `${entry}0.` : `${entry}.`;
  }
  return entry.replace(/^(-?)0$/, "$1") + key;
}

function signed(entry: Entry) {
  const text = String(entry);
  const toggled = text.startsWith("-") ? text.slice(1) : `-${text}`;
  return typeof entry === "number" ? Number(toggled) : toggled;
}

function operand(value: Entry) {
  return String(value).startsWith("-") ? `(${value})` : String(value);
}

export function useCalculator() {
  const [draft, setDraft] = useState<Draft>(empty);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const active = useRef<AbortController | null>(null);
  const { entry, binary, equation } = draft;
  const prefix = binary ? `${operand(binary.left)} ${operators[binary.operation]}` : "";

  useEffect(() => () => active.current?.abort(), []);

  async function submit(input: Calculation, label: string, next?: Binary) {
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    try {
      const value = await calculate(input, controller.signal);
      if (controller.signal.aborted) return;
      setError("");
      if (next) {
        setDraft({ entry: "", binary: { left: value, operation: next } });
      } else {
        // A unary operation can also transform the right side of a pending pair.
        setDraft({ entry: value, equation: label, binary: "b" in input ? undefined : binary });
      }
    } catch (cause) {
      if (controller.signal.aborted) return;
      setError(
        cause instanceof CalculationError
          ? cause.message
          : "Could not reach the calculator. Try again.",
      );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }

  function edit(next: Draft) {
    if (entry === next.entry && binary === next.binary) return;
    setError("");
    setDraft(next);
  }

  function press(key: Key) {
    if (key === "clear") {
      active.current?.abort();
      active.current = null;
      setPending(false);
      setDraft(empty);
      setError("");
      return;
    }
    if (active.current) return;

    if (key === "backspace") {
      if (typeof entry === "number") edit({ entry: "", binary });
      else if (entry === "" && binary) edit({ entry: binary.left });
      else edit({ entry: entry.slice(0, -1), binary, change: "delete" });
    } else if (key === "sign" || (key === "subtract" && entry === "")) {
      edit({ entry: signed(entry), binary });
    } else if (key === "." || isDigit(key)) {
      const value = append(typeof entry === "number" ? "" : entry, key);
      if (value.replace(/\D/g, "").length > maxDigits) {
        setError(`Enter up to ${maxDigits} digits.`);
        return;
      }
      edit({ entry: value, binary, change: "insert" });
    } else if (entry === "" && binary && isBinary(key)) {
      if (key !== binary.operation) edit({ entry: "", binary: { ...binary, operation: key } });
    } else if (entry === "" || !Number.isFinite(Number(entry))) {
      setError(binary ? "Enter the second number." : "Enter a number first.");
    } else if (key === "sqrt" || key === "percent") {
      const label = key === "sqrt" ? `√(${entry})` : `${entry}%`;
      void submit({ operation: key, a: Number(entry) }, label);
    } else if (binary) {
      void submit(
        { operation: binary.operation, a: Number(binary.left), b: Number(entry) },
        `${prefix} ${operand(entry)}`,
        key === "equals" ? undefined : key,
      );
    } else if (key !== "equals") {
      edit({ entry: "", binary: { left: entry, operation: key } });
    } else if (typeof entry !== "number") {
      setError("Choose an operation.");
    }
  }

  return {
    press,
    pending,
    error,
    value: String(entry === "" ? (binary?.left ?? "0") : entry),
    change: draft.change,
    expression: prefix || (equation ? `${equation} =` : ""),
    selected: binary?.operation,
    isResult: typeof entry === "number" && !binary,
  };
}
