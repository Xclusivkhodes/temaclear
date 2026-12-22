// Open Agentic Web Browser Runtime — BYOK OpenAI-Compatible LLM Runner (§3.1, §4, §6)
// Sends the visitor's API key ONLY to the configured LLM router URL.
// Exposes all manifest-declared website_* site actions + peer network delegation tool.

import { queryPeerDemurrage } from "../peers/freight-quote/demurrage-data.js";

export class ByokLlmRunner {
  constructor({ network, manifest, links, registry, peerConsentHandler, onAgentStep, onPeerResult }) {
    this.network = network;
    this.manifest = manifest;
    this.links = links;
    this.registry = registry;
    this.peerConsentHandler = peerConsentHandler;
    this.onAgentStep = onAgentStep;
    this.onPeerResult = onPeerResult;
    this.history = [];
  }

  emitStep(agent, detail) {
    if (this.onAgentStep) this.onAgentStep({ agent, detail, ts: Date.now() });
  }

  buildSystemPrompt() {
    const agents = (this.network?.tools || []).filter((t) => t.instructions);
    const front = agents.find((a) => a.name === this.manifest?.networks?.[0]?.front_man) || agents[0];
    const specialists = agents
      .filter((a) => a !== front)
      .map((a) => "- " + a.name + ": " + (a.function?.description || ""))
      .join("\n");

    return [
      front?.instructions || "You are the TemaClear Ghana ICUMS pre-clearance assistant.",
      "",
      "Specialists in this network:",
      specialists,
      "",
      "Always call the grounded website_* tools before quoting duty amounts, HS codes, or permit rules. Never fabricate values."
    ].join("\n");
  }

  buildOpenAiTools() {
    const tools = this.registry.listAgentTools().map((t) => ({
      type: "function",
      function: {
        name: t.toolName,
        description: t.description,
        parameters: t.parameters
      }
    }));

    tools.push({
      type: "function",
      function: {
        name: "peer_ghana_freight_peer",
        description:
          "Ask the federated peer network Ghana Port Freight & Demurrage Peer Desk for Tema/Takoradi/KIA free-days and daily container demurrage rent. Requires visitor consent; never pass importer TIN or invoice values.",
        parameters: {
          type: "object",
          properties: {
            port_code: { type: "string", enum: ["TEMA", "TAKORADI", "KIA"] },
            container_size: { type: "string", enum: ["20ft", "40ft", "LCL", "AIR"] },
            expected_delay_days: { type: "number" }
          },
          required: ["port_code", "container_size"],
          additionalProperties: false
        }
      }
    });

    return tools;
  }

  async runTurn(userMessage, config) {
    const baseUrl = String(config.baseUrl || this.manifest?.llm_router?.base_url || "https://api.otari.ai/api/v1").replace(/\/+$/, "");
    const model = String(config.model || this.network?.llm_config?.model_name || "alibaba/qwen3.8-flash");
    const apiKey = String(config.apiKey || "").trim();
    const maxSteps = Number(this.network?.max_steps || 12);

    if (!apiKey) {
      throw new Error("API key is required for BYOK LLM mode.");
    }

    const messages = [
      { role: "system", content: this.buildSystemPrompt() },
      ...this.history.slice(-8),
      { role: "user", content: userMessage }
    ];
    const tools = this.buildOpenAiTools();

    this.emitStep("clearance_coordinator", "Calling BYOK LLM router (" + model + ")");

    for (let step = 0; step < maxSteps; step += 1) {
      const resp = await fetch(baseUrl + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify({
          model,
          messages,
          tools,
          tool_choice: "auto",
          temperature: 0.2
        })
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
        throw new Error("LLM router HTTP " + resp.status + ": " + errText.slice(0, 200));
      }

      const data = await resp.json();
      const choice = data?.choices?.[0];
      const msg = choice?.message;
      if (!msg) {
        throw new Error("LLM router returned no message.");
      }

      messages.push(msg);

      const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
      if (toolCalls.length === 0) {
        const reply = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content || "");
        this.history.push({ role: "user", content: userMessage });
        this.history.push({ role: "assistant", content: reply });
        this.emitStep("clearance_coordinator", "BYOK turn finished");
        return reply;
      }

      for (const tc of toolCalls) {
        const fnName = tc?.function?.name || "";
        let parsedArgs = {};
        try {
          parsedArgs = tc?.function?.arguments ? JSON.parse(tc.function.arguments) : {};
        } catch {
          parsedArgs = {};
        }

        let toolOutput;
        if (fnName === "peer_ghana_freight_peer") {
          const peerUrl =
            this.links?.networks?.temaclear_customs?.ghana_freight_peer ||
            "https://xclusivkhodes.github.io/temaclear/peers/freight-quote/ghana_freight_peer";
          const approved = this.peerConsentHandler
            ? await this.peerConsentHandler({
                kind: "peer_network",
                title: "Allow Peer Agent Network Call (§3.2)",
                peerName: "Ghana Port Freight & Demurrage Peer Desk",
                peerUrl,
                sharedContext: {
                  port_code: parsedArgs.port_code || "TEMA",
                  container_size: parsedArgs.container_size || "40ft"
                },
                withheldContext: ["importer_tin", "fob_usd", "supplier_invoice"]
              })
            : false;

          if (!approved) {
            toolOutput = { status: "cancelled", reason: "Visitor declined peer network contact." };
          } else {
            this.emitStep("ghana_freight_peer", "Querying peer demurrage schedule");
            const peerRes = queryPeerDemurrage(
              parsedArgs.port_code || "TEMA",
              parsedArgs.container_size || "40ft",
              parsedArgs.expected_delay_days || 5
            );
            if (this.onPeerResult) this.onPeerResult(peerRes);
            toolOutput = { status: "succeeded", result: peerRes };
          }
        } else {
          const agentLabel = mapToolToAgent(fnName);
          this.emitStep(agentLabel, "Invoking " + fnName);
          toolOutput = await this.registry.invoke(fnName, parsedArgs, agentLabel);
        }

        messages.push({
          role: "tool",
          tool_call_id: tc.id || ("call_" + step),
          name: fnName,
          content: JSON.stringify(toolOutput)
        });
      }
    }

    return "Reached maximum agent steps (" + maxSteps + "). Please refine your request.";
  }
}

function mapToolToAgent(toolName) {
  if (toolName.includes("lookup_hs_tariff")) return "hs_tariff_classifier";
  if (toolName.includes("calculate_icums_duties")) return "icums_duty_calculator";
  if (toolName.includes("check_regulatory_permits") || toolName.includes("lock_icums_dossier")) {
    return "compliance_permit_auditor";
  }
  return "clearance_coordinator";
}
