# FlowGuard AI — PayPal AI Hackathon 2026 Submission Document
**Category:** Merchant AI Copilot / Payment Reliability  
**Submission Deadline:** November 12, 2026 at 12:00 PM Pacific Time (November 13, 1:30 AM IST)

---

## 1. Executive Summary

| Field | Details |
| :--- | :--- |
| **Product Name** | **FlowGuard AI** |
| **Category** | AI-Powered Merchant Payment Reliability and Operations Assistant |
| **Tagline** | *"Every payment. Understood. Every workflow. In control."* |
| **One-Line Pitch** | FlowGuard AI helps merchants monitor PayPal payment workflows, detect duplicate event processing and reconciliation discrepancies, and understand the safest next action through evidence-grounded AI. |
| **Core Repositories** | Monorepo (`client/` + `server/`) with zero-config local persistence and cloud PostgreSQL readiness. |
| **Open Source License** | [MIT License](LICENSE) |

---

## 2. Problem Statement

Modern online merchants process thousands of automated payments daily across complex checkout flows and asynchronous webhook notifications. In production, merchants suffer from 4 critical operational hazards:
1. **Silent Webhook Drops & Network Retries:** Payment is authorized on PayPal, but network failures drop the notification — leaving orders stranded in `PENDING` and unfulfilled.
2. **Duplicate Webhook Storms:** Payment gateways retry webhook deliveries up to 25 times upon latency spikes, risking duplicate fulfillment and double inventory deductions.
3. **Cart Tampering & Amount Drift:** Client-side price tampering or coupon desynchronization causes the customer to authorize a fraction of the actual cart price.
4. **Cryptographic Spoofing:** Bad actors attempt to inject fake payment confirmations to trick order fulfillment without real funds.

---

## 3. The Solution: FlowGuard AI

FlowGuard AI provides an enterprise merchant reliability copilot that bridges authentic PayPal payment processing with grounded forensic AI:

- 🛡️ **Hardware-Grade Idempotency Engine:** Persistent database unique constraints on `event_id` absorb duplicate webhook storms without double-billing.
- 🔐 **Cryptographic Signature Verification:** Validates RSA-SHA256 signatures and certificate URLs against PayPal trust roots, isolating forged payloads.
- ⚖️ **Multi-Vector Reconciliation:** Continuous comparison between merchant internal orders, recorded webhooks, and live PayPal API states.
- 🧠 **Evidence-Grounded AI Copilot ("FlowGuard Intelligence"):** Google Gemini 2.5 + Grounded Rule Engine providing structured, zero-hallucination diagnostics citing verified database facts.
- 🔒 **Deterministic Execution Rule:** AI never executes money movements or speculative state changes autonomously. All suggested recovery actions (`SYNC_WITH_PAYPAL`, `MANUAL_ESCROW_REVIEW`, `VOID_ORDER`) are validated by deterministic backend code.
- 📋 **Dispute Evidence Workspace:** Automated seller protection documentation organizer with interactive checklists and carrier proof validation.

---

## 4. Complete Application Structure (All 9 Modules Implemented)

1. **Interactive Landing Page:** Hero with interactive technical visualization connecting Sandbox &rarr; Webhook &rarr; Idempotency &rarr; Reconciliation &rarr; AI Diagnostics &rarr; Operations Center.
2. **Overview Dashboard:** Live volume, success rates, active discrepancy queue, duplicate intercept counter, signature health, and interactive trend charts.
3. **Transaction Explorer:** Full table with search, sorting, multi-status filters, date filtering, pagination, CSV/JSON export, and transaction-detail drawer with verified facts vs local state vs AI hypothesis.
4. **Event Monitor:** Dedicated event processing workspace with real-time log, interactive timeline, raw header inspector, and safe "Simulate Duplicate Event" trigger.
5. **Reconciliation Engine:** Discrepancy categorized views, field-by-field diff viewer, automated sweep, and safe resolution.
6. **FlowGuard Intelligence (AI Copilot):** Prompt presets, forensic search, evidence grounding, and safe recommendations with citations.
7. **Dispute Evidence Workspace:** Case organizer, documentation checklist, shipping evidence references, and AI evidence summary.
8. **Analytics & Reports:** Payment trends, latency distribution, discrepancy categories, and downloadable executive reliability report.
9. **Settings & Integrations:** PayPal Sandbox credentials check, AI provider config, webhook setup guide, and safe demo reset.

---

## 5. 3-Minute Video Demonstration Script

Use this structured script for the submission video recording (under 3 minutes):

### 0:00 – 0:35: Hook & Problem
> *"Hello judges, welcome to FlowGuard AI. Online merchants lose billions every year to payment desynchronizations: dropped webhooks that leave customers charged but orders unfulfilled, duplicate notification storms that cause double-shipping, and cart tampering that drains revenue. FlowGuard AI solves this with authentic PayPal REST v2 integration, hardware-grade idempotency, and evidence-grounded AI forensics."*

### 0:35 – 1:15: Interactive Landing Page & Sandbox Checkout
> *"Here on our interactive landing page, you can see the complete reliability pipeline. Let's launch the platform and execute an authentic sandbox checkout. We input an $89.99 order. FlowGuard calls PayPal REST v2 to create and capture the order. The webhook arrives with full RSA-SHA256 transmission headers, gets verified, and immediately establishes an ACID idempotency lock in our database."*

