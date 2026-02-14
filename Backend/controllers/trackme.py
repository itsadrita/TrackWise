from flask import Flask, request
from flask_restful import Api, Resource
from flask_cors import CORS
from exc import extract_excel, extract_calendar_with_gemini, extract_timetable_from_excel, extract_students_from_excel
import pandas as pd
import os
import json
from dotenv import load_dotenv
from google import genai
from google.genai import types
import pdfplumber
# OCR imports
import pytesseract
from pdf2image import convert_from_bytes
from PIL import Image

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes
api = Api(app)

STUDENT_FILE = "data/students.json"
INTERNSHIP_FILE = "data/internships.json"

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
# -------------------- Calendar Upload API --------------------
class CalendarUpload(Resource):

    def post(self):
        if "file" not in request.files:
            return {"error": "No file uploaded"}, 400

        file = request.files["file"]
        filename = file.filename.lower()

        os.makedirs("data", exist_ok=True)
        calendar_file = "data/calendar.json"

        # -------- EXCEL FLOW (UNCHANGED) --------
        if filename.endswith((".xls", ".xlsx")):
            structured_calendar = extract_excel(file)

            with open(calendar_file, "w") as f:
                json.dump(structured_calendar, f, indent=4)

            return {
                "status": "success",
                "file_type": "excel",
                "records_extracted": len(structured_calendar),
                "calendar": structured_calendar
            }, 200

        # -------- PDF FLOW (GEMINI) --------
        elif filename.endswith(".pdf"):
            text = ""
            with pdfplumber.open(file) as pdf:
                for page in pdf.pages:
                    if page.extract_text():
                        text += page.extract_text() + "\n"

            structured_calendar = extract_calendar_with_gemini(text)

            with open(calendar_file, "w") as f:
                json.dump(structured_calendar, f, indent=4)

            return {
                "status": "success",
                "file_type": "pdf",
                "records_extracted": len(structured_calendar),
                "calendar": structured_calendar
            }, 200

        # -------- UNSUPPORTED --------
        else:
            return {
                "error": "Unsupported file format. Upload Excel or PDF."
            }, 400


    def get(self):
        """Retrieve calendar data from stored JSON file"""
        calendar_file = "data/calendar.json"

        if not os.path.exists(calendar_file):
            return {"error": "No calendar data found", "calendar": []}, 200

        try:
            with open(calendar_file, "r") as f:
                calendar_data = json.load(f)

            return {
                "status": "success",
                "records": len(calendar_data),
                "calendar": calendar_data
            }, 200

        except Exception as e:
            return {"error": str(e), "calendar": []}, 500

# ------------------- Timetable Upload API ---------------------------
class TimetableUpload(Resource):

    def post(self):

        if "file" not in request.files:
            return {"error": "No file uploaded"}, 400

        file = request.files["file"]

        if file.filename == "":
            return {"error": "Empty filename"}, 400

        if not file.filename.lower().endswith((".xls", ".xlsx")):
            return {"error": "Only Excel files supported"}, 400

        os.makedirs("data", exist_ok=True)
        timetable_file = "data/timetable.json"

        try:
            # 🔥 USE YOUR FUNCTION HERE
            timetable_data = extract_timetable_from_excel(file)

            with open(timetable_file, "w") as f:
                json.dump(timetable_data, f, indent=4)

            return {
                "status": "success",
                "records_extracted": len(timetable_data),
                "timetable": timetable_data
            }, 200

        except Exception as e:
            return {
                "error": f"Failed to process Excel file: {str(e)}"
            }, 500


    def get(self):

        timetable_file = "data/timetable.json"

        if not os.path.exists(timetable_file):
            return {
                "status": "success",
                "records": 0,
                "timetable": []
            }, 200

        try:
            with open(timetable_file, "r") as f:
                timetable_data = json.load(f)

            return {
                "status": "success",
                "records": len(timetable_data),
                "timetable": timetable_data
            }, 200

        except Exception as e:
            return {
                "error": str(e),
                "timetable": []
            }, 500


# -------------------- Student Upload API --------------------
class StudentUpload(Resource):
    def post(self):
        if "file" not in request.files:
            return {"error": "Excel file is required"}, 400

        file = request.files["file"]

        if not file.filename.lower().endswith((".xls", ".xlsx")):
            return {"error": "Only Excel files (.xls, .xlsx) are supported"}, 400

        try:
            os.makedirs("data", exist_ok=True)
            
            # Extract student data from Excel using the extraction function
            students = extract_students_from_excel(file)

            with open(STUDENT_FILE, "w") as f:
                json.dump(students, f, indent=4)

            return {
                "status": "success",
                "stored_students": len(students),
                "students": students
            }, 201
        
        except Exception as e:
            return {"error": f"Failed to extract students: {str(e)}"}, 400

    def get(self):
        """Retrieve all students from students.json"""
        if not os.path.exists(STUDENT_FILE):
            return {"error": "No students data found", "students": []}, 200

        try:
            with open(STUDENT_FILE, "r") as f:
                students = json.load(f)

            return {
                "status": "success",
                "records": len(students),
                "students": students
            }, 200

        except Exception as e:
            return {"error": str(e), "students": []}, 500


# -------------------- Internship Timings API (student-added, stored in JSON) --------------------
def _load_internships():
    if not os.path.exists(INTERNSHIP_FILE):
        return []
    try:
        with open(INTERNSHIP_FILE, "r") as f:
            return json.load(f)
    except Exception:
        return []


