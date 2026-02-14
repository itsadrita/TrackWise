import pandas as pd
import re
from google import genai
from google.genai import types
import os, json
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
MODEL_ID = "gemini-3-flash-preview"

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

    for row in rows:
        if len(row) < 4:
            row += [""] * (4 - len(row))

        sr_no, month, date_day, details = row

        # Month handling
        if re.match(r"\d{4}-\d{2}-\d{2}", str(month)):
            month_str = pd.to_datetime(month).strftime("%b-%Y")
            current_month = month_str
        elif month != "" and is_month(month):
            current_month = month
            month_str = month
        else:
            month_str = current_month

        structured.append({
            "sr_no": str(sr_no),
            "month": month_str,
            "date_day": date_day if date_day else None,
            "details": details if details else None
        })

    return structured
def extract_students_from_excel(file):
    """Extract student data from Excel file with columns: Sr.No., Name of Student, Subject 1-4, LAB 1-2, Batch, Course, Committee"""
    df = pd.read_excel(file, dtype=str).fillna("")
    df = df.map(lambda x: str(x).strip())
    
    students = []
    
    for idx, row in df.iterrows():
        # Extract student information - allowing flexible column names
        student_id = None
        student_name = None
        batch = None
        
        # Try different possible column names
        for col in df.columns:
            col_lower = str(col).lower()
            if 'sr' in col_lower and 'no' in col_lower:
                student_id = str(row[col]).strip() if row[col] else f"{idx+1:03d}"
            elif 'name' in col_lower and ('student' in col_lower or 'name' == col_lower):
                student_name = str(row[col]).strip()
            elif 'batch' in col_lower:
                batch = str(row[col]).strip()
        
        # Collect subjects (Subject 1, 2, 3, 4)
        subjects = []
        for i in range(1, 5):
            for col in df.columns:
                col_lower = str(col).lower()
                if f'subject {i}' in col_lower or f'subject{i}' in col_lower.replace(' ', ''):
                    subject = str(row[col]).strip()
                    if subject and subject != "":
                        subjects.append(subject)
                    break
        
        # Collect labs (LAB 1, 2)
        labs = []
        for i in range(1, 3):
            for col in df.columns:
                col_lower = str(col).lower()
                if f'lab {i}' in col_lower or f'lab{i}' in col_lower.replace(' ', ''):
                    lab = str(row[col]).strip()
                    if lab and lab != "":
                        labs.append(lab)
                    break
        
        # Combine all subjects and labs
        all_subjects = subjects + labs
        
        # Extract course and committee
        course = ""
        committee = ""
        
        for col in df.columns:
            col_lower = str(col).lower()
            if 'course' in col_lower:
                course = str(row[col]).strip()
            elif 'committee' in col_lower:
                committee = str(row[col]).strip()
        
        # Only add if we have at least a name or ID
        if student_name or student_id:
            students.append({
                "student_id": student_id or f"{idx+1:03d}",
                "name": student_name or f"Student {idx+1}",
                "batch": batch or "General",
                "year": "LY",  # Default, can be extracted if column exists
                "subjects_enrolled": all_subjects,
                "course": course or "B.Tech CSE",
                "committee": committee or "General",
                "internship_hours": "0"
            })
    
    return students
