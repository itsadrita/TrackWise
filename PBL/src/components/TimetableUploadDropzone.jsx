import React, { useState, useCallback } from 'react';

const TimetableUploadDropzone = ({ onUploadSuccess = () => {} }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // 'success', 'error', or null
  const [statusMessage, setStatusMessage] = useState('');
  const [uploadedData, setUploadedData] = useState(null);

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const uploadFile = async (file) => {
    // Validate file type
    const fileName = file.name.toLowerCase();
    const validExtensions = ['.pdf', '.xlsx', '.xls'];
    const isValidFile = validExtensions.some(ext => fileName.endsWith(ext));
    
    if (!isValidFile) {
      setUploadStatus('error');
      setStatusMessage('Please upload a PDF or Excel file (.pdf, .xlsx, .xls)');
      return;
    }

    setIsLoading(true);
    setUploadStatus(null);
    setStatusMessage('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Upload to backend
      const response = await fetch('http://localhost:8000/timetable/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setUploadStatus('success');
        setStatusMessage(
          `Timetable uploaded successfully! ${data.records_extracted || data.timetable?.length || 0} records extracted.`
        );
        setUploadedData(data.timetable);
        onUploadSuccess(data.timetable);
      } else {
        setUploadStatus('error');
        setStatusMessage(data.error || 'Failed to upload timetable file');
      }
    } catch (error) {
      setUploadStatus('error');
      setStatusMessage(`Error uploading file: ${error.message}`);
      console.error('Upload error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      uploadFile(files[0]);
    }
  };

  const handleFileInput = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      uploadFile(files[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50 hover:border-blue-400'
        }`}
      >
        <input
          type="file"
          accept=".pdf,.xlsx,.xls"
          onChange={handleFileInput}
          disabled={isLoading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <div className="pointer-events-none">
          {isLoading ? (
            <div className="space-y-2">
              <div className="inline-block">
                <svg
                  className="animate-spin h-8 w-8 text-blue-600"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
              <p className="text-gray-700 font-medium">Uploading timetable...</p>
            </div>
          ) : uploadStatus === 'success' ? (
            <div className="space-y-2">
              <div className="inline-block">
                <svg
                  className="h-8 w-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <p className="text-green-700 font-medium">Upload Successful!</p>
            </div>
          ) : uploadStatus === 'error' ? (
            <div className="space-y-2">
              <div className="inline-block">
                <svg
                  className="h-8 w-8 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <p className="text-red-700 font-medium">Upload Failed</p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="inline-block">
                <svg
                  className="h-8 w-8 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"
                  />
                </svg>
              </div>
              <p className="text-gray-700 font-medium">Drag and drop your timetable (PDF or Excel)</p>
              <p className="text-gray-500 text-sm">or click to select</p>
              <p className="text-gray-400 text-xs mt-2">Supported formats: .pdf, .xlsx, .xls</p>
            </div>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          className={`mt-3 p-3 rounded-lg text-sm ${
            uploadStatus === 'success'
              ? 'bg-green-50 text-green-800'
              : uploadStatus === 'error'
              ? 'bg-red-50 text-red-800'
              : 'bg-blue-50 text-blue-800'
          }`}
        >
          {statusMessage}
        </div>
      )}

      {uploadedData && (
        <div className="mt-4 border rounded-lg p-4 bg-white max-h-96 overflow-y-auto">
          <h4 className="font-semibold text-gray-800 mb-3">Uploaded Timetable Data</h4>
          <div className="space-y-2">
            {uploadedData.slice(0, 10).map((item, idx) => (
              <div key={idx} className="text-sm border-l-4 border-blue-400 pl-3 py-1">
                <div className="font-medium text-gray-800">
                  {item.day && `${item.day}`} {item.time && `- ${item.time}`}
                </div>
                <div className="text-gray-600">
                  {item.subject && <span className="font-mono">{item.subject}</span>}
                  {item.instructor && <span className="ml-2">({item.instructor})</span>}
                  {item.location && <span className="ml-2 text-gray-500">[{item.location}]</span>}
                </div>
              </div>
            ))}
            {uploadedData.length > 10 && (
              <div className="text-sm text-gray-500 italic pt-2">
                ... and {uploadedData.length - 10} more records
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimetableUploadDropzone;
