import "../conversation-rows.test";
import { expect, it } from "vitest";
import { L } from "../../src/ui/i18n";

it("labels the reading controls in the learner's English", () => {
  expect(L("Rodyti visą tekstą ↓")).toBe("Show full text ↓");
  expect(L("Rodyti visą tekstą (dar 1 sakinys) ↓")).toBe("Show full text (1 more sentence) ↓");
  expect(L("Rodyti visą tekstą (dar {n} sakiniai) ↓", { n: 2 })).toBe("Show full text (2 more sentences) ↓");
  expect(L("Rodyti visą tekstą (dar {n} sakinių) ↓", { n: 10 })).toBe("Show full text (10 more sentences) ↓");
  expect(L("Rodyti visą tekstą (dar {n} sakinys) ↓", { n: 21 })).toBe("Show full text (21 more sentences) ↓");
  expect(L("Rodyti atsakymus ↓")).toBe("Show replies ↓");
  expect(L("Daugiau atsakymų ↓")).toBe("More replies ↓");
  expect(L("↑ Ankstesni atsakymai")).toBe("↑ Earlier replies");
  expect(L("Praktikuotis")).toBe("Practice");
  expect(L("Praktikuotis: paklausyk ir pakartok garsiai")).toBe("Practice: listen, then say it aloud");
});
