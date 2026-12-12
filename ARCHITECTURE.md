# FlowGuard AI — Technical Architecture & Security Specification
**PayPal AI Hackathon 2026**

> *"Every payment. Understood. Every workflow. In control."*

---

## 1. System Overview

FlowGuard AI is an enterprise-grade merchant payment reliability and reconciliation copilot. It protects merchants against asynchronous payment failures, duplicate webhook retries, cart price tampering, and dropped notifications through a combination of **hardware-grade database idempotency**, **multi-vector financial reconciliation**, and **evidence-grounded AI forensics**.

```mermaid
flowchart TD
    subgraph Browser["Merchant Browser (React 19 + TypeScript + Vite)"]
        Landing["1. Interactive Landing Page"]
        Overview["2. Overview Dashboard"]
        Tx["3. Transactions Explorer"]
        Events["4. Event Monitor & Replay"]
        Recon["5. Reconciliation Engine"]
        Copilot["6. FlowGuard Intelligence (AI)"]
        Disputes["7. Dispute Evidence Workspace"]
        Reports["8. Analytics & CSV/JSON Reports"]
        Settings["9. Engine & Credentials Settings"]
    end

    subgraph Server["Backend API (Node.js + Express + TypeScript)"]
        Router["Express Router (/api/*)"]
        PaypalService["PayPal REST v2 Service"]
        IdempotencyService["Idempotency & Deduplication Engine"]
        ReconService["Multi-Vector Reconciliation Service"]
        AICopilotService["AI Forensics Adapter (Gemini / Rules)"]
        DisputeService["Dispute Evidence & Checklist Engine"]
        AuditService["Audit Trail & Security Logger"]
    end

    subgraph Persistence["Dual Relational Persistence Engine"]
        DB[("PostgreSQL Pool / node:sqlite ACID")]
        TableOrders["orders"]
        TableEvents["paypal_events (UNIQUE event_id)"]
        TableRecon["reconciliations"]
        TableDisputes["dispute_evidence"]
        TableAudit["audit_logs"]
        TableAI["ai_diagnoses"]
    end

    subgraph External["External Cloud APIs"]
        PayPalAPI["PayPal REST v2 Sandbox API"]
        GeminiAPI["Google Gemini 2.5 API"]
    end

    Browser --> Router
    Router --> PaypalService
    Router --> IdempotencyService
    Router --> ReconService
    Router --> AICopilotService
    Router --> DisputeService

    PaypalService --> Persistence
    IdempotencyService --> Persistence
    ReconService --> Persistence
    AICopilotService --> Persistence
    DisputeService --> Persistence
    AuditService --> Persistence

    PaypalService -.-> PayPalAPI
    AICopilotService -.-> GeminiAPI
```

---

## 2. Core Architectural Components

### 2.1 Authentic PayPal REST v2 Integration
- **OAuth2 Token Caching:** Handles bearer token exchange with automatic TTL expiry buffers.
- **Order Creation & Capture:** Dispatches authentic PayPal `/v2/checkout/orders` with intent `CAPTURE` and completes settlements through `/v2/checkout/orders/{id}/capture`.
- **High-Fidelity Sandbox Simulation:** When credentials are not yet supplied, FlowGuard activates an authentic sandbox simulator that returns exact PayPal REST v2 JSON schemas, explicitly tagging records as `is_demo: true` and `signature_status: SIMULATED_DEMO`.

### 2.2 Secure Webhook Verification & Processing
- **Cryptographic Header Verification:** Evaluates the 5 mandatory PayPal security headers:
  1. `paypal-auth-algo` (e.g. `SHA256withRSA`)
  2. `paypal-cert-url` (must match trusted PayPal CA domain)
  3. `paypal-transmission-id`
  4. `paypal-transmission-sig`
  5. `paypal-transmission-time`
- **Quarantine Security:** Webhooks failing asymmetric signature verification are quarantined in the security ledger (`signature_status: 'FAILED'`). They **never** touch order or financial state.

### 2.3 Persistent Idempotency & Deduplication Engine
- **Hardware-Grade Database Locks:** Enforces a unique constraint on `event_id` across PostgreSQL and SQLite (`UNIQUE(event_id)`).
- **Storm Absorption:** When payment gateways replay webhooks (up to 25 retries during network latency), FlowGuard intercepts duplicates, records a duplicate audit trail, returns HTTP 200/202, and safely bypasses redundant business mutations.

### 2.4 Multi-Vector Reconciliation Engine
- Cross-references internal merchant orders, recorded webhook deliveries, and live PayPal API states.
- Categorizes discrepancies into 5 discrete classes:
  - `AMOUNT_MISMATCH`: Cart price tampering or discount drift (Critical).
  - `STATUS_DESYNC`: Lifecycle desynchronization (High).
  - `MISSING_WEBHOOK`: PayPal capture succeeded, but notification was lost (High).
  - `SIGNATURE_SPOOFED`: Forged payload quarantined (Critical).
  - `NONE`: 100% financial and lifecycle agreement (Resolved).

