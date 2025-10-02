# Dashboard_Map_Spec.md
Version: v1.0

## 1) Purpose
Deliver a sleek, modern, responsive **complaints dashboard** (web + mobile) with a ward/area **choropleth map** and drill‑through insights, powered by the CSVs already prepared:

- `Complaints_With_Area_Q4_2025.csv` (per-complaint, includes `AreaOfficialName`, `AreaPropertyName`)
- `Complaints_By_Area_Q4_2025.csv` (aggregated counts per area)
- Area boundaries: shapefile (convert to GeoJSON for the web build)

---

## 2) Tech Stack (recommended)
- **Frontend:** React + Vite (fast dev), TypeScript
- **Map:** MapLibre GL JS *or* Leaflet (Leaflet is simplest; MapLibre for vector tiles)
- **Charts:** Recharts (or ECharts) for minimal, interactive charts
- **UI:** Tailwind CSS + shadcn/ui components; **font:** Inter or "**Linear Sans**" equivalent (system fallback: Inter, SF Pro, Segoe UI, Roboto)
- **Icons:** lucide-react

> If you already use SMAAS stack, keep the same UI primitives and theme tokens.

---

## 3) Data Contracts

### 3.1 Per-Complaint CSV (`Complaints_With_Area_Q4_2025.csv`)
Required fields (minimum):
- `Id` (string, unique)
- `RefNo` (string)
- `ReportedDateInSAST` (datetime)
- `ReportedDate` (datetime, UTC)
- `DateClosed` (datetime, nullable)
- `DueDate` (datetime, nullable)
- `Department` (string)
- `Category` (string)
- `ReportedByChannel` (string)
- `Latitude` (float), `Longitude` (float)
- `Ward` (string, existing if any)
- **`AreaOfficialName`** (string, from join)
- **`AreaPropertyName`** (string, from join)

Derived fields client-side:
- `ResolutionHours` = (DateClosed - ReportedDate) in hours (null-safe)
- `SLA_Met` = (DateClosed && DueDate && DateClosed <= DueDate)

### 3.2 Aggregated CSV (`Complaints_By_Area_Q4_2025.csv`)
- `AreaOfficialName`
- `AreaPropertyName`
- `ComplaintCount` (int)

### 3.3 Area Boundaries (GeoJSON)
- `properties.Official_N` (string)
- `properties.Property_T` (string)
- `geometry` (Polygon/MultiPolygon)
- **CRS:** convert to WGS84 (EPSG:4326) for the web

Convert from shapefile (local):

```bash
# requires GDAL
ogr2ogr -t_srs EPSG:4326 area_names.geo.json "area_names.shp"
```

---

## 4) UX / UI Requirements (Web + Mobile)

### 4.1 Layout
- **Header:** title, global date range picker (Apr–Jun 2025 by default), quick filters (Department, Category, Channel)
- **Main area:** two-column (≥1024px); single-column stack on mobile
  - **Left:** Choropleth map with legend + hover tooltip + search (area)
  - **Right:** KPIs + charts (scroll on mobile)
- **Footer:** data refresh date

### 4.2 Look & Feel
- **Minimal, high-contrast**, ample whitespace
- **Cards** with rounded-2xl, soft shadow
- **Typography:** Inter/Linear‑style; sizes: 30/20/16/14 px for H1/H2/body/small
- **Color tokens:** primary, gray‑900/700/400, success, warning, danger
- **Map styling:** light base; strong fill for high counts; thin neutral borders

### 4.3 Interactions
- **Hover on polygon:** show `AreaOfficialName`, `ComplaintCount`, top category
- **Click polygon:** filter all charts/tables by that area (toggle on second click)
- **Brush on timeline:** filters map + charts by time slice
- **Legend:** discrete/quantile scaling (5–7 steps)
- **Reset controls:** “Clear filters” chip set

### 4.4 Responsiveness
- Map maintains **1:1 aspect** ≥ 480px height on desktop, 320px on mobile
- Controls collapse to **icon-only** on < 420px with a bottom sheet filter modal

---

## 5) KPIs & Charts

**KPI tiles** (top row):
- Total Complaints (respecting filters)
- SLA % met (closed on/before DueDate)
- Avg Resolution Time (hours)
- Open vs Closed (count)

**Charts:**
- **Trend (line):** daily complaints
- **Top Categories (bar):** top 10 by count
- **SLA by Department (bar):** % met
- **Channel Mix (bar):** counts by ReportedByChannel

---

## 6) Data Loading & State (TypeScript)

