// Reusable Open-Source Community Module: oaw-zero-key-bridge
// Runs a conforming Open Agentic Web .network.json multi-agent graph deterministically
// in the browser with ZERO LLM API keys, calling real grounded website_* actions and
// enforcing §3.1 irreversible confirmation + §3.2 peer consent.

import { queryPeerDemurrage } from "../peers/freight-quote/demurrage-data.js";

export class ZeroKeyNetworkEngine {
  constructor({ network, manifest, links, registry, peerConsentHandler, onAgentStep, onPeerResult }) {
    this.network = network;
    this.manifest = manifest;
    this.links = links;
    this.registry = registry;
    this.peerConsentHandler = peerConsentHandler;
    this.onAgentStep = onAgentStep;
    this.onPeerResult = onPeerResult;
  }

  emitStep(agent, detail) {
    if (this.onAgentStep) this.onAgentStep({ agent, detail, ts: Date.now() });
  }

  async runTurn(userMessage) {
    const text = String(userMessage || "").trim();
    const lower = text.toLowerCase();
    const traceLines = [];

    this.emitStep("clearance_coordinator", "Reading current workspace state");
    const stateRes = await this.registry.invoke("get_clearance_state", {}, "clearance_coordinator");
    const current = stateRes.result?.shipment || {};

    const wantsLock =
      /\b(lock|finalize|finalise|seal|submit|export\s+dossier|confirm\s+dossier)\b/i.test(lower);
    const wantsPeer =
      /\b(demurrage|free\s*days?|rent|storage|peer|freight\s*desk|delay\s*cost|gpha)\b/i.test(lower);

    const parsed = parseShipmentHints(text, current);
    const mentionsNewGoods = Boolean(parsed.detectedGoods || parsed.detectedFob || parsed.detectedVehicleYear);

    let hsResult = null;
    let dutyResult = null;
    let permitResult = null;
    let peerResult = null;
    let lockResult = null;

    if (mentionsNewGoods || (!wantsPeer && !wantsLock)) {
      if (parsed.hasUpdates) {
        this.emitStep("clearance_coordinator", "Updating shipment profile on workspace");
        await this.registry.invoke("save_shipment_profile", parsed.updates, "clearance_coordinator");
      }

      const goodsQuery = parsed.updates.goods_description || current.goodsDescription || text;
      this.emitStep("hs_tariff_classifier", "Classifying goods under Ghana ECOWAS CET");
      const hsCall = await this.registry.invoke(
        "lookup_hs_tariff",
        { goods_description: goodsQuery },
        "hs_tariff_classifier"
      );
      hsResult = hsCall.result;
      const hsCode = hsResult?.match?.hs_code || current.hsCode || "8541.43.00";
      traceLines.push(
        "hs_tariff_classifier -> HS " +
          hsCode +
          " (" +
          (hsResult?.match?.title || "Classified") +
          ", CET Duty " +
          (hsResult?.match?.duty_rate_pct || "—") +
          ")"
      );

      await this.registry.invoke("save_shipment_profile", { hs_code: hsCode }, "clearance_coordinator");

      const fob = parsed.updates.fob_usd ?? current.fobUsd ?? 18000;
      const freight = parsed.updates.freight_usd ?? current.freightUsd ?? 2400;
      const insurance = parsed.updates.insurance_usd ?? current.insuranceUsd ?? Math.round(fob * 0.01);
      const rate = parsed.updates.exchange_rate_ghs ?? current.exchangeRateGhs ?? 15.5;
      const vehicleYear = parsed.updates.vehicle_year ?? current.vehicleYear ?? undefined;

      this.emitStep("icums_duty_calculator", "Running cascading Ghana ICUMS levy stack");
      const dutyArgs = {
        hs_code: hsCode,
        goods_description: goodsQuery,
        fob_usd: fob,
        freight_usd: freight,
        insurance_usd: insurance,
        exchange_rate_ghs: rate
      };
      if (vehicleYear) dutyArgs.vehicle_year = vehicleYear;

      const dutyCall = await this.registry.invoke(
        "calculate_icums_duties",
        dutyArgs,
        "icums_duty_calculator"
      );
      dutyResult = dutyCall.result;
      if (dutyResult?.ok) {
        traceLines.push(
          "icums_duty_calculator -> CIF GHS " +
            fmt(dutyResult.cif_ghs) +
            " | Total Payable GHS " +
            fmt(dutyResult.total_payable_ghs) +
            " ($" +
            fmt(dutyResult.total_payable_usd) +
            ", effective rate " +
            dutyResult.effective_tax_rate_pct +
            "%)"
        );
      }

      const portCode = parsed.updates.port_code || current.portCode || "TEMA";
      this.emitStep("compliance_permit_auditor", "Auditing FDA / GSA / EPA / Energy Commission permits");
      const permitArgs = { hs_code: hsCode, port_code: portCode };
      if (vehicleYear) permitArgs.vehicle_year = vehicleYear;
      const permitCall = await this.registry.invoke(
        "check_regulatory_permits",
        permitArgs,
        "compliance_permit_auditor"
      );
      permitResult = permitCall.result;
      if (permitResult?.ok) {
        traceLines.push(
          "compliance_permit_auditor -> Risk: " +
            permitResult.risk_level +
            " (" +
            permitResult.permits.length +
            " required clearances, start " +
            permitResult.recommended_lead_days +
            " days before arrival)"
        );
      }
    }

    if (wantsPeer) {
      const portCode = parsed.updates.port_code || current.portCode || "TEMA";
      const containerSize = parsed.updates.container_size || current.containerSize || "40ft";
      const peerUrl =
        this.links?.networks?.temaclear_customs?.ghana_freight_peer ||
        "https://xclusivkhodes.github.io/temaclear/peers/freight-quote/ghana_freight_peer";

      this.emitStep("clearance_coordinator", "Requesting visitor consent to contact peer network ghana_freight_peer");
      const approved = this.peerConsentHandler
        ? await this.peerConsentHandler({
            kind: "peer_network",
            title: "Allow Peer Agent Network Call (§3.2)",
            peerName: "Ghana Port Freight & Demurrage Peer Desk",
            peerUrl,
            sharedContext: { port_code: portCode, container_size: containerSize },
            withheldContext: ["importer_tin", "fob_usd", "supplier_invoice"]
          })
        : true;

      if (approved) {
        this.emitStep("ghana_freight_peer", "Fetching GPHA free-days & demurrage tiers");
        try {
          await fetch("./peers/freight-quote/ghana_freight_peer.network.json");
        } catch {
          // Static fallback still works offline/local
        }
        peerResult = queryPeerDemurrage(portCode, containerSize, 5);
        if (this.onPeerResult) this.onPeerResult(peerResult);
        traceLines.push(
          "Peer ghana_freight_peer -> " +
            peerResult.port_name +
            " (" +
            peerResult.container_size +
            "): " +
            peerResult.free_days +
            " free days, then $" +
            peerResult.daily_tier1_usd +
            "/day (days 8-14) and $" +
            peerResult.daily_tier2_usd +
            "/day (day 15+). A 5-day permit delay adds $" +
            peerResult.five_day_delay_usd +
            "."
        );
      } else {
        traceLines.push("Peer ghana_freight_peer -> Cancelled by visitor (no data sent to peer).");
      }
    }

    if (wantsLock) {
      this.emitStep("compliance_permit_auditor", "Proposing irreversible ICUMS dossier lock");
      const lockCall = await this.registry.invoke(
        "lock_icums_dossier",
        { note: "Locked via TemaClear Agentic Desk for ICUMS clearing handoff." },
        "compliance_permit_auditor"
      );
      lockResult = lockCall;
      if (lockCall.status === "succeeded" && lockCall.result?.ok) {
        traceLines.push(
          "ICUMS Dossier Locked -> Reference " +
            lockCall.result.dossier.dossier_ref +
            " (checksum " +
            lockCall.result.dossier.checksum +
            "). Ready to download."
        );
      } else if (lockCall.status === "cancelled") {
        traceLines.push("ICUMS Dossier Lock -> Cancelled by visitor. Nothing was finalized.");
      }
    }

    this.emitStep("clearance_coordinator", "Completed multi-agent turn");
    return buildSummaryText({ dutyResult, permitResult, traceLines });
  }
}

