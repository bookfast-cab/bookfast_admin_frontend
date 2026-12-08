export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

export const GOOGLE_MAPS_LIBRARIES = ['places', 'drawing'];

export const BRAND_COLORS = {
  primary: '#2563eb',
  primaryLight: '#dbeafe',
  secondary: '#64748b',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#06b6d4',
  background: '#f8fafc',
  paper: '#ffffff',
  textPrimary: '#1e293b',
  textSecondary: '#64748b',
  border: '#e2e8f0'
};

export const BY_APP_OPTIONS = ['BookFast', 'WhatsApp', 'Direct Call', 'Website', 'Agent', 'Other'];

export const TRIP_TYPE_OPTIONS = ['One Way', 'Round Trip', 'Tour'];

export const COMMISSION_STATUS_OPTIONS = ['Yes', 'No'];

export const DUTY_ADD_BY_OPTIONS = ['Desktop', 'Mobile'];

export const DATE_FIELD_OPTIONS = [
  { value: 'booking_date', label: 'Booking Date' },
  { value: 'create_date', label: 'Create Date' },
  { value: 'receiving_date', label: 'Receiving Date' },
  { value: 'commission_date', label: 'Commission Date' }
];

export const EMPTY_FORM_VALUES = {
  trip_type: '',
  booking_date: '',
  pickup_time: '',
  return_date: '',
  customer_name: '',
  customer_nos: '',
  customer_whatsapp_nos: '',
  pickup_location: '',
  drop_location: '',
  stop_point: '',
  vehicle_type: '',
  booking_amount: '',
  advance_received: '',
  receiver_bank: '',
  receiving_date: '',
  remark: '',
  driver_name: '',
  driver_number: '',
  driver_vehicle_type: '',
  vehicle_nos: '',
  agent_number: '',
  by_app: '',
  commission_amount: '',
  commission_received_status: 'No',
  commission_received_account: '',
  commission_date: '',
  driver_remark: ''
};

export const sanitizeDigits = (value) => {
  if (value === undefined || value === null) return '';

  return String(value).replace(/\D/g, '');
};

export const sanitizeDecimal = (value) => {
  if (value === undefined || value === null) return '';

  const cleaned = String(value).replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');

  if (parts.length <= 1) return cleaned;

  return `${parts[0]}.${parts.slice(1).join('')}`;
};

export const detectDutyAddBy = () => {
  if (typeof window === 'undefined') return 'Desktop';

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isMobileUa = /android|iphone|ipad|ipod|mobile|blackberry|iemobile|opera mini/i.test(ua);
  const isMobileViewport = window.innerWidth < 768;

  return isMobileUa || isMobileViewport ? 'Mobile' : 'Desktop';
};

export const getLoggedInStaffDefaults = () => {
  if (typeof window === 'undefined') {
    return { staff_name: '', staff_id: '' };
  }

  try {
    const rawUser = localStorage.getItem('user');

    if (!rawUser) return { staff_name: '', staff_id: '' };

    const user = JSON.parse(rawUser);

    return {
      staff_name: user?.name || user?.username || '',
      staff_id: user?.id !== undefined && user?.id !== null ? String(user.id) : ''
    };
  } catch (_) {
    return { staff_name: '', staff_id: '' };
  }
};

export const getVehicleTypeLabel = (value, vehicleCategories = []) => {
  if (value === undefined || value === null || String(value).trim() === '') return '—';

  const strVal = String(value).trim();
  const match = vehicleCategories.find((v) => String(v.id) === strVal);

  return match?.vehicle_type || strVal;
};

export const formatCurrency = (val) => {
  if (val === undefined || val === null || val === '') return '—';

  const num = Number(val);

  if (!Number.isFinite(num)) return String(val);

  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

export const toISTDateInputString = (val) => {
  if (!val) return '';

  const raw = String(val).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const ddmmyyyyMatch = raw.match(/^(\d{2})[-/](\d{2})[-/](\d{4})(?:\s.*)?$/);

  if (ddmmyyyyMatch) {
    return `${ddmmyyyyMatch[3]}-${ddmmyyyyMatch[2]}-${ddmmyyyyMatch[1]}`;
  }

  const d = new Date(raw);

  if (Number.isNaN(d.getTime())) {
    return raw.slice(0, 10);
  }

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
};

export const formatDateOnly = (val) => {
  if (!val) return '—';

  const str = toISTDateInputString(val);
  const parts = str.split('-');

  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }

  return str;
};

export const normalizeTimeForInput = (val) => {
  if (!val) return '';

  const str = String(val).trim();

  const match12h = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);

  if (match12h) {
    let hours = parseInt(match12h[1], 10);
    const minutes = match12h[2];
    const period = match12h[3].toUpperCase();

    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }

  const match24h = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (match24h) {
    const hours = String(parseInt(match24h[1], 10)).padStart(2, '0');

    return `${hours}:${match24h[2]}`;
  }

  return '';
};

export const formatTimeDisplay = (val) => {
  if (!val) return '—';

  const str = String(val).trim();
  const match24h = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (match24h) {
    const rawHours = parseInt(match24h[1], 10);
    const minutes = match24h[2];

    if (rawHours >= 0 && rawHours <= 23) {
      const period = rawHours >= 12 ? 'PM' : 'AM';
      const displayHour = rawHours % 12 === 0 ? 12 : rawHours % 12;

      return `${String(displayHour).padStart(2, '0')}:${minutes} ${period}`;
    }
  }

  return str;
};

export const isDutyCancelled = (duty) => {
  if (!duty) return false;

  const status = String(duty.status || '').trim().toLowerCase();

  return (
    Number(duty.is_cancelled) === 1 ||
    Boolean(duty.cancelled_at) ||
    status === 'cancelled' ||
    status === 'canceled'
  );
};

export const getCommissionStatusColor = (status) => {
  switch (String(status || '').toLowerCase()) {
    case 'yes':
    case 'received':
      return 'success';
    case 'partial':
      return 'warning';
    case 'no':
    case 'pending':
      return 'error';
    default:
      return 'default';
  }
};
