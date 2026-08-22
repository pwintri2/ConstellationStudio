import { FIGURE_TYPES, MAX_LENGTHS } from "../app/constants.js";
import { escapeHtml } from "../utils/escape-html.js";

function errorMarkup(error, id) {
  return error
    ? `<p class="field-error" id="${id}"><span aria-hidden="true">!</span>${escapeHtml(error)}</p>`
    : "";
}

export function renderFigureForm(errors = {}) {
  return `
    <section class="panel form-panel" aria-labelledby="figure-form-title">
      <div class="panel__heading">
        <div>
          <p class="eyebrow">Begin with a symbol</p>
          <h2 id="figure-form-title">Place a figure</h2>
        </div>
        <span class="step-number" aria-hidden="true">01</span>
      </div>
      <form id="figure-form" class="stack-form" novalidate>
        <div class="field">
          <label for="figure-name">Name</label>
          <input
            id="figure-name"
            name="name"
            type="text"
            maxlength="${MAX_LENGTHS.name}"
            placeholder="e.g. Me, Home, A feeling"
            autocomplete="off"
            aria-invalid="${Boolean(errors.name)}"
            ${errors.name ? 'aria-describedby="figure-name-error"' : ""}
          />
          ${errorMarkup(errors.name, "figure-name-error")}
        </div>

        <div class="field">
          <label for="figure-type">Figure type</label>
          <div class="select-wrap">
            <select id="figure-type" name="type">
              ${FIGURE_TYPES.map(
                (type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`,
              ).join("")}
            </select>
          </div>
        </div>

        <div class="field">
          <div class="label-row">
            <label for="figure-description">Description</label>
            <span>Optional</span>
          </div>
          <textarea
            id="figure-description"
            name="description"
            maxlength="${MAX_LENGTHS.description}"
            rows="3"
            placeholder="A few words about what this figure represents for you"
            aria-invalid="${Boolean(errors.description)}"
            ${errors.description ? 'aria-describedby="figure-description-error"' : ""}
          ></textarea>
          ${errorMarkup(errors.description, "figure-description-error")}
        </div>

        <button class="button button--coral button--full" type="submit">
          <span aria-hidden="true">＋</span>
          Place on board
        </button>
      </form>
    </section>`;
}
