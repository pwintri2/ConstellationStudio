import { checkSafety, sanitizeGeneratedOutput } from "./safety-service.js";

export class ReflectionError extends Error {
  constructor(message, code = "provider_error") {
    super(message);
    this.name = "ReflectionError";
    this.code = code;
  }
}

function desktopBridge() {
  return globalThis.window?.constellationDesktop || null;
}

function localVoice(figure) {
  const descriptions = {
    Person: "I notice the space around me, and I may want room for more than one interpretation.",
    Animal: "I sense the field through pace, distance, and quiet attention.",
    Object: "I hold a place without needing to explain or solve anything.",
    Feeling: "I change when I am noticed without being pushed away.",
    "Place or idea": "I may be a direction, a memory, or simply a shape in this exercise.",
  };
  return `As a possible voice… I am ${figure.name}, held here as a symbol. ${descriptions[figure.type] || descriptions.Object} You might notice whether I seem to ask for space, attention, or no action at all.`;
}

function localInterview(figure, question) {
  return `One possible metaphorical reply is… I hear “${question}” as an invitation, not a demand for truth. From this position, I might represent a need for a little more ${figure.moveCount ? "choice after movement" : "time before movement"}. What shifts in you when you imagine that possibility?`;
}

function localSupervisor(figures, focusNote) {
  const moved = figures.filter((figure) => figure.moveCount > 0).length;
  const notice = figures.length
    ? `I notice ${figures.length} symbolic figure${figures.length === 1 ? "" : "s"}, and ${moved} ${moved === 1 ? "has" : "have"} moved at least once. That is a description, not an interpretation.`
    : "I notice an open field with no figures yet. The emptiness does not need to mean anything.";
  return {
    question: focusNote
      ? "As you hold that focus lightly, what feels most present in your body?"
      : "What draws your attention first, before you explain it?",
    notice,
    experiment:
      "If it feels welcome, move one figure a very small distance or say, “For now, this is enough.” You can ignore this suggestion.",
    grounding:
      "Feel the support beneath you, look around the room, and name three ordinary things you can see. Would a pause be helpful?",
    mode: "demo",
    provider: "Local demo",
  };
}

async function requestProvider(payload) {
  const bridge = desktopBridge();
  if (!bridge?.generateReflection) {
    return { mode: "demo" };
  }
  const response = await bridge.generateReflection(payload);
  if (!response?.ok) {
    throw new ReflectionError(
      response?.message || "The AI provider could not respond.",
      response?.code,
    );
  }
  return response;
}

function safetyResult(material) {
  const safety = checkSafety(material);
  return safety.blocked
    ? { text: safety.message, mode: "safety", provider: "Local safety check" }
    : null;
}

export async function generatePossibleVoice(figure, options = {}) {
  const blocked = safetyResult(`${figure.name} ${figure.description}`);
  if (blocked) {
    return blocked;
  }
  const fallback = localVoice(figure);
  if (options.forceLocal) {
    return { text: fallback, mode: "demo", provider: "Local demo" };
  }
  const response = await requestProvider({ kind: "voice", figure });
  if (response.mode !== "ai") {
    return { text: fallback, mode: "demo", provider: "Local demo" };
  }
  let text = sanitizeGeneratedOutput(response.text, fallback);
  const voicePrefix = /^As a possible voice(?:…|\.\.\.)/i;
  if (!voicePrefix.test(text)) {
    return { text: fallback, mode: "demo", provider: "Local demo" };
  }
  text = text.replace(voicePrefix, "As a possible voice…");
  return { text, mode: "ai", provider: response.provider };
}

export async function interviewFigure(figure, question, options = {}) {
  const blocked = safetyResult(`${figure.name} ${figure.description} ${question}`);
  if (blocked) {
    return blocked;
  }
  const fallback = localInterview(figure, question);
  if (options.forceLocal) {
    return { text: fallback, mode: "demo", provider: "Local demo" };
  }
  const response = await requestProvider({ kind: "interview", figure, question });
  if (response.mode !== "ai") {
    return { text: fallback, mode: "demo", provider: "Local demo" };
  }
  let text = sanitizeGeneratedOutput(response.text, fallback);
  const interviewPrefix = /^One possible metaphorical reply is(?:…|\.\.\.)/i;
  if (!interviewPrefix.test(text) || !/\?[”"'*_\s]*$/.test(text)) {
    return { text: fallback, mode: "demo", provider: "Local demo" };
  }
  text = text.replace(
    interviewPrefix,
    "One possible metaphorical reply is…",
  );
  return { text, mode: "ai", provider: response.provider };
}

function valueAfterLabel(text, label) {
  const pattern = new RegExp(
    `${label}:\\s*([\\s\\S]*?)(?=\\n(?:QUESTION|NOTICE|EXPERIMENT|GROUNDING):|$)`,
    "i",
  );
  return text.match(pattern)?.[1]?.trim() || "";
}

function parseSupervisor(text, fallback) {
  const experiment = sanitizeGeneratedOutput(
    valueAfterLabel(text, "EXPERIMENT") || fallback.experiment,
    fallback.experiment,
  );
  return {
    question: sanitizeGeneratedOutput(
      valueAfterLabel(text, "QUESTION") || fallback.question,
      fallback.question,
    ),
    notice: sanitizeGeneratedOutput(
      valueAfterLabel(text, "NOTICE") || fallback.notice,
      fallback.notice,
    ),
    experiment: /\b(if it feels|if you want|you may|you can ignore|optional)\b/i.test(
      experiment,
    )
      ? experiment
      : fallback.experiment,
    grounding: sanitizeGeneratedOutput(
      valueAfterLabel(text, "GROUNDING") || fallback.grounding,
      fallback.grounding,
    ),
  };
}

export async function superviseField(figures, focusNote, options = {}) {
  const blocked = safetyResult(
    `${focusNote} ${figures.map((figure) => `${figure.name} ${figure.description}`).join(" ")}`,
  );
  if (blocked) {
    return {
      question: "Would it be safer to pause this exercise now?",
      notice: blocked.text,
      experiment: "Contact local support or someone you trust; do not rely on this app in a crisis.",
      grounding: "Move to a safer place if you can and orient to the room around you.",
      mode: "safety",
      provider: blocked.provider,
    };
  }
  const fallback = localSupervisor(figures, focusNote);
  if (options.forceLocal) {
    return fallback;
  }
  const response = await requestProvider({
    kind: "supervisor",
    figures,
    focusNote,
  });
  if (response.mode !== "ai") {
    return fallback;
  }
  return {
    ...parseSupervisor(response.text, fallback),
    mode: "ai",
    provider: response.provider,
  };
}
