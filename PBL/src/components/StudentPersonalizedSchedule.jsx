import React, { useState, useEffect } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const StudentPersonalizedSchedule = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [timetableEvents, setTimetableEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch all students
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await fetch('http://localhost:5000/students/upload', {
          method: 'GET',
        });

        if (response.ok) {
          const data = await response.json();
          setStudents(data.students || []);
        }
      } catch (err) {
        console.error('Failed to fetch students:', err);
        setError('Failed to load students list');
      }
    };

    fetchStudents();
  }, []);

  // Fetch student's personalized timetable
  const handleStudentSelect = async (studentId) => {
    setSelectedStudent(studentId);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `http://localhost:5000/students/${studentId}/timetable`,
        { method: 'GET' }
      );

      if (response.ok) {
        const data = await response.json();
        setStudentData(data.student);

        const classEvents = convertToCalendarEvents(data.timetable);
        const breakEvents = getBreakEvents(classEvents);
        const internshipSlots = data.internships || [];
        const internshipEventsFromSlots = convertInternshipSlotsToEvents(internshipSlots);
        const internshipHours = parseInt(data.student.internship_hours, 10) || 0;
        const fallbackInternshipEvents = internshipSlots.length === 0 ? getInternshipEvents(internshipHours) : [];
        setTimetableEvents([
          ...classEvents,
          ...breakEvents,
          ...internshipEventsFromSlots,
          ...fallbackInternshipEvents,
        ]);
      } else {
        setError('Failed to load student timetable');
      }
    } catch (err) {
      console.error('Failed to fetch student timetable:', err);
      setError('Error loading student schedule');
    } finally {
      setLoading(false);
    }
  };

  // Convert timetable data to calendar events (6 months)
  const convertToCalendarEvents = (timetableData) => {
    if (!timetableData || !Array.isArray(timetableData)) return [];

    let allEvents = [];
    const today = new Date();
    const endDate = new Date(today);
    endDate.setMonth(endDate.getMonth() + 6);

    timetableData.forEach((item, idx) => {
      if (!item.day) return;

      const dayStr = String(item.day).trim().toLowerCase();
      const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayIndex = weekdays.indexOf(dayStr);

      if (dayIndex === -1) return;

      let startHour = 9, startMinute = 0;
      let endHour = 10, endMinute = 0;

      if (item.start_time) {
        const [hours, mins] = String(item.start_time).split(':').map(Number);
        startHour = hours;
        startMinute = mins;
      }

      if (item.end_time) {
        const [hours, mins] = String(item.end_time).split(':').map(Number);
        endHour = hours;
        endMinute = mins;
      }

      let currentDate = new Date(today);
      let eventIdCounter = 0;

      while (currentDate < endDate) {
        if (currentDate.getDay() === dayIndex) {
          const eventStart = new Date(currentDate);
          eventStart.setHours(startHour, startMinute, 0, 0);

          const eventEnd = new Date(currentDate);
          eventEnd.setHours(endHour, endMinute, 0, 0);

          allEvents.push({
            id: `class-${idx}-${eventIdCounter}`,
            title: item.subject || 'Class',
            start: eventStart,
            end: eventEnd,
            resource: {
              type: 'class',
              subject: item.subject,
              day: item.day,
              startTime: item.start_time,
              endTime: item.end_time,
            },
          });
          eventIdCounter++;
        }

        currentDate.setDate(currentDate.getDate() + 1);
      }
    });

    return allEvents;
  };

  // Build break events for gaps between classes (same day, gap >= 10 min)
  const getBreakEvents = (classEvents) => {
    const breaks = [];
    const dayKey = (d) => format(d, 'yyyy-MM-dd');
    const eventsByDay = {};
    classEvents.forEach((ev) => {
      const key = dayKey(ev.start);
      if (!eventsByDay[key]) eventsByDay[key] = [];
      eventsByDay[key].push(ev);
    });
    const tenMins = 10 * 60 * 1000;
    Object.values(eventsByDay).forEach((dayEvents) => {
      dayEvents.sort((a, b) => a.start.getTime() - b.start.getTime());
      for (let i = 0; i < dayEvents.length - 1; i++) {
        const end = dayEvents[i].end.getTime();
        const nextStart = dayEvents[i + 1].start.getTime();
        const gap = nextStart - end;
        if (gap >= tenMins) {
          breaks.push({
            id: `break-${dayKey(dayEvents[i].start)}-${i}`,
            title: 'Break',
            start: new Date(end),
            end: new Date(nextStart),
            resource: { type: 'break' },
          });
        }
      }
    });
    return breaks;
  };

  // Convert student-added internship slots (from internships.json) to recurring calendar events
  const convertInternshipSlotsToEvents = (internshipSlots) => {
    if (!internshipSlots || internshipSlots.length === 0) return [];
    const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = new Date();
    const endDate = new Date(today);
    endDate.setMonth(endDate.getMonth() + 6);
    const events = [];
    let id = 0;
    internshipSlots.forEach((slot) => {
      const dayStr = String(slot.day || '').trim().toLowerCase();
      const dayIndex = weekdays.indexOf(dayStr);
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
          events.push({
            id: `internship-slot-${id++}`,
            title,
            start,
            end,
            resource: { type: 'internship' },
          });
        }
        d.setDate(d.getDate() + 1);
      }
    });
    return events;
  };

  // Internship blocks: every day, N hours per day (from student internship_hours) – fallback when no slots
  const getInternshipEvents = (hoursPerDay) => {
    if (hoursPerDay <= 0) return [];
    const today = new Date();
    const endDate = new Date(today);
    endDate.setMonth(endDate.getMonth() + 6);
    const events = [];
    let id = 0;
    let d = new Date(today);
    while (d < endDate) {
      const start = new Date(d);
      start.setHours(9, 0, 0, 0);
      const end = new Date(d);
      end.setHours(9 + hoursPerDay, 0, 0, 0);
      events.push({
        id: `internship-${id++}`,
        title: `Internship (${hoursPerDay} hrs)`,
        start,
        end,
        resource: { type: 'internship' },
      });
      d.setDate(d.getDate() + 1);
    }
    return events;
  };

  const eventStyleGetter = (event) => {
    const type = event.resource?.type || 'class';
    const colors = {
      class: { backgroundColor: '#06b6d4', color: '#fff' },
      internship: { backgroundColor: '#dc2626', color: '#fff' },
      break: { backgroundColor: '#9ca3af', color: '#fff' },
    };
    const c = colors[type] || colors.class;
    const style = {
      ...c,
      borderRadius: '6px',
      border: '1px solid rgba(0,0,0,0.1)',
      padding: '2px 6px',
      fontSize: '0.85em',
    };
    return { style };
  };

  return (
    <div className="space-y-6">
      {/* Student Selection */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-4">Student Schedule View</h2>
        <p className="text-sm text-gray-600 mb-4">
          Select a student to view their personalized class schedule
        </p>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Student
          </label>
          <select
            value={selectedStudent || ''}
            onChange={(e) => handleStudentSelect(e.target.value)}
            className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
          >
            <option value="">-- Choose a student --</option>
            {students.map((student) => (
              <option key={student.student_id} value={student.student_id}>
                {student.name} ({student.student_id})
              </option>
            ))}
          </select>
        </div>

        {/* Student Info */}
        {studentData && (
          <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-cyan-600 font-semibold">Name</p>
                <p className="text-sm font-medium text-gray-900">{studentData.name}</p>
              </div>
              <div>
                <p className="text-xs text-cyan-600 font-semibold">ID</p>
                <p className="text-sm font-medium text-gray-900">{studentData.student_id}</p>
              </div>
              <div>
                <p className="text-xs text-cyan-600 font-semibold">Year</p>
                <p className="text-sm font-medium text-gray-900">{studentData.year}</p>
              </div>
              <div>
                <p className="text-xs text-cyan-600 font-semibold">Course</p>
                <p className="text-sm font-medium text-gray-900">{studentData.course}</p>
              </div>
              <div>
                <p className="text-xs text-cyan-600 font-semibold">Committee</p>
                <p className="text-sm font-medium text-gray-900">
                  {studentData.committee ? (
                    <span className="inline-block bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                      {studentData.committee}
                    </span>
                  ) : (
                    '—'
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-cyan-600 font-semibold">Internship (hrs/day)</p>
                <p className="text-sm font-medium text-gray-900">
                  {studentData.internship_hours != null && studentData.internship_hours !== ''
                    ? studentData.internship_hours
                    : '0'}
                </p>
              </div>
            </div>

            {/* Subjects */}
            <div className="mt-4 pt-4 border-t border-cyan-200">
              <p className="text-xs text-cyan-600 font-semibold mb-2">Enrolled Subjects</p>
              <div className="flex flex-wrap gap-2">
                {studentData.subjects_enrolled &&
                  studentData.subjects_enrolled.map((subject) => (
                    <span
                      key={subject}
                      className="inline-block bg-cyan-100 text-cyan-800 text-xs font-semibold px-3 py-1 rounded-full"
                    >
                      {subject}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Calendar View */}
      {studentData && timetableEvents.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-bold mb-2">
            {studentData.name}'s Class Schedule (6 Months)
          </h3>
          <p className="text-sm text-gray-600 mb-4 flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-[#06b6d4]"></span>
              Classes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-[#dc2626]"></span>
              Internship
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-[#9ca3af]"></span>
              Break
            </span>
          </p>
          <div style={{ height: 600 }}>
            <BigCalendar
              localizer={localizer}
              events={timetableEvents}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              defaultView="month"
              eventPropGetter={eventStyleGetter}
              popup
            />
          </div>
        </div>
      )}

      {studentData && timetableEvents.length === 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <p className="text-blue-800 font-medium">
            No classes or internship hours for this student.
          </p>
        </div>
      )}
    </div>
  );
};

export default StudentPersonalizedSchedule;
