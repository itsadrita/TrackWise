from flask import Flask, request, jsonify
from flask_restful import Api, Resource
from flask_cors import CORS
from exc import extract_excel, extract_calendar_with_gemini, extract_timetable_from_excel, extract_students_from_excel
import pandas as pd
import os
import json
import logging
import requests
from dotenv import load_dotenv
from google import genai
from google.genai import types
import pdfplumber
# OCR imports
import pytesseract
from pdf2image import convert_from_bytes
from PIL import Image

from utils.firebase_client import get_firestore_client

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes
api = Api(app)

load_dotenv()

# 🔐 Hardcoded WhatsApp Verify Token
VERIFY_TOKEN = "my_secure_webhook_token_2025"

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def _get_db():
    """Lazily create Firestore client (requires FIREBASE_SERVICE_ACCOUNT_PATH)."""
    return get_firestore_client()


def _safe_doc_id(value, fallback):
    v = str(value).strip() if value is not None else ""
    return v if v else str(fallback)


def _fs_get_all(collection_name: str):
    docs = _get_db().collection(collection_name).stream()
    items = []
    for d in docs:
        data = d.to_dict() or {}
        # keep the document id around for debugging/traceability
        data.setdefault("_id", d.id)
        items.append(data)
    return items


def _fs_set_many(collection_name: str, items: list, id_key: str | None = None):
    db = _get_db()
    col = db.collection(collection_name)
    batch = db.batch()
    ops = 0

    for idx, item in enumerate(items):
        if not isinstance(item, dict):
            continue
        doc_id = _safe_doc_id(item.get(id_key), idx) if id_key else str(idx)
        ref = col.document(doc_id)
        batch.set(ref, item)
        ops += 1
        if ops >= 450:
            batch.commit()
            batch = db.batch()
            ops = 0

    if ops:
        batch.commit()


def _fs_set_one(collection_name: str, doc_id: str, data: dict):
    _get_db().collection(collection_name).document(str(doc_id)).set(data)

# ==================== WhatsApp Webhook (Simple Version) ====================

# ✅ GET → Verification
@app.route("/webhook", methods=["GET"])
def verify():
    mode = request.args.get("hub.mode")
    token = request.args.get("hub.verify_token")
    challenge = request.args.get("hub.challenge")
    
    logger.info(f"🔍 Webhook Verification Request")
    logger.info(f"   Mode: {mode}")
    logger.info(f"   Token received: {token}")
    logger.info(f"   Token expected: {VERIFY_TOKEN}")

    if mode == "subscribe" and token == VERIFY_TOKEN:
        logger.info("✅ WEBHOOK VERIFIED!")
        return challenge, 200
    else:
        logger.warning("❌ VERIFICATION FAILED")
        return jsonify({"error": "Forbidden"}), 403


