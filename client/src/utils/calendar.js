// Client-side .ics (RFC 5545) invite generator for appointments. All times
// are emitted in UTC because the server stores appointment days and minutes
// in UTC, so the event lands at the correct hour in every timezone.

function icsEscape(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// Pure UTC date string ("YYYY-MM-DD") plus minutes since midnight -> an
// RFC 5545 UTC timestamp ("YYYYMMDDTHHMMSSZ"). Minute values past midnight
// roll over to the next calendar day.
function icsUtc(dateStr, minutes) {
  const dayOffset = Math.floor(minutes / 1440);
  const minuteOfDay = minutes % 1440;
  const day = new Date(`${dateStr}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + dayOffset);
  const iso = day.toISOString().slice(0, 10).replace(/-/g, '');
  const hh = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  const mm = String(minuteOfDay % 60).padStart(2, '0');
  return `${iso}T${hh}${mm}00Z`;
}

export function buildAppointmentIcs(appointment) {
  // The slot length travels with the populated doctor schedule when present;
  // 30 minutes is the platform default grid.
  const slotMinutes = appointment.doctor?.schedule?.slotMinutes ?? 30;
  const startMinute = appointment.startMinute ?? 540;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  const summaryParts = ['Hakim visit', appointment.doctor?.name ?? 'Doctor'];
  if (appointment.doctor?.specialty) summaryParts.push(`(${appointment.doctor.specialty})`);

  const descriptionParts = [];
  if (appointment.reason) descriptionParts.push(`Reason: ${appointment.reason}`);
  descriptionParts.push('Managed via Hakim - find the right doctor.');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hakim//Appointments//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:hakim-${appointment._id}@hakim.health`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsUtc(appointment.date, startMinute)}`,
    `DTEND:${icsUtc(appointment.date, startMinute + slotMinutes)}`,
    `SUMMARY:${icsEscape(summaryParts.join(' '))}`,
    `LOCATION:${icsEscape(appointment.doctor?.clinicAddress ?? '')}`,
    `DESCRIPTION:${icsEscape(descriptionParts.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  return `${lines.join('\r\n')}\r\n`;
}

// Builds the invite and triggers a browser download without any dependency.
export function downloadAppointmentIcs(appointment) {
  const blob = new Blob([buildAppointmentIcs(appointment)], {
    type: 'text/calendar;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `hakim-visit-${appointment.date}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
