const rawBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  '';

const BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const DISTANCE_API_KEY =
  process.env.NEXT_PUBLIC_DISTANCE_API_KEY || '';

const getDistanceErrorMessage = (status, result) => {
  if (status === 429) {
    return 'Too many requests, please try again shortly.';
  }

  if (result?.message) {
    return result.message;
  }

  if (status === 400) {
    return 'Origin and destination are required to calculate route distance.';
  }

  if (status === 401 || status === 403) {
    return 'Distance API authorization failed or origin is not allowed.';
  }

  if (status === 404) {
    return 'No route found between the selected pickup and drop locations.';
  }

  return `Failed to fetch route distance (${status})`;
};

const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const COORD_PAIR_REGEX = /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/;

const isIpAddress = (value) => {
  if (!value) return false;

  if (IPV4_REGEX.test(value)) {
    return true;
  }

  const colonCount = (value.match(/:/g) || []).length;

  return colonCount >= 2 && /^[0-9a-fA-F:]+$/.test(value);
};

export const isValidLocationAddress = (value) => {
  if (value === undefined || value === null) return false;

  const clean = String(value).trim();

  if (!clean) return false;

  if (isIpAddress(clean) || COORD_PAIR_REGEX.test(clean)) {
    return false;
  }

  return true;
};

export const buildDistanceLocationParam = (address) => {
  if (!isValidLocationAddress(address)) {
    return '';
  }

  return String(address).trim();
};

export const formatDistanceText = (distanceObj) => {
  if (distanceObj?.text) {
    return distanceObj.text;
  }

  const meters = Number(distanceObj?.value);

  if (Number.isFinite(meters) && meters >= 0) {
    const km = meters / 1000;

    return `${Number.isInteger(km) ? km : km.toFixed(1)} km`;
  }

  return '';
};

export const formatDurationText = (durationObj) => {
  if (durationObj?.text) {
    return durationObj.text;
  }

  const seconds = Number(durationObj?.value);

  if (Number.isFinite(seconds) && seconds >= 0) {
    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > 0 && minutes > 0) {
      return `${hours} hours ${minutes} mins`;
    }

    if (hours > 0) {
      return `${hours} hours`;
    }

    return `${minutes} mins`;
  }

  return '';
};

export const computeEndDateFromDuration = (startDateStr, durationText, durationSeconds) => {
  if (!startDateStr || (!durationText && !Number.isFinite(Number(durationSeconds)))) {
    return '';
  }

  const startDate = new Date(startDateStr);

  if (Number.isNaN(startDate.getTime())) {
    return '';
  }

  let minutesToAdd = 0;

  if (durationSeconds !== undefined && durationSeconds !== null && durationSeconds !== '') {
    const secondsNum = Number(durationSeconds);

    if (Number.isFinite(secondsNum) && secondsNum >= 0) {
      minutesToAdd = Math.round(secondsNum / 60);
    }
  }

  if (minutesToAdd === 0 && durationText) {
    const hourMinRegex = /(\d+)\s*hour[s]?\s*(\d+)?\s*min[s]?/i;
    const hourOnlyRegex = /(\d+)\s*hour[s]?/i;
    const minOnlyRegex = /(\d+)\s*min[s]?/i;

    if (hourMinRegex.test(durationText)) {
      const match = durationText.match(hourMinRegex);
      minutesToAdd = parseInt(match[1], 10) * 60 + parseInt(match[2] || '0', 10);
    } else if (hourOnlyRegex.test(durationText)) {
      const match = durationText.match(hourOnlyRegex);
      minutesToAdd = parseInt(match[1], 10) * 60;
    } else if (minOnlyRegex.test(durationText)) {
      const match = durationText.match(minOnlyRegex);
      minutesToAdd = parseInt(match[1], 10);
    }
  }

  startDate.setMinutes(startDate.getMinutes() + minutesToAdd);

  const yyyy = startDate.getFullYear();
  const mm = String(startDate.getMonth() + 1).padStart(2, '0');
  const dd = String(startDate.getDate()).padStart(2, '0');
  const hh = String(startDate.getHours()).padStart(2, '0');
  const mi = String(startDate.getMinutes()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
};

export const fetchRouteDistance = async (origin, destination, options = {}) => {
  const cleanOrigin = buildDistanceLocationParam(origin);
  const cleanDestination = buildDistanceLocationParam(destination);

  if (!cleanOrigin || !cleanDestination) {
    return null;
  }

  const query = `origin=${encodeURIComponent(cleanOrigin)}&destination=${encodeURIComponent(cleanDestination)}`;
  const url = `${BASE_URL}/api/distance?${query}`;

  const headers = {
    Accept: 'application/json'
  };

  if (DISTANCE_API_KEY) {
    headers['x-api-key'] = DISTANCE_API_KEY;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers,
    signal: options.signal
  });

  let result = null;

  try {
    result = await response.json();
  } catch (err) {
    result = null;
  }

  if (!response.ok || (result && result.success === false)) {
    const error = new Error(getDistanceErrorMessage(response.status, result));
    error.status = response.status;
    error.data = result;
    throw error;
  }

  return result?.data || result;
};

