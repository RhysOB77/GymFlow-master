export type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  start_time?: string;
  end_time?: string;
  capacity?: number;
  created_by?: string;
};

export type EventForm = {
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  capacity: string;
};

export type Attendee = {
  user_id: string;
  registered_at: string;
  first_name: string;
  last_name: string;
};

export const emptyForm: EventForm = {
  title: '',
  description: '',
  start_time: '',
  end_time: '',
  capacity: '',
};

export const formatTime = (time?: string) => {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${m} ${ampm}`;
};