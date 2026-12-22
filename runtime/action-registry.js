// Open Agentic Web Browser Runtime — Action Registry & Confirmation Gate (§2.1, §3.1, §3.2)

export class ActionRegistry {
  constructor({ allowedTools = null, confirmHandler = null, onTrace = null } = {}) {
    this.actions = new Map();
    this.allowedTools = Array.isArray(allowedTools) ? new Set(allowedTools) : null;
    this.confirmHandler = confirmHandler;
    this.onTrace = onTrace;
  }

  register(def) {
    if (!def || !def.name || typeof def.execute !== "function") {
      throw new Error("Action definition requires name and execute()");
    }
    this.actions.set(def.name, def);
  }

  listAgentTools() {
    const out = [];
    for (const [name, def] of this.actions.entries()) {
      if (this.allowedTools && !this.allowedTools.has(name)) continue;
      out.push({
        toolName: "website_" + name,
        actionName: name,
        description: def.description,
        effect: def.effect || "read",
        parameters: def.inputSchema || { type: "object", properties: {} }
      });
    }
    return out;
  }

  validateArgs(schema, args) {
    if (!schema || schema.type !== "object") return { ok: true };
    if (args === null || typeof args !== "object" || Array.isArray(args)) {
      return { ok: false, reason: "Arguments must be a JSON object." };
    }
    const props = schema.properties || {};
    for (const req of schema.required || []) {
      if (args[req] === undefined || args[req] === null || args[req] === "") {
        return { ok: false, reason: "Missing required argument: " + req };
      }
    }
    for (const [k, v] of Object.entries(args)) {
      if (v === undefined || v === null) continue;
      const spec = props[k];
      if (!spec) {
        if (schema.additionalProperties === false) {
          return { ok: false, reason: "Unknown argument: " + k };
        }
        continue;
      }
      if (spec.type === "number" && (typeof v !== "number" || !Number.isFinite(v))) {
        return { ok: false, reason: "Argument " + k + " must be a number." };
      }
      if (spec.type === "string" && typeof v !== "string") {
        return { ok: false, reason: "Argument " + k + " must be a string." };
      }
      if (Array.isArray(spec.enum) && !spec.enum.includes(v)) {
        return { ok: false, reason: "Argument " + k + " must be one of: " + spec.enum.join(", ") };
      }
    }
    return { ok: true };
  }

  async invoke(toolOrActionName, rawArgs = {}, agentName = "clearance_coordinator") {
    const actionName = String(toolOrActionName).replace(/^website_/, "");
    const def = this.actions.get(actionName);
    if (!def) {
      return { status: "error", error: "Unknown site action: " + actionName };
    }
    if (this.allowedTools && !this.allowedTools.has(actionName)) {
      return { status: "error", error: "Action not permitted by agent-manifest.json: " + actionName };
    }

    const args = coerceNumericArgs(def.inputSchema, rawArgs || {});
    const validation = this.validateArgs(def.inputSchema, args);
    if (!validation.ok) {
      return { status: "error", error: validation.reason };
    }

    if (def.effect === "irreversible") {
      const promptText =
        typeof def.confirmPrompt === "function"
          ? def.confirmPrompt(args)
          : "Confirm irreversible action: " + actionName + "?";
      const approved = this.confirmHandler
        ? await this.confirmHandler({
            kind: "irreversible_action",
            title: "Confirm Irreversible Action",
            actionName: "website_" + actionName,
            agentName,
            message: promptText,
            details: JSON.stringify(args, null, 2)
          })
        : false;

      if (!approved) {
        if (this.onTrace) {
          this.onTrace({
            agent: agentName,
            tool: "website_" + actionName,
            effect: def.effect,
            status: "cancelled",
            args,
            summary: "Visitor declined irreversible action."
          });
        }
        return { status: "cancelled", reason: "Visitor declined confirmation." };
      }
    }

    try {
      const result = await def.execute(args);
      if (this.onTrace) {
        this.onTrace({
          agent: agentName,
          tool: "website_" + actionName,
          effect: def.effect || "read",
          status: "succeeded",
          args,
          result
        });
      }
      return { status: "succeeded", result };
    } catch (err) {
      return { status: "error", error: err instanceof Error ? err.message : String(err) };
    }
  }
}

function coerceNumericArgs(schema, rawArgs) {
  const out = { ...rawArgs };
  const props = schema?.properties || {};
  for (const [k, spec] of Object.entries(props)) {
    if (spec.type === "number" && typeof out[k] === "string" && out[k].trim() !== "") {
      const num = Number(out[k]);
      if (Number.isFinite(num)) out[k] = num;
    }
  }
  return out;
}
