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
    throw new Error(result?.message || fallbackErrorMessage || `Request failed (${response.status})`);
  }

  return result;
};

export const fetchManualAdvanceDuties = async (params = {}) => {
  const headers = await getAuthHeaders(true);
  const query = buildQueryString(params);
  const url = `${BASE_URL}/admin/manual-advance-duties${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers
  });

  return parseJsonResponse(response, 'Failed to fetch manual advance duties');
};

export const fetchManualAdvanceDutyById = async (id) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}`, {
    method: 'GET',
    headers
  });

  return parseJsonResponse(response, 'Failed to fetch manual advance duty');
};

export const createManualAdvanceDuty = async (payload) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  return parseJsonResponse(response, 'Failed to create manual advance duty');
};

export const updateManualAdvanceDuty = async (id, payload) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload)
  });

  return parseJsonResponse(response, 'Failed to update manual advance duty');
};

export const deleteManualAdvanceDuty = async (id) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}`, {
    method: 'DELETE',
    headers
  });

  return parseJsonResponse(response, 'Failed to delete manual advance duty');
};

export const exportManualAdvanceDutiesCsv = async (params = {}) => {
  const headers = await getAuthHeaders(false);
  const query = buildQueryString(params);
  const url = `${BASE_URL}/admin/manual-advance-duties/export${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers
  });

  if (!response.ok) {
    let message = 'Failed to export manual advance duties';

    try {
      const errJson = await response.json();
      if (errJson?.message) message = errJson.message;
    } catch (_) {}

    throw new Error(message);
  }

  return response.blob();
};

export const fetchVehicleCategoryOptions = async () => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/get-vehicle-categories`, {
    method: 'GET',
    headers
  });

  return parseJsonResponse(response, 'Failed to fetch vehicle categories');
};

const sendManualAdvanceDutyWhatsapp = async (id, actionPath, fallbackErrorMessage) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}/${actionPath}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({})
  });

  return parseJsonResponse(response, fallbackErrorMessage);
};

export const sendManualAdvanceDutyCustomerWhatsapp = async (id) =>
  sendManualAdvanceDutyWhatsapp(
    id,
    'send-customer-whatsapp',
    'Failed to send customer WhatsApp message'
  );

export const sendManualAdvanceDutyDriverWhatsapp = async (id) =>
  sendManualAdvanceDutyWhatsapp(
    id,
    'send-driver-whatsapp',
    'Failed to send driver WhatsApp message to customer'
  );

export const assignManualAdvanceDuty = async (id, assignId) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}/assign`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ assign_advance_duty_id: assignId })
  });

  return parseJsonResponse(response, 'Failed to save assigned advance duty ID');
};

export const cancelManualAdvanceDuty = async (id, reason = '') => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}/cancel`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ cancel_reason: reason })
  });

  return parseJsonResponse(response, 'Failed to cancel manual advance duty');
};

export const sendManualAdvanceDutyMsgToDriver = async (id, amount) => {
  const headers = await getAuthHeaders(true);

  const response = await fetch(`${BASE_URL}/admin/manual-advance-duties/${id}/send-msg-to-driver`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ amount: Number(amount) })
  });

  return parseJsonResponse(response, 'Failed to send WhatsApp message to driver');
};