# ✅ POST → Receive messages
@app.route("/webhook", methods=["POST"])
def webhook():
    data = request.get_json()
    print(f"\n\n{'='*60}")
    print(f"📩 WEBHOOK RECEIVED AT {os.popen('date').read().strip()}")
    print(f"Data: {json.dumps(data, indent=2)}")
    print(f"{'='*60}\n")
    
    try:
        # Extract message details
        message_obj = data.get("entry", [{}])[0].get("changes", [{}])[0].get("value", {}).get("messages", [{}])[0]
        
        if not message_obj:
            print("✓ Status update (no message)")
            return jsonify({"status": "ok"}), 200
        
        sender_phone = message_obj.get("from")
        message_text = message_obj.get("text", {}).get("body", "")
        
        print(f"\n💬 MESSAGE RECEIVED FROM {sender_phone}")
        print(f"   Text: {message_text}")
        
        if not message_text:
            return jsonify({"status": "ok"}), 200
        
        # Generate response based on message
        response_text = generate_bot_response(message_text)
        print(f"   Bot Response: {response_text}")
        
        # Send response back
        result = send_custom_message(sender_phone, response_text)
        print(f"   Send Status: {'✅ SUCCESS' if result else '❌ FAILED'}\n")
        
        return jsonify({"status": "ok"}), 200
        
    except Exception as e:
        print(f"\n❌ ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({"status": "ok"}), 200


def generate_bot_response(user_message):
    """Generate response based on user message"""
    msg = user_message.lower().strip()
    
    if "hello" in msg or "hi" in msg:
        return "Hello! 👋 Welcome to our service. Type 'help' for commands."
    
    elif "schedule" in msg or "timetable" in msg:
        return "📅 Please provide your student ID to view your schedule."
    
    elif "assignment" in msg:
        return "📝 Please provide your student ID to view your assignments."
    
    elif "help" in msg:
        return (
            "📚 Available commands:\n"
            "• schedule - View your timetable\n"
            "• assignment - Check assignments\n"
            "• help - Show this menu"
        )
    
    else:
        return "I didn't understand that. Type 'help' for commands."


def send_custom_message(phone_number, message_text):
    """Send a custom text message via WhatsApp API"""
    try:
        access_token = os.getenv("ACCESS_TOKEN")
        phone_id = os.getenv("PHONE_NUMBER_ID")
        version = os.getenv("VERSION", "v22.0")
        
        url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "messaging_product": "whatsapp",
            "to": phone_number,
            "type": "text",
            "text": {
                "preview_url": False,
                "body": message_text
            }
        }
        
        response = requests.post(url, json=payload, headers=headers)
        
        if response.status_code == 200:
            logger.info(f"✅ Response sent to {phone_number}")
            return True
        else:
            logger.error(f"❌ Failed to send: {response.status_code} - {response.text}")
            return False
            
    except Exception as e:
        logger.error(f"Error sending message: {str(e)}")
        return False

# ==================== End WhatsApp Webhook ===================

# -------------------- Helper Function: Auto-assign Students to Assignment --------------------
def auto_assign_students_to_assignment(subject, assignment_type, batch, assignment_id):
    """
    Auto-assign students to assignment based on:
    - Subject: students must be enrolled in the subject
    - Type: lecture (all students with subject) or lab (students with matching batch)
    - Batch: L1, L2, L3, or ALL (for labs)
    Returns list of assigned student IDs
    """
    try:
        students = _fs_get_all("students")
        
        assigned_students = []
        
        for student in students:
            student_subjects = student.get("subjects_enrolled", [])
            student_batch = student.get("batch", "")
            
            # Check if student is enrolled in the subject
            if subject not in student_subjects:
                continue
            
            # For lecture: assign all students with subject
            if assignment_type.lower() == "lecture":
                assigned_students.append(student.get("student_id"))
            
            # For lab: check batch matching
            elif assignment_type.lower() == "lab":
                if batch.upper() == "ALL":
                    # Assign to all students with subject
                    assigned_students.append(student.get("student_id"))
                elif student_batch.upper() == batch.upper():
                    # Assign only to students with matching batch
                    assigned_students.append(student.get("student_id"))
        
        return assigned_students
    
    except Exception as e:
        print(f"Error auto-assigning students: {str(e)}")
        return []

# -------------------- Helper Function: Create Student Groups --------------------
def create_student_groups():
    """Create and save student groups based on committee and subjects"""
    try:
        students = _fs_get_all("students")
        
        # Create groups: key is (committee, tuple of sorted subjects)
        groups = {}
        
        for student in students:
            committee = student.get("committee", "Unknown")
            subjects = tuple(sorted(student.get("subjects_enrolled", [])))
            
            # Create group key
            group_key = f"{committee}|{','.join(subjects)}"
            
            if group_key not in groups:
                groups[group_key] = {
                    "committee": committee,
                    "subjects": list(subjects),
                    "students": []
                }
            
            groups[group_key]["students"].append({
                "student_id": student.get("student_id"),
                "name": student.get("name"),
                "batch": student.get("batch"),
                "year": student.get("year"),
                "course": student.get("course")
            })
        
        groups_list = list(groups.values())

        # Persist groups to Firestore
        _fs_set_many("groups", groups_list, id_key=None)
        
        return groups_list
    
    except Exception as e:
        print(f"Error creating student groups: {str(e)}")
        return None