### 1:15 – 1:55: Duplicate Webhook Storm & Deduplication Replay
> *"Now let's test our reliability resilience in the Event Monitor. Webhook retries are common during network latency. Notice this 'Simulate Duplicate Event' button: when we click it, it replays the exact same transmission ID against our real backend. FlowGuard's database unique constraint immediately intercepts the replay, logs the duplicate in our audit ledger, and returns HTTP 200 without touching order state or inventory. Zero double-billing."*

### 1:55 – 2:30: Multi-Vector Reconciliation & FlowGuard Intelligence (AI Copilot)
> *"Next, let's open the Discrepancy Explorer. Here we see an order flagged with 'AMOUNT_MISMATCH' where client-side tampering caused an underpayment. We click 'AI Forensic Diagnosis' to open FlowGuard Intelligence. Notice our strict grounding lock: the AI cites verified facts from our internal ledger and PayPal REST API. It never hallucinates card numbers or fake transactions. It recommends 'MANUAL_ESCROW_REVIEW' to freeze shipment. We can also ask custom questions like 'Why is this order pending?' to receive a structured 7-part root-cause breakdown."*

### 2:30 – 3:00: Dispute Evidence Workspace & Conclusion
> *"Finally, FlowGuard includes a Dispute Evidence Workspace where merchants organize proof-of-delivery tracking and required documents for PayPal Seller Protection, complete with a live evidence strength score. FlowGuard AI brings peace of mind to merchants: Every payment. Understood. Every workflow. In control. Thank you."*

---

## 6. Verification & Automated Test Report

FlowGuard AI includes an automated unit and integration test suite running on Node.js:

```
💾 Initializing zero-config persistent storage (node:sqlite)...
✅ SQLite persistent database active at: flowguard.db
▶ FlowGuard Backend Engine Test Suite
  ✔ 1. Idempotency Engine: Intercepts duplicate webhooks without double processing (21.7ms)
  ✔ 2. Signature Security: Quarantines invalid or spoofed signatures (5.7ms)
  ✔ 3. Reconciliation Engine: Detects Amount Mismatch and Cart Tampering (8.3ms)
  ✔ 4. AI Copilot: Generates Grounded Forensics and Deterministic Safe Action (17.5ms)
  ✔ 5. Safe Resolution: Deterministically executes state reconciliation (15.4ms)
  ✔ 6. Dispute Evidence: Manages required documents and evidence strength score (14.7ms)
  ✔ 7. Conversational AI: Returns structured 7-part explanation grounded in facts (1.7ms)
✔ FlowGuard Backend Engine Test Suite (95.2ms)
ℹ tests 8 | pass 8 | fail 0
```

Both backend and frontend compile cleanly via `npm run build`.

---

## 7. Non-Negotiable Acceptance Criteria Matrix

| Criterion | Implementation | Verified |
| :--- | :--- | :---: |
| 1. Starts successfully in local environment | Express server on port 5000 + Vite client on port 5173 | **YES** |
| 2. Landing page and dashboard render | Interactive hero with clickable nodes & full dashboard | **YES** |
| 3. Navigation, tables, filters functional | All 9 tabs functional, search, sorting, pagination, drawers | **YES** |
| 4. Demonstration data clearly labeled | Explicit `[DEMO SCENARIO]` and `[SYNTHETIC]` tags | **YES** |
| 5. Duplicate simulator exercises real logic | `/api/webhooks/simulate-duplicate` hits real DB constraint | **YES** |
| 6. Deterministic reconciliation | 5 discrepancy classes cross-referencing DB vs PayPal | **YES** |
| 7. AI connected or labeled demo | Google Gemini 2.5 + Grounded Rule Engine with model tag | **YES** |
| 8. AI distinguishes evidence from hypothesis | 7-part structured response explicitly labeling hypotheses | **YES** |
| 9. PayPal sandbox calls implemented | `/v2/checkout/orders` create, capture, and token caching | **YES** |
| 10. Webhook verification & persistence | 5 cryptographic headers evaluated, stored in DB | **YES** |
| 11. Payment credentials isolated server-side | Kept in server `.env`, never leaked in bundles or APIs | **YES** |
| 12. Loading, error, empty states | Dedicated empty states, spinners, and error alerts | **YES** |
| 13. Responsive desktop and mobile | Collapsible mobile nav, horizontal overflow handling | **YES** |
| 14. Automated tests run | 8 unit/integration tests running via `npm test` | **YES** |
| 15. Monorepo builds successfully | `npm run build` succeeds for server and client | **YES** |
| 16. Docs, env example, license exist | README, ARCHITECTURE, SUBMISSION, LICENSE, .env.example | **YES** |
| 17. No unsupported claims made | Full transparency on sandbox vs demo vs live integration | **YES** |

---

## 8. Submission Deliverables & Publication Status

| Deliverable | Status | Details / Actions Required |
| :--- | :---: | :--- |
| **Codebase & Architecture** | **COMPLETE** | Fully implemented, verified with 8 automated unit/integration tests and local persistence. |
| **GitHub Repository** | **PENDING USER PUSH** | Monorepo is initialized and committed locally (`main` branch). Requires user to create remote repository (`git remote add origin <url>`) and push. |
| **Cloud Deployment** | **READY TO DEPLOY** | Production builds succeed (`npm run build`). Backend ready for Render/Railway/Fly; Frontend ready for Vercel/Netlify. |
| **Demo Video (< 3 min)** | **SCRIPT READY** | 3-minute video presentation script provided in Section 5. User needs to record screen walkthrough and upload to YouTube/Vimeo. |
| **Devpost Submission** | **PREPARED** | Hackathon pitch, problem statement, technical stack, and architecture specs are finalized. User must paste into the Devpost submission portal before November 12, 2026. |
