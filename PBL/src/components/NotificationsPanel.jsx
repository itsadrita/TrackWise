import React, { useState, useEffect } from 'react';
import { BellIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const NotificationsPanel = () => {
  const [nudges, setNudges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchNudges = async () => {
      try {
        // Get student_id from sessionStorage or localStorage
        const studentId = sessionStorage.getItem('student_id') || localStorage.getItem('student_id') || '001';

        const response = await fetch(`http://localhost:8000/students/${studentId}/nudges`);
        const data = await response.json();

        if (data.nudges) {
          setNudges(data.nudges);
        }
        setLoading(false);
      } catch (err) {
        setError(`Failed to load nudges: ${err.message}`);
        setLoading(false);
      }
    };

    fetchNudges();
    // Refresh nudges every 30 seconds
    const interval = setInterval(fetchNudges, 30000);
    return () => clearInterval(interval);
  }, []);

  const getNudgeStyle = (status) => {
    switch (status) {
      case 'overdue':
        return {
          container: 'bg-red-50 border-red-400',
          badge: 'bg-red-100 text-red-800',
          badgeText: 'OVERDUE'
        };
      case 'due_today':
        return {
          container: 'bg-orange-50 border-orange-400',
          badge: 'bg-orange-100 text-orange-800',
          badgeText: 'DUE TODAY'
        };
      case 'upcoming':
        return {
          container: 'bg-blue-50 border-blue-400',
          badge: 'bg-blue-100 text-blue-800',
          badgeText: 'UPCOMING'
        };
      default:
        return {
          container: 'bg-gray-50 border-gray-400',
          badge: 'bg-gray-100 text-gray-800',
          badgeText: 'PENDING'
        };
    }
  };

  const formatDeadline = (deadline) => {
    const date = new Date(deadline);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="p-4 text-center text-gray-500">
        Loading nudges...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border-red-400 border-l-4 rounded-lg">
        <p className="text-sm text-red-800">{error}</p>
      </div>
    );
  }

  if (nudges.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        <CheckCircleIcon className="h-8 w-8 mx-auto mb-2 text-green-500" />
        <p className="text-sm">No pending assignments</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {nudges.map((nudge) => {
        const style = getNudgeStyle(nudge.status);
        return (
          <div
            key={nudge.assignment_id}
            className={`p-4 rounded-lg border-l-4 ${style.container} transition-all hover:shadow-md`}
          >
            <div className="flex gap-3">
              <BellIcon className="h-5 w-5 flex-shrink-0 mt-1 text-gray-600" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold text-sm text-gray-900">
                      {nudge.subject}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {nudge.type === 'lab' ? `Lab (Batch: ${nudge.batch})` : 'Lecture'}
                      {' • '}{nudge.teacher_name}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${style.badge}`}>
                    {style.badgeText}
                  </span>
                </div>

                <p className="text-sm text-gray-700 line-clamp-2 mb-2">
                  {nudge.description}
                </p>

                <p className="text-xs text-gray-500">
                  📅 Due: {formatDeadline(nudge.deadline)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default NotificationsPanel;