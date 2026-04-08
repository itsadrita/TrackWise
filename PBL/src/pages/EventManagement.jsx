import React, { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const EventManagement = () => {
  const [assignmentData, setAssignmentData] = useState({
    subject: '',
    type: 'lecture',
    batch: 'ALL',
    deadline: '',
    description: '',
    teacher_name: 'Teacher'
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(true);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await fetch('http://localhost:8000/students/upload', {
          method: 'GET'
        });
        const data = await response.json();

        if (data.students && Array.isArray(data.students)) {
          // Extract unique subjects from all students
          const uniqueSubjects = new Set();
          data.students.forEach(student => {
            student.subjects_enrolled?.forEach(subject => {
              uniqueSubjects.add(subject);
            });
          });
          setSubjects(Array.from(uniqueSubjects).sort());
        }
      } catch (error) {
        console.error('Error fetching subjects:', error);
      } finally {
        setLoadingSubjects(false);
      }
    };

    fetchSubjects();
  }, []);

  const handleAssignmentChange = (e) => {
    const { name, value } = e.target;
    setAssignmentData({
      ...assignmentData,
      [name]: value
    });
  };

  const handleAssignmentSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMessage('');

    try {
        const response = await fetch('http://localhost:8000/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(assignmentData)
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitMessage(`✓ Assignment created successfully! Assigned to ${data.assigned_to} students.`);
        setAssignmentData({
          subject: '',
          type: 'lecture',
          batch: 'ALL',
          deadline: '',
          description: '',
          teacher_name: 'Teacher'
        });
      } else {
        setSubmitMessage(`✗ Error: ${data.error}`);
      }
    } catch (error) {
      setSubmitMessage(`✗ Failed to create assignment: ${error.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Assignment Section */}
          <Card className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-6 text-slate-900">
              Create Assignment / Submission
            </h2>

            <form onSubmit={handleAssignmentSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Subject *
                </label>
                {loadingSubjects ? (
                  <div className="mt-1 p-3 bg-gray-100 rounded-md text-sm text-gray-600">
                    Loading subjects...
                  </div>
                ) : subjects.length > 0 ? (
                  <select
                    name="subject"
                    required
                    value={assignmentData.subject}
                    onChange={handleAssignmentChange}
                    className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-3 py-2 focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="">-- Select a subject --</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="mt-1 p-3 bg-yellow-50 rounded-md border border-yellow-200 text-sm text-yellow-700">
                    No subjects found. Please upload student data first.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Type *
                  </label>
                  <select
                    name="type"
                    value={assignmentData.type}
                    onChange={handleAssignmentChange}
                    className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-3 py-2 focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="lecture">Lecture</option>
                    <option value="lab">Lab</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {assignmentData.type === 'lab' ? 'Lab Batch *' : 'Batch'}
                  </label>
                  <select
                    name="batch"
                    value={assignmentData.batch}
                    onChange={handleAssignmentChange}
                    className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-3 py-2 focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="ALL">ALL</option>
                    <option value="L1">L1</option>
                    <option value="L2">L2</option>
                    <option value="L3">L3</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Submission Deadline *
                </label>
                <input
                  type="datetime-local"
                  name="deadline"
                  required
                  value={assignmentData.deadline}
                  onChange={handleAssignmentChange}
                  className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-3 py-2 focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Description / Assignment Details *
                </label>
                <textarea
                  name="description"
                  rows="4"
                  required
                  placeholder="Describe the assignment, what students need to submit, requirements, etc."
                  value={assignmentData.description}
                  onChange={handleAssignmentChange}
                  className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-3 py-2 focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Teacher Name
                </label>
                <input
                  type="text"
                  name="teacher_name"
                  value={assignmentData.teacher_name}
                  onChange={handleAssignmentChange}
                  className="mt-1 block w-full rounded-md border border-gray-300 shadow-sm px-3 py-2 focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>

              {submitMessage && (
                <div
                  className={`p-3 rounded-md text-sm ${
                    submitMessage.startsWith('✓')
                      ? 'bg-green-50 text-green-800'
                      : 'bg-red-50 text-red-800'
                  }`}
                >
                  {submitMessage}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                variant="primary"
                disabled={submitting || loadingSubjects || subjects.length === 0}
              >
                {submitting ? 'Creating...' : 'Create Assignment'}
              </Button>
            </form>
          </Card>

          {/* Info Section */}
          <Card className="lg:col-span-1">
            <h3 className="text-xl font-bold mb-4 text-slate-900">Info</h3>
            <div className="space-y-4 text-sm">
              <div className="border-l-4 border-blue-600 pl-4">
                <h4 className="font-semibold text-slate-800">
                  Lecture Assignment
                </h4>
                <p className="text-slate-600 mt-1">
                  Assigned to all students enrolled in the subject
                </p>
              </div>
              <div className="border-l-4 border-purple-600 pl-4">
                <h4 className="font-semibold text-slate-800">
                  Lab Assignment
                </h4>
                <p className="text-slate-600 mt-1">
                  Assigned by batch (L1, L2, L3) or to ALL
                </p>
              </div>
              <div className="border-l-4 border-green-600 pl-4">
                <h4 className="font-semibold text-slate-800">
                  Subjects
                </h4>
                <p className="text-slate-600 mt-1">
                  Automatically fetched from student enrollments
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};

export default EventManagement;