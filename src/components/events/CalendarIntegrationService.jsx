import { format } from "date-fns";

/**
 * Service for calendar integration
 * Generates calendar files and links for Google Calendar, Outlook, etc.
 */

// Format date for ICS file (iCalendar format)
const formatICSDate = (date) => {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
};

// Generate ICS file content
export function generateICSFile(event, language = 'en') {
  const title = language === "en" ? event.title_en : (event.title_ar || event.title_en);
  const description = language === "en" ? event.description_en : (event.description_ar || event.description_en);
  
  const startDate = new Date(event.start_date);
  const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  let icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//MAGR Masjid//Community Portal//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:${event.id}@magr.org
DTSTAMP:${formatICSDate(new Date())}
DTSTART:${formatICSDate(startDate)}
DTEND:${formatICSDate(endDate)}
SUMMARY:${title}
DESCRIPTION:${(description || '').replace(/\n/g, '\\n')}
LOCATION:${event.location || 'MAGR Masjid'}
STATUS:CONFIRMED
SEQUENCE:0
BEGIN:VALARM
TRIGGER:-PT24H
DESCRIPTION:Event reminder - 24 hours
ACTION:DISPLAY
END:VALARM
BEGIN:VALARM
TRIGGER:-PT1H
DESCRIPTION:Event reminder - 1 hour
ACTION:DISPLAY
END:VALARM`;

  // Add recurrence rule if event is recurring
  if (event.is_recurring && event.recurrence_pattern) {
    const { frequency, interval, end_type, end_after_occurrences, end_date } = event.recurrence_pattern;
    
    let rrule = 'RRULE:FREQ=';
    
    if (frequency === 'daily') rrule += 'DAILY';
    else if (frequency === 'weekly' || frequency === 'biweekly') rrule += 'WEEKLY';
    else if (frequency === 'monthly') rrule += 'MONTHLY';
    
    if (interval && interval > 1) {
      rrule += `;INTERVAL=${interval}`;
    }
    
    if (end_type === 'after_occurrences' && end_after_occurrences) {
      rrule += `;COUNT=${end_after_occurrences}`;
    } else if (end_type === 'on_date' && end_date) {
      const untilDate = new Date(end_date);
      rrule += `;UNTIL=${formatICSDate(untilDate)}`;
    }
    
    icsContent += `\n${rrule}`;
  }

  icsContent += `
END:VEVENT
END:VCALENDAR`;

  return icsContent;
}

// Download ICS file
export function downloadICSFile(event, language = 'en') {
  const icsContent = generateICSFile(event, language);
  const title = language === "en" ? event.title_en : (event.title_ar || event.title_en);
  
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = `${title.replace(/[^a-z0-9]/gi, '_')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Generate Google Calendar link
export function getGoogleCalendarLink(event, language = 'en') {
  const title = language === "en" ? event.title_en : (event.title_ar || event.title_en);
  const description = language === "en" ? event.description_en : (event.description_ar || event.description_en);
  const location = event.location || 'MAGR Masjid';
  
  const startDate = new Date(event.start_date);
  const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
  
  const formatGoogleDate = (date) => {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };
  
  const dates = `${formatGoogleDate(startDate)}/${formatGoogleDate(endDate)}`;
  
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details: description || '',
    location: location,
    dates: dates
  });
  
  // Add recurrence if applicable
  if (event.is_recurring && event.recurrence_pattern) {
    const { frequency, interval } = event.recurrence_pattern;
    let recur = 'RRULE:FREQ=';
    
    if (frequency === 'daily') recur += 'DAILY';
    else if (frequency === 'weekly' || frequency === 'biweekly') recur += 'WEEKLY';
    else if (frequency === 'monthly') recur += 'MONTHLY';
    
    if (interval && interval > 1) {
      recur += `;INTERVAL=${interval}`;
    }
    
    params.append('recur', recur);
  }
  
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Generate Outlook calendar link
export function getOutlookCalendarLink(event, language = 'en') {
  const title = language === "en" ? event.title_en : (event.title_ar || event.title_en);
  const description = language === "en" ? event.description_en : (event.description_ar || event.description_en);
  const location = event.location || 'MAGR Masjid';
  
  const startDate = new Date(event.start_date);
  const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
  
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: title,
    body: description || '',
    location: location,
    startdt: startDate.toISOString(),
    enddt: endDate.toISOString()
  });
  
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

// Generate Office 365 calendar link
export function getOffice365CalendarLink(event, language = 'en') {
  const title = language === "en" ? event.title_en : (event.title_ar || event.title_en);
  const description = language === "en" ? event.description_en : (event.description_ar || event.description_en);
  const location = event.location || 'MAGR Masjid';
  
  const startDate = new Date(event.start_date);
  const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
  
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: title,
    body: description || '',
    location: location,
    startdt: startDate.toISOString(),
    enddt: endDate.toISOString()
  });
  
  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`;
}

// Generate Yahoo calendar link
export function getYahooCalendarLink(event, language = 'en') {
  const title = language === "en" ? event.title_en : (event.title_ar || event.title_en);
  const description = language === "en" ? event.description_en : (event.description_ar || event.description_en);
  const location = event.location || 'MAGR Masjid';
  
  const startDate = new Date(event.start_date);
  const endDate = event.end_date ? new Date(event.end_date) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
  
  const formatYahooDate = (date) => {
    return format(date, "yyyyMMdd'T'HHmmss'Z'");
  };
  
  const params = new URLSearchParams({
    v: '60',
    title: title,
    desc: description || '',
    in_loc: location,
    st: formatYahooDate(startDate),
    et: formatYahooDate(endDate)
  });
  
  return `https://calendar.yahoo.com/?${params.toString()}`;
}