<p align="center">
  <img src="assets/icon.svg" width="116" alt="Constellation Studio app icon" />
</p>

<h1 align="center">Constellation Studio</h1>

<p align="center">
  <strong>A private space to move symbols, notice patterns, and invite thoughtful possibilities.</strong><br />
  <em>A calm, local-first macOS app in the <a href="https://philip-wintrip.nl/WintripSuite/">WintripSuite</a>.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-macOS%20Apple%20Silicon-321c3c?style=flat-square&logo=apple&logoColor=white" alt="macOS Apple Silicon" />
  <img src="https://img.shields.io/badge/Security-macOS%20Keychain-176e69?style=flat-square&logo=apple&logoColor=white" alt="macOS Keychain" />
  <img src="https://img.shields.io/badge/AI-OpenAI%20%7C%20Grok%20%7C%20DeepSeek%20%7C%20Gemini-7d5b8f?style=flat-square" alt="Four optional AI providers" />
  <img src="https://img.shields.io/badge/Data-local--first-ff785f?style=flat-square" alt="Local-first data" />
  <a href="https://philip-wintrip.nl/WintripSuite/"><img src="https://img.shields.io/badge/Website-WintripSuite-efc96d?style=flat-square&logo=safari&logoColor=24132d" alt="WintripSuite website" /></a>
</p>

![Constellation Studio’s symbolic reflection board](assets/preview.png)

> [!IMPORTANT]
> **Constellation Studio is a symbolic reflection tool—not therapy, diagnosis, mind-reading, crisis support, or a source of objective truth.** It cannot know what another person thinks or feels, and it must not replace professional care.

## ✦ Make a little space around a question

Constellation Studio lets you place people, animals, objects, feelings, places, and ideas on a visual field. Move them, sit with the new arrangement, and decide for yourself what—if anything—it evokes.

The app begins with an empty board. Three optional examples are available, but nothing is interpreted or placed without your choice.

### What you can do

- **Build a visual field** with accessible, keyboard-friendly figure tokens.
- **Move and gently rearrange figures** while every position stays safely bounded.
- **Invite a possible voice** that is always labeled as imaginative metaphor.
- **Interview a selected symbol** without pretending to speak for a real person.
- **Ask the supervisor puppet** for one deliberately humble, non-authoritative angle.
- **Read the Learning Lens** for balanced background, evidence limits, and independent sources.
- **Work without AI** through the built-in local demo.
- **Import and export** versioned constellation JSON without provider settings or API keys.

## ◌ Bring your own AI—or bring none

The desktop app supports optional user-supplied API keys:

| Provider | Default model | Interface | Privacy-oriented default |
| --- | --- | --- | --- |
| OpenAI | `gpt-5.6` | Responses API | Remote response storage disabled |
| Grok by xAI | `grok-4.3` | Responses API | Remote response storage disabled |
| DeepSeek | `deepseek-v4-flash` | Chat Completions | Thinking disabled for short reflections |
| Gemini | `gemini-2.5-flash-lite` | Interactions API | Remote interaction storage disabled |

Model names remain editable in **AI settings**, so account-specific or renamed models do not require a rebuild.

When you save a key, the interface passes it once through a narrow Electron bridge. The main process immediately encrypts it with Electron `safeStorage`, backed by macOS Keychain. Saved keys are never returned to the interface, logged, included in constellation state or exports, or bundled with the app. A decrypted key exists only transiently while the main process sends a direct request to the chosen provider.

Without a key—or without a network connection—the local demo remains available. When a remote provider is selected, that provider’s terms and data policies apply.

## 🔒 Privacy and safety by design

- Constellation data stays in IndexedDB, with a compact localStorage fallback.
- API requests run in Electron’s isolated main process, never from browser code.
- The renderer has no Node integration and receives only a narrow, allowlisted preload API.
- The packaged UI uses a private `constellation://app` protocol while file-protocol privileges remain disabled.
- External navigation is isolated, app permissions are denied by default, and IPC senders are validated.
- Prompt size, history, response length, timeouts, imports, and stored state are bounded.
- Model output is treated as untrusted text, screened locally, and rendered with HTML escaping.
- Crisis-related language is intercepted locally before an AI request and points toward emergency, crisis-line, or qualified professional support.

