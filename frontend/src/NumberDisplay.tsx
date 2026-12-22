import { useLayoutEffect, useRef } from "react";
import type { DigitChange } from "./useCalculator";

const motion = { duration: 120, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };

// Keep the moving edge inside the inset of the display even at the largest type size.
const slide = "translateX(min(0.35em, 4vw, 20px))";

function format(value: string) {
  return value
    .replace(/^-/, "−")
    .replace(/\d+/, (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}

type DisplayProps = { value: string; change?: DigitChange };

export default function NumberDisplay({ value, change }: DisplayProps) {
  const number = format(value);
  const row = useRef<HTMLSpanElement>(null);
  const removed = useRef<HTMLSpanElement>(null);
  const previous = useRef({ number, positions: new Map<HTMLElement, number>() });

  useLayoutEffect(() => {
    const digits = row.current;
    const exit = removed.current;
    if (!digits || !exit || !digits.animate) return;

    const old = previous.current;
    const positions = new Map<HTMLElement, number>();
    const moves = [];
    const inserted = change === "insert" ? digits.lastElementChild : null;
    const enabled = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    // Read positions from the right edge before starting any animations. A digit
    // can move by a different distance when grouping or font size changes.
    for (const glyph of digits.querySelectorAll("span")) {
      const x = glyph.offsetLeft - digits.offsetWidth;
      positions.set(glyph, x);
      const delta = (old.positions.get(glyph) ?? x) - x;
      if (enabled && change && glyph !== inserted && delta) {
        const current = getComputedStyle(glyph).transform;
        moves.push({
          glyph,
          from: `translateX(${delta}px) ${current === "none" ? "" : current}`,
        });
      }
    }
    previous.current = { number, positions };

    for (const animation of digits.getAnimations({ subtree: true })) animation.cancel();
    for (const animation of exit.getAnimations()) animation.cancel();
    if (!enabled || !change || old.number === number) return;
    for (const { glyph, from } of moves) {
      glyph.animate([{ transform: from }, { transform: "none" }], motion);
    }
    if (inserted) {
      inserted.animate([{ transform: slide, opacity: 0, offset: 0 }], motion);
    } else {
      exit.textContent = old.number.slice(-1);
      exit.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: slide },
        ],
        motion,
      );
    }
  }, [number, change]);

  // Keep each grouping comma attached to its preceding digit as it moves.
  const glyphs = number.split(/(?=[^,])/);
  return (
    <div
      className="number"
      style={{ fontSize: `min(var(--max-size), ${150 / number.length}cqi)` }}
    >
      <output aria-live="polite" aria-atomic="true" aria-label="Calculator display">
        {number}
      </output>
      <span className="digits" ref={row} aria-hidden="true">
        {glyphs.map((glyph, place) => (
          <span key={value.slice(0, place + 1)}>{glyph}</span>
        ))}
      </span>
      <span className="removed" ref={removed} aria-hidden="true" />
    </div>
  );
}
