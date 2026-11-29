import { describe, expect, it } from "vitest";
import { assess } from "../../tools/hear-check/matcher";
import type { LearnerLine } from "../../tools/hear-check/paths";

const row: LearnerLine = {
  town: "pc", situation: "p27-meeting", id: "test:reason", text: "Muchos de nuestros clientes tienen más de sesenta años.",
  say: "Muchos de nuestros clientes tienen más de sesenta años.", audioKey: "test", clip: null, options: [], inScope: true,
  context: { sim: 0, seed: 1, gender: "f", prefix: ["No estoy muy seguro de eso.", "Perdón, ¿puedo interrumpir un momento?"] },
};

describe("hear-check compares the conversation's meaning", () => {
  it("accepts the same quantity when the digit branch captures an additional slot", () => {
    expect(assess(row, { audioKey: "test", text: "Muchos de nuestros clientes tienen más de 60 años." }, { rule: false, forms: false }).outcome).toBe("accepted");
  });
  it("counts a different quantity as a different answer", () => {
    expect(assess(row, { audioKey: "test", text: "Muchos de nuestros clientes tienen más de 70 años." }, { rule: true, forms: true }).outcome).toBe("different");
  });
  it("keeps the observed probada/aprobada form scoped to the complete line", () => {
    const expected = "Con todo respeto, no lo tengo tan claro. Todavía no está probada.";
    const offered = { ...row, text: expected, say: expected, options: [expected, "Cuatro días no son suficientes."] };
    const transcript = { audioKey: "test", text: "Con todo respeto, no lo tengo tan claro. Todavía no está aprobada." };
    expect(assess(offered, transcript, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(offered, transcript, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(offered, { ...transcript, text: transcript.text.replace("Todavía no", "Todavía") }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });

  it("counts a different literal offered wording even when the intent agrees", () => {
    const expected = "Con todo respeto, no lo tengo tan claro. Todavía no está probada.";
    const other = "Todavía no está probada.";
    const offered = { ...row, text: expected, say: expected, options: [expected, other] };
    expect(assess(offered, { audioKey: "test", text: other }, { rule: true, forms: true }).outcome).toBe("different");
  });
  it("tracks the observed las cinco form without changing the ball or pocket", () => {
    const expected = "La cinco, a la esquina de allá, a la derecha.";
    const line: LearnerLine = { ...row, situation: "x11-billar", text: expected, say: expected, options: [expected],
      context: { matcher: "billiards", options: [{ id: "5:fr", text: expected }] } };
    const text = "Las cinco, a la esquina de allá, a la derecha.";
    expect(assess(line, { audioKey: "test", text }, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(line, { audioKey: "test", text }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: text.replace("cinco", "seis") }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });

  it("accepts the observed A, 6 rendering while preserving the pocket", () => {
    const expected = "La seis, a la esquina de acá, a la izquierda.";
    const line: LearnerLine = { ...row, situation: "x11-billar", text: expected, say: expected, options: [expected],
      context: { matcher: "billiards", options: [{ id: "6:nl", text: expected }] } };
    const text = "La A, 6, a la esquina de acá, a la izquierda.";
    expect(assess(line, { audioKey: "test", text }, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(line, { audioKey: "test", text }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: text.replace("6,", "7,") }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });

  it("keeps the surf homophone form inside its offered response", () => {
    const expected = "Miré los pies.";
    const other = "Miré el agua.";
    const line: LearnerLine = { ...row, situation: "x01-surf", text: expected, say: expected, options: [expected, other],
      context: { matcher: "surf", options: [{ id: "feet", text: expected }, { id: "water", text: other }] } };
    expect(assess(line, { audioKey: "test", text: "Miré lo pies." }, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(line, { audioKey: "test", text: "Miré lo pies." }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "No miré lo pies." }, { rule: true, forms: true }).outcome).not.toBe("accepted");
    expect(assess(line, { audioKey: "test", text: other }, { rule: true, forms: true }).outcome).toBe("different");
  });

});
