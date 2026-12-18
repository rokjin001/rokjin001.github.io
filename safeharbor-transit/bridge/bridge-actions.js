import { TransitApp } from "../script.js";

class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "get_transit_state",
      description: "Read public accessible evacuation shuttle routes, wheelchair-lift availability, pet boarding rules, and road hazard advisories. Read-only; exposes zero visitor PII.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => TransitApp.publicState(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
