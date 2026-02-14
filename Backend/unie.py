import streamlit as st
import pandas as pd
import re

st.set_page_config(page_title="Calendar Structuring Evaluation", layout="wide")
st.title("📊 Academic Calendar Structuring & Extraction Evaluation")

# ------------------- FILE UPLOAD -------------------
uploaded_file = st.file_uploader(
    "Upload Academic Calendar Excel File",
    type=["xlsx"]
)

# ------------------- FUNCTIONS -------------------
def extract_excel(file):
    def is_month(text):
        return bool(re.search(
            r"(january|february|march|april|may|june|july|august|september|"
            r"october|november|december|jan|feb|mar|apr|jun|jul|aug|"
            r"sep|oct|nov|dec|\d{4}-\d{2})",
            str(text).lower()
        ))

    df = pd.read_excel(file, dtype=str).fillna("")
    df = df.map(lambda x: str(x).strip())
    rows = df.values.tolist()

    structured = []
    current_month = None
    current_date = None
    current_details = None   # 🔥 NEW

    for row in rows:
        row += [""] * (4 - len(row))
        sr_no, month, date_day, details = row[:4]

        # ---------- MONTH HANDLING ----------
        if re.match(r"\d{4}-\d{2}-\d{2}", month):
            current_month = pd.to_datetime(month).strftime("%b-%Y")
        elif month != "" and is_month(month):
            current_month = month

        # ---------- DATE HANDLING ----------
        if date_day:
            current_date = date_day
        elif details and current_date:
            date_day = current_date

        # ---------- DETAILS HANDLING ----------
        if details:
            current_details = details
        elif date_day and current_details:
            # 🔥 Details propagation
            details = current_details

        structured.append({
            "sr_no": sr_no,
            "month": current_month,
            "date_day": date_day if date_day else None,
            "details": details if details else None
        })

    return pd.DataFrame(structured)


def is_meaningful_row(row):
    """
    Filters out headers, empty rows, and section titles
    """
    return row["details"] is not None and len(str(row["details"])) > 3

# ------------------- EVALUATION -------------------
if uploaded_file:
    df = extract_excel(uploaded_file)

    total_rows = len(df)

    meaningful_rows = df[df.apply(is_meaningful_row, axis=1)]

    valid_events = meaningful_rows.dropna(
        subset=["month", "date_day", "details"]
    )

    # ------------------- METRICS -------------------
    extraction_accuracy = round(
        (len(valid_events) / len(meaningful_rows)) * 100, 2
    ) if len(meaningful_rows) > 0 else 0.0

    structuring_accuracy = round(
        (len(valid_events) / total_rows) * 100, 2
    )

    field_completeness = {
        "Month": round((df["month"].notna().sum() / total_rows) * 100, 2),
        "Date": round((df["date_day"].notna().sum() / total_rows) * 100, 2),
        "Academic Activity": round((df["details"].notna().sum() / total_rows) * 100, 2)
    }

    # ------------------- DISPLAY -------------------
    st.subheader("📌 Excel-Based Extraction Accuracy")
    st.metric(
        "Extraction Accuracy (%)",
        f"{extraction_accuracy}%"
    )

    st.subheader("🧱 Calendar Structuring Accuracy")
    st.metric(
        "Structuring Accuracy (%)",
        f"{structuring_accuracy}%"
    )

    st.subheader("📐 Field Completeness")
    st.table(pd.DataFrame.from_dict(
        field_completeness, orient="index", columns=["Completeness (%)"]
    ))

    st.subheader("🔍 Full Structured Output (Table View)")
    st.dataframe(
        df,
        use_container_width=True,
        height=500   # 👈 forces full scroll instead of truncation
    )

    st.subheader("🧾 Structured Output (JSON View)")
    st.json(df.to_dict(orient="records"))