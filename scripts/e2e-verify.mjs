// Headless Playwright E2E verification against the live deployed TemaClear site.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  // Fallback to global playwright installation if available
  const globalRoot = process.env.PLAYWRIGHT_NODE_PATH || "/usr/lib/node_modules";
  ({ chromium } = require(path.join(globalRoot, "playwright")));
}

const TARGET_URL = process.argv[2] || "https://xclusivkhodes.github.io/temaclear/";
const SHOT_DIR = path.resolve(process.cwd(), "screenshots");
fs.mkdirSync(SHOT_DIR, { recursive: true });

const results = [];
const consoleErrors = [];
const pageErrors = [];

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome" });
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
const page = await context.newPage();

page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("pageerror", (err) => pageErrors.push(String(err)));

function pass(name, detail) {
  results.push({ name, status: "PASS", detail });
  console.log("PASS:", name, "—", detail);
}
function fail(name, detail) {
  results.push({ name, status: "FAIL", detail });
  console.error("FAIL:", name, "—", detail);
}

// 1. Load deployed site & verify underlying agent network + peer metadata (without forcing jargon into human UI)
await page.goto(TARGET_URL, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForFunction(
  () => Boolean(window.__temaclearRuntime?.network && document.querySelectorAll("#agent-topology .agent-chip").length === 5),
  { timeout: 15000 }
);
const topoInfo = await page.evaluate(() => ({
  chipCount: document.querySelectorAll("#agent-topology .agent-chip").length,
  agentCount: (window.__temaclearRuntime?.network?.tools || []).filter((t) => t.instructions).length,
  peerCount: Object.keys(window.__temaclearRuntime?.links?.networks || {}).length,
  statusAgentAttr: document.querySelector("#assistant-status")?.dataset?.agentCount || "",
  statusText: document.querySelector("#assistant-status")?.textContent?.trim() || ""
}));
if (topoInfo.chipCount === 5 && topoInfo.agentCount === 4 && topoInfo.peerCount >= 1) {
  pass(
    "Initial Load & Topology",
    topoInfo.agentCount + " agents + " + topoInfo.peerCount + " peer loaded in runtime (" + topoInfo.chipCount + " DOM nodes); UI status: " + topoInfo.statusText
  );
} else {
  fail("Initial Load & Topology", JSON.stringify(topoInfo));
}
await page.screenshot({ path: path.join(SHOT_DIR, "01-home-solar-scenario.png"), fullPage: true });

// 2. Zero-Key 4-Agent Turn: 2013 Toyota Corolla Over-Aged Penalty Audit
await page.click('button[data-quick-prompt*="2013 used Toyota Corolla"]');
await page.waitForFunction(
  () => document.querySelector("#ledger-tbody")?.textContent?.includes("Over-Aged Vehicle Penalty"),
  { timeout: 10000 }
);
const corollaPayable = await page.locator("#kpi-payable").textContent();
const corollaEffective = await page.locator("#kpi-effective").textContent();
const traceCount1 = Number(await page.locator("#trace-count").textContent());
if (traceCount1 >= 4 && corollaEffective.includes("%")) {
  pass(
    "Zero-Key 4-Agent Turn (2013 Corolla)",
    "Payable=" + corollaPayable.trim() + ", Effective=" + corollaEffective.trim() + ", Trace calls=" + traceCount1
  );
} else {
  fail("Zero-Key 4-Agent Turn (2013 Corolla)", "traceCount=" + traceCount1);
}
await page.screenshot({ path: path.join(SHOT_DIR, "02-corolla-overage-audit.png"), fullPage: true });

// 3. Zero-Key Turn: Cosmetics FDA Detention Hold Check
await page.click('button[data-quick-prompt*="cosmetics arriving LCL"]');
await page.waitForFunction(
  () => document.querySelector("#permit-risk-badge")?.textContent?.includes("DETENTION RISK"),
  { timeout: 10000 }
);
const riskBadge = await page.locator("#permit-risk-badge").textContent();
const permitText = await page.locator("#permit-list").textContent();
if (riskBadge.includes("HIGH") && permitText.includes("Food and Drugs Authority")) {
  pass("Cosmetics FDA Detention Hold", "Badge=" + riskBadge.trim() + ", FDA permit card rendered");
} else {
  fail("Cosmetics FDA Detention Hold", "Badge=" + riskBadge);
}

// 4. Federated Peer Call (§3.2) with Explicit Consent Modal
// First set private importer TIN to prove it is listed as withheld!
await page.fill("#field-tin", "P0012345678");
await page.click('button[data-quick-prompt*="peer freight desk"]');
await page.waitForSelector("#confirm-modal:not([hidden])", { timeout: 8000 });
const peerModalMeta = await page.locator("#confirm-meta").textContent();
await page.screenshot({ path: path.join(SHOT_DIR, "03-peer-consent-modal.png"), fullPage: false });
await page.click("#confirm-approve");
await page.waitForFunction(
  () => document.querySelector("#peer-demurrage-box")?.textContent?.includes("calendar days"),
  { timeout: 8000 }
);
const peerBoxText = await page.locator("#peer-demurrage-box").textContent();
if (peerModalMeta.includes("importer_tin") && peerBoxText.includes("7 calendar days")) {
  pass("Federated Peer §3.2 Consent & Demurrage", "Modal withheld importer_tin; peer returned GPHA 7 free days");
} else {
  fail("Federated Peer §3.2 Consent & Demurrage", "meta=" + peerModalMeta);
}

// 5. Irreversible Action (§3.1): Lock ICUMS Dossier with Confirmation Modal
await page.click('button[data-quick-prompt*="Lock my current ICUMS"]');
await page.waitForSelector("#confirm-modal:not([hidden])", { timeout: 8000 });
const lockModalTitle = await page.locator("#confirm-title").textContent();
await page.click("#confirm-approve");
await page.waitForSelector("#dossier-section:not([hidden])", { timeout: 8000 });
const dossierText = await page.locator("#dossier-body").textContent();
if (lockModalTitle.includes("Irreversible") && dossierText.includes("TC-GH-")) {
  pass("Irreversible Action §3.1 Dossier Lock", "Confirmed modal & locked " + dossierText.match(/TC-GH-\d+-\d+/)?.[0]);
} else {
  fail("Irreversible Action §3.1 Dossier Lock", "title=" + lockModalTitle + ", body=" + dossierText);
}
await page.screenshot({ path: path.join(SHOT_DIR, "04-locked-dossier-and-trace.png"), fullPage: true });

// 6. BYOK LLM Mode verification (intercepting OpenAI-compatible router request)
let capturedReq = null;
await page.route("https://api.otari.ai/api/v1/chat/completions", async (route) => {
  const req = route.request();
  const body = req.postDataJSON();
  capturedReq = {
    url: req.url(),
    auth: req.headers()["authorization"],
    model: body.model,
    toolCount: Array.isArray(body.tools) ? body.tools.length : 0,
    hasWebsiteTool: (body.tools || []).some((t) => t.function?.name === "website_calculate_icums_duties")
  };
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      id: "chatcmpl-test",
      object: "chat.completion",
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: "BYOK router check succeeded." },
          finish_reason: "stop"
        }
      ]
    })
  });
});

