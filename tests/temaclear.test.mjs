import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  lookupHsTariff,
  calculateIcumsDuties,
  checkRegulatoryPermits,
  buildLockedDossier
} from "../src/customs-engine.js";
import { queryPeerDemurrage } from "../peers/freight-quote/demurrage-data.js";
import { ActionRegistry } from "../runtime/action-registry.js";
import { ZeroKeyNetworkEngine } from "../runtime/zero-key-engine.js";

const ROOT = path.resolve(process.cwd());

test("Open Agentic Web public JSON artifacts conform to MVP Profile 0.3", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "agent-manifest.json"), "utf8"));
  const links = JSON.parse(fs.readFileSync(path.join(ROOT, "links.json"), "utf8"));
  const network = JSON.parse(fs.readFileSync(path.join(ROOT, "temaclear.network.json"), "utf8"));
  const peerNetwork = JSON.parse(
    fs.readFileSync(path.join(ROOT, "peers/freight-quote/ghana_freight_peer.network.json"), "utf8")
  );

  assert.ok(Array.isArray(manifest.networks) && manifest.networks.length === 1);
  assert.equal(manifest.networks[0].name, "temaclear_customs");
  assert.equal(manifest.networks[0].front_man, "clearance_coordinator");
  assert.equal(manifest.networks[0].hocon, "./temaclear.network.json");
  assert.ok(manifest.llm_router?.base_url?.startsWith("https://"));
  assert.equal(manifest.peer_policy?.mode, "closed");
  assert.ok(manifest.actions?.agentTools?.includes("lock_icums_dossier"));

  assert.equal(links.version, 1);
  assert.ok(links.networks.temaclear_customs.ghana_freight_peer.startsWith("https://"));

  const agentNames = network.tools.filter((t) => t.instructions).map((t) => t.name);
  assert.deepEqual(agentNames, [
    "clearance_coordinator",
    "hs_tariff_classifier",
    "icums_duty_calculator",
    "compliance_permit_auditor"
  ]);
  assert.ok(Array.isArray(network.tools[0].allow?.to_downstream?.sly_data));
  assert.ok(!network.tools[0].allow.to_downstream.sly_data.includes("importer_tin"));
  assert.equal(peerNetwork.tools[0].name, "demurrage_advisor");
});

test("HS tariff classifier classifies solar panels, vehicles, cosmetics, and fallback", () => {
  const solar = lookupHsTariff("40ft container of 550W solar panels");
  assert.equal(solar.ok, true);
  assert.equal(solar.match.hs_code, "8541.43.00");
  assert.equal(solar.match.duty_rate, 0);
  assert.equal(solar.match.vat_exempt, true);

  const car = lookupHsTariff("2013 used Toyota Corolla sedan");
  assert.equal(car.match.hs_code, "8703.23.20");
  assert.equal(car.match.is_vehicle, true);

  const cosmetics = lookupHsTariff("Assorted skincare lotions and lip gloss");
  assert.equal(cosmetics.match.hs_code, "3304.99.00");
  assert.equal(cosmetics.match.duty_rate, 0.2);

  const unknown = lookupHsTariff("mysterious bespoke widget xyz");
  assert.equal(unknown.match.hs_code, "9999.00.00");
  assert.equal(unknown.confidence, "fallback");
});

test("Cascading ICUMS duty engine computes VAT-exempt solar panels accurately", () => {
  const res = calculateIcumsDuties({
    hs_code: "8541.43.00",
    fob_usd: 18000,
    freight_usd: 3400,
    insurance_usd: 180,
    exchange_rate_ghs: 15.5
  });
  assert.equal(res.ok, true);
  assert.equal(res.cif_usd, 21580);
  assert.equal(res.cif_ghs, 334490);
  const vatLine = res.lines.find((l) => l.code === "VAT");
  assert.equal(vatLine.amount_ghs, 0);
  assert.equal(res.effective_tax_rate_pct, 2.45);
});

test("Cascading ICUMS duty engine applies Act 891 over-aged penalty to 2013 Toyota Corolla", () => {
  const res = calculateIcumsDuties({
    hs_code: "8703.23.20",
    fob_usd: 6500,
    freight_usd: 1450,
    insurance_usd: 95,
    exchange_rate_ghs: 15.5,
    vehicle_year: 2013
  });
  assert.equal(res.ok, true);
  assert.equal(res.over_aged_penalty.applicable, true);
  assert.equal(res.over_aged_penalty.age_years, 13);
  assert.equal(res.over_aged_penalty.rate, 0.2);
  const overageLine = res.lines.find((l) => l.code === "OVERAGE");
  assert.ok(overageLine && overageLine.amount_ghs > 0);
  const vatLine = res.lines.find((l) => l.code === "VAT");
  assert.ok(vatLine.amount_ghs > res.cif_ghs * 0.15);
  assert.ok(res.effective_tax_rate_pct > 65);
});

test("Regulatory permit auditor flags FDA detention trap for cosmetics", () => {
  const audit = checkRegulatoryPermits({ hs_code: "3304.99.00", port_code: "TEMA" });
  assert.equal(audit.ok, true);
  assert.equal(audit.risk_level, "HIGH — DETENTION RISK");
  assert.ok(audit.permits.some((p) => p.agency.includes("Food and Drugs Authority")));
  assert.ok(audit.recommended_lead_days >= 21);
});

