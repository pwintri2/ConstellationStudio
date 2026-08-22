import { MAX_LENGTHS } from "../app/constants.js";
import { escapeHtml } from "../utils/escape-html.js";

function modeLabel(mode, provider) {
  if (mode === "safety") {
    return "Local safety notice";
  }
  if (mode === "ai") {
    return `Imaginative AI reflection · ${provider || "AI"}`;
  }
  return "Local demo · imaginative reflection";
}

function renderAiError(error) {
  if (!error || !["voice", "interview"].includes(error.kind)) {
    return "";
  }
  return `
    <div class="inline-alert inline-alert--error" role="alert">
      <div>
        <strong>The reflection did not arrive.</strong>
        <p>${escapeHtml(error.message)}</p>
      </div>
      <div class="inline-alert__actions">
        <button class="text-button" type="button" data-action="retry-ai">Try again</button>
        <button class="text-button" type="button" data-action="use-local">Use local demo</button>
      </div>
    </div>`;
}

function renderHistory(history) {
  if (!history.length) {
    return `<p class="quiet-empty">Your latest questions and possible replies will appear here.</p>`;
  }
  return `<ol class="conversation-list">
    ${history
      .slice(-4)
      .reverse()
      .map(
        (entry) => `<li class="conversation-item">
          <div class="conversation-item__question">
            <span aria-hidden="true">You</span>
            <p>${escapeHtml(entry.question)}</p>
          </div>
          <div class="conversation-item__answer">
            <span class="content-label">${escapeHtml(modeLabel(entry.mode, entry.provider))}</span>
            <p>${escapeHtml(entry.answer)}</p>
          </div>
        </li>`,
      )
      .join("")}
  </ol>`;
}

export function renderSelectedFigure(state, ui) {
  const figure = state.figures.find((item) => item.id === state.selectedFigureId);
  if (!figure) {
    return `
      <section class="panel selected-panel selected-panel--empty" aria-labelledby="selected-title">
        <div class="panel__heading">
          <div>
            <p class="eyebrow">Stay curious</p>
            <h2 id="selected-title">Selected figure</h2>
          </div>
          <span class="step-number" aria-hidden="true">02</span>
        </div>
        <div class="quiet-placeholder">
          <span aria-hidden="true">◎</span>
          <p>Select or add a figure to move it, invite a possible voice, or ask a question.</p>
        </div>
      </section>`;
  }

  const voicePending =
    ui.pending?.kind === "voice" && ui.pending.figureId === figure.id;
  const interviewPending =
    ui.pending?.kind === "interview" && ui.pending.figureId === figure.id;
  return `
    <section class="panel selected-panel" aria-labelledby="selected-title">
      <div class="panel__heading">
        <div>
          <p class="eyebrow">Selected figure</p>
          <h2 id="selected-title">${escapeHtml(figure.name)}</h2>
        </div>
        <span class="figure-chip figure-chip--${escapeHtml(figure.color)}">${escapeHtml(figure.type)}</span>
      </div>

      <div class="figure-summary">
        ${
          figure.description
            ? `<p>${escapeHtml(figure.description)}</p>`
            : `<p class="muted">No description added.</p>`
        }
        <span>${figure.moveCount} move${figure.moveCount === 1 ? "" : "s"}</span>
      </div>

      <div class="button-row">
        <button class="button button--teal" type="button" data-action="move-selected">
          <span aria-hidden="true">↝</span> Move again
        </button>
        <button
          class="button button--violet"
          type="button"
          data-action="invite-voice"
          ${voicePending ? "disabled" : ""}
        >
          <span aria-hidden="true">◌</span> ${voicePending ? "Listening…" : "Invite possible voice"}
        </button>
        <button class="icon-button icon-button--danger" type="button" data-action="remove-selected" aria-label="Remove ${escapeHtml(figure.name)}">
          <span aria-hidden="true">⌫</span>
        </button>
      </div>

      ${renderAiError(ui.aiError)}

      ${
        figure.possibleVoice
          ? `<div class="reflection-card${figure.possibleVoiceMode === "safety" ? " reflection-card--safety" : ""}" aria-live="polite">
              <span class="content-label">${escapeHtml(modeLabel(figure.possibleVoiceMode, figure.possibleVoiceProvider))}</span>
              <p>${escapeHtml(figure.possibleVoice)}</p>
              <small>Metaphorical language only. It does not tell you what a real person thinks or feels.</small>
            </div>`
          : ""
      }

      <div class="interview-block">
        <div class="section-kicker">
          <span>Ask the symbol</span>
          <span class="fine-print">Not the real person</span>
        </div>
        <form id="interview-form" class="inline-form" novalidate>
          <label class="sr-only" for="interview-question">Question for this symbolic figure</label>
          <input
            id="interview-question"
            name="question"
            type="text"
            maxlength="${MAX_LENGTHS.question}"
            placeholder="What might you invite me to notice?"
            aria-invalid="${Boolean(ui.questionError)}"
            ${ui.questionError ? 'aria-describedby="interview-error"' : ""}
          />
          <button class="button button--coral" type="submit" ${interviewPending ? "disabled" : ""}>
            ${interviewPending ? "Listening…" : "Ask"}
          </button>
        </form>
        ${
          ui.questionError
            ? `<p class="field-error" id="interview-error"><span aria-hidden="true">!</span>${escapeHtml(ui.questionError)}</p>`
            : ""
        }
        ${renderHistory(figure.interviewHistory)}
      </div>
    </section>`;
}
