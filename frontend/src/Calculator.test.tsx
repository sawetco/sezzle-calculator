import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import Calculator from "./Calculator";

const request = vi.fn<typeof fetch>();
const display = () => screen.getByRole("status", { name: "Calculator display" });
const button = (name: string) => screen.getByRole("button", { name });
const body = (index = 0) => JSON.parse(String(request.mock.calls[index]?.[1]?.body));

beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset());
  render(<Calculator />);
});

it("submits the selected operation with signed decimal operands and announces the server value", async () => {
  const user = userEvent.setup();
  request.mockResolvedValue(Response.json({ result: 42.75 }));
  for (const name of ["Change sign", "Decimal point", "5", "Multiply", "3", "Equals"]) {
    await user.click(button(name));
  }
  expect(request).toHaveBeenCalledExactlyOnceWith(
    "/api/v1/calculate",
    expect.objectContaining({
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }),
  );
  expect(body()).toEqual({ operation: "multiply", a: -0.5, b: 3 });
  expect(display()).toHaveAttribute("aria-live", "polite");
  expect(display()).toHaveTextContent("42.75");
  expect(screen.getByText("(-0.5) × 3 =")).toBeVisible();
  await user.click(button("7"));
  expect(display()).toHaveTextContent(/^7$/);
});

it.each([
  ["0+0{Enter}", { operation: "add", a: 0, b: 0 }],
  ["3--2=", { operation: "subtract", a: 3, b: -2 }],
  ["3*-2.5=", { operation: "multiply", a: 3, b: -2.5 }],
  ["-3/2=", { operation: "divide", a: -3, b: 2 }],
  ["2^-3=", { operation: "power", a: 2, b: -3 }],
  ["0R", { operation: "sqrt", a: 0 }],
  ["25,5%", { operation: "percent", a: 25.5 }],
] as const)("maps %s to one API request", async (keys, expected) => {
  request.mockResolvedValue(Response.json({ result: 0 }));
  await userEvent.keyboard(keys);
  expect(request).toHaveBeenCalledTimes(1);
  expect(body()).toEqual(expected);
  expect(display()).toHaveTextContent(/^0$/);
});

it("edits incomplete numbers, ignores repeated decimal points and replaces an operator", async () => {
  const user = userEvent.setup();
  await user.keyboard("00.2.59{Backspace}n");
  expect(display()).toHaveTextContent("−0.25");
  await user.keyboard("+/");
  expect(button("Divide")).toHaveAttribute("aria-pressed", "true");
  expect(button("Add")).toHaveAttribute("aria-pressed", "false");
  await user.keyboard("{Backspace}");
  expect(display()).toHaveTextContent("−0.25");
  expect(button("Divide")).toHaveAttribute("aria-pressed", "false");
  await user.keyboard("{Escape}");
  expect(display()).toHaveTextContent(/^0$/);
  expect(request).not.toHaveBeenCalled();
});

it.each([
  ["{Enter}", "Enter a number first."],
  ["-r", "Enter a number first."],
  ["5=", "Choose an operation."],
  ["0+=", "Enter the second number."],
  ["1234567890123456", "Enter up to 15 digits."],
])("blocks incomplete or excessive input %s", async (keys, message) => {
  await userEvent.keyboard(keys);
  expect(screen.getByRole("alert")).toHaveTextContent(message);
  expect(request).not.toHaveBeenCalled();
});

it("ignores browser shortcuts, unsupported keys and held operators", () => {
  fireEvent.keyDown(window, { key: "r", ctrlKey: true });
  fireEvent.keyDown(window, { key: "+", repeat: true });
  fireEvent.keyDown(window, { key: "q" });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(request).not.toHaveBeenCalled();
});

it("uses the unrounded API response for the next operation", async () => {
  const user = userEvent.setup();
  request
    .mockResolvedValueOnce(Response.json({ result: 0.30000000000000004 }))
    .mockResolvedValueOnce(Response.json({ result: 3 }));
  await user.keyboard(".1+.2*");
  expect(button("Multiply")).toHaveAttribute("aria-pressed", "true");
  await user.keyboard("10=");
  expect(body(1)).toEqual({ operation: "multiply", a: 0.30000000000000004, b: 10 });
  expect(display()).toHaveTextContent(/^3$/);
});

