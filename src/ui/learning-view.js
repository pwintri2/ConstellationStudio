import { escapeHtml } from "../utils/escape-html.js";

export function renderLearningLens(lens) {
  return `
    <section class="panel learning-panel" aria-labelledby="learning-title">
      <div class="learning-heading">
        <div>
          <p class="eyebrow">Background and sources</p>
          <h2 id="learning-title">Learning lens</h2>
        </div>
        <span class="learning-mark" aria-hidden="true">⌁</span>
      </div>
      <div class="learning-preamble">
        <p>${escapeHtml(lens.introduction)}</p>
        <p><strong>${escapeHtml(lens.boundary)}</strong></p>
      </div>
      <div class="learning-grid">
        ${lens.sections
          .map(
            (section, index) => `<article>
              <span>0${index + 1}</span>
              <h3>${escapeHtml(section.title)}</h3>
              <p>${escapeHtml(section.text)}</p>
            </article>`,
          )
          .join("")}
      </div>
      <details class="source-drawer">
        <summary>
          <span>View curated sources</span>
          <span>${lens.sources.length} sources · reviewed ${escapeHtml(lens.updated)}</span>
        </summary>
        <div class="source-list">
          ${lens.sources
            .map(
              (source) => `<article class="source-card">
                <div class="source-card__meta">
                  <span>${escapeHtml(source.type)}</span>
                  <span>${escapeHtml(source.year)}</span>
                </div>
                <h3><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.title)}<span class="external-mark" aria-hidden="true">↗</span></a></h3>
                <p class="source-card__publisher">${escapeHtml(source.publisher)}</p>
                <p>${escapeHtml(source.summary)}</p>
                <small>Accessed ${escapeHtml(source.accessed)}</small>
              </article>`,
            )
            .join("")}
        </div>
      </details>
    </section>`;
}
