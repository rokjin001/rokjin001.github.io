export class TransitApp {
  static SHUTTLES = [
    {
      routeId: "A-12",
      name: "Harborview Accessible Express",
      servesDistrict: "Harborview District",
      stops: ["Central Plaza Bay 2", "Pierview Ave", "Harborview Community Center"],
      frequencyMin: 12,
      wheelchairLift: true,
      petCarriersAllowed: true,
      status: "OPERATING",
      notes: "2 hydraulic wheelchair bays per bus; oxygen canisters secured on board."
    },
    {
      routeId: "N-04",
      name: "Northside Relief Loop",
      servesDistrict: "Northside District",
      stops: ["Riverbend Station", "Pinecrest Detour", "Northside Civic Hall"],
      frequencyMin: 18,
      wheelchairLift: true,
      petCarriersAllowed: true,
      status: "DETOUR",
      notes: "Detouring around Pinecrest Underpass flooding via Oak St (+6 min)."
    },
    {
      routeId: "M-09",
      name: "Midtown Medical Connector",
      servesDistrict: "Midtown District",
      stops: ["Midtown Clinic", "Cedar St", "St. Jude Medical Annex"],
      frequencyMin: 10,
      wheelchairLift: true,
      petCarriersAllowed: false,
      status: "OPERATING",
      notes: "Priority paratransit van for medical-device & wheelchair passengers (service animals only)."
    },
    {
      routeId: "W-07",
      name: "Westbrook Quiet Shuttle",
      servesDistrict: "Westbrook District",
      stops: ["Westbrook Park", "Willow Ln", "Willow Creek Library Hub"],
      frequencyMin: 15,
      wheelchairLift: true,
      petCarriersAllowed: true,
      status: "OPERATING",
      notes: "Low-noise electric minibus with ramp and carrier-friendly rear seating."
    }
  ];

  static HAZARDS = [
    {
      id: "HZ-01",
      district: "Northside District",
      location: "Pinecrest Blvd Underpass",
      severity: "HIGH",
      detail: "Standing floodwater (40cm). Closed to sedans & wheelchairs; use Oak St elevated bypass."
    },
    {
      id: "HZ-02",
      district: "Eastgate District",
      location: "Oakridge Rd & 4th Ave",
      severity: "MODERATE",
      detail: "Downed tree branch blocking right lane; eastbound shuttle delayed ~8 min."
    }
  ];

  static publicState() {
    return {
      siteName: "SafeHarbor Transit Mesh",
      mode: "simulated-civic-demo",
      updatedAt: new Date().toISOString(),
      shuttles: TransitApp.SHUTTLES.map(s => ({ ...s })),
      hazards: TransitApp.HAZARDS.map(h => ({ ...h })),
      partners: {
        shelterGuide: {
          name: "SafeHarbor Shelter Guide",
          url: "https://rokjin001.github.io/safeharbor-shelter/",
          networkUrl: "https://rokjin001.github.io/safeharbor-shelter/safeharbor_shelter"
        }
      }
    };
  }

  mount() {
    const sg = document.getElementById("shuttle-grid");
    if (sg) {
      sg.innerHTML = TransitApp.SHUTTLES.map(s => `
        <article class="card">
          <div class="top">
            <div>
              <h3>Route ${s.routeId} · ${s.name}</h3>
              <div class="muted">${s.servesDistrict} · Stops: ${s.stops.join(" → ")}</div>
            </div>
            <span class="badge ${s.status.toLowerCase()}">${s.status} · q${s.frequencyMin}m</span>
          </div>
          <p class="notes">${s.notes}</p>
          <div class="tags">
            ${s.wheelchairLift ? '<span class="tag ok">Wheelchair Lift</span>' : ''}
            ${s.petCarriersAllowed ? '<span class="tag pet">Pet Carriers OK</span>' : '<span class="tag muted-tag">Service Animals Only</span>'}
          </div>
        </article>
      `).join("");
    }
    const hg = document.getElementById("hazard-list");
    if (hg) {
      hg.innerHTML = TransitApp.HAZARDS.map(h => `
        <div class="hazard-item">
          <strong>${h.severity} · ${h.district}</strong> — ${h.location}
          <div class="muted">${h.detail}</div>
        </div>
      `).join("");
    }
  }
}

TransitApp.page = new TransitApp();
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => TransitApp.page.mount());
  } else {
    TransitApp.page.mount();
  }
}
