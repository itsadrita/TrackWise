import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const Analytics = () => {
  // Sample data - replace with actual data from your backend
  const barChartData = {
    labels: ['Student 1', 'Student 2', 'Student 3', 'Student 4', 'Student 5'],
    datasets: [
      {
        label: 'Pending Assignments',
        data: [3, 1, 4, 2, 5],
        backgroundColor: 'rgba(99, 102, 241, 0.5)',
        borderColor: 'rgb(99, 102, 241)',
        borderWidth: 1,
      },
      {
        label: 'Completed Assignments',
        data: [7, 9, 6, 8, 5],
        backgroundColor: 'rgba(34, 197, 94, 0.5)',
        borderColor: 'rgb(34, 197, 94)',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Student Assignments Overview',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <Card>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Analytics Dashboard
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Quick overview of assignment workload and completion status.
              </p>
            </div>
          </div>

          <div className="mb-8">
            <Bar data={barChartData} options={options} />
          </div>

          <div className="flex gap-3 flex-wrap">
            <Button
              onClick={() => {
                // TODO: Implement CSV download
              }}
              className="min-w-[180px]"
            >
              Download CSV
            </Button>
            <Button
              onClick={() => {
                // TODO: Implement PDF download
              }}
              className="min-w-[180px]"
              variant="secondary"
            >
              Download PDF
            </Button>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
};

export default Analytics;