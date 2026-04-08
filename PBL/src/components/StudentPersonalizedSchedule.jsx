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
        const response = await fetch('http://localhost:8000/students/upload', {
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
        `http://localhost:8000/students/${studentId}/timetable`,
        { method: 'GET' }
      );

      if (response.ok) {
        const data = await response.json();
        setStudentData(data.student);
        
        // Convert timetable to calendar events
        const events = convertToCalendarEvents(data.timetable);
        setTimetableEvents(events);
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
            id: `student-${idx}-${eventIdCounter}`,
            title: item.subject || 'Class',
            start: eventStart,
            end: eventEnd,
            resource: {
              type: 'student-schedule',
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

  const eventStyleGetter = (event) => {
    const style = {
      backgroundColor: '#06b6d4',
      borderRadius: '6px',
      color: '#fff',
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
          <h3 className="text-xl font-bold mb-4">
            {studentData.name}'s Class Schedule (6 Months)
          </h3>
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
            No classes found for this student's selected subjects.
          </p>
        </div>
      )}
    </div>
  );
};

export default StudentPersonalizedSchedule;
