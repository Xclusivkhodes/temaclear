// TemaClear Page Application — Live Workspace State & UI Renderer
// Shared by the page's own form controls and site-actions.js so both human clicks
// and agent tool calls update the exact same source of truth.

import {
  HS_CATALOG,
  PRESET_SCENARIOS,
  DEFAULT_EXCHANGE_RATE_GHS,
  lookupHsTariff,
  calculateIcumsDuties,
  checkRegulatoryPermits,
  buildLockedDossier
} from "./src/customs-engine.js";

class TemaClearPage {
  constructor() {
    const initial = PRESET_SCENARIOS[0];
    this.state = {
      shipment: {
        goodsDescription: initial.goodsDescription,
        hsCode: initial.hsCode,
        portCode: initial.portCode,
        containerSize: initial.containerSize,
        fobUsd: initial.fobUsd,
        freightUsd: initial.freightUsd,
        insuranceUsd: initial.insuranceUsd,
        exchangeRateGhs: initial.exchangeRateGhs,
        vehicleYear: initial.vehicleYear
      },
      // Browser-local private context — NEVER returned by getPublicState() or sent to peers (§2.1, §5)
      privateContext: {
        importerTin: "",
        supplierInvoiceRef: ""
      },
      dutyResult: null,
      permitAudit: null,
      peerDemurrage: null,
      lockedDossier: null
    };
  }

  init() {
    this.renderPresets();
    this.populateHsSelect();
    this.bindForm();
    this.recomputeAll();
  }

  getPublicState() {
    return {
      shipment: { ...this.state.shipment },
      private_context_summary: {
        importer_tin_set: Boolean(this.state.privateContext.importerTin),
        supplier_invoice_set: Boolean(this.state.privateContext.supplierInvoiceRef),
        policy: "Browser-local only; never transmitted to peer networks."
      },
      duty_result: this.state.dutyResult,
      permit_audit: this.state.permitAudit,
      peer_demurrage: this.state.peerDemurrage,
      locked_dossier: this.state.lockedDossier
    };
  }

  lookupTariff(goodsDescription) {
    return lookupHsTariff(goodsDescription);
  }

  updateShipment(args) {
    const s = this.state.shipment;
    if (args.goods_description !== undefined) s.goodsDescription = String(args.goods_description);
    if (args.hs_code !== undefined) s.hsCode = String(args.hs_code);
    if (args.port_code !== undefined) s.portCode = String(args.port_code).toUpperCase();
    if (args.container_size !== undefined) s.containerSize = String(args.container_size);
    if (args.fob_usd !== undefined) s.fobUsd = Number(args.fob_usd);
    if (args.freight_usd !== undefined) s.freightUsd = Number(args.freight_usd);
    if (args.insurance_usd !== undefined) s.insuranceUsd = Number(args.insurance_usd);
    if (args.exchange_rate_ghs !== undefined) s.exchangeRateGhs = Number(args.exchange_rate_ghs);
    if (args.vehicle_year !== undefined) s.vehicleYear = args.vehicle_year ? Number(args.vehicle_year) : null;

    this.syncFormFromState();
    return { ok: true, shipment: { ...this.state.shipment } };
  }

  runDutyCalculation(args) {
    const s = this.state.shipment;
    const payload = {
      hs_code: args.hs_code || s.hsCode,
      goods_description: args.goods_description || s.goodsDescription,
      fob_usd: args.fob_usd ?? s.fobUsd,
      freight_usd: args.freight_usd ?? s.freightUsd,
      insurance_usd: args.insurance_usd ?? s.insuranceUsd,
      exchange_rate_ghs: args.exchange_rate_ghs ?? s.exchangeRateGhs ?? DEFAULT_EXCHANGE_RATE_GHS,
      vehicle_year: args.vehicle_year ?? s.vehicleYear
    };
    const res = calculateIcumsDuties(payload);
    if (!res.ok) return res;

    s.hsCode = res.tariff.hs_code;
    s.fobUsd = Number(payload.fob_usd);
    s.freightUsd = Number(payload.freight_usd);
    s.insuranceUsd = Number(payload.insurance_usd);
    s.exchangeRateGhs = Number(payload.exchange_rate_ghs);
    if (payload.vehicle_year) s.vehicleYear = Number(payload.vehicle_year);

    this.state.dutyResult = res;
    this.syncFormFromState();
    this.renderDutyLedger();
    return res;
  }

