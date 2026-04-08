import React, { useState, useEffect } from 'react';
import CalendarUploadDropzone from '../components/CalendarUploadDropzone';
import NotificationsPanel from '../components/NotificationsPanel';
import StudentPersonalizedSchedule from '../components/StudentPersonalizedSchedule';
import StudentProfile from '../components/StudentProfile';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';

const StudentDashboard = () => {
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const studentId = sessionStorage.getItem('student_id');
  const studentName = sessionStorage.getItem('student_name');

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        // Fetch all students and find the current one
        const response = await fetch('http://localhost:8000/students/upload');
        const data = await response.json();

        if (data.students) {
          const student = data.students.find(s => s.student_id === studentId);
          if (student) {
            setStudentData(student);
          } else {
            setError('Student data not found');
          }
        }
        setLoading(false);
      } catch (err) {
        setError(`Error: ${err.message}`);
        setLoading(false);
      }
    };

    if (studentId) {
      fetchStudentData();
    } else {
      setError('Student not logged in');
      setLoading(false);
    }
  }, [studentId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <Card className="border-red-200 bg-red-50">
          <p className="text-red-800">{error}</p>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Student Profile Card */}
        {studentData && (
          <Card>
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-lg">
                {studentName?.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-slate-900">{studentData.name}</h1>
                <p className="text-slate-600">ID: {studentData.student_id}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                  <div>
                    <p className="text-slate-500">Year</p>
                    <p className="font-semibold">{studentData.year}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Batch</p>
                    <p className="font-semibold">{studentData.batch}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Course</p>
                    <p className="font-semibold">{studentData.course}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Committee</p>
                    <p className="font-semibold">{studentData.committee}</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Enrolled Subjects */}
          {studentData && (
            <Card className="lg:col-span-1">
              <h2 className="text-xl font-bold text-slate-900 mb-4">📚 Enrolled Subjects</h2>
              <div className="space-y-2">
                {studentData.subjects_enrolled && studentData.subjects_enrolled.length > 0 ? (
                  studentData.subjects_enrolled.map((subject, idx) => (
                    <div key={idx} className="p-2 bg-blue-50 rounded-lg text-sm text-blue-900 border border-blue-200">
                      {subject}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No subjects enrolled</p>
                )}
              </div>
            </Card>
          )}

          {/* Nudges/Assignments Panel */}
          <Card className="lg:col-span-2">
            <h2 className="text-xl font-bold text-slate-900 mb-4">📋 Assignment Nudges</h2>
            <NotificationsPanel />
          </Card>
        </div>

        {/* Personal Timetable */}
        <Card>
          <h2 className="text-xl font-bold text-slate-900 mb-4">⏰ Your Timetable</h2>
          <StudentPersonalizedSchedule studentId={studentId} />
        </Card>
      </div>
    </AppLayout>
  );
};

export default StudentDashboard;