def _save_internships(data):
    os.makedirs("data", exist_ok=True)
    with open(INTERNSHIP_FILE, "w") as f:
        json.dump(data, f, indent=2)


class InternshipList(Resource):
    def get(self):
        """List all internship entries, optionally filtered by student_id."""
        internships = _load_internships()
        student_id = request.args.get("student_id")
        if student_id is not None:
            internships = [i for i in internships if i.get("student_id") == student_id]
        return {"status": "success", "internships": internships, "records": len(internships)}, 200

    def post(self):
        """Add internship timings. Body: student_id, day (single) or days (list), start_time, end_time, organization_name, mode."""
        data = request.get_json(force=True, silent=True) or {}
        student_id = data.get("student_id")
        start_time = data.get("start_time")
        end_time = data.get("end_time")
        organization_name = data.get("organization_name", "").strip()
        mode = (data.get("mode") or "").strip().lower()
        if mode and mode not in ("online", "offline", "hybrid"):
            mode = "offline"
        if not student_id or not start_time or not end_time:
            return {"error": "student_id, start_time, end_time are required"}, 400
        days = data.get("days")
        if isinstance(days, list) and len(days) > 0:
            days = [str(d).strip() for d in days if d]
        else:
            single = data.get("day")
            days = [str(single).strip()] if single else []
        if not days:
            return {"error": "At least one day is required (use 'day' or 'days')"}, 400
        internships = _load_internships()
        max_id = max([int(i.get("id", 0)) for i in internships] + [0])
        added = []
        for day in days:
            max_id += 1
            entry = {
                "id": str(max_id),
                "student_id": str(student_id),
                "day": day,
                "start_time": str(start_time).strip(),
                "end_time": str(end_time).strip(),
                "organization_name": organization_name,
                "mode": mode or "offline",
                "type": "internship",
            }
            internships.append(entry)
            added.append(entry)
        _save_internships(internships)
        return {"status": "success", "internships": added, "records": len(added), "message": f"Added {len(added)} internship timing(s)"}, 201


# -------------------- Student Personalized Timetable API --------------------
class StudentPersonalTimetable(Resource):
    def get(self, student_id):
        """Get personalized timetable for a student based on their subjects and batch"""
        try:
            # Read student data
            if not os.path.exists(STUDENT_FILE):
                return {"error": "No students data found"}, 404

            with open(STUDENT_FILE, "r") as f:
                students = json.load(f)

            # Find the student
            student = next((s for s in students if s["student_id"] == student_id), None)
            if not student:
                return {"error": f"Student {student_id} not found"}, 404

            # Read timetable data
            timetable_file = "data/timetable.json"
            if not os.path.exists(timetable_file):
                return {"error": "No timetable data found"}, 404

            with open(timetable_file, "r") as f:
                full_timetable = json.load(f)

            # Filter timetable to only include student's subjects with batch-aware filtering
            student_subjects = student.get("subjects_enrolled", [])
            student_batch = student.get("batch")  # Lab batch for this student (L1, L2, L3, etc.)
            student_timetable = []
            
            for item in full_timetable:
                subject = item.get("subject")
                batch = item.get("batch")  # Batch label from timetable (L1, L2, L3, etc.)
                
                # Include if subject matches
                if subject in student_subjects:
                    # If timetable entry has a batch label (lab session), match student's batch
                    if batch:
                        # Only include if student's batch matches or student has no batch set
                        if student_batch and student_batch == batch:
                            student_timetable.append(item)
                        # If student has no batch, exclude this (they shouldn't see batch-specific labs)
                    else:
                        # No batch label in timetable entry (regular lecture/session)
                        student_timetable.append(item)

            # Include student-added internship timings from internships.json
            all_internships = _load_internships()
            student_internships = [i for i in all_internships if i.get("student_id") == student_id]

            return {
                "status": "success",
                "student": {
                    "student_id": student["student_id"],
                    "name": student.get("name", "Unknown"),
                    "year": student.get("year", "3rd Year"),
                    "course": student.get("course", "B.Tech CSE"),
                    "batch": student_batch,
                    "subjects_enrolled": student_subjects,
                    "committee": student.get("committee", ""),
                    "internship_hours": student.get("internship_hours", "0")
                },
                "timetable": student_timetable,
                "internships": student_internships,
                "records": len(student_timetable)
            }, 200

        except Exception as e:
            return {"error": str(e)}, 500
# Root route — avoid 404 when visiting base URL
@app.route("/")
def index():
    return {
        "message": "TrackWise API",
        "endpoints": {
            "calendar": "/calendar/upload (GET, POST)",
            "timetable": "/timetable/upload (GET, POST)",
            "students": "/students/upload (GET, POST)",
            "student_timetable": "/students/<student_id>/timetable (GET)",
            "internships": "/internships (GET, POST)",
        },
    }, 200

api.add_resource(CalendarUpload, "/calendar/upload")
api.add_resource(StudentUpload, "/students/upload")
api.add_resource(StudentPersonalTimetable, "/students/<string:student_id>/timetable")
api.add_resource(TimetableUpload, "/timetable/upload")
api.add_resource(InternshipList, "/internships")


# -------------------- App Runner --------------------
if __name__ == "__main__":
    app.run(debug=True)
