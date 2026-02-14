import React from 'react';
import { ClockIcon, ExclamationCircleIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const StudentList = ({ students = [], onSelectStudent = () => {} }) => {

  const getStatusIcon = (status) => {
    switch (status) {
      case 'at-risk':
        return <ExclamationCircleIcon className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <ClockIcon className="h-5 w-5 text-yellow-500" />;
      case 'good':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-3">
      {students.map((student) => (
        <div key={student.id} onClick={() => onSelectStudent(student)} className="p-3 rounded-lg hover:shadow-md cursor-pointer border border-gray-100 flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-gray-900">{student.name}</div>
            <div className="text-xs text-gray-500">{student.email}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-700">Assignments: <span className="font-medium">{student.pendingAssignments ?? 0}</span></div>
            <div className="text-xs text-gray-500">Status: {student.status}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StudentList;