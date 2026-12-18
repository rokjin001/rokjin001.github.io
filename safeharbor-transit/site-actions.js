import { TransitApp } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_transit_state",
      description: "Read live accessible evacuation shuttle routes, wheelchair-lift status, pet boarding rules, road hazards, and SafeHarbor Shelter Guide partner link.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => TransitApp.publicState(),
    });
  }
}

export const registerActions = SiteActions.registerActions;