await page.click(".byok-panel summary");
await page.fill("#ns-key", "otk_test_fake_conformance_key_12345");
await page.click("#ns-apply");
await page.fill("#ns-input", "Verify BYOK mode");
await page.click("#ns-send");
await page.waitForFunction(
  () => document.querySelector("#chat-log")?.textContent?.includes("BYOK router check succeeded."),
  { timeout: 8000 }
);
if (
  capturedReq &&
  capturedReq.auth === "Bearer otk_test_fake_conformance_key_12345" &&
  capturedReq.hasWebsiteTool &&
  capturedReq.toolCount === 7
) {
  pass(
    "BYOK LLM Mode (§4 Router + Tools)",
    "POST to " + capturedReq.url + " with " + capturedReq.toolCount + " tools (6 website_* + 1 peer) and Bearer key"
  );
} else {
  fail("BYOK LLM Mode (§4 Router + Tools)", JSON.stringify(capturedReq));
}

await browser.close();

if (consoleErrors.length === 0 && pageErrors.length === 0) {
  pass("Zero Console / Page Errors", "0 console errors, 0 uncaught page errors");
} else {
  fail("Zero Console / Page Errors", JSON.stringify({ consoleErrors, pageErrors }));
}

const failed = results.filter((r) => r.status === "FAIL");
console.log("\n=== E2E SUMMARY ===");
console.log("Passed:", results.length - failed.length, "/", results.length);
if (failed.length > 0) process.exit(1);
