import "../conversation-rows.test";
import { expect, it } from "vitest";
import { L } from "../../src/ui/i18n";

it("labels the reading controls in the learner's English", () => {
  expect(L("Rodyti visą tekstą ↓")).toBe("Show full text ↓");
  expect(L("Rodyti atsakymus ↓")).toBe("Show replies ↓");
  expect(L("Daugiau atsakymų ↓")).toBe("More replies ↓");
});
