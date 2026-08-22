import { FIGURE_TYPES, MAX_LENGTHS } from "../app/constants.js";

export function cleanText(value, maximum = Number.POSITIVE_INFINITY) {
  return String(value ?? "")
    .normalize("NFC")
    // Keep ordinary line breaks and tabs while dropping non-printing controls.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maximum);
}

export function validateFigureInput(input = {}) {
  const values = {
    name: cleanText(input.name, MAX_LENGTHS.name),
    type: FIGURE_TYPES.includes(input.type) ? input.type : FIGURE_TYPES[0],
    description: cleanText(input.description, MAX_LENGTHS.description),
  };
  const errors = {};

  if (!values.name) {
    errors.name = "Give this figure a name.";
  } else if (String(input.name ?? "").trim().length > MAX_LENGTHS.name) {
    errors.name = `Use ${MAX_LENGTHS.name} characters or fewer.`;
  }
  if (String(input.description ?? "").trim().length > MAX_LENGTHS.description) {
    errors.description = `Use ${MAX_LENGTHS.description} characters or fewer.`;
  }

  return { valid: Object.keys(errors).length === 0, values, errors };
}

export function validateQuestion(value) {
  const clean = cleanText(value, MAX_LENGTHS.question);
  if (!clean) {
    return { valid: false, value: "", error: "Write a question first." };
  }
  if (String(value ?? "").trim().length > MAX_LENGTHS.question) {
    return {
      valid: false,
      value: clean,
      error: `Use ${MAX_LENGTHS.question} characters or fewer.`,
    };
  }
  return { valid: true, value: clean, error: "" };
}

export function validateFocusNote(value) {
  const clean = cleanText(value, MAX_LENGTHS.focusNote);
  if (String(value ?? "").trim().length > MAX_LENGTHS.focusNote) {
    return {
      valid: false,
      value: clean,
      error: `Use ${MAX_LENGTHS.focusNote} characters or fewer.`,
    };
  }
  return { valid: true, value: clean, error: "" };
}