  runPermitAudit(args) {
    const s = this.state.shipment;
    const res = checkRegulatoryPermits({
      hs_code: args.hs_code || s.hsCode,
      port_code: args.port_code || s.portCode,
      vehicle_year: args.vehicle_year ?? s.vehicleYear
    });
    if (!res.ok) return res;
    this.state.permitAudit = res;
    this.renderPermitAudit();
    return res;
  }

  setPeerDemurrage(peerResult) {
    this.state.peerDemurrage = peerResult;
    this.renderPeerDemurrage();
  }

  lockDossier(note) {
    if (!this.state.dutyResult) this.recomputeAll();
    const dossier = buildLockedDossier(this.state, note);
    this.state.lockedDossier = dossier;
    this.renderLockedDossier();
    return { ok: true, dossier };
  }

  recomputeAll() {
    this.syncFormFromState();
    this.runDutyCalculation({});
    this.runPermitAudit({});
    this.renderPeerDemurrage();
    this.renderLockedDossier();
  }

  renderPresets() {
    const bar = document.getElementById("preset-bar");
    if (!bar) return;
    bar.innerHTML = "";
    this.activePresetId = this.activePresetId || PRESET_SCENARIOS[0]?.id || null;
    for (const preset of PRESET_SCENARIOS) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = preset.id === this.activePresetId;
      btn.className = "preset-btn" + (isActive ? " is-active" : "");
      btn.dataset.presetId = preset.id;
      btn.setAttribute("aria-pressed", String(isActive));
      btn.textContent = preset.label;
      btn.addEventListener("click", () => {
        this.activePresetId = preset.id;
        bar.querySelectorAll(".preset-btn").forEach((el) => {
          const active = el.dataset.presetId === preset.id;
          el.classList.toggle("is-active", active);
          el.setAttribute("aria-pressed", String(active));
        });
        this.state.shipment = {
          goodsDescription: preset.goodsDescription,
          hsCode: preset.hsCode,
          portCode: preset.portCode,
          containerSize: preset.containerSize,
          fobUsd: preset.fobUsd,
          freightUsd: preset.freightUsd,
          insuranceUsd: preset.insuranceUsd,
          exchangeRateGhs: preset.exchangeRateGhs,
          vehicleYear: preset.vehicleYear
        };
        this.state.lockedDossier = null;
        this.recomputeAll();
      });
      bar.appendChild(btn);
    }
  }

  populateHsSelect() {
    const sel = document.getElementById("field-hs");
    if (!sel) return;
    sel.innerHTML = "";
    for (const item of HS_CATALOG) {
      const opt = document.createElement("option");
      opt.value = item.hs_code;
      opt.textContent = item.hs_code + " — " + item.title + " (" + Math.round(item.duty_rate * 100) + "% CET)";
      sel.appendChild(opt);
    }
  }

  bindForm() {
    const form = document.getElementById("shipment-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        this.readFormIntoState();
        this.recomputeAll();
      });
      form.addEventListener("change", (e) => {
        if (e.target && e.target.id !== "field-tin") {
          this.readFormIntoState();
          this.recomputeAll();
        }
      });
    }

    const tinInput = document.getElementById("field-tin");
    if (tinInput) {
      tinInput.addEventListener("input", () => {
        this.state.privateContext.importerTin = tinInput.value.trim();
      });
    }

    const dlBtn = document.getElementById("download-dossier-btn");
    if (dlBtn) {
      dlBtn.addEventListener("click", () => {
        if (!this.state.lockedDossier) return;
        const blob = new Blob([JSON.stringify(this.state.lockedDossier, null, 2)], {
          type: "application/json"
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = this.state.lockedDossier.dossier_ref + ".json";
        a.click();
        URL.revokeObjectURL(url);
      });
    }
  }

  readFormIntoState() {
    const val = (id) => document.getElementById(id)?.value ?? "";
    const s = this.state.shipment;
    s.goodsDescription = val("field-goods").trim() || s.goodsDescription;
    s.hsCode = val("field-hs") || s.hsCode;
    s.portCode = val("field-port") || "TEMA";
    s.containerSize = val("field-container") || "40ft";
    s.fobUsd = Math.max(1, Number(val("field-fob")) || s.fobUsd);
    s.freightUsd = Math.max(0, Number(val("field-freight")) || 0);
    s.insuranceUsd = Math.max(0, Number(val("field-insurance")) || 0);
    s.exchangeRateGhs = Math.max(1, Number(val("field-rate")) || DEFAULT_EXCHANGE_RATE_GHS);
    const vy = Number(val("field-vehicle-year"));
    s.vehicleYear = vy >= 1985 && vy <= 2026 ? vy : null;
  }

  syncFormFromState() {
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v ?? "";
    };
    const s = this.state.shipment;
    set("field-goods", s.goodsDescription);
    set("field-hs", s.hsCode);
    set("field-port", s.portCode);
    set("field-container", s.containerSize);
    set("field-fob", s.fobUsd);
    set("field-freight", s.freightUsd);
    set("field-insurance", s.insuranceUsd);
    set("field-rate", s.exchangeRateGhs);
    set("field-vehicle-year", s.vehicleYear || "");
  }

  renderDutyLedger() {
    const d = this.state.dutyResult;
    if (!d) return;
    const setText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setText("kpi-cif", "GHS " + fmt(d.cif_ghs) + " ($" + fmt(d.cif_usd) + ")");
    setText("kpi-payable", "GHS " + fmt(d.total_payable_ghs) + " ($" + fmt(d.total_payable_usd) + ")");
    setText("kpi-effective", d.effective_tax_rate_pct + "%");
    setText("kpi-landed", "GHS " + fmt(d.landed_cost_ghs));
    setText("ledger-tariff-note", d.tariff.hs_code + " · " + d.tariff.title + " — " + d.tariff.notes);

    const tbody = document.getElementById("ledger-tbody");
    if (tbody) {
      tbody.innerHTML = "";
      for (const line of d.lines) {
        const tr = document.createElement("tr");
        if (line.code === "OVERAGE") tr.className = "row-alert";
        tr.innerHTML =
          "<td><strong>" +
          escapeHtml(line.label) +
          "</strong></td>" +
          '<td class="mono">' +
          escapeHtml(line.rate) +
          "</td>" +
          '<td class="muted">' +
          escapeHtml(line.base_label) +
          "</td>" +
          '<td class="mono right">GHS ' +
          fmt(line.amount_ghs) +
          "</td>" +
          '<td class="mono right">$' +
          fmt(line.amount_usd) +
          "</td>";
        tbody.appendChild(tr);
      }
    }
  }

  renderPermitAudit() {
    const a = this.state.permitAudit;
    if (!a) return;
    const badge = document.getElementById("permit-risk-badge");
    if (badge) {
      badge.textContent = a.risk_level;
      badge.className =
        "risk-badge " +
        (a.risk_level.startsWith("HIGH")
          ? "risk-high"
          : a.risk_level.startsWith("ELEVATED")
            ? "risk-med"
            : "risk-low");
    }
    const summary = document.getElementById("permit-summary");
    if (summary) {
      summary.textContent =
        "Port: " +
        a.port_code +
        " · Start clearance at least " +
        a.recommended_lead_days +
        " days before vessel arrival · Est. agency fees: $" +
        fmt(a.estimated_agency_fees_usd);
    }

    const list = document.getElementById("permit-list");
    if (list) {
      list.innerHTML = "";
      for (const p of a.permits) {
        const card = document.createElement("div");
        card.className = "permit-card sev-" + p.severity;
        card.innerHTML =
          '<div class="permit-head"><strong>' +
          escapeHtml(p.agency) +
          '</strong><span class="sev-pill">' +
          escapeHtml(p.severity.toUpperCase()) +
          " · " +
          p.lead_days +
          "d lead</span></div>" +
          '<div class="permit-title">' +
          escapeHtml(p.permit) +
          "</div>" +
          '<div class="permit-note">' +
          escapeHtml(p.risk_note) +
          (p.fee_usd ? " (Est. fee: $" + p.fee_usd + ")" : "") +
          "</div>";
        list.appendChild(card);
      }
    }
  }

  renderPeerDemurrage() {
    const box = document.getElementById("peer-demurrage-box");
    if (!box) return;
    const p = this.state.peerDemurrage;
    if (!p) {
      box.innerHTML =
        '<div class="peer-empty">' +
        '<p>No port schedule loaded yet. Query the connected Ghana freight desk to see GPHA free days and daily rent — your TIN and invoice values stay private.</p>' +
        '<button type="button" class="btn btn-ghost" data-trigger-peer-demurrage>Check port demurrage</button>' +
        '</div>';
      const triggerBtn = box.querySelector("[data-trigger-peer-demurrage]");
      if (triggerBtn) {
        triggerBtn.addEventListener("click", () => {
          const quickBtn = document.querySelector('button[data-quick-prompt*="peer freight desk"]');
          if (quickBtn) quickBtn.click();
        });
      }
      return;
    }
    box.innerHTML =
      '<div class="peer-grid">' +
      "<div><span class=\"muted\">Peer Network</span><strong>" +
      escapeHtml(p.port_name) +
      " (" +
      escapeHtml(p.container_size) +
      ")</strong></div>" +
      "<div><span class=\"muted\">GPHA Free Days</span><strong>" +
      p.free_days +
      " calendar days</strong></div>" +
      "<div><span class=\"muted\">Days 8–14 Rent</span><strong class=\"mono\">$" +
      p.daily_tier1_usd +
      "/day</strong></div>" +
      "<div><span class=\"muted\">5-Day Permit Delay Cost</span><strong class=\"mono alert-text\">$" +
      p.five_day_delay_usd +
      "</strong></div>" +
      "</div>" +
      '<p class="muted small">' +
      escapeHtml(p.notes) +
      "</p>";
  }

  renderLockedDossier() {
    const section = document.getElementById("dossier-section");
    const body = document.getElementById("dossier-body");
    if (!section || !body) return;
    const d = this.state.lockedDossier;
    if (!d) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    body.innerHTML =
      "<div class=\"dossier-ref\">Reference: <strong>" +
      escapeHtml(d.dossier_ref) +
      "</strong> · Checksum: <code>" +
      escapeHtml(d.checksum) +
      "</code></div>" +
      "<p>Port: <strong>" +
      escapeHtml(d.port_code) +
      "</strong> (" +
      escapeHtml(d.container_size) +
      ") · HS <code>" +
      escapeHtml(d.hs_code) +
      "</code> · Total ICUMS Payable: <strong>GHS " +
      fmt(d.total_payable_ghs) +
      " ($" +
      fmt(d.total_payable_usd) +
      ")</strong> · Permit Risk: <strong>" +
      escapeHtml(d.permit_risk_level) +
      "</strong></p>" +
      '<p class="muted small">' +
      escapeHtml(d.note) +
      "</p>";
  }
}

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const App = {
  page: new TemaClearPage()
};

function initThemeToggle() {
  const buttons = document.querySelectorAll("[data-theme-choice]");
  if (!buttons.length) return;
  const applyTheme = (choice) => {
    const mode = choice === "light" || choice === "dark" ? choice : "system";
    if (mode === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", mode);
    }
    try {
      localStorage.setItem("temaclear-theme", mode);
    } catch {}
    buttons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.themeChoice === mode));
    });
  };
  let saved = "system";
  try {
    saved = localStorage.getItem("temaclear-theme") || "system";
  } catch {}
  applyTheme(saved);
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeChoice));
  });
}

const initPage = () => {
  initThemeToggle();
  App.page.init();
};
if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", initPage);
} else {
  initPage();
}