it("can transform the second operand before submitting a binary operation", async () => {
  const user = userEvent.setup();
  request
    .mockResolvedValueOnce(Response.json({ result: 0.25 }))
    .mockResolvedValueOnce(Response.json({ result: 50 }));
  await user.keyboard("200*25%");
  expect(body()).toEqual({ operation: "percent", a: 25 });
  await user.keyboard("{Enter}");
  expect(body(1)).toEqual({ operation: "multiply", a: 200, b: 0.25 });
  expect(display()).toHaveTextContent("50");
});

it("prevents double submits, allows cancellation and ignores a late success during a newer request", async () => {
  const user = userEvent.setup();
  const first = Promise.withResolvers<Response>();
  const next = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(first.promise).mockReturnValueOnce(next.promise);
  await user.keyboard("1+2==9");
  expect(screen.getByText("Working")).toBeVisible();
  expect(button("Equals")).toHaveAttribute("aria-disabled", "true");
  await user.click(button("Equals"));
  expect(request).toHaveBeenCalledTimes(1);
  await user.click(button("AC (All clear)"));
  expect(request.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  await user.keyboard("9-4=");
  await act(async () => first.resolve(Response.json({ result: 3 })));
  expect(screen.getByText("Working")).toBeVisible();
  expect(display()).toHaveTextContent(/^4$/);
  expect(request).toHaveBeenCalledTimes(2);
  await act(async () => next.resolve(Response.json({ result: 5 })));
  expect(display()).toHaveTextContent(/^5$/);
  expect(button("Equals")).toHaveAttribute("aria-disabled", "false");
});

it("discards failures after a reset", async () => {
  const slow = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(slow.promise);
  await userEvent.keyboard("4r{Escape}8");
  await act(async () => slow.reject(new TypeError("offline")));
  expect(display()).toHaveTextContent(/^8$/);
  expect(screen.queryByRole("alert")).toBeNull();
});

it("shows API validation errors and lets the user correct the operand", async () => {
  request
    .mockResolvedValueOnce(
      Response.json(
        { error: { code: "division_by_zero", message: "cannot divide by zero" } },
        { status: 422 },
      ),
    )
    .mockResolvedValueOnce(Response.json({ result: 4 }));
  await userEvent.keyboard("8/0=");
  expect(await screen.findByRole("alert")).toHaveTextContent("Cannot divide by zero");
  await userEvent.keyboard("2=");
  expect(body(1)).toEqual({ operation: "divide", a: 8, b: 2 });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(display()).toHaveTextContent(/^4$/);
});

it("retains the operands and retries after a network failure", async () => {
  request
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(Response.json({ result: 9 }));
  await userEvent.keyboard("3^2=");
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach");
  await userEvent.keyboard("{Enter}");
  expect(body(1)).toEqual(body());
  await waitFor(() => expect(display()).toHaveTextContent(/^9$/));
});

it.each([
  new Response("unavailable", { status: 502 }),
  Response.json({ result: "0" }),
  new Response('{"result":1e999}'),
])("rejects a malformed or non-numeric server reply %#", async (response) => {
  request.mockResolvedValueOnce(response);
  await userEvent.keyboard("3+1=");
  expect(await screen.findByRole("alert")).toHaveTextContent("Invalid server response");
  expect(display()).toHaveTextContent(/^1$/);
});

it("supports keyboard activation of a focused button and Enter after pointer entry", async () => {
  const user = userEvent.setup();
  request.mockResolvedValueOnce(Response.json({ result: 25 }));
  button("5").focus();
  await user.keyboard("{Enter}");
  await user.click(button("xʸ (Power)"));
  await user.click(button("2"));
  await user.keyboard("{Enter}");
  expect(body()).toEqual({ operation: "power", a: 5, b: 2 });
  expect(display()).toHaveTextContent(/^25$/);
});

it("keeps scientific results intact when changing sign, then replaces them on digit entry", async () => {
  request.mockResolvedValueOnce(Response.json({ result: 1e-12 }));
  await userEvent.keyboard("10^-12=n");
  expect(display()).toHaveTextContent("−1e-12");
  await userEvent.keyboard("6");
  expect(display()).toHaveTextContent(/^6$/);
});

it("keeps one alert outside the display across unchanged input and a failed retry", async () => {
  const failure = () =>
    Response.json({ error: { message: "cannot divide by zero" } }, { status: 422 });
  const retry = Promise.withResolvers<Response>();
  request.mockResolvedValueOnce(failure()).mockReturnValueOnce(retry.promise);
  const user = userEvent.setup();
  await user.keyboard("8/0=");
  const notice = await screen.findByRole("alert");
  expect(screen.getByRole("region", { name: "Display" })).not.toContainElement(notice);
  await user.keyboard("0=");
  expect(screen.getByRole("alert")).toBe(notice);
  expect(notice).toHaveTextContent("Cannot divide by zero");
  await act(async () => retry.resolve(failure()));
  expect(screen.getByRole("alert")).toBe(notice);
  await user.keyboard("2");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(notice).toHaveAttribute("aria-hidden", "true");
});

it("keeps the live value current through grouping, repeated backspaces and immediate re-entry", async () => {
  await userEvent.keyboard("11111");
  expect(display()).toHaveTextContent("11,111");
  for (const text of ["1,111", "111", "11"]) {
    fireEvent.keyDown(window, { key: "Backspace", repeat: true });
    expect(display().textContent).toBe(text);
  }
  await userEvent.keyboard("22");
  expect(display().textContent).toBe("1,122");
  expect(screen.getAllByRole("status")).toHaveLength(1);
  expect(request).not.toHaveBeenCalled();
});

it("keeps a missing operand error on repeated operator selection until reset", async () => {
  await userEvent.keyboard("5+{Enter}+");
  expect(screen.getByRole("alert")).toHaveTextContent("Enter the second number.");
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(display().textContent).toBe("0");
  expect(request).not.toHaveBeenCalled();
});

it("animates edits only, cancelling stale motion and respecting reduced motion", async ({
  onTestFinished,
}) => {
  // jsdom has no Web Animations API. Simulate a running transition and a
  // fixed-width row so this test can exercise the interrupt and shift paths.
  const animate = vi.fn();
  const cancel = vi.fn();
  let reduced = false;
  vi.stubGlobal("matchMedia", () => ({ matches: !reduced }));
  Object.assign(Element.prototype, { animate, getAnimations: () => [{ cancel }] });
  const width = vi
    .spyOn(HTMLElement.prototype, "offsetWidth", "get")
    .mockImplementation(function (this: HTMLElement) {
      return this.childElementCount * 20;
    });
  onTestFinished(() => {
    width.mockRestore();
    Reflect.deleteProperty(Element.prototype, "animate");
    Reflect.deleteProperty(Element.prototype, "getAnimations");
  });

  const user = userEvent.setup();
  await user.keyboard("12");
  expect(animate.mock.contexts.at(-1)).toHaveTextContent("2");
  expect(cancel).toHaveBeenCalled();
  await user.keyboard("{Backspace}");
  expect(display().textContent).toBe("1");
  expect(animate.mock.contexts.at(-1)).toHaveTextContent("2");
  expect(animate.mock.lastCall?.[0].at(-1)).toMatchObject({ opacity: 0 });

  request.mockResolvedValueOnce(Response.json({ result: 1 }));
  animate.mockClear();
  await user.keyboard("r");
  expect(screen.getByText("Result")).toBeVisible();
  expect(animate).not.toHaveBeenCalled();
  reduced = true;
  await user.keyboard("123{Backspace}");
  expect(display().textContent).toBe("12");
  expect(animate).not.toHaveBeenCalled();
});
