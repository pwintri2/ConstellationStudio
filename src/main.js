import "./styles.css";
import { PROVIDERS } from "./app/constants.js";
import {
  addFigure,
  addInterviewExchange,
  createInitialState,
  exportConstellation,
  harmonizeFigures,
  hydrateState,
  moveFigure,
  removeFigure,
  setPossibleVoice,
  setSupervisorReflection,
} from "./app/state.js";
import { createStorage } from "./app/storage.js";
import { SEED_FIGURES } from "./data/seed-figures.js";
import {
  generatePossibleVoice,
  interviewFigure,
  superviseField,
} from "./services/reflection-service.js";
import { getLearningLens } from "./services/research-service.js";
import { renderBoard } from "./ui/board-view.js";
import { afterRender, getRequiredElement } from "./ui/dom.js";
import { renderFigureForm } from "./ui/figure-form-view.js";
import { renderLearningLens } from "./ui/learning-view.js";
import { renderSelectedFigure } from "./ui/selected-figure-view.js";
import { renderSettings } from "./ui/settings-view.js";
import { renderSupervisor } from "./ui/supervisor-view.js";
import { renderToast } from "./ui/toast-view.js";
import { escapeHtml } from "./utils/escape-html.js";
import {
  validateFigureInput,
  validateFocusNote,
  validateQuestion,
} from "./utils/validation.js";

const appElement = getRequiredElement("#app");
const storage = createStorage();
const learningLens = getLearningLens();

function browserProviderStatus() {
  return {
    available: false,
    secureStorageAvailable: false,
    selectedProvider: "openai",
    providers: Object.fromEntries(
      Object.entries(PROVIDERS).map(([id, provider]) => [
        id,
        { configured: false, model: provider.model },
      ]),
    ),
  };
}

let state = await storage.load();
let toastSequence = 0;
const ui = {
  formErrors: {},
  questionError: "",
  focusError: "",
  storageWarning: "",
  pending: null,
  aiError: null,
  toast: null,
  settingsOpen: false,
  settingsProvider: "openai",
  settingsError: "",
  testResult: "",
  providerStatus: browserProviderStatus(),
};

function providerBadge() {
  const id = ui.providerStatus.selectedProvider;
  const provider = PROVIDERS[id] || PROVIDERS.openai;
  const configured = Boolean(ui.providerStatus.providers?.[id]?.configured);
  return {
    title: configured ? provider.name : "Local demo",
    detail: configured ? "AI ready · imaginative only" : "No API key required",
    configured,
  };
}

function renderHeader() {
  const badge = providerBadge();
  return `
    <header class="app-header">
      <div class="brand-lockup">
        <div class="brand-mark" aria-hidden="true">
          <span></span><span></span><span></span><span></span><i></i>
        </div>
        <div>
          <p class="eyebrow">Reflective practice</p>
          <h1>Constellation Studio</h1>
        </div>
      </div>
      <div class="header-actions">
        <button class="provider-pill" type="button" data-action="open-settings" aria-label="Open AI settings. Current mode: ${badge.title}">
          <span class="provider-pill__light${badge.configured ? " is-online" : ""}" aria-hidden="true"></span>
          <span><strong>${badge.title}</strong><small>${badge.detail}</small></span>
          <span aria-hidden="true">⌄</span>
        </button>
        <div class="utility-menu">
          <button class="icon-button" type="button" data-action="export" aria-label="Export constellation as JSON" title="Export constellation">⇩</button>
          <button class="icon-button" type="button" data-action="import" aria-label="Import constellation from JSON" title="Import constellation">⇧</button>
          <input id="import-file" class="sr-only" type="file" accept="application/json,.json" tabindex="-1" />
        </div>
        <button class="button button--outline" type="button" data-action="new-constellation">
          <span aria-hidden="true">↺</span> New constellation
        </button>
      </div>
    </header>`;
}

