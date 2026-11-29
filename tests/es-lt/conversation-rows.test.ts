import "../conversation-rows.test";
import { expect, it } from "vitest";
import { L } from "../../src/ui/i18n";

it("labels the reading controls in the learner's Lithuanian", () => {
  for (const label of ["Rodyti visą tekstą ↓", "Rodyti atsakymus ↓", "Daugiau atsakymų ↓", "↑ Ankstesni atsakymai", "Praktikuotis"]) {
    expect(L(label)).toBe(label);
  }
  expect(L("Rodyti visą tekstą (dar 1 sakinys) ↓")).toBe("Rodyti visą tekstą (dar 1 sakinys) ↓");
  expect(L("Rodyti visą tekstą (dar {n} sakiniai) ↓", { n: 3 })).toBe("Rodyti visą tekstą (dar 3 sakiniai) ↓");
  expect(L("Rodyti visą tekstą (dar {n} sakinių) ↓", { n: 12 })).toBe("Rodyti visą tekstą (dar 12 sakinių) ↓");
});
