import getFingerprint from 'src/utils/Fingerprint';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const getAuthHeaders = async (includeJsonContentType = true) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const deviceId = await getFingerprint();

  const headers = {
    Authorization: token || '',
    'x-device-id': deviceId || ''
  };

  if (includeJsonContentType) {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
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

const parseJsonResponse = async (response, fallbackErrorMessage) => {
  let result = null;

  try {
    result = await response.json();
  } catch (err) {
    result = null;
  }

  if (!response.ok || (result && result.success === false)) {
    const error = new Error(
      result?.message || result?.error?.message || fallbackErrorMessage || `Request failed (${response.status})`
    );

    error.status = response.status;
    throw error;
  }

  return result;
};

export const fetchCallMaskingList = async (params = {}) => {
  const headers = await getAuthHeaders(true);
  const query = buildQueryString(params);
  const url = `${BASE_URL}/admin/call-masking${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers
  });

  return parseJsonResponse(response, 'Failed to fetch call masking list');
};

export const fetchCallMaskingById = async (id) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/call-masking/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers
  });

  return parseJsonResponse(response, 'Failed to fetch call masking session details');
};

export const assignCallMasking = async (payload) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/call-masking/assign`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  return parseJsonResponse(response, 'Failed to assign call masking number');
};

export const releaseCallMasking = async (id) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/call-masking/${id}/release`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({})
  });

  return parseJsonResponse(response, 'Failed to release call masking number');
};

export const fetchCallMaskingLogs = async (params = {}) => {
  const headers = await getAuthHeaders(true);
  const query = buildQueryString(params);
  const url = `${BASE_URL}/admin/call-masking/call-logs${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers
  });

  return parseJsonResponse(response, 'Failed to fetch call masking logs');
};

export const fetchCallMaskingRecording = async (callSid) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(
    `${BASE_URL}/admin/call-masking/calls/${encodeURIComponent(callSid)}/recording`,
    {
      method: 'GET',
      headers
    }
  );

  return parseJsonResponse(response, 'Failed to fetch call recording');
};

