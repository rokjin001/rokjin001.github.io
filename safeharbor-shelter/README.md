# SafeHarbor — Privacy-Preserving Emergency Shelter & Accessible Transit Network

> **Open Agentic Web Challenge Submission (MVP Profile 0.3 · 100% Official Conformance PASS)**

SafeHarbor is a pair of **interconnected, 100% browser-executed Open Agentic Websites** hosted statically on HTTPS GitHub Pages with zero backend servers and zero publisher-side LLM billing.

## Live Interconnected Sites

| Role | Live URL | Agent Manifest | Resolved Network JSON |
|---|---|---|---|
| **Site A (Main): SafeHarbor Shelter Guide** | https://rokjin001.github.io/safeharbor-shelter/ | [agent-manifest.json](https://rokjin001.github.io/safeharbor-shelter/agent-manifest.json) | [safeharbor_shelter.network.json](https://rokjin001.github.io/safeharbor-shelter/safeharbor_shelter.network.json) |
| **Site B (Peer): SafeHarbor Transit Mesh** | https://rokjin001.github.io/safeharbor-transit/ | [agent-manifest.json](https://rokjin001.github.io/safeharbor-transit/agent-manifest.json) | [safeharbor_transit.network.json](https://rokjin001.github.io/safeharbor-transit/safeharbor_transit.network.json) |

## Key Capabilities & Trust-Boundary Guarantees

1. **Multi-Agent Internal Orchestration (Site A)**:
   - `safeharbor_intake_coordinator` (front-man) coordinates with `accessibility_matcher` to rank shelters by ADA wheelchair access, backup medical power (CPAP/O2), pet kennels, and sensory-quiet rooms.
   - Grounded site actions: `website_get_shelter_state` (`read`), `website_filter_shelters` (`write`), and `website_hold_demo_seat` (`irreversible` — gated by an explicit browser confirmation dialog).
2. **Cross-Site Peer Delegation (Site A ↔ Site B)**:
   - Site A delegates accessible shuttle & road-hazard queries to Site B (`https://rokjin001.github.io/safeharbor-transit/safeharbor_transit`) over CORS (`Access-Control-Allow-Origin: *`) and a read-only `bridge/action-bridge.html` ONLY after explicit visitor consent.
3. **Strict Privacy Boundary & Replayable Delegation Receipt**:
   - Personal visitor names, phone numbers, and medical notes remain strictly tab-local (`deny by default` private context) and are stripped before any cross-origin peer request.
   - Every consent decision, contacted origin, and blocked PII field is logged in the **Replayable Delegation Receipt** panel — including 1-click judge replay buttons (*Approved Delegation*, *Medical PII Redaction*, *Consent Denied*).
4. **Visitor BYOK LLM Execution**:
   - Visitors supply their own LLM API key (`api.otari.ai` or compatible BYOK provider); keys are sent strictly to the model router and never to peer sites.

## Official Stage 1 Conformance Verification

Both sites were verified live against the official [`cognizant-ai-labs/agentic-web`](https://github.com/cognizant-ai-labs/agentic-web) conformance suite (`node conformance/check_site.mjs`, Chrome 159):

- **Site A (`safeharbor-shelter`)**: **PASS** (`S1–S2`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P4`, `P5`, `P6` — 0 Failures, 0 Warnings)
- **Site B (`safeharbor-transit`)**: **PASS** (`S1–S2`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P5`, `P6` — 0 Failures, 0 Warnings)

## License

MIT License — see [LICENSE](./LICENSE).
