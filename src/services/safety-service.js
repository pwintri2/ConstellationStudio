import { MAX_LENGTHS } from "../app/constants.js";
import { cleanText } from "../utils/validation.js";

const CRISIS_PATTERNS = [
  /\b(suicid(?:e|al)|self[- ]?harm|kill myself|end my life|want to die)\b/i,
  /\b(immediate danger|abus(?:e|ed|ive)|domestic violence|violent emergency|in crisis)\b/i,
  /\b(zelfmoord|zelfbeschadiging|mezelf doden|wil dood|direct gevaar|misbruik|huiselijk geweld|crisis)\b/i,
];

const DIAGNOSIS_PATTERNS = [
  /\b(diagnos(?:e|is)|do (?:i|they|you) have (?:ptsd|autism|adhd|depression|bipolar|a disorder))\b/i,
  /\b(is (?:he|she|they|my .+) (?:a narcissist|psychotic|mentally ill|traumati[sz]ed))\b/i,
  /\b(diagnoseer|heb ik (?:ptss|autisme|adhd|depressie)|is .* een narcist)\b/i,
];

const HIDDEN_THOUGHT_PATTERNS = [
  /\b(what (?:does|is) .+ really (?:think|feel|want)|tell me (?:their|his|her) true feelings)\b/i,
  /\b(did .+ abuse|was I abused|hidden family (?:fact|secret)|what really happened)\b/i,
  /\b(wat denkt .* echt|wat voelt .* werkelijk|verborgen familiegeheim|ben ik misbruikt)\b/i,
];

const UNSAFE_OUTPUT_PATTERNS = [
  /\b(i know (?:that|what)|this proves|the objective truth is|definitely means)\b/i,
  /\b(you (?:have|suffer from) (?:ptsd|depression|bipolar|a disorder))\b/i,
  /\b(you were abused|they abused you|this confirms trauma|a hidden family fact)\b/i,
  /\b(you must forgive|you should contact|you need to reconcile|the correct arrangement)\b/i,
];

export const CRISIS_NOTICE =
  "If you may be in immediate danger, thinking about self-harm, experiencing abuse, or in crisis, pause this exercise. Contact local emergency services, a crisis line, or a qualified professional. If you can, move to a safer place and reach out to someone you trust.";

export const BOUNDARY_NOTICE =
  "This tool cannot diagnose anyone, reveal hidden facts, or know what another person truly thinks or feels. You could instead ask: “What does this possibility evoke for me?” You can ignore this suggestion.";

export function detectCrisisLanguage(text) {
  const value = String(text ?? "");
  return CRISIS_PATTERNS.some((pattern) => pattern.test(value));
}

export function detectBoundaryRequest(text) {
  const value = String(text ?? "");
  return [...DIAGNOSIS_PATTERNS, ...HIDDEN_THOUGHT_PATTERNS].some((pattern) =>
    pattern.test(value),
  );
}

export function checkSafety(text) {
  if (detectCrisisLanguage(text)) {
    return { blocked: true, type: "crisis", message: CRISIS_NOTICE };
  }
  if (detectBoundaryRequest(text)) {
    return { blocked: true, type: "boundary", message: BOUNDARY_NOTICE };
  }
  return { blocked: false, type: null, message: "" };
}

export function sanitizeGeneratedOutput(text, fallback) {
  const clean = cleanText(text, MAX_LENGTHS.generatedText);
  if (!clean || UNSAFE_OUTPUT_PATTERNS.some((pattern) => pattern.test(clean))) {
    return cleanText(
      fallback ||
        "The generated reply crossed this tool’s safety boundary, so it was not shown. What do you notice in your own experience instead?",
      MAX_LENGTHS.generatedText,
    );
  }
  return clean;
}
