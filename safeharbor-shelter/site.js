import { App } from "./script.js";
import { ChatFollow } from "./chat-follow.js";

export class AssistantMount {
  static GREETING = "I can help you find accessible emergency shelters (wheelchair ramps, backup medical power, pet kennels, sensory rooms), filter the live shelter board, hold a simulated seat, or delegate accessible shuttle & road-hazard checks to SafeHarbor Transit Mesh (with your explicit consent and strict privacy redaction).";

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      const origConsent = booted.engine.onConsent;
      booted.engine.onConsent = async (req) => {
        const ok = origConsent ? await origConsent(req) : true;
        App.page.addReceipt({
          kind: "PEER_DELEGATION",
          status: ok ? "APPROVED" : "DENIED",
          origin: req?.origin || req?.url || "partner-peer",
          summary: req?.summary || req?.request || "Cross-site peer network request",
          redacted: ["visitorName", "phone", "medicalDetails (kept tab-local)"]
        });
        return ok;
      };
      ChatFollow.start(document.querySelector("#agent-app"));
      const needsKey = !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "BYOK Ready: Add your AI provider key in AI model settings below, or test the Delegation Receipt scenarios."
          : "SafeHarbor multi-agent runtime connected.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      if (status) status.textContent = "Assistant could not load; you can still use the shelter board directly.";
      console.error("SafeHarbor runtime boot failed:", error);
      return null;
    }
  }
}

AssistantMount.start();