def extract_calendar_with_gemini(text):
    prompt = f"""
Extract academic calendar events.

Return JSON objects EXACTLY in this format:
{{
  "sr_no": "string",
  "month": "string",
  "date_day": "string",
  "details": "string"
}}

Rules:
- Keep sr_no as string
- date_day must contain date + day together
- Infer month if missing
- Merge multiline details
- Return ONLY a JSON array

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
                        "sr_no": {"type": "STRING"},
                        "month": {"type": "STRING"},
                        "date_day": {"type": "STRING"},
                        "details": {"type": "STRING"}
                    },
                    "required": ["sr_no", "month", "date_day", "details"]
                }
            }
        )
    )

    return json.loads(response.text)


def extract_timetable_from_excel(file) -> list:
    """
    Reads an Excel timetable file and returns structured JSON-like list.
    Extracts:
    - day
    - start_time
    - end_time
    - subject
    - batch (if L1/L2/L3 present)
    """

    df = pd.read_excel(file, dtype=str).fillna("")
    df = df.applymap(lambda x: str(x).strip())

    extracted_data = []
    current_day = None

    day_column = df.columns[0]
    time_columns = list(df.columns[1:])

    IGNORE_WORDS = ["LUNCH", "BREAK", "ILOC", "PROCTOR"]

    def clean_time(t):
        """Convert time to 24-hour format. Handles both 4-digit (HHMM) and H:MM formats."""
        t = str(t).strip()
        
        # If it has colon, it's already formatted (e.g., "2:30" or "14:30")
        if ':' in t:
            parts = t.split(':')
            hours = int(parts[0])
            minutes = parts[1] if len(parts) > 1 else "00"
        else:
            # No colon, treat as HHMM format
            if len(t) == 4:
                t = "0" + t  # Add leading 0 if needed
            elif len(t) == 3:
                t = "0" + t
            hours = int(t[:2])
            minutes = t[2:4]
        
        return f"{hours:02d}:{minutes}"
    
    def convert_to_24h(time_str, context_hour=None):
        """Convert 12-hour time to 24-hour format based on context.
        If time < 12 and context_hour >= 12, add 12 to convert to PM."""
        time_str = str(time_str).strip()
        
        if ':' in time_str:
            parts = time_str.split(':')
            hours = int(parts[0])
            minutes = parts[1] if len(parts) > 1 else "00"
        else:
            if len(time_str) == 4:
                time_str = "0" + time_str
            hours = int(time_str[:2])
            minutes = time_str[2:4]
        
        # If context hour is >= 12 and current hour < 12, it's PM
        if context_hour and context_hour >= 12 and hours < 12:
            hours += 12
        
        return f"{hours:02d}:{minutes}"

    for _, row in df.iterrows():

        day_cell = str(row[day_column]).strip()
        if day_cell:
            current_day = day_cell

        if not current_day:
            continue
        
        # FIRST PASS: Find the first column index with time >= 12 (PM starts)
        pm_start_index = None
        for idx, col in enumerate(time_columns):
            col_str = str(col)
            if "-" not in col_str:
                continue
            start_time_raw, _ = col_str.split("-")
            start_hour = int(start_time_raw.split(':')[0] if ':' in start_time_raw else start_time_raw[:2])
            if start_hour >= 12:
                pm_start_index = idx
                break

        # SECOND PASS: Extract data
        for i, col in enumerate(time_columns):

            col_str = str(col)

            if "-" not in col_str:
                continue

            cell_value = str(row[col]).strip()

            if not cell_value:
                continue

            if any(word in cell_value.upper() for word in IGNORE_WORDS):
                continue

            # Extract time from column header (e.g., "12:30-2:30" or "9-10")
            start_time, end_time = col_str.split("-")
            start_time = clean_time(start_time)
            end_time = clean_time(end_time)
            
            # Convert to 24-hour format
            start_hour = int(start_time.split(':')[0])
            end_hour = int(end_time.split(':')[0])
            
            # If this column is at or after PM starts, and times are < 12, convert to PM
            if pm_start_index is not None and i >= pm_start_index:
                if start_hour < 12:
                    start_hour += 12
                    start_time = f"{start_hour:02d}:{start_time.split(':')[1]}"
                if end_hour < 12:
                    end_hour += 12
                    end_time = f"{end_hour:02d}:{end_time.split(':')[1]}"

            # Extract subject & batch
            parts = cell_value.split("/")
            subject = parts[0].strip()

            batch = None
            if len(parts) >= 3:
                potential_batch = parts[2].strip().upper()
                # Only accept L1, L2, L3 batches
                if potential_batch in ["L1", "L2", "L3"]:
                    batch = potential_batch

            # 2 hour lab handling
            if i + 1 < len(time_columns):
                next_col = str(time_columns[i + 1])
                next_value = str(row[time_columns[i + 1]]).strip()

                if "-" in next_col:
                    _, next_end = next_col.split("-")
                    next_end = clean_time(next_end)
                    
                    # Apply 24-hour conversion if in PM section
                    next_end_hour = int(next_end.split(':')[0])
                    if pm_start_index is not None and (i + 1) >= pm_start_index and next_end_hour < 12:
                        next_end_hour += 12
                        next_end = f"{next_end_hour:02d}:{next_end.split(':')[1]}"

                    if not next_value:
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

    # Remove duplicates
    unique_data = []
    seen = set()

    for item in extracted_data:
        key = tuple(item.items())
        if key not in seen:
            seen.add(key)
            unique_data.append(item)

    return unique_data
