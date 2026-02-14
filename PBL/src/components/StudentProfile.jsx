import React from 'react';

const StudentProfile = ({ student, onClose }) => {
  if (!student) return null;

  // student shape: { id, name, committees: { csi: {hours, start, end}, ... }, internships: [{start,end,role}], busyDays: [{date, reason}] }

  return (
    <div className="w-full md:w-96 bg-white rounded-lg shadow p-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-semibold">{student.name}</h3>
          <p className="text-sm text-gray-500">ID: {student.id}</p>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">Close</button>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <h4 className="text-sm font-medium">Committee Involvements</h4>
          <ul className="mt-2 space-y-1">
            {Object.entries(student.committees || {}).map(([key, val]) => (
              <li key={key} className="text-sm text-gray-700">
                <span className="font-medium capitalize">{key}:</span> {val.hours} hrs — {val.start} to {val.end}
              </li>
            ))}
            {!student.committees || Object.keys(student.committees).length === 0 ? (
              <li className="text-sm text-gray-500">No committee data</li>
            ) : null}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-medium">Internships</h4>
          <ul className="mt-2 space-y-1">
            {(student.internships || []).map((i, idx) => (
              <li key={idx} className="text-sm text-gray-700">
                {i.role} — {i.start} to {i.end}
              </li>
            ))}
            {(!student.internships || student.internships.length === 0) && <li className="text-sm text-gray-500">No internships</li>}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-medium">Important / Busy Days</h4>
          <ul className="mt-2 space-y-1">
            {(student.busyDays || []).map((b, idx) => (
              <li key={idx} className="text-sm text-gray-700">
                {b.date} — {b.reason}
              </li>
            ))}
            {(!student.busyDays || student.busyDays.length === 0) && <li className="text-sm text-gray-500">No busy days</li>}
          </ul>
        </div>
        
        <div>
          <h4 className="text-sm font-medium">Courses & Progress</h4>
          <ul className="mt-2 space-y-1">
            {(student.courses || []).map((c, idx) => (
              <li key={idx} className="text-sm text-gray-700 flex justify-between">
                <span className="font-medium">{c.code}</span>
                <span className="text-xs text-gray-500">Assignments: {c.assignmentsCompleted} • Experiments: {c.experimentsCompleted}</span>
              </li>
            ))}
            {(!student.courses || student.courses.length === 0) && <li className="text-sm text-gray-500">No course data</li>}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
