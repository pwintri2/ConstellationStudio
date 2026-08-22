import { describe, expect, it } from "vitest";
import { MAX_LENGTHS } from "../src/app/constants.js";
import { validateFigureInput, validateQuestion } from "../src/utils/validation.js";

describe("input validation", () => {
  it("rejects an empty figure name", () => {
    const result = validateFigureInput({
      name: "   ",
      type: "Person",
      description: "",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.name).toMatch(/name/i);
  });

  it("rejects overly long names and descriptions", () => {
    const result = validateFigureInput({
      name: "n".repeat(MAX_LENGTHS.name + 1),
      type: "Feeling",
      description: "d".repeat(MAX_LENGTHS.description + 1),
    });
    expect(result.valid).toBe(false);
    expect(result.errors.name).toMatch(/characters/i);
    expect(result.errors.description).toMatch(/characters/i);
  });

  it("rejects empty and overly long interview questions", () => {
    expect(validateQuestion(" ").valid).toBe(false);
    expect(validateQuestion("q".repeat(MAX_LENGTHS.question + 1)).valid).toBe(
      false,
    );
  });
});
