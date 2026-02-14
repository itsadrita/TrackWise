import React, { useState } from 'react';
import Calendar from '../components/Calendar';
import CalendarUploadDropzone from '../components/CalendarUploadDropzone';
import TimetableUploadDropzone from '../components/TimetableUploadDropzone';
import StudentUploadDropzone from '../components/StudentUploadDropzone';
import StudentList from '../components/StudentList';
import StudentPersonalizedSchedule from '../components/StudentPersonalizedSchedule';
import CommitteesView from '../components/CommitteesView';
import NotificationsPanel from '../components/NotificationsPanel';

const TeacherDashboard = () => {
  const [calendarUploaded, setCalendarUploaded] = useState(false);
  const [timetableUploaded, setTimetableUploaded] = useState(false);
  const [studentsUploaded, setStudentsUploaded] = useState(false);
  const [refreshCalendar, setRefreshCalendar] = useState(false);
  const [viewMode, setViewMode] = useState('upload'); // 'upload' or 'calendar'
  const [calendarTab, setCalendarTab] = useState('batch'); // 'batch' | 'personal' | 'committees'

  const handleCalendarUploadSuccess = () => {
    setCalendarUploaded(true);
    setRefreshCalendar(prev => !prev);
  };

  const handleTimetableUploadSuccess = () => {
    setTimetableUploaded(true);
    setRefreshCalendar(prev => !prev);
  };

  const handleStudentsUploadSuccess = () => {
    setStudentsUploaded(true);
  };

  const handleContinueToCalendar = () => {
    setViewMode('calendar');
  };

  const handleBackToUpload = () => {
    setViewMode('upload');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        {/* UPLOAD STEP */}
        {viewMode === 'upload' && (
          <div className="max-w-full mx-auto">
            <div className="bg-white rounded-lg shadow p-8">
              <h1 className="text-3xl font-bold mb-2 text-gray-900">Setup Your Academic System</h1>
              <p className="text-gray-600 mb-8">Upload your academic calendar, timetable, and student data to get started</p>

              {/* Three Column Layout */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                {/* Left Column - Academic Calendar */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-500 text-white rounded-full font-bold text-sm">1</div>
                    <h2 className="text-xl font-semibold text-gray-800">Upload Academic Calendar</h2>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Upload your academic calendar in Excel (.xls, .xlsx) or PDF format.
                  </p>
                  <CalendarUploadDropzone onUploadSuccess={handleCalendarUploadSuccess} />
                  
                  {calendarUploaded && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-medium text-green-800">Calendar uploaded!</span>
                    </div>
                  )}
                </div>

                {/* Middle Column - Timetable */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex items-center justify-center w-8 h-8 bg-purple-500 text-white rounded-full font-bold text-sm">2</div>
                    <h2 className="text-xl font-semibold text-gray-800">Upload Timetable</h2>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Upload your class timetable in PDF format to show class schedules.
                  </p>
                  <TimetableUploadDropzone onUploadSuccess={handleTimetableUploadSuccess} />
                  
                  {timetableUploaded && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-medium text-green-800">Timetable uploaded!</span>
                    </div>
                  )}
                </div>

                {/* Right Column - Students */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex items-center justify-center w-8 h-8 bg-green-500 text-white rounded-full font-bold text-sm">3</div>
                    <h2 className="text-xl font-semibold text-gray-800">Upload Students</h2>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Upload your student data in Excel format with subjects enrolled.
                  </p>
                  <StudentUploadDropzone onUploadSuccess={handleStudentsUploadSuccess} />
                  
                  {studentsUploaded && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-medium text-green-800">Students uploaded!</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Continue Button */}
              <div className="flex justify-end">
                <button
                  onClick={handleContinueToCalendar}
                  disabled={!calendarUploaded || !timetableUploaded || !studentsUploaded}
                  className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
                    calendarUploaded && timetableUploaded
                      ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  View Calendar →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR VIEW */}
        {viewMode === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Back Button */}
              <button
                onClick={handleBackToUpload}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium mb-4"
              >
                ← Back to Setup
              </button>

              {/* Calendar Tabs */}
              <div className="bg-white rounded-lg shadow">
                <div className="flex border-b border-gray-200">
                  <button
                    onClick={() => setCalendarTab('batch')}
                    className={`flex-1 px-6 py-4 font-semibold text-center transition-colors ${
                      calendarTab === 'batch'
                        ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Batch Calendar
                  </button>
                  <button
                    onClick={() => setCalendarTab('personal')}
                    className={`flex-1 px-6 py-4 font-semibold text-center transition-colors ${
                      calendarTab === 'personal'
                        ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Student Schedules
                  </button>
                  <button
                    onClick={() => setCalendarTab('committees')}
                    className={`flex-1 px-6 py-4 font-semibold text-center transition-colors ${
                      calendarTab === 'committees'
                        ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Committees
                  </button>
                </div>

                <div className="p-6">
                  {/* Batch Calendar Tab */}
                  {calendarTab === 'batch' && (
                    <div>
                      <h2 className="text-2xl font-bold mb-4">Academic Schedule</h2>
                      <p className="text-sm text-gray-600 mb-4">
                        <span className="inline-block w-3 h-3 bg-blue-500 rounded mr-2"></span>
                        Academic Calendar Events &nbsp;
                        <span className="inline-block w-3 h-3 bg-purple-500 rounded mr-2"></span>
                        Timetable Classes
                      </p>
                      <Calendar 
                        userRole="teacher" 
                        loadCalendarData={calendarUploaded}
                        loadTimetableData={timetableUploaded}
                        key={refreshCalendar}
                      />
                    </div>
                  )}

                  {/* Personal Schedule Tab */}
                  {calendarTab === 'personal' && (
                    <StudentPersonalizedSchedule />
                  )}

                  {/* Committees Tab */}
                  {calendarTab === 'committees' && (
                    <CommitteesView />
                  )}
                </div>
              </div>

              {/* Student List */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-2xl font-bold mb-4">Students</h2>
                <StudentList />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Notifications Panel */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-2xl font-bold mb-4">Notifications</h2>
                <NotificationsPanel />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;