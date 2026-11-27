import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { GameExit } from "../src/ui/kit/GameExit";

it("renders a native exit button with the caller's words and controller back action", () => {
  const html = renderToStaticMarkup(createElement(GameExit, { label: "Baigti", corner: true, lang: "lt" }));
  expect(html).toContain('type="button"');
  expect(html).toContain('data-pad-back="true"');
  expect(html).toContain('aria-label="Baigti"');
  expect(html).toContain('class="game-exit game-exit-corner"');
  expect(html).toContain("<span>Baigti</span>");
});

it("preserves the accessible exit wording on a compact icon button", () => {
  const html = renderToStaticMarkup(createElement(GameExit, { label: "Uždaryti", iconOnly: true, "aria-keyshortcuts": "Escape" }));
  expect(html).toContain('title="Uždaryti"');
  expect(html).toContain('aria-label="Uždaryti"');
  expect(html).toContain('aria-keyshortcuts="Escape"');
  expect(html).toContain('class="game-exit game-exit-icon"');
  expect(html).not.toContain("<span>");
});
