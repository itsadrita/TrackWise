# Calendar Upload Integration Guide

## Overview
A complete file upload system has been implemented that allows users to drag-and-drop or click to select Excel files for calendar integration.

## Components Created/Modified

### 1. **CalendarUploadDropzone Component** (NEW)
**File:** `src/components/CalendarUploadDropzone.jsx`

**Features:**
- Drag-and-drop file upload interface
- Click to select file
- Visual feedback (loading, success, error states)
- File type validation (only .xls, .xlsx)
- Real-time preview of uploaded calendar data
- Displays first 10 records with option to see total count

**Props:**
- `onUploadSuccess` - Callback function when upload is successful

**Usage Example:**
```jsx
<CalendarUploadDropzone onUploadSuccess={() => { /* handle success */ }} />
```

### 2. **Backend API Enhancement**
**File:** `Backend/controllers/trackme.py`

**Changes:**
- Added `GET` method to `/calendar/upload` endpoint
- Calendar data is automatically saved to `data/calendar.json` when uploaded
- Retrieves stored calendar data for frontend consumption

**Endpoints:**
- `POST /calendar/upload` - Upload Excel file
- `GET /calendar/upload` - Retrieve stored calendar data

### 3. **Calendar Component Update**
**File:** `src/components/Calendar.jsx`

**Changes:**
- Added `convertCalendarToEvents()` helper function
- Supports multiple date formats:
  - YYYY-MM-DD
  - DD-MM-YYYY
  - MM/DD/YYYY
  - Text formats (DD MMM YYYY, etc.)
- Automatic data fetching with `loadCalendarData` prop
- Loading state display
- Color differentiation (blue for uploaded calendar events)
- Merged events display with existing student events

### 4. **Student Dashboard Integration**
**File:** `src/pages/StudentDashboard.jsx`

**Changes:**
- Imported `CalendarUploadDropzone` component
- Added upload section at top of main content
- Shows helpful instructions for users
- Integrated with existing calendar display

### 5. **Event Management Page Enhancement**
**File:** `src/pages/EventManagement.jsx`

**Changes:**
- Added `CalendarUploadDropzone` component
- Improved layout with grid system
- Added Tips section with helpful information
- Better visual organization

## How It Works

### Upload Flow:
1. User drags/drops or clicks to select an Excel file
2. File is sent to `POST /calendar/upload` endpoint
3. Backend extracts data using `extract_excel()` function
4. Data is stored in `data/calendar.json`
5. Frontend receives response with extracted records
6. Preview shows first 10 records

### Display Flow:
1. Calendar component fetches data from `GET /calendar/upload`
2. Date strings are parsed intelligently
3. Events are converted to React Big Calendar format
4. Events are merged with existing student events
5. Calendar displays all events with color coding

## Date Format Support

The system automatically detects and parses:
- ✅ YYYY-MM-DD (ISO format)
- ✅ DD-MM-YYYY
- ✅ MM/DD/YYYY (US format)
- ✅ Text formats: "DD MMM YYYY", "D MMM YYYY"

## File Structure

Expected Excel format:
```
| SR No | Month | Date | Details |
|-------|-------|------|---------|
| 1 | Jan-2026 | 2026-01-15 | Semester starts |
| 2 | Jan-2026 | 2026-01-22 | First submission |
```

## Visual Features

### Upload Component:
- Drag-and-drop zone with hover effects
- Loading spinner
- Success/Error messages
- Data preview with scrolling
- File type validation

### Calendar Display:
- Blue color for uploaded calendar events
- Red shades for student events
- Legend showing all event types
- Month/Week/Day views

## Error Handling

- File type validation
- Network error handling
- Missing data file handling
- Invalid date format handling (events are skipped)
- User-friendly error messages

## Configuration

All features work with default settings:
- Backend runs on `http://localhost:5000`
- Calendar data stored in `Backend/data/calendar.json`
- No additional configuration needed

## Future Enhancements

Potential additions:
- Edit/delete calendar events
- Export calendar to file
- Share calendar with other users
- Recurring event support
- Event notifications/reminders
- Multiple calendar file uploads
