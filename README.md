# Supply Chain Disruption Simulator

A lightweight scenario-analysis dashboard for studying how supply chain shocks propagate through a multi-tier supplier network.

The project is designed for academic demos, operations-management coursework, and research portfolios. It uses local sample data only, does not scrape websites, and runs as a static HTML/CSS/JavaScript app.

## What It Does

- Simulates disruptions across suppliers, assembly plants, port hubs, and distribution centers.
- Models direct shock, dependency propagation, inventory buffering, alternative sourcing, and expedite spending.
- Visualizes network impact, cost drivers, recovery curves, and critical nodes.
- Includes sample CSV data and a methodology note for reproducibility.

## Preview

Open `index.html` in a browser. The first screen is the simulator dashboard.

![Dashboard preview](docs/dashboard-preview.png)

Main controls:

- **Scenario**: port closure, semiconductor shortage, FX/freight shock, or assembly outage.
- **Severity**: shock intensity from 10% to 100%.
- **Duration**: disruption length in days.
- **Extra inventory buffer**: additional days of inventory protection.
- **Alternative sourcing coverage**: share of demand that can be shifted.
- **Expedite budget**: mitigation spending used to reduce delays.

## Project Structure

```text
supply-chain-disruption-simulator/
+-- index.html
+-- README.md
+-- data/
|   +-- dependencies.csv
|   +-- scenarios.csv
|   +-- suppliers.csv
+-- docs/
|   +-- dashboard-preview.png
|   +-- methodology.md
+-- src/
    +-- app.js
    +-- styles.css
```

## Run Locally

No installation is required.

```text
Open index.html directly in your browser.
```

If you prefer a local server:

```bash
python -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

## Research Motivation

Supply chain disruptions rarely remain local. A supplier outage, port closure, or financial shock can propagate through purchasing dependencies, transit delays, inventory buffers, and substitute sourcing constraints.

This project turns that idea into a compact interactive tool. It is intentionally simple enough to inspect, modify, and extend, but structured enough to look like a serious research prototype.

Possible academic connections:

- Supply chain resilience and disruption propagation
- Supplier concentration and multi-tier dependency risk
- International finance shocks and landed-cost exposure
- Scenario analysis for operations management
- Risk mitigation through inventory and alternative sourcing

## Data

The app ships with small local sample datasets:

- `data/suppliers.csv`: supplier, plant, hub, and distribution-center attributes
- `data/dependencies.csv`: directed network links and dependency shares
- `data/scenarios.csv`: scenario descriptions and shock parameters

The current app uses equivalent embedded sample data in `src/app.js` so it can run directly from a local file without browser security issues around loading CSV files. The CSV files are included for documentation, reuse, and future extension.

## Methodology

See [docs/methodology.md](docs/methodology.md) for model assumptions, formulas, and interpretation notes.

## Ideas for Extension

- Add CSV import for custom networks.
- Export simulation results as CSV.
- Add Monte Carlo uncertainty bands.
- Add supplier portfolio optimization.
- Add financial exposure variables such as FX rate, tariff rate, and freight index.
- Add a regression notebook that studies how risk scores affect recovery time.

## License

MIT License. You can adapt the model, data, and interface for academic or portfolio use.
