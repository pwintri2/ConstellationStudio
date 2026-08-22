import { PROVIDERS } from "../app/constants.js";
import { escapeHtml } from "../utils/escape-html.js";

function providerOptions(selected) {
  return Object.entries(PROVIDERS)
    .map(
      ([id, provider]) =>
        `<option value="${id}" ${selected === id ? "selected" : ""}>${escapeHtml(provider.name)}</option>`,
    )
    .join("");
}

export function renderSettings(ui) {
  if (!ui.settingsOpen) {
    return "";
  }
  const providerId = ui.settingsProvider;
  const provider = PROVIDERS[providerId];
  const saved = ui.providerStatus.providers?.[providerId] || {
    configured: false,
    model: provider.model,
  };
  const pending = ui.pending?.kind === "settings" || ui.pending?.kind === "provider-test";
  const canTest =
    saved.configured && ui.providerStatus.selectedProvider === providerId && !pending;
  return `
    <div class="modal-layer" data-action="close-settings-backdrop">
      <section class="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div class="settings-modal__heading">
          <div>
            <p class="eyebrow">Bring your own key</p>
            <h2 id="settings-title">AI settings</h2>
          </div>
          <button class="icon-button" type="button" data-action="close-settings" aria-label="Close AI settings">×</button>
        </div>

        <div class="security-note">
          <span aria-hidden="true">◆</span>
          <p><strong>Private by design.</strong> Keys are encrypted with macOS secure storage and used only in the desktop main process. They never enter constellation data or exports.</p>
        </div>

        ${
          ui.providerStatus.available
            ? ""
            : `<div class="inline-alert"><p>API providers are available in the installed macOS app. This browser preview continues in local demo mode.</p></div>`
        }
        ${
          ui.settingsError
            ? `<div class="inline-alert inline-alert--error" role="alert"><p>${escapeHtml(ui.settingsError)}</p></div>`
            : ""
        }

        <form id="settings-form" class="settings-form" novalidate>
          <div class="field">
            <label for="settings-provider">Active provider</label>
            <div class="select-wrap">
              <select id="settings-provider" name="provider" ${pending ? "disabled" : ""}>
                ${providerOptions(providerId)}
              </select>
            </div>
          </div>

          <div class="provider-status-card">
            <div class="provider-status-card__name">
              <span class="provider-monogram">${escapeHtml(provider.name.slice(0, 1))}</span>
              <div>
                <strong>${escapeHtml(provider.name)}</strong>
                <span class="configuration-state ${saved.configured ? "is-configured" : ""}">
                  ${saved.configured ? "Key saved securely" : "No key saved · local demo available"}
                </span>
              </div>
            </div>
          </div>

          <div class="field">
            <div class="label-row">
              <label for="settings-api-key">${escapeHtml(provider.keyLabel)}</label>
              <span>${saved.configured ? "Leave blank to keep saved key" : "Required for AI"}</span>
            </div>
            <input
              id="settings-api-key"
              name="apiKey"
              type="password"
              autocomplete="new-password"
              spellcheck="false"
              maxlength="1024"
              placeholder="${escapeHtml(saved.configured ? "••••••••••••••••" : provider.keyPlaceholder)}"
              ${ui.providerStatus.available ? "" : "disabled"}
            />
          </div>

          <div class="field">
            <label for="settings-model">Model</label>
            <input
              id="settings-model"
              name="model"
              type="text"
              value="${escapeHtml(saved.model || provider.model)}"
              maxlength="100"
              autocomplete="off"
              spellcheck="false"
              ${ui.providerStatus.available ? "" : "disabled"}
            />
            <p class="field-hint">The editable default keeps the app usable if provider model names change.</p>
          </div>

          ${
            providerId === "gemini"
              ? `<p class="provider-footnote">Google is moving Gemini API access to new authorization keys. If an older key stops working, create a current key in Google AI Studio.</p>`
              : ""
          }

          <div class="settings-actions">
            <button class="button button--coral" type="submit" ${!ui.providerStatus.available || pending ? "disabled" : ""}>
              ${ui.pending?.kind === "settings" ? "Saving…" : "Save & use provider"}
            </button>
            <button class="button button--ghost" type="button" data-action="test-provider" ${canTest ? "" : "disabled"} title="Save this provider as active before testing it">
              ${ui.pending?.kind === "provider-test" ? "Testing…" : "Test connection"}
            </button>
            <button class="text-button text-button--danger" type="button" data-action="remove-provider-key" ${!saved.configured || pending ? "disabled" : ""}>
              Remove saved key
            </button>
          </div>
          ${
            ui.testResult
              ? `<p class="test-result" role="status"><span aria-hidden="true">✓</span>${escapeHtml(ui.testResult)}</p>`
              : ""
          }
        </form>

        <p class="settings-privacy">Requests go directly from this Mac to the selected provider. Their terms and data policies apply. Avoid entering details you would not want to share with that provider.</p>
      </section>
    </div>`;
}
