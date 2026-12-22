# TemaClear — Open Agentic Ghana Port & ICUMS Pre-Clearance Desk

**Live Open Agentic Website:** https://xclusivkhodes.github.io/temaclear/  
**Public Agent Manifest:** https://xclusivkhodes.github.io/temaclear/agent-manifest.json  
**Public Agent Network:** https://xclusivkhodes.github.io/temaclear/temaclear.network.json  
**Public Peer Link Map:** https://xclusivkhodes.github.io/temaclear/links.json  
**Federated Peer Network:** https://xclusivkhodes.github.io/temaclear/peers/freight-quote/ghana_freight_peer.network.json  

Built in Ghana for the **Open Agentic Web Challenge** (Cognizant AI Lab, MIT Media Lab NANDA, Mozilla Otari, AWS).

## The Problem

Small and medium importers in Ghana (Makola/Kantamanto traders, solar/electronics importers, auto dealers, and independent clearing clerks at **Tema Port**, **Takoradi Port**, and **Kotoka International Airport**) regularly lose thousands of dollars to **surprise ICUMS statutory levies** and **port detention/demurrage**:

1. **Cascading Ghana ICUMS Tax Stack:** Ghana's VAT (15%) is not computed on CIF alone — it cascades on top of CIF + Import Duty + NHIL (2.5%) + GETFund (2.5%) + COVID-19 Health Recovery Levy (1%), plus ECOWAS (0.5%), AU (0.2%), EXIM (0.75%), Inspection (1.0%), and Ghana Customs Act (Act 891) over-aged vehicle penalties (5% / 20% / 50% of CIF) for vehicles older than 10 years.
2. **Pre-Arrival Permit Detention Traps:** Shipping cosmetics, food, solar panels, or electronics without prior Ghana FDA, GSA EasyPASS CoC, Energy Commission, or NCA clearance triggers $38-$118/day GPHA container demurrage after the 7-day free period.
3. **Commercial Privacy:** Importers are reluctant to upload their GRA TIN or supplier invoice values to third-party servers.

## How TemaClear Uses the Open Agentic Web (MVP Profile 0.3)

- **Declarative 4-Agent Neuro SAN Network (temaclear.network.json):**
  1. clearance_coordinator (front_man) — triages the shipment, enforces private_context / sly_data boundaries, and coordinates specialists.
  2. hs_tariff_classifier — classifies goods into ECOWAS CET HS codes via website_lookup_hs_tariff.
  3. icums_duty_calculator — computes the exact cascading Ghana ICUMS levy stack via website_calculate_icums_duties and updates the live ledger on the page.
  4. compliance_permit_auditor — audits Ghana FDA, GSA EasyPASS, EPA, Energy Commission, NCA, and PPRSD permits via website_check_regulatory_permits and proposes the irreversible website_lock_icums_dossier action (which always requires explicit visitor confirmation per §3.1).
- **Federated Peer Agent Network (§3.2):** links.json binds ghana_freight_peer to our published peer network (peers/freight-quote/ghana_freight_peer.network.json), queried only after explicit visitor consent with importer_tin and invoice values withheld.
- **Dual-Mode Browser Runtime (runtime/):**
  - **Zero-Key Instant Mode (Default):** Runs the full 4-agent network deterministically in the browser with zero API keys.
  - **BYOK LLM Mode (Optional):** Expand AI model settings to paste an Otari, OpenAI, OpenRouter, Groq, or local Ollama key — the runtime runs temaclear.network.json against your chosen router, sending the key nowhere else (§4).

## Reusable Community Contribution: oaw-zero-key-bridge

Included in runtime/zero-key-engine.js and runtime/action-registry.js under the MIT License: a zero-dependency pattern that lets any Open Agentic Web publisher pair their conforming .network.json + BYOK runner with a deterministic browser-native fallback engine.

## Running Locally & Testing

    npm test
    npm run serve

## License

MIT — see LICENSE.
