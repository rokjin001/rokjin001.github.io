import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getShelterStateAction());
    actions.register(SiteActions.filterSheltersAction());
    actions.register(SiteActions.holdDemoSeatAction());
  }

  static getShelterStateAction() {
    return {
      name: "get_shelter_state",
      description: "Read live emergency shelter inventory (ids, districts, openBeds, wheelchair, medicalPower, petFriendly, quietRoom, notes), active filters, recent demo holds, and SafeHarbor Transit Mesh partner link. Call before answering shelter availability questions.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static filterSheltersAction() {
    return {
      name: "filter_shelters",
      description: "Update the visible shelter board accessibility filters (wheelchair, medicalPower, petFriendly, quietRoom). Returns matching shelter count and IDs.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          wheelchair: { type: "boolean", description: "Require ADA wheelchair access." },
          medicalPower: { type: "boolean", description: "Require backup medical power / oxygen outlets." },
          petFriendly: { type: "boolean", description: "Require pet kennel area." },
          quietRoom: { type: "boolean", description: "Require quiet sensory room." }
        }
      },
      execute: (args) => App.page.applyFilters(args || {}),
    };
  }

  static holdDemoSeatAction() {
    return {
      name: "hold_demo_seat",
      description: "Place a simulated emergency shelter seat hold in this browser tab. Irreversible demo action: the browser asks the visitor to confirm first. Personal labels stay strictly tab-local and are never shared with peers.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shelterId", "partySize"],
        properties: {
          shelterId: {
            type: "string",
            enum: App.page.shelterIds(),
            description: "Shelter ID from website_get_shelter_state."
          },
          partySize: {
            type: "integer",
            minimum: 1,
            maximum: 8,
            description: "Number of seats to hold (1 to 8)."
          },
          visitorLabel: {
            type: "string",
            description: "Optional visitor first name or label (stays local)."
          },
          needsNote: {
            type: "string",
            description: "Optional accessibility note (stays local)."
          }
        }
      },
      execute: (args) => App.page.holdDemoSeat(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
