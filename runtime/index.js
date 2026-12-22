// Open Agentic Web Browser Runtime Entrypoint (MVP Profile 0.3)
// Loads agent-manifest.json, temaclear.network.json, links.json, and site-actions.js
// Runs in Zero-Key Deterministic Mode by default, and seamlessly upgrades to BYOK LLM Mode
// when the visitor enters an API key in AI model settings.

import { ActionRegistry } from "./action-registry.js";
import { ZeroKeyNetworkEngine } from "./zero-key-engine.js";
import { ByokLlmRunner } from "./byok-runner.js";
import { App } from "../script.js";

const PROVIDER_PRESETS = {
  otari: {
    label: "Mozilla Otari (Default)",
    baseUrl: "https://api.otari.ai/api/v1",
    model: "alibaba/qwen3.8-flash"
  },
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini"
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini"
  },
  groq: {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile"
  },
  ollama: {
    label: "Local Ollama",
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.2"
  }
};

class TemaClearRuntime {
  constructor() {
    this.manifest = null;
    this.network = null;
    this.links = null;
    this.registry = null;
    this.zeroKeyEngine = null;
    this.byokRunner = null;
    this.byokConfig = null;
    this.busy = false;
    this.traceCount = 0;
  }

  async boot() {
    const statusEl = document.getElementById("assistant-status");
    try {
      const [manifestRes, linksRes] = await Promise.all([
        fetch("./agent-manifest.json"),
        fetch("./links.json")
      ]);
      if (!manifestRes.ok) throw new Error("Failed to load agent-manifest.json");
      this.manifest = await manifestRes.json();
      this.links = linksRes.ok ? await linksRes.json() : { version: 1, networks: {} };

      const netEntry = this.manifest.networks[0];
      const netRes = await fetch(netEntry.hocon);
      if (!netRes.ok) throw new Error("Failed to load " + netEntry.hocon);
      this.network = await netRes.json();

      this.registry = new ActionRegistry({
        allowedTools: this.manifest.actions?.agentTools || null,
        confirmHandler: (req) => this.askUserConfirmation(req),
        onTrace: (entry) => this.appendTrace(entry)
      });

      const actionsUrl = new URL(this.manifest.actions.module, window.location.href).href;
      const actionsMod = await import(actionsUrl);
      actionsMod.registerActions(this.registry);

      const commonOpts = {
        network: this.network,
        manifest: this.manifest,
        links: this.links,
        registry: this.registry,
        peerConsentHandler: (req) => this.askUserConfirmation(req),
        onAgentStep: (step) => this.highlightAgent(step.agent, step.detail),
        onPeerResult: (peerRes) => App.page.setPeerDemurrage(peerRes)
      };

      this.zeroKeyEngine = new ZeroKeyNetworkEngine(commonOpts);
      this.byokRunner = new ByokLlmRunner(commonOpts);

      this.renderTopology();
      this.bindUi();

      if (statusEl) {
        statusEl.textContent =
          "Runtime ready · Loaded " +
          this.network.tools.filter((t) => t.instructions).length +
          " agents + 1 peer network from temaclear.network.json (Zero-Key Mode active).";
      }
      this.appendMessage(
        "assistant",
        "TemaClear Agent Network loaded (" +
          this.network.tools.filter((t) => t.instructions).map((t) => t.name).join(" -> ") +
          "). Running in Zero-Key Browser Mode — pick a scenario or type a shipment below, or open AI model settings to plug in your own Otari / OpenAI key."
      );
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = "Runtime failed to load: " + (err instanceof Error ? err.message : String(err));
      }
    }
  }

  renderTopology() {
    const container = document.getElementById("agent-topology");
    if (!container || !this.network) return;
    container.innerHTML = "";

    const nodes = [
      ...this.network.tools.filter((a) => a.instructions).map((a) => ({
        id: a.name,
        role: a.name === this.manifest.networks[0].front_man ? "Front Agent" : "Specialist",
        peer: false
      })),
      { id: "ghana_freight_peer", role: "Peer §3.2", peer: true }
    ];

    for (const node of nodes) {
      const chip = document.createElement("div");
      chip.className = "agent-chip" + (node.peer ? " is-peer" : "");
      chip.dataset.agentId = node.id;
      chip.innerHTML =
        '<span class="agent-dot"></span><span class="agent-name">' +
        escapeHtml(node.id) +
        '</span><span class="agent-role">' +
        escapeHtml(node.role) +
        "</span>";
      container.appendChild(chip);
    }
  }

  highlightAgent(agentId, detail) {
    const chips = document.querySelectorAll(".agent-chip");
    chips.forEach((chip) => {
      if (chip.dataset.agentId === agentId) {
        chip.classList.add("is-active");
      } else {
        chip.classList.remove("is-active");
      }
    });
    const liveEl = document.getElementById("agent-live-step");
    if (liveEl) {
      liveEl.textContent = agentId + ": " + detail;
    }
  }

  bindUi() {
    const input = document.getElementById("ns-input");
    const sendBtn = document.getElementById("ns-send");
    const providerSelect = document.getElementById("ns-provider");
    const baseUrlInput = document.getElementById("ns-base-url");
    const modelInput = document.getElementById("ns-model");
    const keyInput = document.getElementById("ns-key");
    const applyBtn = document.getElementById("ns-apply");
    const clearKeyBtn = document.getElementById("ns-clear-key");
    const modeBadge = document.getElementById("runtime-mode-badge");
    const settingsStatus = document.getElementById("ns-settings-status");

    if (providerSelect) {
      providerSelect.addEventListener("change", () => {
        const preset = PROVIDER_PRESETS[providerSelect.value];
        if (preset) {
          if (baseUrlInput) baseUrlInput.value = preset.baseUrl;
          if (modelInput) modelInput.value = preset.model;
        }
      });
    }

    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        const apiKey = (keyInput?.value || "").trim();
        const baseUrl = (baseUrlInput?.value || PROVIDER_PRESETS.otari.baseUrl).trim();
        const model = (modelInput?.value || PROVIDER_PRESETS.otari.model).trim();
        if (!apiKey) {
          if (settingsStatus) settingsStatus.textContent = "Enter an API key to enable BYOK LLM Mode, or keep using Zero-Key Mode.";
          return;
        }
        this.byokConfig = { apiKey, baseUrl, model };
        if (modeBadge) {
          modeBadge.textContent = "BYOK LLM Mode (" + model + ")";
          modeBadge.classList.add("is-byok");
        }
        if (settingsStatus) {
          settingsStatus.textContent = "BYOK active for " + baseUrl + " (key stays in browser memory only).";
        }
      });
    }

    if (clearKeyBtn) {
      clearKeyBtn.addEventListener("click", () => {
        this.byokConfig = null;
        if (keyInput) keyInput.value = "";
        if (modeBadge) {
          modeBadge.textContent = "Zero-Key Browser Mode";
          modeBadge.classList.remove("is-byok");
        }
        if (settingsStatus) {
          settingsStatus.textContent = "Cleared key. Returned to Zero-Key Browser Mode.";
        }
      });
    }

    const submit = async () => {
      if (this.busy) return;
      const msg = (input?.value || "").trim();
      if (!msg) return;
      if (input) input.value = "";
      await this.handleUserMessage(msg);
    };

    if (sendBtn) sendBtn.addEventListener("click", submit);
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          submit();
        }
      });
    }

    document.querySelectorAll("[data-quick-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prompt = btn.getAttribute("data-quick-prompt");
        if (prompt && !this.busy) {
          this.handleUserMessage(prompt);
        }
      });
    });
  }

  async handleUserMessage(msg) {
    this.busy = true;
    const sendBtn = document.getElementById("ns-send");
    if (sendBtn) sendBtn.disabled = true;
    this.appendMessage("user", msg);

    try {
      let reply;
      if (this.byokConfig && this.byokConfig.apiKey) {
        reply = await this.byokRunner.runTurn(msg, this.byokConfig);
      } else {
        reply = await this.zeroKeyEngine.runTurn(msg);
      }
      this.appendMessage("assistant", reply);
    } catch (err) {
      this.appendMessage(
        "assistant",
        "Error running agent turn: " + (err instanceof Error ? err.message : String(err))
      );
    } finally {
      this.busy = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  appendMessage(role, text) {
    const log = document.getElementById("chat-log");
    if (!log) return;
    const item = document.createElement("div");
    item.className = "chat-msg chat-msg-" + role;
    const label = role === "user" ? "Importer" : "TemaClear Network";
    item.innerHTML =
      '<div class="chat-role">' +
      escapeHtml(label) +
      '</div><div class="chat-body">' +
      escapeHtml(text).replace(/\n/g, "<br>") +
      "</div>";
    log.appendChild(item);
    log.scrollTop = log.scrollHeight;
  }

  appendTrace(entry) {
    const list = document.getElementById("trace-list");
    const countEl = document.getElementById("trace-count");
    this.traceCount += 1;
    if (countEl) countEl.textContent = String(this.traceCount);
    if (!list) return;

    const li = document.createElement("li");
    li.className = "trace-item trace-" + entry.status;
    li.innerHTML =
      '<div class="trace-head"><strong>' +
      escapeHtml(entry.agent) +
      "</strong> -> <code>" +
      escapeHtml(entry.tool) +
      '</code> <span class="trace-badge">' +
      escapeHtml(entry.effect) +
      " · " +
      escapeHtml(entry.status) +
      "</span></div>" +
      '<div class="trace-args">args: <code>' +
      escapeHtml(JSON.stringify(entry.args || {})) +
      "</code></div>";
    list.prepend(li);
  }

  askUserConfirmation(req) {
    return new Promise((resolve) => {
      const dialog = document.getElementById("confirm-modal");
      const titleEl = document.getElementById("confirm-title");
      const msgEl = document.getElementById("confirm-message");
      const metaEl = document.getElementById("confirm-meta");
      const approveBtn = document.getElementById("confirm-approve");
      const cancelBtn = document.getElementById("confirm-cancel");

      if (!dialog || !approveBtn || !cancelBtn) {
        resolve(false);
        return;
      }

      if (titleEl) titleEl.textContent = req.title || "Confirm Action";
      if (req.kind === "peer_network") {
        if (msgEl) {
          msgEl.textContent =
            "Allow TemaClear to call peer network " +
            req.peerName +
            " (" +
            req.peerUrl +
            ")?";
        }
        if (metaEl) {
          metaEl.textContent =
            "Shared (sly_data allowlist): " +
            JSON.stringify(req.sharedContext) +
            "\nWithheld (private_context): " +
            (req.withheldContext || []).join(", ");
        }
      } else {
        if (msgEl) msgEl.textContent = req.message || "Confirm irreversible action?";
        if (metaEl) {
          metaEl.textContent =
            "Agent: " +
            (req.agentName || "clearance_coordinator") +
            "\nAction: " +
            (req.actionName || "") +
            "\nArguments: " +
            (req.details || "{}");
        }
      }

      const cleanup = (answer) => {
        approveBtn.removeEventListener("click", onApprove);
        cancelBtn.removeEventListener("click", onCancel);
        dialog.hidden = true;
        resolve(answer);
      };

      const onApprove = () => cleanup(true);
      const onCancel = () => cleanup(false);

      approveBtn.addEventListener("click", onApprove);
      cancelBtn.addEventListener("click", onCancel);
      dialog.hidden = false;
      approveBtn.focus();
    });
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const bootRuntime = () => {
  const rt = new TemaClearRuntime();
  window.__temaclearRuntime = rt;
  rt.boot();
};
if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", bootRuntime);
} else {
  bootRuntime();
}
