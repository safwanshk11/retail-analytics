from pathlib import Path

import pandas as pd
import streamlit as st


BASE_DIR = Path(__file__).resolve().parent
RESULTS_FILE = BASE_DIR / "results.txt"


@st.cache_data
def load_results() -> pd.DataFrame:
    records = []
    with RESULTS_FILE.open(encoding="utf-8") as file:
        for line in file:
            if not line.strip():
                continue
            key, value = line.strip().split("\t", 1)
            metric, name = key.split("|", 1)
            records.append([metric, name, int(value)])
    return pd.DataFrame(records, columns=["Metric", "Name", "Value"])


def metric_data(df: pd.DataFrame, metric: str) -> pd.DataFrame:
    return df[df["Metric"] == metric].copy()


def format_inr(value: float) -> str:
    return f"INR {value:,.0f}"


st.set_page_config(
    page_title="Retail Analytics Dashboard",
    page_icon="📊",
    layout="wide",
)

st.title("Retail Analytics Dashboard")
st.caption("Business performance from Hadoop MapReduce output")

df = load_results()
total = metric_data(df, "TOTAL")
stores = metric_data(df, "STORE").sort_values("Value", ascending=False)
products = metric_data(df, "PRODUCT").sort_values("Value", ascending=False)
product_revenue = metric_data(df, "PRODUCT_REVENUE").sort_values(
    "Value", ascending=False
)
categories = metric_data(df, "CATEGORY").sort_values("Value", ascending=False)
hourly = metric_data(df, "HOUR").sort_values("Name")
daily = metric_data(df, "DAY").sort_values("Name")
daily["Date"] = pd.to_datetime(daily["Name"])
daily["Change_Percent"] = daily["Value"].pct_change() * 100
alerts = daily[daily["Change_Percent"] <= -10].copy()

revenue = float(total.loc[total["Name"] == "Revenue", "Value"].iloc[0])
transactions = int(total.loc[total["Name"] == "Transactions", "Value"].iloc[0])
average_transaction = revenue / transactions

st.sidebar.header("Dashboard controls")
top_n = st.sidebar.slider("Top results to show", 5, 20, 10)
date_range = st.sidebar.date_input(
    "Daily sales date range",
    (daily["Date"].min().date(), daily["Date"].max().date()),
)
category_filter = st.sidebar.multiselect(
    "Categories",
    options=categories["Name"].tolist(),
    default=categories["Name"].tolist(),
)

if len(date_range) == 2:
    start_date, end_date = pd.to_datetime(date_range)
    filtered_daily = daily[
        (daily["Date"] >= start_date) & (daily["Date"] <= end_date)
    ].copy()
else:
    filtered_daily = daily.copy()

filtered_categories = categories[categories["Name"].isin(category_filter)]

col1, col2, col3, col4 = st.columns(4)
col1.metric("Total Revenue", format_inr(revenue))
col2.metric("Transactions", f"{transactions:,}")
col3.metric("Average Transaction", format_inr(average_transaction))
col4.metric("Sales Drop Alerts", f"{len(alerts)}")

overview, trends, stores_tab, products_tab, alerts_tab = st.tabs(
    ["Overview", "Trends", "Stores", "Products", "Alerts"]
)

with overview:
    left, right = st.columns(2)
    with left:
        st.subheader("Revenue by Category")
        st.bar_chart(
            filtered_categories.set_index("Name")[["Value"]],
            color="#176B87",
        )
    with right:
        st.subheader("Top Stores by Revenue")
        st.bar_chart(
            stores.head(top_n).set_index("Name")[["Value"]],
            color="#176B87",
        )
    st.subheader("Daily Sales")
    st.line_chart(
        filtered_daily.set_index("Date")[["Value"]],
        color="#176B87",
    )

with trends:
    st.subheader("Revenue by Hour of Day")
    st.line_chart(hourly.set_index("Name")[["Value"]], color="#176B87")
    st.subheader("Daily Sales Performance")
    st.line_chart(
        filtered_daily.set_index("Date")[["Value"]],
        color="#176B87",
    )
    st.subheader("Daily Sales Change")
    st.bar_chart(
        filtered_daily.set_index("Date")[["Change_Percent"]],
        color="#D97706",
    )

with stores_tab:
    st.subheader("Top Stores")
    top_stores = stores.head(top_n)
    st.dataframe(top_stores, use_container_width=True, hide_index=True)
    st.download_button(
        "Download top stores CSV",
        top_stores.to_csv(index=False),
        file_name="top_stores.csv",
        mime="text/csv",
    )
    st.subheader("Bottom Stores")
    bottom_stores = stores.tail(top_n).sort_values("Value")
    st.dataframe(bottom_stores, use_container_width=True, hide_index=True)

with products_tab:
    left, right = st.columns(2)
    with left:
        st.subheader("Top Products by Units Sold")
        top_products = products.head(top_n)
        st.bar_chart(top_products.set_index("Name")[["Value"]], color="#176B87")
        st.dataframe(top_products, use_container_width=True, hide_index=True)
    with right:
        st.subheader("Top Products by Revenue")
        top_product_revenue = product_revenue.head(top_n)
        st.bar_chart(
            top_product_revenue.set_index("Name")[["Value"]],
            color="#176B87",
        )
        st.dataframe(
            top_product_revenue,
            use_container_width=True,
            hide_index=True,
        )

with alerts_tab:
    st.subheader("Daily Sales Drop Alerts (10% or more)")
    if alerts.empty:
        st.success("No daily sales drop of 10% or more detected.")
    else:
        alert_table = alerts[["Date", "Value", "Change_Percent"]].copy()
        alert_table["Date"] = alert_table["Date"].dt.strftime("%Y-%m-%d")
        st.dataframe(alert_table, use_container_width=True, hide_index=True)
        st.download_button(
            "Download alerts CSV",
            alert_table.to_csv(index=False),
            file_name="sales_alerts.csv",
            mime="text/csv",
        )

st.sidebar.markdown("---")
st.sidebar.caption("Data source: results.txt")