# -------------------- Calendar Upload API --------------------
class CalendarUpload(Resource):

    def post(self):
        if "file" not in request.files:
            return {"error": "No file uploaded"}, 400

        file = request.files["file"]
        filename = file.filename.lower()

        # Store in Firestore collection: "calendar"

        # -------- EXCEL FLOW (UNCHANGED) --------
        if filename.endswith((".xls", ".xlsx")):
            structured_calendar = extract_excel(file)
            _fs_set_many("calendar", structured_calendar, id_key="sr_no")
            
            create_student_groups()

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
            _fs_set_many("calendar", structured_calendar, id_key="sr_no")
            
            create_student_groups()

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
        try:
            calendar_data = _fs_get_all("calendar")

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

        try:
            # 🔥 USE YOUR FUNCTION HERE
            timetable_data = extract_timetable_from_excel(file)
            _fs_set_many("timetable", timetable_data, id_key=None)
            
            create_student_groups()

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
        try:
            timetable_data = _fs_get_all("timetable")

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
            # Extract student data from Excel using the extraction function
            students = extract_students_from_excel(file)
            _fs_set_many("students", students, id_key="student_id")
            
            create_student_groups()

            return {
                "status": "success",
                "stored_students": len(students),
                "students": students
            }, 201
        
        except Exception as e:
            return {"error": f"Failed to extract students: {str(e)}"}, 400

    def get(self):
        try:
            students = _fs_get_all("students")

            return {
                "status": "success",
                "records": len(students),
                "students": students
            }, 200

        except Exception as e:
            return {"error": str(e), "students": []}, 500


# -------------------- Student Personalized Timetable API --------------------
class StudentPersonalTimetable(Resource):
    def get(self, student_id):
        """Get personalized timetable for a student based on their subjects and batch"""
        try:
            # Read student data
            students = _fs_get_all("students")

            # Find the student
            student = next((s for s in students if s["student_id"] == student_id), None)
            if not student:
                return {"error": f"Student {student_id} not found"}, 404

            # Read timetable data
            full_timetable = _fs_get_all("timetable")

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

            return {
                "status": "success",
                "student": {
                    "student_id": student["student_id"],
                    "name": student.get("name", "Unknown"),
                    "year": student.get("year", "3rd Year"),
                    "course": student.get("course", "B.Tech CSE"),
                    "batch": student_batch,
                    "subjects_enrolled": student_subjects
                },
                "timetable": student_timetable,
                "records": len(student_timetable)
            }, 200

        except Exception as e:
            return {"error": str(e)}, 500
# -------------------- Student Grouping API --------------------
class StudentGrouping(Resource):
    def get(self):
        """Retrieve pre-calculated student groups by committee and subjects"""
        try:
            groups = _fs_get_all("groups")
            
            # Calculate total students
            total_students = sum(len(group["students"]) for group in groups)
            
            return {
                "status": "success",
                "total_groups": len(groups),
                "total_students": total_students,
                "groups": groups
            }, 200

        except Exception as e:
            return {"error": str(e), "groups": {}}, 500


