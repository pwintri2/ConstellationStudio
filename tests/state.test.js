import { describe, expect, it } from "vitest";
import { BOARD_BOUNDS } from "../src/app/constants.js";
import {
  addFigure,
  createInitialState,
  harmonizeFigures,
  hydrateState,
  moveFigure,
  removeFigure,
  selectFigure,
  serializeState,
} from "../src/app/state.js";

const midpointRandom = () => 0.5;

function withFigure() {
  return addFigure(
    createInitialState(),
    { name: "Me", type: "Person", description: "A symbolic self" },
    midpointRandom,
    () => new Date("2026-08-22T10:00:00.000Z"),
  );
}

describe("constellation state", () => {
  it("adds and selects a new figure", () => {
    const state = withFigure();
    expect(state.figures).toHaveLength(1);
    expect(state.figures[0]).toMatchObject({
      name: "Me",
      type: "Person",
      moveCount: 0,
      x: 50,
      y: 50,
    });
    expect(state.selectedFigureId).toBe(state.figures[0].id);
  });

  it("selects an existing figure without changing its position", () => {
    const first = withFigure();
    const second = addFigure(first, { name: "Home", type: "Place or idea" });
    const selected = selectFigure(second, first.figures[0].id);
    expect(selected.selectedFigureId).toBe(first.figures[0].id);
    expect(selected.figures[0].x).toBe(first.figures[0].x);
  });

  it("moves a figure, increments its count, and respects safe bounds", () => {
    const state = withFigure();
    const figureId = state.figures[0].id;
    const moved = moveFigure(state, figureId, () => 0.999);
    const figure = moved.figures[0];
    expect(figure.moveCount).toBe(1);
    expect(figure.x).toBeGreaterThanOrEqual(BOARD_BOUNDS.minX);
    expect(figure.x).toBeLessThanOrEqual(BOARD_BOUNDS.maxX);
    expect(figure.y).toBeGreaterThanOrEqual(BOARD_BOUNDS.minY);
    expect(figure.y).toBeLessThanOrEqual(BOARD_BOUNDS.maxY);
  });

  it("removes a figure and clears its selection", () => {
    const state = withFigure();
    const removed = removeFigure(state, state.figures[0].id);
    expect(removed.figures).toEqual([]);
    expect(removed.selectedFigureId).toBeNull();
  });

  it("serializes and hydrates compact state", () => {
    const state = withFigure();
    const hydrated = hydrateState(serializeState(state));
    expect(hydrated).toEqual(state);
  });

  it("migrates older malformed coordinates and figure fields safely", () => {
    const migrated = hydrateState({
      appVersion: 1,
      figures: [
        {
          id: "old-one",
          name: "  Home  ",
          type: "Unknown type",
          x: -200,
          y: 900,
        },
      ],
      selectedFigureId: "missing",
    });
    expect(migrated.appVersion).toBe(2);
    expect(migrated.figures[0].name).toBe("Home");
    expect(migrated.figures[0].type).toBe("Person");
    expect(migrated.figures[0].x).toBe(BOARD_BOUNDS.minX);
    expect(migrated.figures[0].y).toBe(BOARD_BOUNDS.maxY);
    expect(migrated.selectedFigureId).toBeNull();
  });

  it("gently rearranges every figure within bounds", () => {
    let state = createInitialState();
    for (let index = 0; index < 12; index += 1) {
      state = addFigure(state, { name: `Figure ${index}`, type: "Object" });
    }
    const arranged = harmonizeFigures(state, midpointRandom);
    expect(arranged.figures).toHaveLength(12);
    for (const figure of arranged.figures) {
      expect(figure.x).toBeGreaterThanOrEqual(BOARD_BOUNDS.minX);
      expect(figure.x).toBeLessThanOrEqual(BOARD_BOUNDS.maxX);
      expect(figure.y).toBeGreaterThanOrEqual(BOARD_BOUNDS.minY);
      expect(figure.y).toBeLessThanOrEqual(BOARD_BOUNDS.maxY);
      expect(figure.moveCount).toBe(1);
    }
  });

  it("recovers from malformed saved JSON", () => {
    expect(hydrateState("{not json")).toEqual(createInitialState());
  });
});
