import React, { useState, useEffect } from 'react';

const CommitteesView = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await fetch('http://localhost:5000/students/upload', { method: 'GET' });
        if (response.ok) {
          const data = await response.json();
          setStudents(data.students || []);
        } else {
          setError('Failed to load students');
        }
      } catch (err) {
        console.error('Failed to fetch students:', err);
        setError('Failed to load students');
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  // Group students by committee
  const byCommittee = students.reduce((acc, s) => {
    const committee = s.committee || 'Unassigned';
    if (!acc[committee]) acc[committee] = [];
    acc[committee].push(s);
    return acc;
  }, {});

  const committeeNames = Object.keys(byCommittee).sort();

  if (loading) {
    return (
      <div className="text-center py-8 text-gray-500">Loading committees...</div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Committees</h2>
      <p className="text-sm text-gray-600 mb-6">
        Students grouped by their allotted committee
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {committeeNames.map((committee) => (
          <div
            key={committee}
            className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden"
          >
            <div className="bg-indigo-600 text-white px-4 py-3 font-semibold text-lg">
              {committee}
            </div>
            <ul className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
              {byCommittee[committee].map((student) => (
                <li
                  key={student.student_id}
                  className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <span className="font-medium">{student.name}</span>
                  <span className="text-gray-500 ml-2">({student.student_id})</span>
                  {student.course && (
                    <span className="text-gray-400 text-xs ml-2"> · {student.course}</span>
                  )}
                </li>
              ))}
            </ul>
            <div className="px-4 py-2 bg-gray-50 text-xs text-gray-500 border-t border-gray-100">
              {byCommittee[committee].length} student{byCommittee[committee].length !== 1 ? 's' : ''}
            </div>
          </div>
        ))}
      </div>

      {committeeNames.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800">
          No committee data. Upload students with a Committee column.
        </div>
      )}
    </div>
  );
};

export default CommitteesView;
