# Retail Analytics Dashboard

Retail sales analysis using Hadoop MapReduce, with a lightly refreshed web dashboard for Vercel and the original Streamlit application for local use.

## Web dashboard

Run `npm run build`, then serve `dist/` with any static web server (for example, `python3 -m http.server 8000 --directory dist`). The build uses only Node.js built-ins; no JavaScript packages are required.

Vercel uses `vercel.json` to build and publish `dist/`. The dashboard includes Overview, Trends, Stores, Products, and Alerts; category selection, daily date filters, top-result controls, and CSV exports. Summary metrics remain full-dataset totals, matching the original application.

The website reads a build-time snapshot of `results.txt`. Updating results and pushing to the connected repository publishes the updated dashboard. Hadoop jobs are run separately; the website does not execute Hadoop or regenerate the dataset.

## Python workflow

```sh
pip install -r requirements.txt
streamlit run app.py
```

`generate_dataset.py` creates the synthetic 100,000-transaction dataset. `mapper.py` and `reducer.py` aggregate it. `dashboard.py` exports charts and CSV reports. `run_hadoop.ps1` contains the original Windows Hadoop workflow. The supplied dataset, results, reports, and execution report are retained.

## Source

Adapted from the supplied RetailAnalytics project, whose original Git remote was https://github.com/arimachozhavendhan-create/RetailAnalytics. The original Python workflow is preserved; the Vercel web interface adds subtle visual adjustments while retaining the dashboard name.
