// Small sample dataset used by the demo UI
const SAMPLE_STUDENTS = [
  {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com',
    pendingAssignments: 2,
    labs: 1,
    exams: 0,
    extraActivities: 3,
    status: 'at-risk',
    internships: [{ role: 'SWE Intern', start: '2025-06-01', end: '2025-08-31' }],

    courses: [
      { code: 'RPA', assignmentsCompleted: 3, experimentsCompleted: 1 },
      { code: 'DTI', assignmentsCompleted: 2, experimentsCompleted: 2 },
      { code: 'RL', assignmentsCompleted: 1, experimentsCompleted: 0 },
      { code: 'TAM', assignmentsCompleted: 0, experimentsCompleted: 0 },
      { code: 'PBL', assignmentsCompleted: 4, experimentsCompleted: 1 },
    ],
  },
  {
    id: 2,
    name: 'Jane Smith',
    email: 'jane@example.com',
    pendingAssignments: 0,
    labs: 0,
    exams: 1,
    extraActivities: 2,
    status: 'good',
    internships: [],
    courses: [
      { code: 'RPA', assignmentsCompleted: 1, experimentsCompleted: 0 },
      { code: 'DTI', assignmentsCompleted: 3, experimentsCompleted: 1 },
      { code: 'RL', assignmentsCompleted: 2, experimentsCompleted: 1 },
      { code: 'TAM', assignmentsCompleted: 0, experimentsCompleted: 0 },
      { code: 'PBL', assignmentsCompleted: 2, experimentsCompleted: 1 },
    ],
  },
];

export default SAMPLE_STUDENTS;
