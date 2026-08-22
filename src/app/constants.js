export const APP_VERSION = 2;

export const BOARD_BOUNDS = Object.freeze({
  minX: 10,
  maxX: 90,
  minY: 14,
  maxY: 86,
});

export const FIGURE_TYPES = Object.freeze([
  "Person",
  "Animal",
  "Object",
  "Feeling",
  "Place or idea",
]);

export const FIGURE_COLORS = Object.freeze([
  "coral",
  "teal",
  "gold",
  "violet",
  "rose",
  "sky",
]);

export const MAX_LENGTHS = Object.freeze({
  name: 80,
  description: 360,
  question: 500,
  focusNote: 800,
  generatedText: 4_000,
  interviewHistory: 12,
  figures: 60,
});

export const PROVIDERS = Object.freeze({
  openai: {
    name: "OpenAI",
    model: "gpt-5.6",
    keyLabel: "OpenAI API key",
    keyPlaceholder: "sk-…",
  },
  grok: {
    name: "Grok by xAI",
    model: "grok-4.3",
    keyLabel: "xAI API key",
    keyPlaceholder: "xai-…",
  },
  deepseek: {
    name: "DeepSeek",
    model: "deepseek-v4-flash",
    keyLabel: "DeepSeek API key",
    keyPlaceholder: "sk-…",
  },
  gemini: {
    name: "Gemini",
    model: "gemini-2.5-flash-lite",
    keyLabel: "Gemini API key",
    keyPlaceholder: "AIza…",
  },
});
