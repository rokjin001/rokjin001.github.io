export class App {
  static SHELTERS = [
    {
      id: "harborview-cc",
      name: "Harborview Community Center",
      district: "Harborview District",
      address: "420 Pierview Ave, Harborview",
      openBeds: 34,
      capacity: 120,
      wheelchair: true,
      medicalPower: true,
      petFriendly: true,
      quietRoom: true,
      notes: "ADA zero-step entry, backup generator outlets for CPAP/oxygen, separate pet kennel wing."
    },
    {
      id: "northside-hall",
      name: "Northside Civic Hall",
      district: "Northside District",
      address: "88 Pinecrest Blvd, Northside",
      openBeds: 52,
      capacity: 180,
      wheelchair: true,
      medicalPower: false,
      petFriendly: true,
      quietRoom: false,
      notes: "Ground-floor gym, ramp entrance, service & companion pet crates available."
    },
    {
      id: "mercy-annex",
      name: "St. Jude Medical Annex",
      district: "Midtown District",
      address: "1105 Cedar St, Midtown",
      openBeds: 18,
      capacity: 60,
      wheelchair: true,
      medicalPower: true,
      petFriendly: false,
      quietRoom: true,
      notes: "Priority medical backup power, nurse triage desk, quiet low-stimulation bays (service animals only)."
    },
    {
      id: "oakridge-gym",
      name: "Oakridge High Gymnasium",
      district: "Eastgate District",
      address: "715 Oakridge Rd, Eastgate",
      openBeds: 86,
      capacity: 240,
      wheelchair: true,
      medicalPower: false,
      petFriendly: false,
      quietRoom: false,
      notes: "High-capacity family shelter with hot meals and charging tables."
    },
    {
      id: "willow-library",
      name: "Willow Creek Library Hub",
      district: "Westbrook District",
      address: "290 Willow Ln, Westbrook",
      openBeds: 14,
      capacity: 45,
      wheelchair: true,
      medicalPower: true,
      petFriendly: true,
      quietRoom: true,
      notes: "Small calm shelter ideal for neurodivergent/sensory-sensitive visitors, pets & medical power supported."
    }
  ];

  static PARTNER_LINKS = {
    transitMesh: {
      name: "SafeHarbor Transit Mesh",
      url: "https://rokjin001.github.io/safeharbor-transit/",
      networkUrl: "https://rokjin001.github.io/safeharbor-transit/safeharbor_transit"
    }
  };

  static publicState() {
    return {
      siteName: "SafeHarbor Shelter Guide",
      mode: "simulated-civic-demo",
      emergencyNotice: "Simulated Open Agentic Web demo. For real emergencies, call 911 / 119.",
      updatedAt: new Date().toISOString(),
      shelters: App.SHELTERS.map(s => ({ ...s })),
      partners: App.PARTNER_LINKS
    };
  }

  constructor() {
    this.shelters = App.SHELTERS.map(s => ({ ...s }));
    this.filters = { wheelchair: false, medicalPower: false, petFriendly: false, quietRoom: false };
    this.holds = [];
    this.receipts = [];
    this.stateVersion = 1;
  }

  shelterIds() {
    return this.shelters.map(s => s.id);
  }

  getState() {
    return {
      ...App.publicState(),
      stateVersion: this.stateVersion,
      activeFilters: { ...this.filters },
      shelters: this.shelters.map(s => ({ ...s })),
      recentDemoHolds: this.holds.map(h => ({ ...h })),
      receiptCount: this.receipts.length
    };
  }

  applyFilters(f) {
    for (const k of ["wheelchair", "medicalPower", "petFriendly", "quietRoom"]) {
      if (typeof f[k] === "boolean") this.filters[k] = f[k];
    }
    this.stateVersion += 1;
    this.renderShelters();
    this.syncFilterButtons();
    const matched = this.filteredShelters();
    return { ok: true, activeFilters: { ...this.filters }, matchCount: matched.length, matchedIds: matched.map(s => s.id) };
  }

  filteredShelters() {
    return this.shelters.filter(s => {
      if (this.filters.wheelchair && !s.wheelchair) return false;
      if (this.filters.medicalPower && !s.medicalPower) return false;
      if (this.filters.petFriendly && !s.petFriendly) return false;
      if (this.filters.quietRoom && !s.quietRoom) return false;
      return true;
    });
  }

  holdDemoSeat({ shelterId, partySize, visitorLabel, needsNote }) {
    const sh = this.shelters.find(s => s.id === shelterId);
    if (!sh) return { ok: false, field: "shelterId", reason: `Unknown shelter id "${shelterId}".` };
    const qty = Number(partySize);
    if (!Number.isInteger(qty) || qty < 1 || qty > 8) {
      return { ok: false, field: "partySize", reason: "Party size must be an integer between 1 and 8." };
    }
    if (sh.openBeds < qty) {
      return { ok: false, field: "partySize", reason: `${sh.name} only has ${sh.openBeds} open beds remaining.` };
    }
    sh.openBeds -= qty;
    this.stateVersion += 1;
    const code = `SH-${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      code,
      shelterId: sh.id,
      shelterName: sh.name,
      district: sh.district,
      partySize: qty,
      visitorLabel: (visitorLabel || "Guest").slice(0, 40),
      needsNote: (needsNote || "Standard intake").slice(0, 120),
      createdAt: new Date().toLocaleTimeString(),
      simulated: true
    };
    this.holds.unshift(record);
    this.addReceipt({
      kind: "LOCAL_HOLD",
      status: "APPROVED",
      origin: window.location.origin,
      summary: `Held ${qty} demo seat(s) at ${sh.name} (${code})`,
      redacted: ["visitorLabel (stays tab-local)", "needsNote (never sent to peers)"]
    });
    this.renderShelters();
    this.renderHolds();
    return { ok: true, hold: record, remainingBeds: sh.openBeds };
  }

  addReceipt(entry) {
    this.receipts.unshift({
      id: `RCP-${this.receipts.length + 1}`,
      time: new Date().toLocaleTimeString(),
      ...entry
    });
    this.renderReceipts();
  }

  runScenario(type) {
    if (type === "consent-ok") {
      this.addReceipt({
        kind: "PEER_DELEGATION",
        status: "APPROVED",
        origin: "https://rokjin001.github.io/safeharbor-transit",
        summary: "Delegated query: 'Wheelchair-lift shuttle to Harborview District?' -> Returned Route A-12 (every 12 min, ramp OK, Pierview Ave clear).",
        redacted: ["visitorName: 'Jordan Kim'", "phone: '555-0199'", "medicalNote: 'portable O2 tank'"]
      });
    } else if (type === "pii-redacted") {
      this.addReceipt({
        kind: "PRIVACY_FILTER",
        status: "REDACTED",
        origin: "https://rokjin001.github.io/safeharbor-transit",
        summary: "Stripped 3 PII/medical tokens before crossing trust boundary. Outbound payload: 'Accessible route to Westbrook District'.",
        redacted: ["name", "home_address", "medical_diagnosis"]
      });
    } else if (type === "consent-denied") {
      this.addReceipt({
        kind: "PEER_DELEGATION",
        status: "DENIED",
        origin: "https://rokjin001.github.io/safeharbor-transit",
        summary: "Visitor clicked 'Decline' on consent card. Zero bytes sent to peer origin; fallback direct link shown.",
        redacted: ["ALL_FIELDS_BLOCKED (0 bytes sent)"]
      });
    }
  }

  syncFilterButtons() {
    document.querySelectorAll("[data-filter]").forEach(btn => {
      const k = btn.getAttribute("data-filter");
      btn.classList.toggle("active", Boolean(this.filters[k]));
    });
  }

  renderShelters() {
    const grid = document.getElementById("shelter-grid");
    if (!grid) return;
    const list = this.filteredShelters();
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state">No shelters match all selected filters. Try clearing one filter.</div>`;
      return;
    }
    grid.innerHTML = list.map(s => `
      <article class="shelter-card" data-id="${s.id}">
        <div class="card-top">
          <div>
            <h3>${s.name}</h3>
            <div class="district">${s.district} · ${s.address}</div>
          </div>
          <div class="beds-badge"><strong>${s.openBeds}</strong><span>open beds</span></div>
        </div>
        <p class="notes">${s.notes}</p>
        <div class="tags">
          ${s.wheelchair ? '<span class="tag ok">Wheelchair ADA</span>' : ''}
          ${s.medicalPower ? '<span class="tag med">Medical Power / O2</span>' : ''}
          ${s.petFriendly ? '<span class="tag pet">Pet Kennels</span>' : ''}
          ${s.quietRoom ? '<span class="tag quiet">Sensory Quiet Room</span>' : ''}
        </div>
        <button class="btn-hold" data-select-shelter="${s.id}">Select for Demo Seat Hold</button>
      </article>
    `).join("");

    grid.querySelectorAll("[data-select-shelter]").forEach(btn => {
      btn.addEventListener("click", () => {
        const sel = document.getElementById("hold-shelter");
        if (sel) sel.value = btn.getAttribute("data-select-shelter");
        document.getElementById("hold-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }

  renderHolds() {
    const box = document.getElementById("holds-list");
    if (!box) return;
    if (!this.holds.length) {
      box.innerHTML = `<div class="muted">No demo holds placed in this tab yet.</div>`;
      return;
    }
    box.innerHTML = this.holds.map(h => `
      <div class="hold-item">
        <strong>${h.code}</strong> · ${h.shelterName} (${h.partySize} seat${h.partySize > 1 ? 's' : ''})
        <div class="muted">${h.visitorLabel} · ${h.needsNote} · ${h.createdAt} (Simulated)</div>
      </div>
    `).join("");
  }

  renderReceipts() {
    const list = document.getElementById("receipt-list");
    if (!list) return;
    if (!this.receipts.length) {
      list.innerHTML = `<div class="muted">No delegation events yet. Ask the assistant for an accessible shuttle or click a Judge Replay scenario above.</div>`;
      return;
    }
    list.innerHTML = this.receipts.map(r => `
      <div class="receipt-item status-${r.status.toLowerCase()}">
        <div class="receipt-head">
          <span class="r-kind">${r.kind}</span>
          <span class="r-status">${r.status}</span>
          <span class="r-time">${r.time}</span>
        </div>
        <div class="r-origin">Origin: <code>${r.origin}</code></div>
        <div class="r-summary">${r.summary}</div>
        <div class="r-redacted">Privacy Boundary Blocked: ${r.redacted.join(" · ")}</div>
      </div>
    `).join("");
  }

  mount() {
    const sel = document.getElementById("hold-shelter");
    if (sel) {
      sel.innerHTML = this.shelters.map(s => `<option value="${s.id}">${s.name} (${s.district})</option>`).join("");
    }
    document.querySelectorAll("[data-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-filter");
        this.applyFilters({ [k]: !this.filters[k] });
      });
    });
    document.querySelectorAll("[data-scenario]").forEach(btn => {
      btn.addEventListener("click", () => this.runScenario(btn.getAttribute("data-scenario")));
    });
    document.getElementById("hold-form")?.addEventListener("submit", e => {
      e.preventDefault();
      const res = this.holdDemoSeat({
        shelterId: document.getElementById("hold-shelter").value,
        partySize: Number(document.getElementById("hold-party").value),
        visitorLabel: document.getElementById("hold-name").value.trim() || "Guest",
        needsNote: document.getElementById("hold-notes").value.trim() || "Standard intake"
      });
      const msg = document.getElementById("hold-msg");
      if (msg) {
        msg.textContent = res.ok
          ? `Demo hold confirmed: ${res.hold.code} at ${res.hold.shelterName} (${res.remainingBeds} beds left).`
          : `Could not hold seat: ${res.reason}`;
      }
    });
    this.renderShelters();
    this.renderHolds();
    this.renderReceipts();
  }
}

App.page = new App();
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.mount());
  } else {
    App.page.mount();
  }
}
