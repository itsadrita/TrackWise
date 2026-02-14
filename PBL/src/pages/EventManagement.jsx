import React, { useState } from 'react';
import CalendarUploadDropzone from '../components/CalendarUploadDropzone';

const EventManagement = () => {
  const [eventData, setEventData] = useState({
    title: '',
    type: 'assignment',
    date: '',
    time: '',
    description: '',
    isRecurring: false,
    isImportant: false,
    file: null
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: Implement event creation logic
    console.log('Event data:', eventData);
  };

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setEventData({
      ...eventData,
      [e.target.name]: value
    });
  };

  const handleFileChange = (e) => {
    setEventData({
      ...eventData,
      file: e.target.files[0]
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Upload Section */}
          <div className="lg:col-span-3 bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold mb-2">Upload Academic Calendar</h2>
            <p className="text-gray-600 mb-4 text-sm">
              Upload an Excel file containing your academic calendar events. The system will extract and display all events on your calendar.
            </p>
            <CalendarUploadDropzone onUploadSuccess={() => {
              // Optional: Show success message or refresh
            }} />
          </div>

          {/* Create New Event Section */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold mb-6">Create New Event</h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Title</label>
              <input
                type="text"
                name="title"
                required
                value={eventData.title}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Type</label>
              <select
                name="type"
                value={eventData.type}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              >
                <option value="assignment">Assignment</option>
                <option value="lab">Lab</option>
                <option value="exam">Exam</option>
                <option value="extracurricular">Extracurricular</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Date</label>
                <input
                  type="date"
                  name="date"
                  required
                  value={eventData.date}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Time</label>
                <input
                  type="time"
                  name="time"
                  required
                  value={eventData.time}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                name="description"
                rows="3"
                value={eventData.description}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="isRecurring"
                  checked={eventData.isRecurring}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label className="ml-2 block text-sm text-gray-900">Recurring Event</label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="isImportant"
                  checked={eventData.isImportant}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label className="ml-2 block text-sm text-gray-900">Mark as Important</label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Attachment</label>
              <input
                type="file"
                onChange={handleFileChange}
                className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Create Event
              </button>
            </div>
            </form>
          </div>

          {/* Quick Stats or Tips */}
          <div className="lg:col-span-1 bg-white rounded-lg shadow p-6">
            <h3 className="text-xl font-bold mb-4">Tips</h3>
            <div className="space-y-4">
              <div className="border-l-4 border-red-600 pl-4">
                <h4 className="font-semibold text-gray-800">Excel Format</h4>
                <p className="text-sm text-gray-600 mt-1">Use columns: SR No, Month, Date, Details</p>
              </div>
              <div className="border-l-4 border-blue-600 pl-4">
                <h4 className="font-semibold text-gray-800">Date Formats</h4>
                <p className="text-sm text-gray-600 mt-1">Supported: YYYY-MM-DD, DD-MM-YYYY, MM/DD/YYYY</p>
              </div>
              <div className="border-l-4 border-green-600 pl-4">
                <h4 className="font-semibold text-gray-800">Automatic Sync</h4>
                <p className="text-sm text-gray-600 mt-1">Uploaded calendar events appear automatically on your dashboard</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventManagement;