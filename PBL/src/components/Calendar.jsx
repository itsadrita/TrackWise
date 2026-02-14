import React, { useState, useEffect } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

// Helper function to extract day number from text like "11th Friday" or "14th Monday"
const extractDayFromText = (dateStr) => {
  const dayMatch = dateStr.match(/^(\d{1,2})(?:st|nd|rd|th)?/);
  return dayMatch ? parseInt(dayMatch[1]) : null;
};

// Helper function to get month number from month string like "Jul-2025"
const getMonthYearFromText = (monthStr) => {
  if (!monthStr) return null;
  const monthMap = {
    'jan': 0, 'january': 0,
    'feb': 1, 'february': 1,
    'mar': 2, 'march': 2,
    'apr': 3, 'april': 3,
    'may': 4,
    'jun': 5, 'june': 5,
    'jul': 6, 'july': 6,
    'aug': 7, 'august': 7,
    'sep': 8, 'september': 8,
    'oct': 9, 'october': 9,
    'nov': 10, 'november': 10,
    'dec': 11, 'december': 11,
  };

  const parts = monthStr.toLowerCase().split('-');
  const monthName = parts[0].substring(0, 3);
  const year = parseInt(parts[1]) || new Date().getFullYear();
  const monthNum = monthMap[monthName];

  if (monthNum !== undefined) {
    return { month: monthNum, year };
  }
  return null;
};

// Helper function to convert calendar data to events
const convertCalendarToEvents = (calendarData) => {
  if (!calendarData || !Array.isArray(calendarData)) return [];

  return calendarData
    .filter(item => item.date_day || item.month)
    .map((item, idx) => {
      let eventDate = null;

      // Try to parse date from date_day field
      if (item.date_day) {
        const dateStr = item.date_day.trim();
        
        // Try YYYY-MM-DD format
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          eventDate = new Date(dateStr);
        }
        // Try DD-MM-YYYY format
        else if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
          const [day, month, year] = dateStr.split('-');
          eventDate = new Date(year, parseInt(month) - 1, parseInt(day));
        }
        // Try MM/DD/YYYY format
        else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
          eventDate = new Date(dateStr);
        }
        // Try text formats like "11th Friday" with month from item.month
        else if (/^\d{1,2}(?:st|nd|rd|th)?/.test(dateStr)) {
          const day = extractDayFromText(dateStr);
          const monthYear = getMonthYearFromText(item.month);
          if (day && monthYear) {
            eventDate = new Date(monthYear.year, monthYear.month, day);
          }
        }
        // Try DD MMM YYYY or similar text formats
        else {
          try {
            eventDate = parse(dateStr, 'dd MMM yyyy', new Date());
            if (isNaN(eventDate.getTime())) {
              eventDate = parse(dateStr, 'd MMM yyyy', new Date());
            }
          } catch (e) {
            eventDate = null;
          }
        }
      }
      // Fallback: if no date_day, try to use month information
      else if (item.month) {
        const monthYear = getMonthYearFromText(item.month);
        if (monthYear) {
          // Use first day of the month
          eventDate = new Date(monthYear.year, monthYear.month, 1);
        }
      }

      // If no valid date found, skip this event
      if (!eventDate || isNaN(eventDate.getTime())) return null;

      const endDate = new Date(eventDate);
      endDate.setDate(endDate.getDate() + 1); // Make it an all-day event

      return {
        id: idx,
        title: item.details || `${item.month}`,
        start: eventDate,
        end: endDate,
        resource: {
          sr_no: item.sr_no,
          month: item.month,
          details: item.details,
        },
      };
    })
    .filter(event => event !== null);
};