# -------------------- Assignment Management API --------------------
class AssignmentCreate(Resource):
    def post(self):
        """Create a new assignment/submission task"""
        try:
            data = request.get_json()
            
            # Validate required fields
            required_fields = ["subject", "type", "deadline", "description", "teacher_name"]
            if not all(field in data for field in required_fields):
                return {"error": "Missing required fields"}, 400
            
            subject = data.get("subject")
            assignment_type = data.get("type")  # "lecture" or "lab"
            batch = data.get("batch", "ALL")  # L1, L2, L3, or ALL
            deadline = data.get("deadline")
            description = data.get("description")
            teacher_name = data.get("teacher_name")
            
            # Validate type
            if assignment_type.lower() not in ["lecture", "lab"]:
                return {"error": "Type must be 'lecture' or 'lab'"}, 400
            
            # Generate assignment ID
            assignment_id = f"assign_{int(os.times()[4])}"
            
            # Auto-assign students
            assigned_students = auto_assign_students_to_assignment(
                subject, assignment_type, batch, assignment_id
            )
            
            # Create assignment object
            assignment = {
                "assignment_id": assignment_id,
                "subject": subject,
                "type": assignment_type,
                "batch": batch,
                "deadline": deadline,
                "description": description,
                "teacher_name": teacher_name,
                "assigned_students": assigned_students,
                "created_at": str(os.times()[4])
            }
            
            # Save assignment
            _fs_set_one("assignments", assignment_id, assignment)
            
            return {
                "status": "success",
                "assignment_id": assignment_id,
                "assigned_to": len(assigned_students),
                "assignment": assignment
            }, 201
        
        except Exception as e:
            return {"error": str(e)}, 500
    
    def get(self):
        """Get all assignments (teacher view)"""
        try:
            assignments = _fs_get_all("assignments")
            
            return {
                "status": "success",
                "total": len(assignments),
                "assignments": assignments
            }, 200
        
        except Exception as e:
            return {"error": str(e)}, 500


class StudentNudges(Resource):
    def get(self, student_id):
        """Get all nudges for a student (pending + upcoming assignments)"""
        try:
            # Check if student exists
            students = _fs_get_all("students")
            
            student = next((s for s in students if s["student_id"] == student_id), None)
            if not student:
                return {"error": f"Student {student_id} not found"}, 404
            
            # Load assignments
            assignments = _fs_get_all("assignments")
            
            # Filter assignments for this student
            student_nudges = []
            for assignment in assignments:
                if student_id in assignment.get("assigned_students", []):
                    # Add assignment status: pending or upcoming
                    from datetime import datetime
                    try:
                        # Handle datetime-local format (YYYY-MM-DDTHH:mm)
                        deadline_str = assignment["deadline"].replace('T', ' ')
                        deadline = datetime.fromisoformat(deadline_str)
                    except (ValueError, AttributeError):
                        # Fallback for other formats
                        deadline = datetime.now()
                    
                    now = datetime.now()
                    
                    if now > deadline:
                        status = "overdue"
                    elif (deadline - now).days == 0:
                        status = "due_today"
                    else:
                        status = "upcoming"
                    
                    student_nudges.append({
                        "assignment_id": assignment["assignment_id"],
                        "subject": assignment["subject"],
                        "type": assignment["type"],
                        "batch": assignment["batch"],
                        "deadline": assignment["deadline"],
                        "description": assignment["description"],
                        "teacher_name": assignment["teacher_name"],
                        "status": status
                    })
            
            # Sort by deadline (upcoming first, then overdue)
            student_nudges.sort(
                key=lambda x: (x["status"] == "overdue", x["deadline"]),
                reverse=False
            )
            
            return {
                "status": "success",
                "student_id": student_id,
                "student_name": student.get("name"),
                "total_nudges": len(student_nudges),
                "nudges": student_nudges
            }, 200
        
        except Exception as e:
            return {"error": str(e)}, 500


api.add_resource(CalendarUpload, "/calendar/upload")
api.add_resource(StudentUpload, "/students/upload")
api.add_resource(StudentPersonalTimetable, "/students/<string:student_id>/timetable")
api.add_resource(TimetableUpload, "/timetable/upload")
api.add_resource(StudentGrouping, "/students/groups")
api.add_resource(AssignmentCreate, "/assignments")
api.add_resource(StudentNudges, "/students/<string:student_id>/nudges")

# -------------------- App Runner --------------------
if __name__ == "__main__":
    logger.info("🚀 Starting Flask app with WhatsApp Webhook support...")
    app.run(debug=True, port=8000)