import React from 'react';
import { BellIcon } from '@heroicons/react/24/outline';

const NotificationsPanel = () => {
  const notifications = [
    {
      id: 1,
      message: 'Student John Doe has 3 pending assignments',
      type: 'warning',
      timestamp: '2h ago',
    },
    {
      id: 2,
      message: 'Next week has multiple assignment deadlines',
      type: 'info',
      timestamp: '4h ago',
    },
    // Add more notifications as needed
  ];

  const getNotificationStyle = (type) => {
    switch (type) {
      case 'warning':
        return 'bg-yellow-50 border-yellow-400';
      case 'info':
        return 'bg-blue-50 border-blue-400';
      default:
        return 'bg-gray-50 border-gray-400';
    }
  };

  return (
    <div className="space-y-4">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`p-4 rounded-lg border-l-4 ${getNotificationStyle(notification.type)}`}
        >
          <div className="flex space-x-3">
            <BellIcon className="h-6 w-6" />
            <div className="flex-1">
              <p className="text-sm text-gray-700">{notification.message}</p>
              <p className="text-xs text-gray-500 mt-1">{notification.timestamp}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default NotificationsPanel;