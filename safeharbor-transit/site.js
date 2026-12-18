import { ChatFollow } from "./chat-follow.js";

export class AssistantMount {
  static GREETING = "I provide accessible evacuation shuttle routes, wheelchair-lift status, and road hazard advisories. I can also delegate shelter bed-count questions to SafeHarbor Shelter Guide after your consent.";

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      ChatFollow.start(document.querySelector("#agent-app"));
      const needsKey = !booted.engine.mockLLM
        && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "BYOK Ready: Add your AI provider key in AI model settings below."
          : "SafeHarbor Transit Mesh runtime connected.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
    } catch (error) {
      if (status) status.textContent = "Assistant could not load; transit board remains usable.";
      console.error("Transit runtime boot failed:", error);
    }
  }
}

AssistantMount.start();
