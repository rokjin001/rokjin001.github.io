import { App } from "../script.js";

class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "get_shelter_state",
      description: "Read public SafeHarbor emergency shelter inventory (IDs, districts, open bed counts, wheelchair access, medical backup power, pet kennels, quiet sensory rooms) and partner links. Read-only; exposes zero visitor PII.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.publicState(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
