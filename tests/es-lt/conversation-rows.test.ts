import "../conversation-rows.test";
import { expect, it } from "vitest";
import { L } from "../../src/ui/i18n";

it("labels the reading controls in the learner's Lithuanian", () => {
  for (const label of ["Rodyti visą tekstą ↓", "Rodyti atsakymus ↓", "Daugiau atsakymų ↓", "↑ Ankstesni atsakymai", "Praktikuotis"]) {
    expect(L(label)).toBe(label);
  }
});