```ts
// types.ts
export type Complaint = {
  Id: string;
  RefNo: string;
  ReportedDateInSAST: string;
  ReportedDate: string;
  DateClosed?: string | null;
  DueDate?: string | null;
  Department?: string | null;
  Category?: string | null;
  ReportedByChannel?: string | null;
  Latitude?: number | null;
  Longitude?: number | null;
  AreaOfficialName?: string | null;
  AreaPropertyName?: string | null;
};

export type AreaAgg = {
  AreaOfficialName: string;
  AreaPropertyName: string;
  ComplaintCount: number;
};

export type AreaFeatureProps = {
  Official_N: string;
  Property_T: string;
};
```

```ts
// dataLoader.ts
import * as d3 from "d3";

export async function loadData() {
  const [complaints, areaAgg, geo] = await Promise.all([
    d3.csv<Complaint>("/data/Complaints_With_Area_Q4_2025.csv", d3.autoType),
    d3.csv<AreaAgg>("/data/Complaints_By_Area_Q4_2025.csv", d3.autoType),
    fetch("/data/area_names.geo.json").then(r => r.json())
  ]);
  return { complaints, areaAgg, geo };
}
```

---

## 7) Map Join Logic (Leaflet example)

```tsx
// Map.tsx
import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import type { Feature, FeatureCollection } from "geojson";

type Props = {
  geo: FeatureCollection;
  areaAgg: Record<string, number>; // key: `${Official_N}|${Property_T}`
  onAreaClick: (official: string, prop: string) => void;
};

function keyFor(f: Feature) {
  const p = f.properties as any;
  return `${p.Official_N}|${p.Property_T}`;
}

export default function AreaMap({ geo, areaAgg, onAreaClick }: Props) {
  const getValue = (f: Feature) => areaAgg[keyFor(f)] ?? 0;

  const style = (f: Feature) => {
    const v = getValue(f);
    // 7-step quantile-like stops (client-side)
    const stops = [0, 5, 15, 30, 60, 120, 240];
    const i = stops.findIndex(s => v <= s);
    return { weight: 0.8, fillOpacity: 0.75, opacity: 0.9 };
  };

  const onEachFeature = (feature: Feature, layer: any) => {
    const p = feature.properties as any;
    const v = getValue(feature);
    layer.bindTooltip(`<b>${p.Official_N}</b><br>${p.Property_T}<br>Complaints: ${v}`, { sticky: true });
    layer.on("click", () => onAreaClick(p.Official_N, p.Property_T));
  };

  return (
    <MapContainer style={{ height: 480, borderRadius: 16 }} center={[-26.65, 28.05]} zoom={11}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <GeoJSON data={geo as any} style={style} onEachFeature={onEachFeature} />
    </MapContainer>
  );
}
```

**Lookup construction:**
```ts
const areaAggLookup = Object.fromEntries(areaAgg.map(a => [
  `${a.AreaOfficialName}|${a.AreaPropertyName}`, a.ComplaintCount
]));
```

---

## 8) Global Filters & Derived Metrics

```ts
// filtering.ts
export function withinRange(d: Date, [start, end]: [Date, Date]) {
  return d >= start && d <= end;
}

export function resolutionHours(rep?: Date, closed?: Date) {
  if (!rep || !closed) return null;
  return (closed.getTime() - rep.getTime()) / 3_600_000;
}

export function slaMet(due?: Date, closed?: Date) {
  return !!(due && closed && closed <= due);
}
```

Wire filters into:
- SQL‑like predicates over `complaints`
- recompute area aggregates and chart series on each filter change

---

## 9) Accessibility
- Keyboard focus states for map and filters
- Minimum 4.5:1 contrast for text on fills
- Alt text for KPIs and chart summaries

---

## 10) Performance & Data Volume
- Use memoized selectors (e.g., `useMemo`, Zustand/Redux selectors)
- Debounce map hover
- Lazy load charts below the fold
- If data grows, pre‑aggregate on the server (ward/month) and stream

---

## 11) File Structure (suggested)
```
/src
  /components
    AreaMap.tsx
    Kpi.tsx
    TrendChart.tsx
    TopCategories.tsx
    SlaByDept.tsx
  /data
    Complaints_With_Area_Q4_2025.csv
    Complaints_By_Area_Q4_2025.csv
    area_names.geo.json
  dataLoader.ts
  types.ts
  filtering.ts
  App.tsx
  index.css
```

---

## 12) QA Checklist
- [ ] CRS is WGS84 (EPSG:4326) for `area_names.geo.json`
- [ ] Counts on polygons match `Complaints_By_Area_Q4_2025.csv`
- [ ] Clicking polygon updates KPIs + charts
- [ ] Date filter correctly recalculates all views
- [ ] Mobile layout: map first, charts stack, filters in bottom sheet
- [ ] Export PNG/PDF of current view (optional)

---

## 13) Roadmap (optional v1.1)
- Add **week selector** and **treemap** for categories
- Color scale switch: absolute vs per‑capita (if population by ward is available)
- Add **“open backlog age”** by ward