function renderApp() {
  appElement.innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <aside class="safety-banner" aria-label="Important safety information">
        <span class="safety-banner__icon" aria-hidden="true">i</span>
        <div>
          <strong>This is a symbolic reflection tool, not therapy, diagnosis, or a source of objective truth.</strong>
          <p>It cannot know what another person thinks or feels. Generated words are imaginative possibilities that you may ignore.</p>
        </div>
        <a href="https://findahelpline.com/" target="_blank" rel="noreferrer">Need help now?<span aria-hidden="true">↗</span></a>
      </aside>
      ${
        ui.storageWarning
          ? `<div class="storage-warning" role="alert"><span aria-hidden="true">!</span><p>${escapeHtml(ui.storageWarning)}</p></div>`
          : ""
      }

      <main id="workspace" class="workspace">
        <div class="workspace__board">${renderBoard(state)}</div>
        <aside class="workspace__rail" aria-label="Figure controls">
          ${renderFigureForm(ui.formErrors)}
          ${renderSelectedFigure(state, ui)}
        </aside>
      </main>

      <div class="lower-workspace">
        ${renderSupervisor(state, ui)}
        ${renderLearningLens(learningLens)}
      </div>

      <footer class="app-footer">
        <div class="footer-mark" aria-hidden="true">✦</div>
        <p>Go slowly. You can stop, move a figure back, or start fresh at any time.</p>
        <span>Private on this Mac · v1.0.1</span>
      </footer>
    </div>
    ${renderSettings(ui)}
    ${renderToast(ui.toast)}
  `;
}

async function loadProviderStatus() {
  const bridge = window.constellationDesktop;
  if (!bridge?.getProviderStatus) {
    ui.providerStatus = browserProviderStatus();
    return;
  }
  try {
    const response = await bridge.getProviderStatus();
    if (!response?.ok) {
      throw new Error(response?.message || "AI settings could not be read.");
    }
    ui.providerStatus = {
      available: response.available,
      secureStorageAvailable: response.secureStorageAvailable,
      selectedProvider: response.selectedProvider,
      providers: response.providers,
    };
    ui.settingsProvider = response.selectedProvider;
  } catch (error) {
    ui.providerStatus = browserProviderStatus();
    ui.settingsError = error instanceof Error ? error.message : "AI settings are unavailable.";
  }
}

function showToast(message, type = "success") {
  toastSequence += 1;
  const sequence = toastSequence;
  ui.toast = { message, type, sequence };
  renderApp();
  window.setTimeout(() => {
    if (ui.toast?.sequence === sequence) {
      ui.toast = null;
      renderApp();
    }
  }, 3_200);
}

async function commit(nextState, message = "") {
  state = nextState;
  try {
    await storage.save(state);
    ui.storageWarning = "";
  } catch (error) {
    ui.storageWarning =
      error instanceof Error
        ? error.message
        : "This session can continue, but saving may not work.";
  }
  renderApp();
  if (message) {
    showToast(message);
  }
}

function beginPending(pending) {
  ui.pending = pending;
  ui.aiError = null;
  renderApp();
}

function endWithAiError(kind, error, retry) {
  ui.pending = null;
  ui.aiError = {
    kind,
    message:
      error instanceof Error
        ? error.message
        : "The provider could not complete this reflection.",
    retry,
  };
  renderApp();
}

async function runVoice(figureId, forceLocal = false) {
  const figure = state.figures.find((item) => item.id === figureId);
  if (!figure) {
    return;
  }
  beginPending({ kind: "voice", figureId });
  try {
    const result = await generatePossibleVoice(figure, { forceLocal });
    ui.pending = null;
    ui.aiError = null;
    if (state.figures.some((item) => item.id === figureId)) {
      await commit(
        setPossibleVoice(state, figureId, result),
        result.mode === "safety" ? "Safety notice shown." : "A possible voice is ready.",
      );
    }
  } catch (error) {
    endWithAiError("voice", error, { kind: "voice", figureId });
  }
}

async function runInterview(figureId, question, forceLocal = false) {
  const figure = state.figures.find((item) => item.id === figureId);
  if (!figure) {
    return;
  }
  beginPending({ kind: "interview", figureId });
  try {
    const result = await interviewFigure(figure, question, { forceLocal });
    ui.pending = null;
    ui.aiError = null;
    if (state.figures.some((item) => item.id === figureId)) {
      await commit(
        addInterviewExchange(state, figureId, question, result),
        result.mode === "safety" ? "Safety notice shown." : "A possible reply is ready.",
      );
    }
  } catch (error) {
    endWithAiError("interview", error, {
      kind: "interview",
      figureId,
      question,
    });
  }
}

async function runSupervisor(focusNote, forceLocal = false) {
  beginPending({ kind: "supervisor" });
  try {
    const result = await superviseField(state.figures, focusNote, { forceLocal });
    ui.pending = null;
    ui.aiError = null;
    await commit(
      setSupervisorReflection(state, result),
      result.mode === "safety" ? "Safety notice shown." : "The puppet has reflected.",
    );
  } catch (error) {
    endWithAiError("supervisor", error, {
      kind: "supervisor",
      focusNote,
    });
  }
}

function downloadConstellation() {
  const data = JSON.stringify(exportConstellation(state), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `constellation-${date}.constellation.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Constellation data exported. API settings were not included.");
}

