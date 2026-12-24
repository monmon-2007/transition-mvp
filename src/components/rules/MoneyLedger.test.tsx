import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PlanInputs } from "@/lib/planInputs";
import { MoneyLedger } from "./MoneyLedger";

const render = (plan: PlanInputs, onBrief?: boolean) =>
  renderToStaticMarkup(<MoneyLedger plan={plan} separation={null} onBrief={onBrief} />);

describe("money ledger wording", () => {
  it("points at the cards above only where there are cards above", () => {
    expect(render({})).toContain("Fill in the cards above");
    expect(render({}, true)).not.toContain("cards above");
    expect(render({ severanceGross: 24000 }, true)).not.toContain("cards above");
  });

  it("links the brief's empty section to the pages that fill it, and leaves it out of the printout", () => {
    const html = render({}, true);
    expect(html).toContain('href="/app/money"');
    expect(html).toContain('href="/app/deadlines"');
    expect(html).toContain("print:hidden");
  });

  it("prints the brief's section once it has an item", () => {
    const html = render({ severanceGross: 24000 }, true);
    expect(html).not.toContain("print:hidden");
    expect(html).not.toContain("Nothing entered yet");
  });
});
