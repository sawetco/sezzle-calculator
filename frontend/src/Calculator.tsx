import { useEffect, useEffectEvent, useRef, useState } from "react";
import { isBinary, operators } from "./api";
import NumberDisplay from "./NumberDisplay";
import { isDigit, type Key, useCalculator } from "./useCalculator";

const backspace = (
  <svg
    aria-hidden="true"
    width="26"
    height="24"
    viewBox="0 0 26 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H10a2 2 0 0 1-1.5-.7L2 12l6.5-7.3A2 2 0 0 1 10 4Z" />
    <path d="m13 9 6 6m0-6-6 6" />
  </svg>
);

const keys: [Key, React.ReactNode?, string?][] = [
  ["clear", "AC", "AC (All clear)"],
  ["sign", "±", "Change sign"],
  ["percent", "%", "Percent"],
  ["backspace", backspace, "Backspace"],
  ["power", "xʸ", "xʸ (Power)"],
  ["sqrt", "√", "Square root"],
  ["divide", operators.divide, "Divide"],
  ["multiply", operators.multiply, "Multiply"],
  ["7"],
  ["8"],
  ["9"],
  ["subtract", operators.subtract, "Subtract"],
  ["4"],
  ["5"],
  ["6"],
  ["add", operators.add, "Add"],
  ["1"],
  ["2"],
  ["3"],
  ["equals", "=", "Equals"],
  ["0"],
  [".", ".", "Decimal point"],
];

const shortcuts: Record<string, Key> = {
  "+": "add",
  "-": "subtract",
  "*": "multiply",
  "/": "divide",
  "^": "power",
  r: "sqrt",
  "%": "percent",
  n: "sign",
  ".": ".",
  ",": ".",
  Enter: "equals",
  "=": "equals",
  Escape: "clear",
  Delete: "clear",
  Backspace: "backspace",
};

function ErrorNotice({ message }: { message: string }) {
  // Retain the text through the exit, but remove the alert from the accessibility tree immediately.
  const [last, setLast] = useState(message);
  if (message && message !== last) setLast(message);

  return (
    <div className="notice" role={message ? "alert" : undefined} aria-hidden={!message}>
      <svg
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="8" />
        <path d="M10 6v4.5M10 14h.01" />
      </svg>
      {last}
    </div>
  );
}

export default function Calculator() {
  const { press, pending, error, value, change, expression, selected, isResult } =
    useCalculator();
  const dialog = useRef<HTMLDialogElement>(null);
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      dialog.current?.open ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing
    )
      return;
    if (event.key === "Enter" && event.target instanceof HTMLButtonElement) return;
    const key = isDigit(event.key)
      ? event.key
      : shortcuts[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!key) return;
    event.preventDefault();
    if (event.repeat && key !== "backspace") return;
    if (event.target instanceof HTMLButtonElement) event.target.blur();
    press(key);
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="calculator">
      <ErrorNotice message={error} />
      <header>
        <h1>
          <img src="/mark.svg" alt="" width="27" height="27" />
          Calculator
        </h1>
        <button
          type="button"
          className="shortcuts"
          aria-label="Keyboard shortcuts"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <rect x="2" y="5" width="20" height="14" rx="3" />
            <path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M9 15h6" />
          </svg>
          Shortcuts
        </button>
      </header>
      <section className="screen" aria-label="Display" aria-busy={pending}>
        <div className="readout">
          <span className="mode" aria-live="polite">
            {pending ? "Working" : isResult ? "Result" : "Input"}
          </span>
          <span className={expression.length > 17 ? "expression long" : "expression"}>
            {expression}
          </span>
        </div>
        <NumberDisplay value={value} change={change} />
      </section>
      <div className="keypad">
        {keys.map(([key, symbol, label]) => (
          <button
            type="button"
            key={key}
            data-key={key}
            className={
              isBinary(key) && key !== "power"
                ? "operator"
                : !isDigit(key) && key !== "."
                  ? "function"
                  : "digit"
            }
            aria-label={label}
            aria-pressed={isBinary(key) ? selected === key : undefined}
            aria-disabled={pending && key !== "clear"}
            onClick={(event) => {
              // A pointer click should leave Enter available for Equals.
              if (event.detail > 0) event.currentTarget.blur();
              press(key);
            }}
          >
            {symbol ?? key}
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="help-title">
        <form method="dialog">
          <h2 id="help-title">Keyboard shortcuts</h2>
          <button type="submit" className="close" aria-label="Close">
            ×
          </button>
        </form>
        <dl>
          {Object.entries({
            "Basic operations": "+ − * /",
            "Raise to a power": "^",
            "Square root": "R",
            "Percent (divide by 100)": "%",
            "Change sign": "N",
            "Erase last digit": "Backspace",
            "All clear": "Esc",
            Calculate: "Enter or =",
          }).map(([action, shortcut]) => (
            <div key={action}>
              <dt>{action}</dt>
              <dd>{shortcut}</dd>
            </div>
          ))}
        </dl>
      </dialog>
    </main>
  );
}
