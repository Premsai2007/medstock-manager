# MedStock Manager

A responsive, zero-dependency medical inventory manager built with plain **HTML**, **CSS**, and **JavaScript** using `localStorage` for client-side persistence.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Premsai2007/medstock-manager)

## Features
- **Inventory Catalog** — Live search (item name or batch code), quick filter chips, category/stock/expiry filters, FEFO sorting, interactive charts, row density toggle, batch copy, inline adjustments (with expired-batch issuing blocked), and a slide-over Batch Inspector drawer.
- **Add / Update Stock Entry** — Guided 3-step validated form with duplicate batch code protection, edit pre-fill, and live status preview.
- **Low-Stock & Expiry Alerts** — Restock priority queue (`+ Restock` modal) and 30-day FEFO expiry watchlist with single and bulk expired removal.
- **Transaction Log** — Persistent audit trail (`ADDED`, `RESTOCKED`, `USED`, `UPDATED`, `DELETED`, `REMOVED_EXPIRED`) with search, filters, and CSV export.
- **Shortcuts & Utilities** — `Ctrl+K` / `Cmd+K` quick command palette, browser Back/Forward hash navigation (`#catalog`, `#entry`, `#alerts`, `#log`), CSV export, and print-ready report styling.

## Run Locally
No build step or server required — double-click `index.html` to open it in any modern browser.

## Demo Data Note
On first load, the app seeds 15 fictional hospital consumable batches with dates relative to today. Demo uses fictional/synthetic hospital consumable data for demonstration purposes.