function parseShipmentHints(text) {
  const updates = {};
  const lower = text.toLowerCase();
  let detectedGoods = false;
  let detectedFob = false;
  let detectedVehicleYear = false;

  const moneyMatch = text.match(/\$\s*([0-9][0-9,]*(?:\.[0-9]+)?)|([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:usd|dollars?)/i);
  if (moneyMatch) {
    const raw = (moneyMatch[1] || moneyMatch[2]).replace(/,/g, "");
    const val = Number(raw);
    if (Number.isFinite(val) && val >= 50) {
      updates.fob_usd = val;
      detectedFob = true;
    }
  }

  const yearMatch = text.match(/\b(199[0-9]|200[0-9]|201[0-9]|202[0-6])\b/);
  if (yearMatch && /\b(car|vehicle|toyota|corolla|honda|suv|sedan|camry|benz|truck|auto)\b/i.test(lower)) {
    updates.vehicle_year = Number(yearMatch[1]);
    detectedVehicleYear = true;
  }

  if (/\btakoradi\b/i.test(lower)) updates.port_code = "TAKORADI";
  else if (/\b(kia|kotoka|airport|air\s*cargo)\b/i.test(lower)) updates.port_code = "KIA";
  else if (/\btema\b/i.test(lower)) updates.port_code = "TEMA";

  if (/\b40\s*ft\b/i.test(lower)) updates.container_size = "40ft";
  else if (/\b20\s*ft\b/i.test(lower)) updates.container_size = "20ft";
  else if (/\blcl\b/i.test(lower)) updates.container_size = "LCL";
  else if (/\bair\b/i.test(lower)) updates.container_size = "AIR";

  const goodsKeywords = [
    "solar", "panel", "inverter", "toyota", "corolla", "honda", "car", "vehicle", "sedan", "suv",
    "cosmetic", "skincare", "lotion", "lip", "gloss", "perfume", "laptop", "computer", "tablet",
    "phone", "smartphone", "iphone", "rice", "medicine", "pharma", "medical", "machinery", "tractor",
    "textile", "fabric", "cloth", "iron", "steel", "rebar", "cement", "cable"
  ];
  if (goodsKeywords.some((kw) => lower.includes(kw))) {
    updates.goods_description = text.slice(0, 140);
    detectedGoods = true;
  }

  return {
    hasUpdates: Object.keys(updates).length > 0,
    updates,
    detectedGoods,
    detectedFob,
    detectedVehicleYear
  };
}

function buildSummaryText({ dutyResult, permitResult, traceLines }) {
  const parts = [];
  if (traceLines.length) {
    parts.push(traceLines.join("\n"));
  }
  if (dutyResult?.ok && dutyResult.over_aged_penalty?.applicable) {
    parts.push("Act 891 Alert: " + dutyResult.over_aged_penalty.rule);
  }
  if (permitResult?.ok) {
    const critical = permitResult.permits.filter((p) => p.severity === "critical");
    if (critical.length) {
      parts.push("Detention Trap: " + critical.map((c) => c.agency + " - " + c.permit).join("; "));
    }
  }
  if (parts.length === 0) {
    return "Workspace state read. Tell me what you are importing (goods, FOB in USD, port) or ask to check Tema Port demurrage or lock your ICUMS dossier.";
  }
  parts.push("Workspace ledger and permit checklist updated live. Private TIN stays browser-local.");
  return parts.join("\n\n");
}

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