export const createDebouncedDistanceLookup = (delayMs = 250) => {
  let timerId = null;
  let controller = null;

  const cancel = () => {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }

    if (controller) {
      controller.abort();
      controller = null;
    }
  };

  const trigger = (origin, destination, callbacks = {}) => {
    const cleanOrigin = buildDistanceLocationParam(origin);
    const cleanDestination = buildDistanceLocationParam(destination);

    cancel();

    if (!cleanOrigin || !cleanDestination) {
      return;
    }

    timerId = setTimeout(async () => {
      const currentController = typeof AbortController !== 'undefined' ? new AbortController() : null;
      controller = currentController;

      try {
        const data = await fetchRouteDistance(cleanOrigin, cleanDestination, {
          signal: currentController?.signal
        });

        if (currentController?.signal?.aborted) {
          return;
        }

        if (data && typeof callbacks.onSuccess === 'function') {
          callbacks.onSuccess(data);
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }

        if (typeof callbacks.onError === 'function') {
          callbacks.onError(err);
        }
      } finally {
        if (controller === currentController) {
          controller = null;
        }
      }
    }, delayMs);
  };

  return { trigger, cancel };
};

export const fetchTripRouteEstimate = async ({
  origin,
  destination,
  stop = '',
  isRoundTrip = false,
  signal,
}) => {
  const cleanOrigin = buildDistanceLocationParam(origin);
  const cleanDestination = buildDistanceLocationParam(destination);
  const cleanStop = isRoundTrip ? buildDistanceLocationParam(stop) : '';

  if (!cleanOrigin || !cleanDestination) {
    return null;
  }

  if (isRoundTrip && cleanStop) {
    const [leg1, leg2] = await Promise.all([
      fetchRouteDistance(cleanOrigin, cleanStop, { signal }),
      fetchRouteDistance(cleanStop, cleanDestination, { signal }),
    ]);

    const d1 = Number(leg1?.distance?.value) || 0;
    const d2 = Number(leg2?.distance?.value) || 0;
    const t1 = Number(leg1?.duration?.value) || 0;
    const t2 = Number(leg2?.duration?.value) || 0;

    const totalDistanceMeters = d1 + d2;
    const totalDurationSeconds = t1 + t2;

    return {
      distanceMeters: totalDistanceMeters,
      durationSeconds: totalDurationSeconds,
      distanceText: formatDistanceText({ value: totalDistanceMeters }),
      durationText: formatDurationText({ value: totalDurationSeconds }),
    };
  }

  const singleLeg = await fetchRouteDistance(cleanOrigin, cleanDestination, { signal });

  if (!singleLeg) {
    return null;
  }

  const multiplier = isRoundTrip ? 2 : 1;
  const rawDistance = Number(singleLeg?.distance?.value);
  const rawDuration = Number(singleLeg?.duration?.value);

  const totalDistanceMeters =
    Number.isFinite(rawDistance) && rawDistance > 0 ? rawDistance * multiplier : null;

  const totalDurationSeconds =
    Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration * multiplier : null;

  return {
    distanceMeters: totalDistanceMeters,
    durationSeconds: totalDurationSeconds,
    distanceText:
      totalDistanceMeters !== null
        ? formatDistanceText({ value: totalDistanceMeters })
        : formatDistanceText(singleLeg?.distance),
    durationText:
      totalDurationSeconds !== null
        ? formatDurationText({ value: totalDurationSeconds })
        : formatDurationText(singleLeg?.duration),
  };
};