async function importConstellation(file) {
  if (!file || file.size > 1_000_000) {
    showToast("Choose a Constellation Studio JSON file smaller than 1 MB.", "error");
    return;
  }
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed?.format !== "constellation-studio" || !parsed.state) {
      throw new Error("This is not a Constellation Studio export.");
    }
    const imported = hydrateState(parsed.state);
    ui.formErrors = {};
    ui.questionError = "";
    ui.focusError = "";
    await commit(imported, "Constellation imported. API settings were unchanged.");
  } catch (error) {
    showToast(
      error instanceof Error ? error.message : "The file could not be imported.",
      "error",
    );
  }
}

async function handleClick(event) {
  const control = event.target.closest("[data-action]");
  if (!control) {
    return;
  }
  const action = control.dataset.action;

  if (action === "close-settings-backdrop" && event.target !== control) {
    return;
  }

  if (action === "focus-form") {
    afterRender(() => {
      getRequiredElement("#figure-name").scrollIntoView({ behavior: "smooth", block: "center" });
      getRequiredElement("#figure-name").focus();
    });
    return;
  }

  if (action === "load-examples") {
    let next = state;
    for (const figure of SEED_FIGURES) {
      next = addFigure(next, figure);
    }
    await commit(next, "Three optional examples were placed. Change or remove any of them.");
    return;
  }

  if (action === "move-figure") {
    await commit(moveFigure(state, control.dataset.figureId), "Figure moved gently.");
    return;
  }

  if (action === "move-selected" && state.selectedFigureId) {
    await commit(moveFigure(state, state.selectedFigureId), "Figure moved gently.");
    return;
  }

  if (action === "remove-selected" && state.selectedFigureId) {
    await commit(removeFigure(state, state.selectedFigureId), "Figure removed.");
    return;
  }

  if (action === "harmonize") {
    await commit(
      harmonizeFigures(state),
      "The figures were rearranged as an invitation—not a solution.",
    );
    return;
  }

  if (action === "invite-voice" && state.selectedFigureId) {
    await runVoice(state.selectedFigureId);
    return;
  }

  if (action === "retry-ai" || action === "use-local") {
    const retry = ui.aiError?.retry;
    if (!retry) {
      return;
    }
    const forceLocal = action === "use-local";
    if (retry.kind === "voice") {
      await runVoice(retry.figureId, forceLocal);
    } else if (retry.kind === "interview") {
      await runInterview(retry.figureId, retry.question, forceLocal);
    } else if (retry.kind === "supervisor") {
      await runSupervisor(retry.focusNote, forceLocal);
    }
    return;
  }

  if (action === "new-constellation") {
    if (
      state.figures.length &&
      !window.confirm(
        "Start a new constellation? Export first if you want to keep this one.",
      )
    ) {
      return;
    }
    await storage.clear();
    state = createInitialState();
    ui.aiError = null;
    ui.formErrors = {};
    renderApp();
    showToast("A fresh, open field is ready.");
    return;
  }

  if (action === "export") {
    downloadConstellation();
    return;
  }

  if (action === "import") {
    getRequiredElement("#import-file").click();
    return;
  }

  if (action === "open-settings") {
    ui.settingsOpen = true;
    ui.settingsError = "";
    ui.testResult = "";
    await loadProviderStatus();
    renderApp();
    afterRender(() => getRequiredElement("#settings-provider").focus());
    return;
  }

  if (action === "close-settings" || action === "close-settings-backdrop") {
    ui.settingsOpen = false;
    ui.settingsError = "";
    ui.testResult = "";
    renderApp();
    return;
  }

  if (action === "remove-provider-key") {
    const provider = PROVIDERS[ui.settingsProvider];
    if (!window.confirm(`Remove the saved ${provider.name} key from this Mac?`)) {
      return;
    }
    ui.pending = { kind: "settings" };
    ui.settingsError = "";
    renderApp();
    const response = await window.constellationDesktop.removeProvider(
      ui.settingsProvider,
    );
    ui.pending = null;
    if (!response?.ok) {
      ui.settingsError = response?.message || "The saved key could not be removed.";
    } else {
      ui.providerStatus = response;
      showToast(`${provider.name} key removed.`);
    }
    renderApp();
    return;
  }

  if (action === "test-provider") {
    ui.pending = { kind: "provider-test" };
    ui.settingsError = "";
    ui.testResult = "";
    renderApp();
    const response = await window.constellationDesktop.testProvider();
    ui.pending = null;
    if (!response?.ok) {
      ui.settingsError = response?.message || "The connection test failed.";
    } else {
      const provider = PROVIDERS[response.provider]?.name || response.provider;
      ui.testResult = `${provider} responded successfully using ${response.model}.`;
    }
    renderApp();
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.target;

  if (form.id === "figure-form") {
    const data = Object.fromEntries(new FormData(form));
    const validation = validateFigureInput(data);
    ui.formErrors = validation.errors;
    if (!validation.valid) {
      renderApp();
      afterRender(() => getRequiredElement("#figure-name").focus());
      return;
    }
    ui.formErrors = {};
    await commit(addFigure(state, validation.values), `${validation.values.name} was placed.`);
    return;
  }

  if (form.id === "interview-form") {
    const validation = validateQuestion(new FormData(form).get("question"));
    ui.questionError = validation.error;
    if (!validation.valid) {
      renderApp();
      afterRender(() => getRequiredElement("#interview-question").focus());
      return;
    }
    ui.questionError = "";
    await runInterview(state.selectedFigureId, validation.value);
    return;
  }

  if (form.id === "supervisor-form") {
    const validation = validateFocusNote(new FormData(form).get("focusNote"));
    ui.focusError = validation.error;
    if (!validation.valid) {
      renderApp();
      afterRender(() => getRequiredElement("#supervisor-focus").focus());
      return;
    }
    ui.focusError = "";
    await runSupervisor(validation.value);
    return;
  }

  if (form.id === "settings-form") {
    const data = new FormData(form);
    let apiKey = String(data.get("apiKey") || "");
    const model = String(data.get("model") || "");
    ui.pending = { kind: "settings" };
    ui.settingsError = "";
    ui.testResult = "";
    renderApp();
    const response = await window.constellationDesktop.saveProvider({
      provider: ui.settingsProvider,
      apiKey,
      model,
    });
    apiKey = "";
    ui.pending = null;
    if (!response?.ok) {
      ui.settingsError = response?.message || "The provider settings could not be saved.";
      renderApp();
      return;
    }
    ui.providerStatus = response;
    renderApp();
    showToast(`${PROVIDERS[ui.settingsProvider].name} is now the active provider.`);
  }
}

function handleChange(event) {
  if (event.target.id === "settings-provider") {
    ui.settingsProvider = event.target.value;
    ui.settingsError = "";
    ui.testResult = "";
    renderApp();
    afterRender(() => getRequiredElement("#settings-api-key").focus());
  }
  if (event.target.id === "import-file") {
    void importConstellation(event.target.files?.[0]);
  }
}

appElement.addEventListener("click", (event) => void handleClick(event));
appElement.addEventListener("submit", (event) => void handleSubmit(event));
appElement.addEventListener("change", handleChange);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && ui.settingsOpen) {
    ui.settingsOpen = false;
    renderApp();
  }
});

await loadProviderStatus();
renderApp();
