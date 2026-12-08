import getFingerprint from 'src/utils/Fingerprint';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const getAuthHeaders = async () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const deviceId = await getFingerprint();

  return {
    'Content-Type': 'application/json',
    Authorization: token || '',
    'x-device-id': deviceId || ''
  };
};

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.append(key, String(value).trim());
    }
  });

  return searchParams.toString();
};

export const fetchWebsitePageviews = async (params = {}) => {
  const headers = await getAuthHeaders();
  const cleanParams = { ...params };

  if (cleanParams.device_type === 'all') {
    delete cleanParams.device_type;
  }

  const query = buildQueryString(cleanParams);
  const url = `${BASE_URL}/admin/website-pageviews${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers
  });

  let result = null;

  try {
    result = await response.json();
  } catch (err) {
    result = null;
  }

  if (!response.ok || (result && result.success === false)) {
    throw new Error(result?.message || `Failed to fetch website pageviews (${response.status})`);
  }

  return result;
};
