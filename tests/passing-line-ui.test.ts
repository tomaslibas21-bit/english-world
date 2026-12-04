import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PassingLine } from "../src/game/life/passingLine";
import { PassingLineClose, PassingLinePin, PassingLineTap } from "../src/ui/PassingLineTap";
import { ReactBubble } from "../src/ui/ReactBubble";
import { Icon } from "../src/ui/icons";
import { StreetBubbles } from "../src/ui/street/StreetBubbles";
import { StreetLight } from "../src/ui/street/StreetLight";
import { TownToast } from "../src/ui/Toasts";
import { useStreet } from "../src/game/street/StreetLife";

// Read current external state for static rendering and direct button-event checks.
vi.mock("react", async (load) => {
  const actual = await load<typeof import("react")>();
  return { ...actual, useSyncExternalStore: (_subscribe: unknown, getSnapshot: () => unknown) => getSnapshot() };
});

vi.mock("../src/game/street/StreetLife", async (load) => {
  const actual = await load<typeof import("../src/game/street/StreetLife")>();
  type State = ReturnType<typeof actual.useStreet.getState>;
  return { ...actual, useStreet: Object.assign((select: (state: State) => unknown) => select(actual.useStreet.getState()), actual.useStreet) };
});

afterEach(() => useStreet.setState({ bubble: null, lightChatter: null }));

describe("passing-line controls", () => {
  it("shows a decorative 15px pushpin only while pinned, with its own house-style geometry", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    const render = () => renderToStaticMarkup(createElement(PassingLinePin, { line }));
    expect(render()).toBe("");
    line.tap();
    const markup = render();
    expect(markup).toContain('class="ui-icon passing-line-pin"');
    expect(markup).toContain('width="15" height="15"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('focusable="false"');
    expect(markup).toContain('stroke-width="1.75"');
    expect(markup).toContain('stroke-linecap="round"');
    expect(markup).toContain('stroke-linejoin="round"');
    expect(markup).not.toContain("aria-label");
    expect(markup).not.toContain("<title");
    const pushpin = renderToStaticMarkup(createElement(Icon, { name: "pushpin" }));
    const mapMarker = renderToStaticMarkup(createElement(Icon, { name: "pin" }));
    expect(pushpin).not.toBe(mapMarker);
    line.dismiss();
    expect(render()).toBe("");
  });

  it.each(["reaction", "street", "light", "toast"] as const)("places one pushpin before the first English row in %s", (surface) => {
    const passing = new PassingLine("Hey!", "Labas!", 0);
    const line = { key: "line", sentence: { en: "Hey!", nat: "Labas!", say: "Hey!", units: [] }, voice: "voice", gender: "f" as const };
    useStreet.setState({
      bubble: { key: 1, id: "test", line, passing, anchor: null, translated: false, translate() {} },
      lightChatter: { key: 1, lines: [line], passing: [passing], play() {}, dismiss() {} },
    });
    const renderers = {
      reaction: () => renderToStaticMarkup(createElement(ReactBubble, {
        line: { id: 1, kind: "bump", text: "Hey!", lt: "Labas!", speaker: "walker:1", passing },
      })),
      street: () => renderToStaticMarkup(createElement(StreetBubbles)),
      light: () => renderToStaticMarkup(createElement(StreetLight)),
      toast: () => renderToStaticMarkup(createElement(TownToast, {
        toast: { id: 1, kind: "info", title: "Hey!", body: "Labas!", phrase: { en: "Hey!", lt: "Labas!" }, passing },
      })),
    };
    expect(renderers[surface]()).not.toContain("passing-line-pin");
    passing.tap();
    const markup = renderers[surface]();
    expect(markup.match(/class="ui-icon passing-line-pin"/g)).toHaveLength(1);
    // The pin is the first thing inside the English row, before its words (the NPC caption wraps them in unit spans).
    expect(markup).toMatch(/<(?:span|b)(?: class="[^"]*")? lang="en"><svg class="ui-icon passing-line-pin"[^>]*>[\s\S]*?<\/svg>(?:<span[^>]*>)*Hey!</);
    const lt = markup.indexOf('lang="lt"');
    if (lt >= 0) expect(markup.indexOf("passing-line-pin")).toBeLessThan(lt);
  });

  it("shows the separate, labelled close action only while pinned", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    const render = () => renderToStaticMarkup(createElement(PassingLineClose, { line, onDismiss() {} }));
    expect(render()).toBe("");
    line.tap();
    const markup = render();
    expect(markup).toContain('data-passing-close="true"');
    expect(markup).toContain('aria-label="Uždaryti"');
    expect(markup).toContain('title="Uždaryti"');
    expect(markup).toContain('width="16"');
    line.dismiss();
    expect(render()).toBe("");
  });

  it("keeps the second body tap and the close action as independent dismissal paths", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    const onTap = vi.fn();
    const body = PassingLineTap({ line, className: "body", onTap });
    body.props.onClick();
    expect(onTap).toHaveBeenLastCalledWith("pin");
    expect(line.pinned).toBe(true);
    body.props.onClick();
    expect(onTap).toHaveBeenLastCalledWith("dismiss");
    expect(line.dismissed).toBe(true);

    const pinned = new PassingLine("Hey!", "Labas!", 0);
    pinned.tap();
    const onDismiss = vi.fn(), stopPropagation = vi.fn();
    const close = PassingLineClose({ line: pinned, onDismiss })!;
    close.props.onClick({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(pinned.dismissed).toBe(true);
  });

  it("renders the reaction's controls without nesting buttons", () => {
    const passing = new PassingLine("Hey!", "Labas!", 0);
    const line = { id: 1, kind: "bump" as const, text: "Hey!", lt: "Labas!", speaker: "walker:1", passing };
    const render = () => renderToStaticMarkup(createElement(ReactBubble, { line }));
    expect(render()).not.toContain("data-passing-close");
    passing.tap();
    const markup = render();
    expect(markup).toContain('data-passing-pinned="true"');
    expect(markup).toContain("data-phrase-save");
    expect(markup).toContain("data-passing-close");
    expect(markup).toContain('class="street-tr"');
    expect(markup).toContain('class="ipa"');
    // Body, LT and IPA toggles, save, and close.
    expect(markup.match(/<button /g)).toHaveLength(5);
    expect(markup).toMatch(/<div class="npc-caption-tools"><button [^>]*>LT<\/button><button [^>]*>IPA<\/button><\/div>/);
    expect(markup).not.toMatch(/<button\b[^>]*>(?:(?!<\/button>).)*<button\b/s);
    expect(passing.pinned).toBe(true);
    expect(passing.dismissed).toBe(false);
  });
});
