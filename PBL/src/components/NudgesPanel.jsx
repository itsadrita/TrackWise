import React from 'react';
import { BellIcon, XMarkIcon, ClockIcon } from '@heroicons/react/24/outline';

const NudgesPanel = () => {
  const nudges = [
    {
      id: 1,
      message: 'Assignment 1 due in 2 days',
      priority: 'high',
    },
    {
      id: 2,
      message: 'Lab report submission pending',
      priority: 'medium',
    },
    // Add more nudges as needed
  ];

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleMarkAsDone = (id) => {
    // TODO: Implement mark as done logic
    console.log('Marked as done:', id);
  };

  const handleSnooze = (id) => {
    // TODO: Implement snooze logic
    console.log('Snoozed:', id);
  };

  const handleIgnore = (id) => {
    // TODO: Implement ignore logic
    console.log('Ignored:', id);
  };

  return (
    <div className="space-y-4">
      {nudges.map((nudge) => (
        <div
          key={nudge.id}
          className={`p-4 rounded-lg ${getPriorityColor(nudge.priority)} flex items-start justify-between`}
        >
          <div className="flex items-start space-x-3">
            <BellIcon className="h-6 w-6 mt-0.5" />
            <span>{nudge.message}</span>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => handleMarkAsDone(nudge.id)}
              className="p-1 hover:bg-white rounded-full"
              title="Mark as Done"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <button
              onClick={() => handleSnooze(nudge.id)}
              className="p-1 hover:bg-white rounded-full"
              title="Snooze"
            >
              <ClockIcon className="h-5 w-5" />
            </button>
            <button
              onClick={() => handleIgnore(nudge.id)}
              className="p-1 hover:bg-white rounded-full"
              title="Ignore"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default NudgesPanel;