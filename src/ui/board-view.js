import { escapeHtml } from "../utils/escape-html.js";

function figureGlyph(type) {
  return {
    Person: "●",
    Animal: "◆",
    Object: "■",
    Feeling: "✦",
    "Place or idea": "◒",
  }[type] || "●";
}

function renderToken(figure, selected) {
  const label = `${figure.name}, ${figure.type}, moved ${figure.moveCount} time${figure.moveCount === 1 ? "" : "s"}. Activate to select and move this symbolic figure.`;
  return `
    <button
      class="figure-token figure-token--${escapeHtml(figure.color)}${selected ? " is-selected" : ""}"
      type="button"
      style="--x: ${Number(figure.x)}%; --y: ${Number(figure.y)}%"
      data-action="move-figure"
      data-figure-id="${escapeHtml(figure.id)}"
      aria-label="${escapeHtml(label)}"
      aria-pressed="${selected}"
    >
      <span class="figure-token__glyph" aria-hidden="true">${figureGlyph(figure.type)}</span>
      <span class="figure-token__name">${escapeHtml(figure.name)}</span>
    </button>`;
}

export function renderBoard(state) {
  return `
    <section class="panel board-panel" aria-labelledby="board-title">
      <div class="panel__heading board-panel__heading">
        <div>
          <p class="eyebrow">Symbolic field</p>
          <h2 id="board-title">Your constellation</h2>
        </div>
        <button
          class="button button--teal button--compact"
          type="button"
          data-action="harmonize"
          ${state.figures.length ? "" : "disabled"}
        >
          <span aria-hidden="true">✦</span>
          Harmonize gently
        </button>
      </div>

      <div
        class="constellation-board${state.figures.length ? "" : " constellation-board--empty"}"
        role="region"
        aria-label="Constellation board. Figure positions are symbolic and do not reveal objective truths."
      >
        <span class="orientation orientation--top">Meaning</span>
        <span class="orientation orientation--right">Contact</span>
        <span class="orientation orientation--bottom">Body</span>
        <span class="orientation orientation--left">Belonging</span>
        <span class="board-center" aria-hidden="true"></span>
        ${state.figures
          .map((figure) => renderToken(figure, figure.id === state.selectedFigureId))
          .join("")}
        ${
          state.figures.length
            ? ""
            : `<div class="board-empty">
                <span class="board-empty__mark" aria-hidden="true">✺</span>
                <h3>An open field</h3>
                <p>Add a first figure, or load three optional examples. Nothing is interpreted for you.</p>
                <div class="board-empty__actions">
                  <button class="button button--coral" type="button" data-action="focus-form">Add a figure</button>
                  <button class="button button--ghost" type="button" data-action="load-examples">Load examples</button>
                </div>
              </div>`
        }
      </div>

      <div class="board-status" role="status" aria-live="polite">
        <span class="board-status__dot" aria-hidden="true"></span>
        <p>${escapeHtml(state.lastAction)}</p>
      </div>
      <p class="board-caption">Activate a figure to select and move it. Every position is an invitation to notice—not an answer.</p>
    </section>`;
}
