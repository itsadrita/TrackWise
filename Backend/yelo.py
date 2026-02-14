import streamlit as st
import pdfplumber
import pandas as pd
import json
import os
import io
import time
from dotenv import load_dotenv
from google import genai
from google.genai import types

# OCR imports
import pytesseract
from pdf2image import convert_from_bytes
from PIL import Image

# ================== SETUP ==================
load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
MODEL_ID = "gemini-3-flash-preview"

st.set_page_config(page_title="AI Academic Extractor", layout="wide")
st.title("📄 AI Academic Calendar & Timetable Extractor")

mode = st.radio(
    "Select Extraction Type",
    ["Academic Calendar", "Timetable"]
)

uploaded_file = st.file_uploader(
    "Upload Excel / PDF / Image",
    type=["xls", "xlsx", "pdf", "png", "jpg", "jpeg"]
)

# ================== TEXT EXTRACTION ==================
def extract_text_from_pdf(file):
    """Try digital PDF first, fallback to OCR if scanned"""
    text = ""

    with pdfplumber.open(file) as pdf:
        for page in pdf.pages:
            content = page.extract_text()
            if content:
                text += content + "\n"

    # If no text → scanned PDF → OCR
    if not text.strip():
        images = convert_from_bytes(file.read())
        for img in images:
            text += pytesseract.image_to_string(img) + "\n"

    return text


def extract_text_from_image(file):
    image = Image.open(file)
    return pytesseract.image_to_string(image)


def extract_text_from_excel(file):
    """Convert Excel to text for Gemini (fast)"""
    df = pd.read_excel(file)
    return df.to_string(index=False)

# ================== ACADEMIC CALENDAR EXTRACTION ==================
def extract_calendar_with_gemini(text):
    prompt = f"""
Extract all academic calendar events.

Rules:
- Extract Sr No, Month, Date, Day, Details
- Infer missing month
- Merge multi-line events
- Return ONLY valid JSON array

Text:
{text}
"""

    response = client.models.generate_content(
        model=MODEL_ID,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema={
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "Sr No": {"type": "INTEGER"},
                        "Month": {"type": "STRING"},
                        "Date": {"type": "STRING"},
                        "Day": {"type": "STRING"},
                        "Details": {"type": "STRING"}
                    },
                    "required": ["Sr No", "Month", "Date", "Day", "Details"]
                }
            }
        )
    )

    return json.loads(response.text)

# ================== TIMETABLE EXTRACTION ==================
def extract_timetable_with_gemini(text):
    prompt = f"""
Extract timetable information.

Rules:
- Detect Day (Monday–Friday)
- Detect time ranges (HH:MM-HH:MM)
- Ignore breaks
- Extract only Subject code (before '/')
- Return ONLY valid JSON array

Text:
{text}
"""

    response = client.models.generate_content(
        model=MODEL_ID,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema={
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "Day": {"type": "STRING"},
                        "Start Time": {"type": "STRING"},
                        "End Time": {"type": "STRING"},
                        "Subject": {"type": "STRING"}
                    },
                    "required": ["Day", "Start Time", "End Time", "Subject"]
                }
            }
        )
    )

    return json.loads(response.text)

# ================== RUN ==================
if uploaded_file:
    with st.spinner("Processing document..."):
        try:
            start_time = time.time()
            file_type = uploaded_file.type

            # -------- TEXT EXTRACTION --------
            if file_type in [
                "application/vnd.ms-excel",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            ]:
                text = extract_text_from_excel(uploaded_file)
                doc_type = "Excel"

            elif file_type == "application/pdf":
                text = extract_text_from_pdf(uploaded_file)
                doc_type = "PDF / Scanned PDF"

            else:
                text = extract_text_from_image(uploaded_file)
                doc_type = "Image"

            # -------- GEMINI EXTRACTION --------
            if mode == "Academic Calendar":
                data = extract_calendar_with_gemini(text)
                sheet_name = "Academic_Calendar"
                filename = "academic_calendar.xlsx"
            else:
                data = extract_timetable_with_gemini(text)
                sheet_name = "Timetable"
                filename = "timetable.xlsx"

            end_time = time.time()
            extraction_time = round(end_time - start_time, 4)

            df = pd.DataFrame(data)

            # -------- UI OUTPUT --------
            st.subheader("✅ Structured Output")
            st.dataframe(df, use_container_width=True)

            st.info(
                f"""
📄 **Document Type:** {doc_type}  
⏱ **Total Extraction Time:** {extraction_time} seconds  
📊 **Records Extracted:** {len(df)}
"""
            )

            # -------- EXCEL DOWNLOAD --------
            buffer = io.BytesIO()
            with pd.ExcelWriter(buffer, engine="xlsxwriter") as writer:
                df.to_excel(writer, index=False, sheet_name=sheet_name)

            st.download_button(
                label="📥 Download Excel",
                data=buffer.getvalue(),
                file_name=filename,
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            )

        except Exception as e:
            st.error(f"❌ Error: {e}")
