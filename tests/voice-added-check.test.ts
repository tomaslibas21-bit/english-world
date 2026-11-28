// The added-word rule as Maple Harbor's voice check applies it (tools/voice-batch.ts addedInto: Whisper's hearing and
// Parakeet's pieces; b31, 28 Nov 2026).
import { describe, expect, it } from "vitest";
import { addedInto } from "../tools/voice-batch";

describe("Maple Harbor's check: words the voice added", () => {
  it("marks a clip with an interjection both recognizers heard, though it scores well", () => {
    expect(addedInto("I'm so sorry about that! Let me fix it right away.", "Oh, I'm so sorry about that. Let me fix it right away.",
      ["Oh, I'm so sorry about that. Let me fix it right away."])).toBe("oh");
    expect(addedInto("What would you use it for?", "Um, what would you use it for?", ["Um what would you use it for?"])).toBe("um");
  });
  it("leaves the line's own words and Whisper's echoes alone", () => {
    expect(addedInto("About ninety-two dollars in cash. Okay.", "About $92 in cash. Okay. Okay.", ["About ninety two dollars in cash. Okay."])).toBe("");
    expect(addedInto("A chamomile tea, please.", "Uh, chamomile tea, please.", ["Uh chamomile tea, please,"])).toBe("");
    expect(addedInto("Oh, welcome to the neighborhood!", "Ah, welcome to the neighborhood.", ["Ah, welcome to the neighborhood."])).toBe("");
  });
});
