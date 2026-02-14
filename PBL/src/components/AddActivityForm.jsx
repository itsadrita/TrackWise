import React, { useState } from 'react';

const AddActivityForm = ({ studentId, onAdd = () => {} }) => {
  const [activity, setActivity] = useState({
    type: 'internship',
    hours: '',
    date: '',
    endDate: '',
    committee: '',
    description: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...activity, studentId };
    // For demo, call parent's onAdd to update calendar/state
    onAdd(payload);
    // clear description/hours
    setActivity({ ...activity, hours: '', date: '', endDate: '', description: '', committee: '' });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setActivity((s) => ({ ...s, [name]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">Activity Type</label>
        <select
          name="type"
          value={activity.type}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        >
          <option value="internship">Internship</option>
          <option value="committee">Committee</option>
          <option value="extracurricular">Extracurricular</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Committee / Activity Name</label>
        <input
          name="committee"
          value={activity.committee}
          onChange={handleChange}
          placeholder="e.g., CSI Hackathon"
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">Start Date</label>
          <input type="date" name="date" value={activity.date} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">End Date (optional)</label>
          <input type="date" name="endDate" value={activity.endDate} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Hours</label>
        <input type="number" name="hours" value={activity.hours} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Description</label>
        <textarea name="description" rows="3" value={activity.description} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300" />
      </div>

      <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700">
        Add Activity
      </button>
    </form>
  );
};

export default AddActivityForm;