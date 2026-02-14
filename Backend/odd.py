import streamlit as st
import pandas as pd
import json

st.set_page_config(page_title="Timetable Extractor", layout="wide")
st.title("📅 Excel Timetable JSON Extractor (With Batch Support)")

uploaded_file = st.file_uploader("Upload Timetable Excel File", type=["xlsx"])

if uploaded_file:

    df = pd.read_excel(uploaded_file)
    st.subheader("🔍 Raw Excel Data")
    st.dataframe(df)

    extracted_data = []
    current_day = None

    day_column = df.columns[0]
    time_columns = list(df.columns[1:])

    IGNORE_WORDS = [
        "LUNCH",
        "BREAK",
        "ILOC",
        "PROCTOR"
    ]

    def clean_time(t):
        t = t.strip()
        if len(t) == 4:
            return "0" + t
        return t

    for _, row in df.iterrows():

        # ---- Day Propagation ----
        day_cell = str(row[day_column]).strip()
        if day_cell and day_cell.lower() != "nan":
            current_day = day_cell.strip()

        if not current_day:
            continue

        for i, col in enumerate(time_columns):

            col_str = str(col)

            if "-" not in col_str:
                continue

            cell_value = str(row[col]).strip()

            if not cell_value or cell_value.lower() == "nan":
                continue

            if any(word in cell_value.upper() for word in IGNORE_WORDS):
                continue

            start_time, end_time = col_str.split("-")
            start_time = clean_time(start_time)
            end_time = clean_time(end_time)

            parts = cell_value.split("/")

            subject = parts[0].strip()

            # ---- Extract Batch (L1/L2/L3 etc) ----
            batch = None
            if len(parts) >= 3:
                potential_batch = parts[2].strip()
                if potential_batch.upper().startswith("L"):
                    batch = potential_batch.upper()

            # ---- 2 Hour Lab Detection ----
            if i + 1 < len(time_columns):
                next_col = str(time_columns[i + 1])
                next_value = str(row[time_columns[i + 1]]).strip()

                if "-" in next_col:
                    _, next_end = next_col.split("-")
                    next_end = clean_time(next_end)

                    if not next_value or next_value.lower() == "nan":
                        end_time = next_end

            entry = {
                "day": current_day.title(),
                "start_time": start_time,
                "end_time": end_time,
                "subject": subject
            }

            if batch:
                entry["batch"] = batch

            extracted_data.append(entry)

    # ---- Remove duplicates ----
    unique_data = []
    seen = set()

    for item in extracted_data:
        key = tuple(item.items())
        if key not in seen:
            seen.add(key)
            unique_data.append(item)

    st.subheader("📦 Extracted JSON")
    st.json(unique_data)

    json_data = json.dumps(unique_data, indent=4)

    st.download_button(
        label="⬇ Download JSON",
        data=json_data,
        file_name="timetable_with_batch.json",
        mime="application/json"
    )
