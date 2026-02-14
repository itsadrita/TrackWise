import React, { useState } from 'react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MODES = [
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
  { value: 'hybrid', label: 'Hybrid' },
];

const AddInternshipTimingForm = ({ studentId, onSuccess }) => {
  const [form, setForm] = useState({
    student_id: studentId != null ? String(studentId) : '',
    selectedDays: [],
    start_time: '09:00',
    end_time: '17:00',
    organization_name: '',
    mode: 'offline',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === 'student_id' && studentId == null) setForm((prev) => ({ ...prev, student_id: value }));
  };

  const toggleDay = (day) => {
    setForm((prev) => {
      const next = prev.selectedDays.includes(day)
        ? prev.selectedDays.filter((d) => d !== day)
        : [...prev.selectedDays, day];
      return { ...prev, selectedDays: next };
    });
  };

  const selectAllDays = () => {
    setForm((prev) => ({ ...prev, selectedDays: [...DAYS] }));
  };

  const clearDays = () => {
    setForm((prev) => ({ ...prev, selectedDays: [] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sid = form.student_id || (studentId != null ? String(studentId) : '');
    if (!sid.trim()) {
      setMessage({ type: 'error', text: 'Student ID is required.' });
      return;
    }
    if (form.selectedDays.length === 0) {
      setMessage({ type: 'error', text: 'Select at least one day.' });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('http://localhost:5000/internships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: sid.trim(),
          days: form.selectedDays,
          start_time: form.start_time,
          end_time: form.end_time,
          organization_name: form.organization_name.trim(),
          mode: form.mode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const count = data.records ?? form.selectedDays.length;
        setMessage({ type: 'success', text: `${count} internship timing(s) added successfully.` });
        setForm((prev) => ({
          ...prev,
          organization_name: '',
          selectedDays: [],
          start_time: '09:00',
          end_time: '17:00',
          mode: 'offline',
        }));
        onSuccess?.();
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to add internship timing.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Network error. Is the backend running?' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-4 text-red-600">Add Student Internship Timings</h2>
      <p className="text-sm text-gray-600 mb-4">
        Upload your internship schedule. It will be stored and shown on your calendar and the teacher dashboard.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Student ID</label>
          <input
            name="student_id"
            type="text"
            value={form.student_id}
            onChange={handleChange}
            placeholder="e.g. 1"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            required
            readOnly={studentId != null}
          />
          {studentId != null && (
            <p className="text-xs text-gray-500 mt-1">Logged in as this student</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Days (select one or more)</label>
          <div className="flex flex-wrap gap-2 mt-1">
            {DAYS.map((d) => (
              <label key={d} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.selectedDays.includes(d)}
                  onChange={() => toggleDay(d)}
                  className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">{d}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={selectAllDays}
              className="text-xs text-red-600 hover:text-red-800 font-medium"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={clearDays}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Clear
            </button>
          </div>
          {form.selectedDays.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">{form.selectedDays.length} day(s) selected</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start time</label>
            <input
              name="start_time"
              type="time"
              value={form.start_time}
              onChange={handleChange}
              className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End time</label>
            <input
              name="end_time"
              type="time"
              value={form.end_time}
              onChange={handleChange}
              className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Organization name</label>
          <input
            name="organization_name"
            type="text"
            value={form.organization_name}
            onChange={handleChange}
            placeholder="Company or organization"
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
          <select
            name="mode"
            value={form.mode}
            onChange={handleChange}
            className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
        {message && (
          <div
            className={`rounded-md p-2 text-sm ${
              message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}
        <button
          type="submit"
          disabled={loading || form.selectedDays.length === 0}
          className="w-full py-2 px-4 rounded-md bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? 'Adding…' : form.selectedDays.length ? `Add ${form.selectedDays.length} Internship Timing(s)` : 'Add Internship Timings'}
        </button>
      </form>
    </div>
  );
};

export default AddInternshipTimingForm;
