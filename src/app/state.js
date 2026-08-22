import {
  APP_VERSION,
  BOARD_BOUNDS,
  FIGURE_COLORS,
  FIGURE_TYPES,
  MAX_LENGTHS,
} from "./constants.js";
import { createId } from "../utils/ids.js";
import { cleanText } from "../utils/validation.js";

function clamp(value, minimum, maximum) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return (minimum + maximum) / 2;
  }
  return Math.min(maximum, Math.max(minimum, numeric));
}

function randomBetween(minimum, maximum, random) {
  return minimum + random() * (maximum - minimum);
}

function isFarEnough(candidate, figures, minimumDistance = 12) {
  return figures.every((figure) => {
    const deltaX = candidate.x - figure.x;
    const deltaY = candidate.y - figure.y;
    return Math.hypot(deltaX, deltaY) >= minimumDistance;
  });
}

export function findOpenPosition(figures = [], random = Math.random) {
  let candidate = { x: 50, y: 50 };
  for (let attempt = 0; attempt < 40; attempt += 1) {
    candidate = {
      x: randomBetween(BOARD_BOUNDS.minX, BOARD_BOUNDS.maxX, random),
      y: randomBetween(BOARD_BOUNDS.minY, BOARD_BOUNDS.maxY, random),
    };
    if (isFarEnough(candidate, figures)) {
      break;
    }
  }
  return {
    x: Number(candidate.x.toFixed(2)),
    y: Number(candidate.y.toFixed(2)),
  };
}

export function createInitialState() {
  return {
    figures: [],
    selectedFigureId: null,
    supervisorReflection: null,
    learningLens: "local-curated-v1",
    lastAction: "Start by placing a figure on the board.",
    appVersion: APP_VERSION,
  };
}

function normalizeHistory(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.slice(-MAX_LENGTHS.interviewHistory).map((entry) => ({
    id: cleanText(entry?.id, 120) || createId("exchange"),
    question: cleanText(entry?.question, MAX_LENGTHS.question),
    answer: cleanText(entry?.answer, MAX_LENGTHS.generatedText),
    mode: ["ai", "demo", "safety"].includes(entry?.mode) ? entry.mode : "demo",
    provider: cleanText(entry?.provider, 40),
    createdAt: cleanText(entry?.createdAt, 40) || new Date().toISOString(),
  }));
}

function normalizeFigure(value, index = 0) {
  const type = FIGURE_TYPES.includes(value?.type) ? value.type : FIGURE_TYPES[0];
  const color = FIGURE_COLORS.includes(value?.color)
    ? value.color
    : FIGURE_COLORS[index % FIGURE_COLORS.length];
  return {
    id: cleanText(value?.id, 120) || createId(),
    name: cleanText(value?.name, MAX_LENGTHS.name) || "Unnamed figure",
    type,
    description: cleanText(value?.description, MAX_LENGTHS.description),
    x: clamp(value?.x, BOARD_BOUNDS.minX, BOARD_BOUNDS.maxX),
    y: clamp(value?.y, BOARD_BOUNDS.minY, BOARD_BOUNDS.maxY),
    color,
    moveCount: Number.isFinite(Number(value?.moveCount))
      ? Math.max(0, Math.round(Number(value.moveCount)))
      : 0,
    possibleVoice: cleanText(value?.possibleVoice, MAX_LENGTHS.generatedText),
    possibleVoiceMode: ["ai", "demo", "safety"].includes(value?.possibleVoiceMode)
      ? value.possibleVoiceMode
      : "demo",
    possibleVoiceProvider: cleanText(value?.possibleVoiceProvider, 40),
    interviewHistory: normalizeHistory(value?.interviewHistory),
    createdAt: cleanText(value?.createdAt, 40) || new Date().toISOString(),
  };
}

export function migrateState(rawState) {
  if (!rawState || typeof rawState !== "object") {
    return createInitialState();
  }

  const figures = Array.isArray(rawState.figures)
    ? rawState.figures.slice(0, MAX_LENGTHS.figures).map(normalizeFigure)
    : [];
  const selectedFigureId = figures.some(
    (figure) => figure.id === rawState.selectedFigureId,
  )
    ? rawState.selectedFigureId
    : null;
  const supervisor = rawState.supervisorReflection;

  return {
    figures,
    selectedFigureId,
    supervisorReflection:
      supervisor && typeof supervisor === "object"
        ? {
            question: cleanText(supervisor.question, 600),
            notice: cleanText(supervisor.notice, MAX_LENGTHS.generatedText),
            experiment: cleanText(supervisor.experiment, MAX_LENGTHS.generatedText),
            grounding: cleanText(supervisor.grounding, MAX_LENGTHS.generatedText),
            mode: ["ai", "demo", "safety"].includes(supervisor.mode)
              ? supervisor.mode
              : "demo",
            provider: cleanText(supervisor.provider, 40),
            createdAt: cleanText(supervisor.createdAt, 40) || new Date().toISOString(),
          }
        : null,
    learningLens: "local-curated-v1",
    lastAction:
      cleanText(rawState.lastAction, 300) ||
      "Your saved constellation has been restored.",
    appVersion: APP_VERSION,
  };
}

export function hydrateState(value) {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return migrateState(parsed);
  } catch {
    return createInitialState();
  }
}

export function serializeState(state) {
  return JSON.stringify(migrateState(state));
}

