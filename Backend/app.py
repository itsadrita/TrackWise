from dotenv import load_dotenv
from gtts import gTTS
import os
import io
import re
import pandas as pd
import streamlit as st
import fitz  # PyMuPDF
from langchain_community.vectorstores import FAISS
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_groq import ChatGroq
from langchain_text_splitters.character import CharacterTextSplitter
from langchain.docstore.document import Document

# Load environment variables
load_dotenv()
working_dir = os.path.dirname(os.path.abspath(__file__))

# Function to extract text from PDF
def extract_text_from_pdf(file_path):
    text = ""
    with fitz.open(file_path) as doc:
        for page in doc:
            text += page.get_text("text") + "\n"
    return text

# Improved rule-based parser
def parse_academic_calendar(text):
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    events = []
    current_month = None

    for line in lines:
        # Detect month names
        month_match = re.search(r"\b(January|February|March|April|May|June|July|August|September|October|November|December)\b\s*\d{4}?", line)
        if month_match:
            current_month = month_match.group(0)
            continue

        # Detect rows with “Date & Day” and “Details”
        date_match = re.search(r"(\d{1,2}(?:st|nd|rd|th)?(?:\s*to\s*\d{1,2}(?:st|nd|rd|th)?)?\s*(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)?(?:\s*to\s*(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))?)", line)
        if date_match:
            date_day = date_match.group(0)
            event_text = line.replace(date_day, "").strip(" -:")
            if event_text:
                events.append({
                    "Month": current_month if current_month else "",
                    "Date & Day": date_day,
                    "Details": event_text
                })

    df = pd.DataFrame(events)
    if df.empty:
        df = pd.DataFrame([{"Month": "", "Date & Day": "", "Details": "No structured data found"}])
    return df

# Optional: Use LLM to clarify or expand unclear details
def clarify_with_llm(df):
    llm = ChatGroq(model="llama-3.1-8b-instant", temperature=0)
    clarified_events = []
    for _, row in df.iterrows():
        question = f"Clarify or expand the meaning of this event in one line:\n{row['Details']}"
        response = llm.invoke(question)
        clarified_events.append(response.content)
    df["Clarified_Details"] = clarified_events
    return df

# Streamlit UI
st.set_page_config(page_title="Academic Calendar RAG", page_icon="📅", layout="centered")
st.title("📄 Academic Calendar Extractor - Anti-Hallucination Mode")

uploaded_file = st.file_uploader("Upload Academic Calendar PDF", type=["pdf"])

if uploaded_file:
    file_path = f"{working_dir}/{uploaded_file.name}"
    with open(file_path, "wb") as f:
        f.write(uploaded_file.getbuffer())

    with st.spinner("Extracting academic events..."):
        raw_text = extract_text_from_pdf(file_path)
        df = parse_academic_calendar(raw_text)

    st.subheader("🧾 Extracted Events (Structured & Reliable)")
    st.dataframe(df, use_container_width=True)

    if st.checkbox("✨ Clarify Events Using LLM (optional)"):
        st.info("Using LLM only to clarify ambiguous event details...")
        df = clarify_with_llm(df)
        st.dataframe(df, use_container_width=True)

    # Allow Excel download
    towrite = io.BytesIO()
    df.to_excel(towrite, index=False, sheet_name="Odd Semester")
    towrite.seek(0)
    st.download_button(
        label="📥 Download Extracted Calendar as Excel",
        data=towrite,
        file_name="academic_calendar_odd_semester.xlsx",
        mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
