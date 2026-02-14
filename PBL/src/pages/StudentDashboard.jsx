import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import Calendar from '../components/Calendar';
import AddActivityForm from '../components/AddActivityForm';
import AddInternshipTimingForm from '../components/AddInternshipTimingForm';
import StudentList from '../components/StudentList';
import StudentProfile from '../components/StudentProfile';
import CalendarUploadDropzone from '../components/CalendarUploadDropzone';
import SAMPLE_STUDENTS from '../data/sampleStudents';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function buildInternshipEventsFromSlots(slots, studentId) {
  if (!slots || slots.length === 0) return [];
  const today = new Date();
  const endDate = new Date(today);
  endDate.setMonth(endDate.getMonth() + 6);
  const out = [];
  slots.forEach((slot) => {
    const dayStr = String(slot.day || '').trim().toLowerCase();
    const dayIndex = WEEKDAYS.indexOf(dayStr);
    if (dayIndex === -1) return;
    let sh = 9, sm = 0, eh = 10, em = 0;
    if (slot.start_time) {
      const [h, m] = String(slot.start_time).split(':').map(Number);
      sh = h; sm = m ?? 0;
    }
    if (slot.end_time) {
      const [h, m] = String(slot.end_time).split(':').map(Number);
      eh = h; em = m ?? 0;
    }
    const org = slot.organization_name || 'Internship';
    const mode = slot.mode ? ` (${slot.mode})` : '';
    const title = `Internship: ${org}${mode}`;
    let d = new Date(today);
    while (d < endDate) {
      if (d.getDay() === dayIndex) {
        const start = new Date(d);
        start.setHours(sh, sm, 0, 0);
        const end = new Date(d);
        end.setHours(eh, em, 0, 0);
        out.push({ title, start, end, type: 'internship', studentId });
      }
      d.setDate(d.getDate() + 1);
    }
  });
  return out;
}

// Helpers for date parsing to avoid timezone issues with `new Date('YYYY-MM-DD')`
const parseDateYMD = (ymd) => {
  if (!ymd) return null;
  // ymd could be YYYY-MM-DD
  const parts = ymd.split('-');
  if (parts.length >= 3) {
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    return new Date(y, m, d);
  }
  const d = new Date(ymd);
  return isNaN(d.getTime()) ? null : d;
};

const addOneDay = (date) => {
  const d = new Date(date);
  d.setDate(d.getDate() + 1);
  return d;
};

// Create calendar events from student data
const buildEvents = (students) => {
  const events = [];
  students.forEach((s) => {
    // committee ranges -> events
    Object.entries(s.committees || {}).forEach(([committee, info]) => {
      const start = parseDateYMD(info.start) || new Date();
      const rawEnd = parseDateYMD(info.end) || start;
      // make end inclusive by adding one day (react-big-calendar treats end as exclusive)
      const end = addOneDay(rawEnd);
      events.push({
        title: `${s.name} - ${committee.toUpperCase()}`,
        start,
        end,
        committee,
        studentId: s.id,
      });
    });

    // busy days
    (s.busyDays || []).forEach((b) => {
      const d = parseDateYMD(b.date) || new Date();
      events.push({ title: `${s.name}: ${b.reason}`, start: d, end: addOneDay(d), type: 'busy', committee: 'busy', studentId: s.id });
    });

    // internships
    (s.internships || []).forEach((i) => {
      const start = parseDateYMD(i.start) || new Date();
      const end = addOneDay(parseDateYMD(i.end) || start);
      events.push({ title: `${s.name} - Internship`, start, end, type: 'internship', studentId: s.id });
    });
  });

  return events;
};