export function addFigure(state, input, random = Math.random, now = () => new Date()) {
  if (state.figures.length >= MAX_LENGTHS.figures) {
    return {
      ...state,
      lastAction: `The board can hold up to ${MAX_LENGTHS.figures} figures.`,
    };
  }
  const position = findOpenPosition(state.figures, random);
  const figure = normalizeFigure(
    {
      id: createId(),
      ...input,
      ...position,
      color: FIGURE_COLORS[state.figures.length % FIGURE_COLORS.length],
      moveCount: 0,
      possibleVoice: "",
      interviewHistory: [],
      createdAt: now().toISOString(),
    },
    state.figures.length,
  );
  return {
    ...state,
    figures: [...state.figures, figure],
    selectedFigureId: figure.id,
    lastAction: `${figure.name} was placed on the board.`,
  };
}

export function selectFigure(state, figureId) {
  const figure = state.figures.find((item) => item.id === figureId);
  if (!figure) {
    return state;
  }
  return {
    ...state,
    selectedFigureId: figureId,
    lastAction: `${figure.name} is selected.`,
  };
}

export function moveFigure(state, figureId, random = Math.random) {
  const target = state.figures.find((figure) => figure.id === figureId);
  if (!target) {
    return state;
  }
  const otherFigures = state.figures.filter((figure) => figure.id !== figureId);
  let position = findOpenPosition(otherFigures, random);
  if (Math.hypot(position.x - target.x, position.y - target.y) < 8) {
    position = {
      x: clamp(target.x + 18, BOARD_BOUNDS.minX, BOARD_BOUNDS.maxX),
      y: clamp(target.y + 14, BOARD_BOUNDS.minY, BOARD_BOUNDS.maxY),
    };
  }
  return {
    ...state,
    figures: state.figures.map((figure) =>
      figure.id === figureId
        ? { ...figure, ...position, moveCount: figure.moveCount + 1 }
        : figure,
    ),
    selectedFigureId: figureId,
    lastAction: `${target.name} moved. What does the new position evoke for you?`,
  };
}

export function removeFigure(state, figureId) {
  const target = state.figures.find((figure) => figure.id === figureId);
  if (!target) {
    return state;
  }
  return {
    ...state,
    figures: state.figures.filter((figure) => figure.id !== figureId),
    selectedFigureId:
      state.selectedFigureId === figureId ? null : state.selectedFigureId,
    lastAction: `${target.name} was removed. You can add it again at any time.`,
  };
}

export function harmonizeFigures(state, random = Math.random) {
  const count = state.figures.length;
  if (count === 0) {
    return {
      ...state,
      lastAction: "Place at least one figure before gently rearranging the field.",
    };
  }
  const columns = Math.ceil(Math.sqrt(count * 1.35));
  const rows = Math.ceil(count / columns);
  const positions = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns && positions.length < count; column += 1) {
      const x =
        BOARD_BOUNDS.minX +
        ((column + 0.5) / columns) * (BOARD_BOUNDS.maxX - BOARD_BOUNDS.minX);
      const y =
        BOARD_BOUNDS.minY +
        ((row + 0.5) / rows) * (BOARD_BOUNDS.maxY - BOARD_BOUNDS.minY);
      positions.push({
        x: clamp(x + (random() - 0.5) * 5, BOARD_BOUNDS.minX, BOARD_BOUNDS.maxX),
        y: clamp(y + (random() - 0.5) * 5, BOARD_BOUNDS.minY, BOARD_BOUNDS.maxY),
      });
    }
  }
  positions.sort(() => random() - 0.5);
  return {
    ...state,
    figures: state.figures.map((figure, index) => ({
      ...figure,
      x: Number(positions[index].x.toFixed(2)),
      y: Number(positions[index].y.toFixed(2)),
      moveCount: figure.moveCount + 1,
    })),
    lastAction:
      "The figures have been gently rearranged. Notice what you experience.",
  };
}

export function setPossibleVoice(state, figureId, result) {
  return {
    ...state,
    figures: state.figures.map((figure) =>
      figure.id === figureId
        ? {
            ...figure,
            possibleVoice: cleanText(result.text, MAX_LENGTHS.generatedText),
            possibleVoiceMode: result.mode,
            possibleVoiceProvider: cleanText(result.provider, 40),
          }
        : figure,
    ),
    lastAction: "An imaginative, possible voice is ready.",
  };
}

export function addInterviewExchange(state, figureId, question, result) {
  return {
    ...state,
    figures: state.figures.map((figure) => {
      if (figure.id !== figureId) {
        return figure;
      }
      const exchange = {
        id: createId("exchange"),
        question: cleanText(question, MAX_LENGTHS.question),
        answer: cleanText(result.text, MAX_LENGTHS.generatedText),
        mode: result.mode,
        provider: cleanText(result.provider, 40),
        createdAt: new Date().toISOString(),
      };
      return {
        ...figure,
        interviewHistory: [...figure.interviewHistory, exchange].slice(
          -MAX_LENGTHS.interviewHistory,
        ),
      };
    }),
    lastAction: "A possible metaphorical reply is ready.",
  };
}

export function setSupervisorReflection(state, reflection) {
  return {
    ...state,
    supervisorReflection: {
      ...reflection,
      createdAt: new Date().toISOString(),
    },
    lastAction: "The puppet has offered a non-authoritative reflection.",
  };
}

export function exportConstellation(state) {
  return {
    format: "constellation-studio",
    exportedAt: new Date().toISOString(),
    state: migrateState(state),
  };
}
