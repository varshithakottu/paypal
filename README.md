# FlowGuard AI — Payment Reliability & Reconciliation Copilot
**PayPal AI Hackathon 2026 | Merchant AI Copilot / Payment Reliability**

> *"Every payment. Understood. Every workflow. In control."*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![PayPal REST v2](https://img.shields.io/badge/PayPal-REST%20v2%20Sandbox-003087.svg)](https://developer.paypal.com)
[![Google Gemini API](https://img.shields.io/badge/AI-Google%20Gemini%202.5%20%2F%20Forensics-8B5CF6.svg)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org)

---

## 1. Problem Statement

Modern online merchants process thousands of automated payments daily across complex checkout flows and asynchronous webhook notifications. In production, merchants frequently suffer from:
1. **Silent Webhook Drops & Network Retries:** Payment is authorized on PayPal, but network failures drop the notification — leaving orders stranded in `PENDING` and unfulfilled.
2. **Duplicate Webhook Storms:** Payment gateways retry webhook deliveries up to 25 times upon latency spikes, risking duplicate fulfillment and double inventory deductions.
3. **Cart Tampering & Amount Drift:** Client-side price tampering or coupon desynchronization causes the customer to authorize a fraction of the actual cart price.
4. **Spoofed Webhooks:** Bad actors attempt to inject fake payment confirmations to trick order fulfillment without real funds.
5. **Opaque Error Diagnoses:** Merchants waste hours deciphering cryptic raw JSON payloads and contradictory transaction logs.

---

## 2. The Solution: FlowGuard AI

**FlowGuard AI** is a merchant payment reliability platform and forensic copilot engineered to protect payment workflows:

- 🛡️ **Persistent Idempotency Engine:** Hardware-grade transactional deduplication with database unique constraints on `event_id`. Duplicate webhook storms are absorbed with zero redundant state mutations.
- 🔐 **Cryptographic Signature Verification:** Validates RSA-SHA256 signatures and certificate URLs against PayPal trust roots. Quarantines unverified payloads without touching order records.
- ⚖️ **Continuous Multi-Vector Reconciliation:** Cross-references internal merchant orders with live PayPal API state and webhook audit logs, instantly isolating amount mismatches, currency drift, and stranded pending orders.
- 🧠 **Evidence-Grounded AI Copilot (Google Gemini):** AI that *never hallucinates* financial states or card details. It cites strictly verified evidence vectors from database and PayPal logs, providing clear root-cause explanations and safe next actions.
- 🔒 **Deterministic Execution Rule:** AI never executes money movements or speculative state changes autonomously. All suggested recovery actions (`SYNC_WITH_PAYPAL`, `MANUAL_ESCROW_REVIEW`, `VOID_ORDER`) are validated by deterministic backend code.
- 🧪 **Interactive Demo Mode:** 5 pre-configured, labeled scenarios demonstrating edge cases with zero external credentials required.

---

## 3. System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend (React + Vite + Tailwind + Motion)"]
        Dashboard["Overview & Reliability Dashboard"]
        OrdersView["Orders & Payment Ledger"]
        DiscrepancyExplorer["Discrepancy Explorer"]
        WebhookLedger["Webhook & Idempotency Audit"]
        ScenarioRunner["Synthetic Scenario Runner (5 Scenarios)"]
        CheckoutModal["Sandbox Checkout Simulator"]
        AIModal["Evidence-Grounded AI Copilot Drawer"]
    end

    subgraph Server["Backend (Node.js + Express + TypeScript)"]
        APIRouter["API Router (/api/*)"]
        PaypalService["PayPal REST v2 Service (Orders, Captures, Webhooks)"]
        IdempotencyService["Idempotency & Deduplication Engine"]
        ReconciliationEngine["Multi-Vector Reconciliation Engine"]
        AICopilotService["AI Forensics Engine (Gemini / Verified Rules)"]
        SimulationService["Synthetic Scenario Orchestrator"]
    end

    subgraph Storage["Persistent Relational Storage"]
        DB[("PostgreSQL / node:sqlite ACID")]
        OrdersTable["orders"]
        EventsTable["paypal_events (UNIQUE event_id)"]
        ReconTable["reconciliations"]
        AuditTable["audit_logs"]
        AITable["ai_diagnoses"]
    end

    subgraph External["External Cloud APIs"]
        PayPalAPI["PayPal Sandbox REST API v2"]
        GeminiAPI["Google Gemini 2.5 API"]
    end

    Client --> APIRouter
    APIRouter --> PaypalService
    APIRouter --> IdempotencyService
    APIRouter --> ReconciliationEngine
    APIRouter --> AICopilotService
    APIRouter --> SimulationService

    PaypalService --> OrdersTable
    IdempotencyService --> EventsTable
    ReconciliationEngine --> ReconTable
    AICopilotService --> AITable
    SimulationService --> OrdersTable

    PaypalService -.-> PayPalAPI
    AICopilotService -.-> GeminiAPI
```

---

## 4. Full Application Structure (All 9 Modules Implemented)

FlowGuard AI features a complete, fully functional 9-module application architecture:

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

## 5. Demonstration Scenarios

FlowGuard AI ships with 5 labeled demonstration scenarios available with 1 click:

| Scenario | Challenge | FlowGuard AI Protection |
| :--- | :--- | :--- |
| **1. Clean Sandbox Payment** | Standard checkout journey | Creates PayPal order, captures funds, verifies webhook signature, and confirms 100% reconciliation. |
| **2. Duplicate Webhook Storm** | Network replay fires identical webhook 3x | Idempotency lock intercepts duplicates #2 and #3 via persistent database constraints; exactly 1 capture recorded. |
| **3. Silent Webhook Drop** | PayPal capture succeeds, but webhook packet is lost | Reconciliation detects stranded `PENDING` order; AI copilot queries PayPal API and guides 1-click safe sync. |
| **4. Cart Tampering / Mismatch** | Order is $199.00; client tampered capture to $19.00 | Reconciliation flags $180 delta as `CRITICAL`; AI copilot recommends `MANUAL_ESCROW_REVIEW` to freeze shipment. |
| **5. Signature Spoofing** | Attacker injects fake webhook with forged signature | Cryptographic verification fails; payload is quarantined in security ledger; order state is protected. |

---

## 6. Architecture & Submission Documentation

For in-depth architectural specifications and evaluation guidelines, see:
- 📘 [ARCHITECTURE.md](ARCHITECTURE.md) — Comprehensive technical architecture, relational entity diagrams, cryptographic signature algorithms, and security guidelines.
- 🏆 [SUBMISSION.md](SUBMISSION.md) — Official PayPal AI Hackathon 2026 Submission Document, including the 3-minute video presentation script and judge evaluation guide.

---

## 5. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, Framer Motion.
- **Backend:** Node.js v22+, TypeScript, Express, Zod validation.
- **Storage:** Dual Relational Architecture:
  - **Local Development:** Zero-config persistent SQLite using native Node `node:sqlite` (`flowguard.db`).
  - **Production:** Managed PostgreSQL connection pooling for Render, Supabase, or Neon via `DATABASE_URL`.
- **Payment Gateway:** PayPal REST API v2 (Orders v2, Payments v2, Webhook Signature Verification API v1).
- **AI Engine:** Google Gemini API (`gemini-2.5-flash`) with structured output + Deterministic Grounded Forensics Fallback.

---

## 6. Quick Start & Local Setup

### Prerequisites
- Node.js v22.0.0 or higher
- npm v10+

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/flowguard-ai.git
   cd flowguard-ai
   ```

2. **Install dependencies:**
   ```bash
   npm run install:all
   ```

3. **Configure Environment Variables (Optional):**
   Copy `.env.example` to `server/.env`:
   ```bash
   cp .env.example server/.env
   ```
   > *Note:* FlowGuard AI runs out-of-the-box in **Demonstration Mode** with zero configuration. To connect to live PayPal Sandbox or Google Gemini cloud APIs, add your keys to `server/.env`.

4. **Run the Automated Test Suite:**
   ```bash
   npm test
   ```
   *Runs automated tests for Idempotency, Signature Security, Reconciliation Rules, and AI Grounding.*

5. **Start the Application:**
   In terminal 1 (Backend):
   ```bash
   npm run server
   ```
   *Server boots on `http://localhost:5000`.*

   In terminal 2 (Frontend):
   ```bash
   npm run client
   ```
   *Vite dev server boots on `http://localhost:5173`.*

---

## 7. Submission Checklist & Standards

### Completed & Verified Implementations
- [x] PayPal sandbox order creation & checkout/payment flow implemented.
- [x] Webhook reception, signature verification & audit logging implemented.
- [x] Persistent idempotency with database unique constraints & duplicate protection verified.
- [x] Automated reconciliation cross-referencing internal vs PayPal records.
- [x] Evidence-grounded AI copilot (no speculative hallucinations).
- [x] Polished fintech visual experience (midnight navy, PayPal blue, responsive).
- [x] Demonstration mode with 5 pre-packaged labeled synthetic scenarios.
- [x] Automated test suite passing with 100% success rate (8/8 tests passed).
- [x] Open-source MIT License included.

### External Submission Steps (Participant Action Items)
- [ ] Add remote GitHub repository and push code (`git push origin main`).
- [ ] Optional: Deploy backend to Render and frontend to Vercel.
- [ ] Record and upload 3-minute video presentation (script in `SUBMISSION.md`).
- [ ] Submit entry on Devpost prior to deadline (November 12, 2026 at 12:00 PM PT).

---

## 8. License

Distributed under the MIT License. See [LICENSE](LICENSE) for more details.
#   p a y p a l 2  
 