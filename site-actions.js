// Conforming Open Agentic Web Site Actions Module (MVP Profile 0.3)
// Loaded by agent-manifest.json via "actions.module".
// Only tool names declared in "actions.agentTools" become model tools (website_<name>).

import { App } from "./script.js";

export class SiteActions {
  static registerActions(registry) {
    registry.register({
      name: "get_clearance_state",
      description:
        "Read the current TemaClear shipment profile (goods description, HS code, port, container size, FOB/freight/insurance USD, BoG exchange rate), the latest cascading ICUMS duty ledger, the regulatory permit audit, peer demurrage schedule, and whether an ICUMS dossier has been locked. Never exposes raw private importer TIN.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      },
      execute: () => App.page.getPublicState()
    });

    registry.register({
      name: "lookup_hs_tariff",
      description:
        "Classify imported goods into Ghana's ECOWAS Common External Tariff (CET) HS code, returning import duty rate, VAT/NHIL exemption status, and statutory notes.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          goods_description: {
            type: "string",
            description: "Plain-language goods description or HS code (e.g. 'solar panels', 'used Toyota Corolla', 'cosmetics')."
          }
        },
        required: ["goods_description"],
        additionalProperties: false
      },
      execute: (args) => App.page.lookupTariff(args.goods_description)
    });

    registry.register({
      name: "calculate_icums_duties",
      description:
        "Calculate the full cascading Ghana ICUMS duty and statutory levy stack (CIF, Import Duty, NHIL 2.5%, GETFund 2.5%, COVID-19 1%, cascading VAT 15%, ECOWAS, AU, EXIM, Inspection, and Act 891 over-aged vehicle penalty) and update the live Duty Ledger on the page.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          hs_code: { type: "string", description: "ECOWAS CET HS code or category id." },
          goods_description: { type: "string", description: "Optional goods description." },
          fob_usd: { type: "number", description: "FOB value in USD." },
          freight_usd: { type: "number", description: "Freight cost in USD." },
          insurance_usd: { type: "number", description: "Insurance cost in USD." },
          exchange_rate_ghs: { type: "number", description: "Bank of Ghana customs exchange rate (GHS per USD)." },
          vehicle_year: { type: "number", description: "Manufacture year if importing a used vehicle." }
        },
        required: ["fob_usd"],
        additionalProperties: false
      },
      execute: (args) => App.page.runDutyCalculation(args)
    });

    registry.register({
      name: "check_regulatory_permits",
      description:
        "Audit mandatory Ghanaian pre-arrival regulatory clearances (Ghana FDA, GSA EasyPASS CoC, EPA, Energy Commission, NCA, PPRSD) for an HS code and port of entry, and update the live Permit Checklist on the page.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          hs_code: { type: "string", description: "ECOWAS CET HS code." },
          port_code: {
            type: "string",
            enum: ["TEMA", "TAKORADI", "KIA"],
            description: "Port of entry in Ghana."
          },
          vehicle_year: { type: "number", description: "Optional manufacture year for used vehicles." }
        },
        required: ["hs_code"],
        additionalProperties: false
      },
      execute: (args) => App.page.runPermitAudit(args)
    });

    registry.register({
      name: "save_shipment_profile",
      description:
        "Update the active shipment profile fields on the TemaClear workspace (goods description, HS code, port, container size, FOB, freight, insurance, exchange rate, vehicle year).",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          goods_description: { type: "string" },
          hs_code: { type: "string" },
          port_code: { type: "string", enum: ["TEMA", "TAKORADI", "KIA"] },
          container_size: { type: "string", enum: ["20ft", "40ft", "LCL", "AIR"] },
          fob_usd: { type: "number" },
          freight_usd: { type: "number" },
          insurance_usd: { type: "number" },
          exchange_rate_ghs: { type: "number" },
          vehicle_year: { type: "number" }
        },
        additionalProperties: false
      },
      execute: (args) => App.page.updateShipment(args)
    });

    registry.register({
      name: "lock_icums_dossier",
      description:
        "IRREVERSIBLE: Finalize and lock the current ICUMS Pre-Clearance Dossier with an official TC-GH reference ID and checksum for clearing agent handoff. Always requires explicit visitor confirmation.",
      effect: "irreversible",
      confirmPrompt: (args) =>
        "Lock this ICUMS Pre-Clearance Dossier now? This generates an immutable TC-GH reference pack for clearing agent handoff." +
        (args.note ? " Note: " + args.note : ""),
      inputSchema: {
        type: "object",
        properties: {
          note: {
            type: "string",
            description: "Optional handoff note for the licensed Tema/Takoradi clearing agent."
          }
        },
        additionalProperties: false
      },
      execute: (args) => App.page.lockDossier(args.note)
    });
  }
}

export function registerActions(registry) {
  SiteActions.registerActions(registry);
}
