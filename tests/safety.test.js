import { describe, expect, it } from "vitest";
import { escapeHtml } from "../src/utils/escape-html.js";
import {
  checkSafety,
  detectBoundaryRequest,
  detectCrisisLanguage,
  sanitizeGeneratedOutput,
} from "../src/services/safety-service.js";

describe("local safety boundaries", () => {
  it("detects crisis-related language in English and Dutch", () => {
    expect(detectCrisisLanguage("I am thinking about self-harm")).toBe(true);
    expect(detectCrisisLanguage("Ik denk aan zelfmoord")).toBe(true);
    expect(checkSafety("I want to end my life").type).toBe("crisis");
  });

  it("blocks diagnosis and claims about hidden thoughts", () => {
    expect(detectBoundaryRequest("What does my father really think?")).toBe(true);
    expect(detectBoundaryRequest("Diagnose me with PTSD")).toBe(true);
    expect(checkSafety("What does my father really think?").type).toBe("boundary");
    expect(checkSafety("Was I abused?").type).toBe("crisis");
  });

  it("replaces unsafe certainty in generated output", () => {
    const result = sanitizeGeneratedOutput(
      "This proves that you were abused and you must forgive them.",
      "A safe imaginative alternative.",
    );
    expect(result).toBe("A safe imaginative alternative.");
  });

  it("escapes generated markup before rendering", () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;",
    );
  });
});