// Helper function to convert timetable data to events
const convertTimetableToEvents = (timetableData) => {
  if (!timetableData || !Array.isArray(timetableData)) return [];

  let allEvents = [];
  
  // Create events for 6 months (26 weeks)
  const today = new Date();
  const startDate = new Date(today);
  const endDate = new Date(today);
  endDate.setMonth(endDate.getMonth() + 6);

  return timetableData.flatMap((item, idx) => {
    // Skip if no day information
    if (!item.day) return [];

    const weekdayEvents = [];
    const dayStr = String(item.day).trim().toLowerCase();
    const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayIndex = weekdays.indexOf(dayStr);

    if (dayIndex === -1) return []; // Invalid day

    // Parse start and end times from JSON
    let startHour = 9, startMinute = 0;
    let endHour = 10, endMinute = 0;

    if (item.start_time) {
      const [hours, mins] = String(item.start_time).split(':').map(Number);
      startHour = hours;
      startMinute = mins;
    }

    if (item.end_time) {
      const [hours, mins] = String(item.end_time).split(':').map(Number);
      endHour = hours;
      endMinute = mins;
    }

    // Generate events for every week in the 6-month period
    let currentDate = new Date(startDate);
    let eventIdCounter = 0;

    while (currentDate < endDate) {
      const currentDayOfWeek = currentDate.getDay();

      // Check if current date matches the timetable weekday
      if (currentDayOfWeek === dayIndex) {
        const eventStart = new Date(currentDate);
        eventStart.setHours(startHour, startMinute, 0, 0);

        const eventEnd = new Date(currentDate);
        eventEnd.setHours(endHour, endMinute, 0, 0);

        weekdayEvents.push({
          id: `timetable-${idx}-${eventIdCounter}`,
          title: item.subject || 'Class',
          start: eventStart,
          end: eventEnd,
          resource: {
            type: 'timetable',
            day: item.day,
            startTime: item.start_time,
            endTime: item.end_time,
            subject: item.subject,
            instructor: item.instructor,
            location: item.location || item.room || 'Room TBD',
          },
        });
        eventIdCounter++;
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return weekdayEvents;
  });
};

const Calendar = ({ userRole, events: externalEvents = [], onEventClick = () => {}, defaultView = 'month', loadCalendarData = true, loadTimetableData = true }) => {
  const [calendarEvents, setCalendarEvents] = useState(externalEvents);
  const [isLoading, setIsLoading] = useState(loadCalendarData || loadTimetableData);

  useEffect(() => {
    const fetchAllData = async () => {
      let allEvents = [...externalEvents];
      
      try {
        // Fetch calendar data
        if (loadCalendarData) {
          const calendarResponse = await fetch('http://localhost:5000/calendar/upload', {
            method: 'GET',
          });
          
          if (calendarResponse.ok) {
            const calendarData = await calendarResponse.json();
            const convertedCalendarEvents = convertCalendarToEvents(calendarData.calendar);
            allEvents = [...allEvents, ...convertedCalendarEvents];
          }
        }

        // Fetch timetable data
        if (loadTimetableData) {
          const timetableResponse = await fetch('http://localhost:5000/timetable/upload', {
            method: 'GET',
          });
          
          if (timetableResponse.ok) {
            const timetableData = await timetableResponse.json();
            const convertedTimetableEvents = convertTimetableToEvents(timetableData.timetable);
            allEvents = [...allEvents, ...convertedTimetableEvents];
          }
        }

        setCalendarEvents(allEvents);
      } catch (error) {
        console.error('Failed to fetch calendar/timetable data:', error);
        setCalendarEvents(externalEvents);
      } finally {
        setIsLoading(false);
      }
    };

    if (loadCalendarData || loadTimetableData) {
      fetchAllData();
    } else {
      setCalendarEvents(externalEvents);
      setIsLoading(false);
    }
  }, [loadCalendarData, loadTimetableData, externalEvents]);

  const eventStyleGetter = (event) => {
    // Check if it's from timetable data
    if (event.resource?.type === 'timetable') {
      const style = {
        backgroundColor: '#8b5cf6', // purple for timetable
        borderRadius: '6px',
        color: '#fff',
        border: '1px solid rgba(0,0,0,0.1)',
        padding: '2px 6px',
        fontSize: '0.85em',
      };

      return { style };
    }

    // Check if it's from uploaded calendar data
    if (event.resource && event.resource.type !== 'timetable') {
      const style = {
        backgroundColor: '#3b82f6', // blue for calendar
        borderRadius: '6px',
        color: '#fff',
        border: '1px solid rgba(0,0,0,0.1)',
        padding: '2px 6px',
        fontSize: '0.85em',
      };

      return { style };
    }

    // Original color scheme for other events
    const colors = {
      csi: '#ef4444', // red-500
      iee: '#dc2626', // red-600
      s4ds: '#f87171', // red-400
      internship: '#ef9a9a', // light red
      busy: '#b91c1c', // red-700
      assignment: '#ef4444',
      lab: '#f87171',
      exam: '#7f1d1d',
    };

    const backgroundColor = colors[event.committee] || colors[event.type] || '#ef4444';

    const style = {
      backgroundColor,
      borderRadius: '6px',
      color: '#fff',
      border: '1px solid rgba(0,0,0,0.05)',
      padding: '2px 6px',
      fontSize: '0.85em',
    };

    return { style };
  };

  if (isLoading) {
    return (
      <div className="h-[650px] flex items-center justify-center bg-gray-100 rounded">
        <div className="text-gray-600">Loading calendar data...</div>
      </div>
    );
  }

  return (
    <div className="h-[650px]">
      <BigCalendar
        localizer={localizer}
        events={calendarEvents}
        startAccessor="start"
        endAccessor="end"
        eventPropGetter={eventStyleGetter}
        views={["month", "week", "day"]}
        defaultView={defaultView}
        selectable
        onSelectEvent={(event) => onEventClick(event)}
      />
    </div>
  );
};

export default Calendar;