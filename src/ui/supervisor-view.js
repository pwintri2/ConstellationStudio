import { MAX_LENGTHS } from "../app/constants.js";
import { escapeHtml } from "../utils/escape-html.js";

function puppetIcon() {
  return `<svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
    <path d="M48 9v13M25 14l8 12M71 14l-8 12" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 46c0-16 11-27 26-27s26 11 26 27v22c0 12-10 19-26 19S22 80 22 68V46Z" fill="currentColor" opacity=".22"/>
    <circle cx="38" cy="46" r="4" fill="currentColor"/><circle cx="58" cy="46" r="4" fill="currentColor"/>
    <path d="M36 61c7 6 17 6 24 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
    <path d="M14 57l10 3M82 57l-10 3" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

function reflectionSection(label, title, text) {
  return `<div class="supervisor-output__section">
    <span>${label}</span>
    <div><h4>${title}</h4><p>${escapeHtml(text)}</p></div>
  </div>`;
}

export function renderSupervisor(state, ui) {
  const pending = ui.pending?.kind === "supervisor";
  const reflection = state.supervisorReflection;
  const error = ui.aiError?.kind === "supervisor" ? ui.aiError : null;
  return `
    <section class="panel supervisor-panel" aria-labelledby="supervisor-title">
      <div class="supervisor-intro">
        <div class="puppet-icon">${puppetIcon()}</div>
        <div>
          <p class="eyebrow">A deliberately humble observer</p>
          <h2 id="supervisor-title">The supervisor puppet</h2>
          <p>The puppet is not an authority. It offers one optional angle on the whole symbolic field.</p>
        </div>
      </div>

      <form id="supervisor-form" class="supervisor-form" novalidate>
        <div class="field">
          <div class="label-row">
            <label for="supervisor-focus">Anything to hold in focus?</label>
            <span>Optional</span>
          </div>
          <textarea
            id="supervisor-focus"
            name="focusNote"
            rows="2"
            maxlength="${MAX_LENGTHS.focusNote}"
            placeholder="A question, sensation, or part of the field"
            aria-invalid="${Boolean(ui.focusError)}"
            ${ui.focusError ? 'aria-describedby="focus-error"' : ""}
          ></textarea>
          ${
            ui.focusError
              ? `<p class="field-error" id="focus-error"><span aria-hidden="true">!</span>${escapeHtml(ui.focusError)}</p>`
              : ""
          }
        </div>
        <button class="button button--gold" type="submit" ${pending ? "disabled" : ""}>
          <span aria-hidden="true">✺</span> ${pending ? "Reflecting…" : "Let the puppet reflect"}
        </button>
      </form>

      ${
        error
          ? `<div class="inline-alert inline-alert--error" role="alert">
              <div><strong>The reflection did not arrive.</strong><p>${escapeHtml(error.message)}</p></div>
              <div class="inline-alert__actions">
                <button class="text-button" type="button" data-action="retry-ai">Try again</button>
                <button class="text-button" type="button" data-action="use-local">Use local demo</button>
              </div>
            </div>`
          : ""
      }

      ${
        reflection
          ? `<div class="supervisor-output${reflection.mode === "safety" ? " supervisor-output--safety" : ""}" aria-live="polite">
              <div class="supervisor-output__question">
                <span class="content-label">${reflection.mode === "ai" ? `Imaginative AI reflection · ${escapeHtml(reflection.provider)}` : reflection.mode === "safety" ? "Local safety notice" : "Local demo · imaginative reflection"}</span>
                <p>${escapeHtml(reflection.question)}</p>
              </div>
              ${reflectionSection("01", "What I notice", reflection.notice)}
              ${reflectionSection("02", "A possible experiment", reflection.experiment)}
              ${reflectionSection("03", "Grounding check", reflection.grounding)}
            </div>`
          : ""
      }
    </section>`;
}