const StudentDashboard = () => {
  const location = useLocation();

  const [students, setStudents] = useState(SAMPLE_STUDENTS);
  const [selectedStudent, setSelectedStudent] = useState(null); // selected from list
  const [loggedInStudent, setLoggedInStudent] = useState(null); // the student who logged in (if any)
  const [showOnlySelected, setShowOnlySelected] = useState(true);

  // events are derived from students but kept in state to allow dynamic adds
  const [events, setEvents] = useState(() => buildEvents(SAMPLE_STUDENTS));
  const [backendInternshipEvents, setBackendInternshipEvents] = useState([]);

  const fetchBackendInternships = useCallback(async (sid) => {
    if (sid == null) return;
    try {
      const res = await fetch(`http://localhost:5000/internships?student_id=${encodeURIComponent(String(sid))}`);
      if (res.ok) {
        const data = await res.json();
        const slots = data.internships || [];
        const evs = buildInternshipEventsFromSlots(slots, sid);
        setBackendInternshipEvents(evs);
      }
    } catch {
      setBackendInternshipEvents([]);
    }
  }, []);

  // On mount, if login passed a studentId, set loggedInStudent
  useEffect(() => {
    const passedId = location?.state?.studentId;
    if (passedId) {
      const s = SAMPLE_STUDENTS.find((x) => x.id === Number(passedId));
      if (s) setLoggedInStudent(s);
    }
  }, [location]);

  // Fetch internship timings from backend when logged-in student exists
  useEffect(() => {
    const sid = loggedInStudent?.id ?? selectedStudent?.id;
    if (sid != null) fetchBackendInternships(sid);
    else setBackendInternshipEvents([]);
  }, [loggedInStudent?.id, selectedStudent?.id, fetchBackendInternships]);

  // Rebuild events when students array changes
  useEffect(() => {
    setEvents(buildEvents(students));
  }, [students]);

  const eventsToShow = useMemo(() => {
    const base = [...events, ...backendInternshipEvents];
    if (!loggedInStudent && !selectedStudent) return base;
    const target = selectedStudent || loggedInStudent;
    if (showOnlySelected && target) return base.filter((e) => e.studentId === target.id);
    return base;
  }, [events, backendInternshipEvents, selectedStudent, loggedInStudent, showOnlySelected]);

  const handleAddActivity = (activity) => {
    // activity: { type, hours, date, endDate, description, committee, studentId }
    const sid = activity.studentId || (loggedInStudent && loggedInStudent.id);
    if (!sid) {
      alert('No student selected for this activity.');
      return;
    }

    setStudents((prev) => {
      const next = prev.map((stu) => {
        if (stu.id !== Number(sid)) return stu;
        const copy = { ...stu };
        // depending on activity type, push to busyDays / internships / committees
        if (activity.type === 'internship') {
          copy.internships = copy.internships ? [...copy.internships, { role: activity.committee || 'Internship', start: activity.date, end: activity.endDate || activity.date }] : [{ role: activity.committee || 'Internship', start: activity.date, end: activity.endDate || activity.date }];
        } else if ((activity.type === 'committee' || activity.type === 'extracurricular') && activity.endDate) {
          // if an end date is provided for a committee/extracurricular, store as a committee range so it becomes a multi-day event
          const key = (activity.committee || 'extracurricular').toLowerCase().replace(/\s+/g, '_');
          copy.committees = { ...(copy.committees || {}) };
          copy.committees[key] = { hours: Number(activity.hours) || 0, start: activity.date, end: activity.endDate };
        } else {
          // treat as a single-day extracurricular / busy day
          const reason = activity.committee || activity.description || activity.type;
          copy.busyDays = copy.busyDays ? [...copy.busyDays, { date: activity.date, reason }] : [{ date: activity.date, reason }];
        }
        return copy;
      });
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="site-header bg-red-600 text-white shadow">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="text-2xl font-bold">CampusAI</div>
            <div className="text-sm opacity-90">Student Planner & Events</div>
          </div>
          <div className="text-sm">
            {loggedInStudent ? (
              <div className="flex items-center space-x-3">
                <div className="font-medium">{loggedInStudent.name}</div>
                <div className="text-xs opacity-90">{loggedInStudent.email}</div>
              </div>
            ) : (
              <div className="text-sm opacity-90">Not signed in</div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Calendar Upload Section */}
        <div className="mb-8 bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Upload Academic Calendar</h2>
          <p className="text-gray-600 mb-4 text-sm">
            Upload an Excel file containing your academic calendar. The events will automatically appear on the calendar below.
          </p>
          <CalendarUploadDropzone onUploadSuccess={() => {
            // Trigger calendar refresh if needed
            window.location.reload();
          }} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Section */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold">Calendar</h2>
              <div className="flex items-center space-x-3 text-sm text-gray-700">
                {(selectedStudent || loggedInStudent) && (
                  <>
                    <div>Showing: <span className="font-medium">{selectedStudent?.name || loggedInStudent?.name}</span></div>
                    <label className="flex items-center text-sm">
                      <input type="checkbox" className="mr-2" checked={!showOnlySelected} onChange={() => setShowOnlySelected((s) => !s)} />
                      Show all events
                    </label>
                  </>
                )}
              </div>
            </div>

            <Calendar userRole="student" events={eventsToShow} onEventClick={(e) => alert(`${e.title} (${e.start.toDateString()})`)} loadCalendarData={true} />

            <div className="mt-4 border-t pt-4">
              <h4 className="text-sm font-semibold mb-2">Legend</h4>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center space-x-2"><span className="w-3 h-3 bg-red-500 rounded"/> <span className="text-sm">Committee / Busy</span></div>
                <div className="flex items-center space-x-2"><span className="w-3 h-3 bg-red-300 rounded"/> <span className="text-sm">Internship</span></div>
                <div className="flex items-center space-x-2"><span className="w-3 h-3 bg-red-400 rounded"/> <span className="text-sm">Assignments / Labs</span></div>
                <div className="flex items-center space-x-2"><span className="w-3 h-3 bg-blue-500 rounded"/> <span className="text-sm">Academic Calendar</span></div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Student list (hidden when a logged-in student exists) */}
            {!loggedInStudent && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-2xl font-bold mb-4">Students</h2>
                <StudentList students={students} onSelectStudent={(s) => setSelectedStudent(s)} />
              </div>
            )}

            {/* Profile or nudges */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              {(selectedStudent || loggedInStudent) ? (
                <>
                  <div className="mb-4 flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-red-600">Profile</h2>
                    <button onClick={() => { setSelectedStudent(null); setLoggedInStudent(null); }} className="text-sm text-red-600">Clear</button>
                  </div>
                  <StudentProfile student={selectedStudent || loggedInStudent} onClose={() => { setSelectedStudent(null); setLoggedInStudent(null); }} />
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-bold mb-4 text-red-600">Announcements</h2>
                  <p className="text-sm text-gray-600">No announcements right now. Use the Add Activity form below to add events to the calendar.</p>
                </>
              )}
            </div>

            {/* Add Activity Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-4 text-red-600">Add Activity</h2>
              <AddActivityForm studentId={selectedStudent?.id || loggedInStudent?.id} onAdd={handleAddActivity} />
            </div>

            {/* Add Student Internship Timings - stored in JSON, shown on teacher dashboard */}
            <div className="mt-6">
              <AddInternshipTimingForm
                studentId={selectedStudent?.id ?? loggedInStudent?.id}
                onSuccess={() => {
                  const sid = loggedInStudent?.id ?? selectedStudent?.id;
                  if (sid != null) fetchBackendInternships(sid);
                }}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;