Safety screening is a boundary—not a guarantee. Users remain in charge and can ignore every reflective suggestion.

## 🚀 Build and run on macOS

### Requirements

- An Apple-silicon Mac
- Node.js 22.12 or newer
- npm

```sh
git clone https://github.com/pwintri2/ConstellationStudio.git
cd ConstellationStudio
npm install
```

Start the browser development version in local-demo mode:

```sh
npm run dev
```

Start the full Electron development app:

```sh
npm run desktop:dev
```

Build and install the local macOS application:

```sh
npm run dist:mac
npm run install:mac
```

`dist:mac` creates an arm64 `.app` under `~/Library/Caches/ConstellationStudioBuild/release/mac-arm64/`. `package:mac` creates a DMG in the same cache tree. `install:mac` validates the bundle and installs it in `~/Applications` for Spotlight and Launchpad.

The current build is ad-hoc signed for local use and is not notarized. Public distribution would require Apple Developer ID signing, a hardened runtime review, and notarization.

## ✓ Quality checks

```sh
npm run lint
npm run test
npm run test:e2e
npm run build
```

- **Vitest** covers state transitions, bounded movement, migration, validation, crisis detection, provider contracts, encrypted key storage, and output escaping.
- **Playwright** covers adding, selecting, moving, and persisting figures plus the no-key local fallback.
- **Vite** produces the renderer bundle embedded in the Electron app.

## Architecture

```mermaid
flowchart LR
  UI[Vanilla JS interface] -->|versioned state| DB[(IndexedDB)]
  UI -->|allowlisted methods| PRELOAD[Isolated preload bridge]
  PRELOAD --> MAIN[Electron main process]
  MAIN --> KEYCHAIN[macOS Keychain / safeStorage]
  MAIN --> OPENAI[OpenAI]
  MAIN --> XAI[xAI / Grok]
  MAIN --> DEEPSEEK[DeepSeek]
  MAIN --> GEMINI[Gemini]
  UI --> DEMO[Local reflective demo]
```

The code stays intentionally small and inspectable:

```text
desktop/   Secure shell, key store, provider adapters, private app protocol
src/app/   Versioned state and storage abstraction
src/ui/    Focused, accessible view modules
src/services/  Reflection, research, and deterministic safety boundaries
tests/     Unit, provider-contract, key-store, and browser smoke tests
scripts/   Icon, packaging, and safe macOS installation helpers
```

## Safety boundaries

Constellation Studio deliberately does not:

- claim to reveal another person’s thoughts or feelings;
- diagnose mental-health conditions;
- confirm abuse, trauma, hidden facts, or supernatural meanings;
- predict the future or assign blame;
- pressure forgiveness, reconciliation, closeness, or contact;
- present Bert Hellinger’s ideas or constellation practice as established psychological fact.

The Learning Lens distinguishes mainstream family-systems ideas from constellation practice and presents both reported benefits and major evidence limitations. It uses a curated local source list and never claims live research.

## Data and exports

Constellation state persists locally across relaunches. **New constellation** asks before replacing a non-empty board. Exports contain only versioned constellation data and visibly labeled reflection history—not API keys or provider configuration. Older state is migrated conservatively, and malformed or unavailable storage degrades safely.

## Part of WintripSuite

Discover Constellation Studio and the other local-first creative tools at **[philip-wintrip.nl/WintripSuite](https://philip-wintrip.nl/WintripSuite/)**.

## License

Released under the [MIT License](LICENSE).

<p align="center">
  Made with care by <a href="https://philip-wintrip.nl/WintripSuite/">Philip Wintrip</a> · <em>go slowly; you can always move a figure back</em>
</p>
