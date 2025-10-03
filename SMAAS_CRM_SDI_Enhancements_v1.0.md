# SMAAS — CRM/Helpdesk Integration & Insights (SDI) Enhancements v1.0
_Generated: 2025-10-03_

> **Scope (read‑only):** Ingest municipal complaints from existing CRM/helpdesk systems, transform to ward‑level insights, and generate **data‑driven campaign suggestions**. **Non‑goal:** SMAAS does *not* replace the CRM/helpdesk.

> **Note:** Social media and WhatsApp distribution mechanics are **intentionally excluded** here and handled in the Content Creation module.

---

## 1) Objectives
- Provide **trustworthy, near real‑time** visibility of service delivery performance by **Department, Ward, and Category**.
- Detect **hotspots** and **recurring issues** rapidly.
- Auto‑generate **campaign suggestions** that the Planner can accept to reduce future complaints.

---

## 2) Architecture (high level)
- **Connectors (read‑only):** REST/GraphQL, DB read‑replica, nightly SFTP CSV.
- **Ingestion Service:** watermarked pulls on `updated_at`, idempotent upserts, retry + dead‑letter queue.
- **Canonicalization:** map sources → **Canonical Complaint Schema**; validate, normalize timezones.
- **Geo/Ward Resolution:** geocode when needed, **PostGIS point‑in‑polygon** with municipal ward polygons.
- **Metrics/Hotspot Engine:** daily rollups + 15‑min refresh materialized views; DBSCAN (or grid‑density) for hotspots.
- **Insights API:** read‑only endpoints to power dashboards and campaign suggestions.
- **Planner Bridge:** “Accept Campaign” API to seed the Planner with drafts (no publishing here).

---

## 3) Canonical Complaint Schema
```
ticket_id, source_system, created_at, first_response_at?, closed_at?, updated_at,
status (open|in_progress|closed),
category, subcategory?, priority?,
department,
ward_code?, street?, lat?, lon?,
channel (phone|app|walk_in|email|other)
```
- **Ward resolution:** If `ward_code` missing → geocode `street` (`lat/lon`) → point‑in‑polygon.
- **PII:** Names/phones/emails are *not* surfaced to comms roles (masked or hashed for joins).

---

## 4) Metrics (standardized)
- **Volumes:** New (period), **Open**, **Closed (period)**.
- **Responsiveness:** First Response Time (FRT), Time‑to‑Resolution (TTR p50/p90).
- **Reliability:** SLA on‑time %, Reopen %.
- **Recurrence Index:** repeated tickets at same street/asset within N days.
- **Hotspots:** ≥M tickets within **R meters** over a rolling **W‑hour** window (store `hotspot_id`, geometry, window).

> Rollups stored in materialized views keyed by `(tenant_id, day, ward_code, department, category)`.

---

## 5) Dashboards (interactive)
### 5.1 Executive Overview
- KPI tiles: New/Open/Closed, SLA %, Avg TTR.
- **Hotspot map** (clusters/heat), **Department Impact** bars, **Service Impact** bars.
- **Ward table** ranked by volume, breach %, TTR.
- **Click‑to‑filter**: clicking a hotspot/ward updates all panels; breadcrumbs show path.

### 5.2 Ward View
- Ward KPIs, top categories, Dept performance (logged/closed/open, SLA%), recurring streets/assets, trend lines.

### 5.3 Department View
- Category split, SLA breaches by cause, FRT/TTR distributions.

> **From any filtered state:** “Create Campaign Suggestion” button (details in §7).

---

## 6) Data Quality & Governance
- **Validation:** required fields, category/ward map hits; DQ scores per sync.
- **Auditing:** every ingest job, mapping change, and suggestion creation.
- **Security/Privacy:** role‑based access; PII masked; SA region storage; configurable raw retention (e.g., 90 days).
- **Tenancy:** schema‑per‑tenant or row‑level security + strong tenant_id scoping.

---

## 7) Campaign Suggestion Engine (read‑only proposals)
**Trigger types (configurable):**
- **Hotspot spike**: ≥M in W hours, within R meters (ward‑scoped).
- **Recurrence**: same street/asset ≥R in 30 days.
- **Performance**: Dept SLA on‑time < T% for Z days, or TTR p90 above threshold.

**Suggestion payload (example):**
```
{
  "id": "sug_9b1c",
  "title": "Ward 17 Water Spike — Aloe St",
  "reason": {
    "volume": 38, "window_hours": 24, "sla_on_time": 0.42, "ttr_p90": 83.2
  },
  "context": { "ward": "WARD_17", "category": "Water", "streets": ["Aloe St"] },
  "recommended": {
    "templates": ["Alert", "Update", "Assurance"],
    "cadence_times": ["07:30","12:00","17:30"],
    "languages": ["en","zu","xh","af"]
  }
}
```
- **Accept → Planner:** `POST /sdi/campaigns/{id}/accept` seeds a Planner campaign & draft posts (no channel publishing here).

---

## 8) APIs (read‑only surfaces)
```
GET  /sdi/kpis?from=&to=&ward=&dept=&category=
GET  /sdi/map/hotspots?from=&to=&category=&bbox=        # GeoJSON
GET  /sdi/impact/department?from=&to=&wards=&category=
GET  /sdi/impact/service?from=&to=&wards=&department=
GET  /sdi/ward/{code}?from=&to=
GET  /sdi/campaign-suggestions?since=

POST /sdi/campaigns/{id}/accept                         # to Planner bridge
```
- **Admin/Mapping**
```
POST /integrations/crm/connections                      # create/update connector (read‑only)
POST /integrations/crm/map                              # field + taxonomy maps
GET  /integrations/crm/health                           # last sync, DQ
```

---

## 9) Performance & Ops
- **DB:** PostgreSQL 15 + PostGIS 3; partition by month; indexes `(tenant, day, ward, dept, category)`.
- **Rollups:** materialized views refresh every 15–30 min.
- **Cache:** 30–120s for panel endpoints by `(tenant, filter-hash)`.
- **Map:** vector tiles for wards/hotspots; server‑side GeoJSON for selected areas.
- **SLOs:** 99% panel responses < 800 ms (cached), < 2.5 s (uncached).

---

## 10) Risks & Mitigations
- **Dirty/missing wards** → geocoder + PIP; manual override UI; cache hits.
- **Noisy triggers** → multi‑signal rules (spike + SLA dip or recurrence) + human approval.
- **API throttling** → rate caps, backoff, SFTP fallback, delta watermarking.
- **PII exposure** → masking by role, column encryption, audit trails.

---

## 11) Phased Delivery & Acceptance
**Phase 1 (2–4 wks):** Ingest 1 source; Executive & Ward dashboards; manual “Create Campaign Suggestion.”  
**Accept:** KPIs & ward drill‑downs load; suggestions push to Planner.

**Phase 2 (3–5 wks):** Hotspots, Recurrence, SLA breach triggers; auto suggestions → Planner.  
**Accept:** Suggestions appear automatically under thresholds; one‑click Accept flows to Planner.

**Phase 3:** Multi‑source merge; league tables; exports; warehouse (optional).

---

## 12) Explicit Exclusions (handled elsewhere)
- Publishing to social media or WhatsApp (covered in **Content Creation module**).
- Ticket triage, updates, or CRM write‑backs (remain in the source CRM).