### 2.5 Evidence-Grounded AI Copilot ("FlowGuard Intelligence")
- **Zero-Hallucination Lock:** The AI prompt receives strictly verified evidence vectors (database rows, capture amounts, raw headers).
- **Deterministic Execution Rule:** AI never executes money movements or speculative state changes autonomously. All recovery actions (`SYNC_WITH_PAYPAL`, `MANUAL_ESCROW_REVIEW`, `VOID_ORDER`) are validated and performed by deterministic backend code.
- **Structured 7-Part Output:**
  1. Short explanation
  2. Supporting verified facts
  3. Relevant references
  4. Likely cause hypothesis
  5. Recommended diagnostic action
  6. Deterministic safety limitations
  7. Official PayPal documentation link

### 2.6 Dual Relational Persistence Layer
- **Local Zero-Config:** Built-in `node:sqlite` (`DatabaseSync`) storing ACID data in `flowguard.db` without requiring native compilation or external Docker setup.
- **Production Ready:** PostgreSQL connection pool (`pg.Pool`) activated whenever `DATABASE_URL` is configured for Render, Supabase, or Neon.

---

## 3. Data Models

```
orders
├── id (UUID PK)
├── merchant_order_id (VARCHAR UNIQUE)
├── customer_email (VARCHAR)
├── amount (NUMERIC/REAL)
├── currency (VARCHAR)
├── status (PENDING | APPROVED | CAPTURED | FAILED | CANCELLED)
├── paypal_order_id (VARCHAR NULL)
├── paypal_capture_id (VARCHAR NULL)
├── created_at (TIMESTAMPTZ/TEXT)
└── updated_at (TIMESTAMPTZ/TEXT)

paypal_events
├── id (UUID PK)
├── event_id (VARCHAR UNIQUE)  <-- Idempotency Lock
├── event_type (VARCHAR)
├── resource_type (VARCHAR)
├── resource_id (VARCHAR)
├── summary (TEXT)
├── raw_payload (JSONB/TEXT)
├── raw_headers (JSONB/TEXT)
├── signature_status (VERIFIED | FAILED | SIMULATED_DEMO | UNVERIFIED)
├── processing_status (PROCESSED | DUPLICATE_IGNORED | FAILED)
├── failure_reason (TEXT NULL)
├── idempotency_key (VARCHAR)
├── is_demo (BOOLEAN/INTEGER)
├── created_at (TIMESTAMPTZ/TEXT)
└── processed_at (TIMESTAMPTZ/TEXT)

reconciliations
├── id (UUID PK)
├── order_id (FK to orders)
├── paypal_order_id (VARCHAR NULL)
├── paypal_capture_id (VARCHAR NULL)
├── internal_status (VARCHAR)
├── paypal_status (VARCHAR NULL)
├── internal_amount (NUMERIC/REAL)
├── paypal_amount (NUMERIC/REAL NULL)
├── discrepancy_type (NONE | AMOUNT_MISMATCH | STATUS_DESYNC | MISSING_WEBHOOK | SIGNATURE_SPOOFED)
├── severity (RESOLVED | LOW | MEDIUM | HIGH | CRITICAL)
├── evidence_summary (JSONB/TEXT)
├── resolved_at (TIMESTAMPTZ/TEXT NULL)
├── created_at (TIMESTAMPTZ/TEXT)
└── updated_at (TIMESTAMPTZ/TEXT)

dispute_evidence
├── id (UUID PK)
├── dispute_id (VARCHAR UNIQUE)
├── order_id (VARCHAR)
├── merchant_order_id (VARCHAR)
├── paypal_capture_id (VARCHAR)
├── amount (NUMERIC/REAL)
├── reason (VARCHAR)
├── status (EVIDENCE_COLLECTION | UNDER_REVIEW | RESOLVED)
├── carrier_name (VARCHAR)
├── tracking_number (VARCHAR)
├── delivery_confirmation_code (VARCHAR)
├── checklist (JSONB/TEXT)
├── ai_evidence_summary (JSONB/TEXT)
└── created_at (TIMESTAMPTZ/TEXT)
```

---

## 4. Security Principles

1. **Credentials Stay Server-Side:** PayPal client secret and AI API keys are never bundled into client assets or local storage.
2. **Never Blindly Retry Payments:** Unknown or timed-out requests require verification against PayPal records before considering re-submission.
3. **Hardware-Enforced Deduplication:** Business mutations are protected by unique constraints on `event_id` in relational storage.
4. **Human Confirmation on Consequential Actions:** AI provides structured recommendations; merchants explicitly confirm recovery steps.
5. **Redacted Logs & Exports:** Sensitive tokens, secret keys, and credentials are wiped from API responses and export files.