test("Peer demurrage schedule computes Tema 40ft free days and 5-day delay cost", () => {
  const res = queryPeerDemurrage("TEMA", "40ft", 5);
  assert.equal(res.ok, true);
  assert.equal(res.free_days, 7);
  assert.equal(res.daily_tier1_usd, 65);
  assert.equal(res.five_day_delay_usd, 325);
});

test("ActionRegistry validates schema and enforces irreversible confirmation gate", async () => {
  let confirmCalls = 0;
  let allowConfirm = false;

  const reg = new ActionRegistry({
    allowedTools: ["calculate_icums_duties", "lock_icums_dossier"],
    confirmHandler: async () => {
      confirmCalls += 1;
      return allowConfirm;
    }
  });

  reg.register({
    name: "calculate_icums_duties",
    description: "calc",
    effect: "write",
    inputSchema: {
      type: "object",
      properties: { fob_usd: { type: "number" } },
      required: ["fob_usd"],
      additionalProperties: false
    },
    execute: (args) => ({ ok: true, fob: args.fob_usd })
  });

  reg.register({
    name: "lock_icums_dossier",
    description: "lock",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => ({ ok: true, locked: true })
  });

  const bad = await reg.invoke("website_calculate_icums_duties", {});
  assert.equal(bad.status, "error");

  const declined = await reg.invoke("website_lock_icums_dossier", {});
  assert.equal(confirmCalls, 1);
  assert.equal(declined.status, "cancelled");

  allowConfirm = true;
  const approved = await reg.invoke("website_lock_icums_dossier", {});
  assert.equal(confirmCalls, 2);
  assert.equal(approved.status, "succeeded");
  assert.equal(approved.result.locked, true);
});

test("ZeroKeyNetworkEngine orchestrates 4-agent turn, peer consent, and dossier lock", async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "agent-manifest.json"), "utf8"));
  const links = JSON.parse(fs.readFileSync(path.join(ROOT, "links.json"), "utf8"));
  const network = JSON.parse(fs.readFileSync(path.join(ROOT, "temaclear.network.json"), "utf8"));

  const state = {
    shipment: {
      goodsDescription: "Solar panels",
      hsCode: "8541.43.00",
      portCode: "TEMA",
      containerSize: "40ft",
      fobUsd: 18000,
      freightUsd: 3400,
      insuranceUsd: 180,
      exchangeRateGhs: 15.5,
      vehicleYear: null
    },
    privateContext: { importerTin: "P0012345678" },
    dutyResult: null,
    permitAudit: null,
    peerDemurrage: null
  };

  let peerConsentAsked = false;
  let lockConfirmAsked = false;

  const reg = new ActionRegistry({
    allowedTools: manifest.actions.agentTools,
    confirmHandler: async () => {
      lockConfirmAsked = true;
      return true;
    }
  });
  reg.register({ name: "get_clearance_state", effect: "read", inputSchema: { type: "object", properties: {} }, execute: () => ({ shipment: state.shipment }) });
  reg.register({ name: "save_shipment_profile", effect: "write", inputSchema: { type: "object", properties: {} }, execute: (a) => { Object.assign(state.shipment, a); return { ok: true }; } });
  reg.register({ name: "lookup_hs_tariff", effect: "read", inputSchema: { type: "object", properties: { goods_description: { type: "string" } } }, execute: (a) => lookupHsTariff(a.goods_description) });
  reg.register({ name: "calculate_icums_duties", effect: "write", inputSchema: { type: "object", properties: { fob_usd: { type: "number" } } }, execute: (a) => { state.dutyResult = calculateIcumsDuties(a); return state.dutyResult; } });
  reg.register({ name: "check_regulatory_permits", effect: "write", inputSchema: { type: "object", properties: { hs_code: { type: "string" } } }, execute: (a) => { state.permitAudit = checkRegulatoryPermits(a); return state.permitAudit; } });
  reg.register({ name: "lock_icums_dossier", effect: "irreversible", inputSchema: { type: "object", properties: { note: { type: "string" } } }, execute: (a) => ({ ok: true, dossier: buildLockedDossier(state, a.note) }) });

  const engine = new ZeroKeyNetworkEngine({
    network,
    manifest,
    links,
    registry: reg,
    peerConsentHandler: async (req) => {
      peerConsentAsked = true;
      assert.ok(req.withheldContext.includes("importer_tin"));
      return true;
    }
  });

  const reply = await engine.runTurn(
    "Audit a 2013 used Toyota Corolla ($6,500 FOB) at Tema Port, check demurrage, and lock my dossier."
  );
  assert.ok(reply.includes("hs_tariff_classifier"));
  assert.ok(reply.includes("icums_duty_calculator"));
  assert.ok(reply.includes("compliance_permit_auditor"));
  assert.ok(reply.includes("ghana_freight_peer"));
  assert.ok(reply.includes("TC-GH-"));
  assert.equal(peerConsentAsked, true);
  assert.equal(lockConfirmAsked, true);
});
