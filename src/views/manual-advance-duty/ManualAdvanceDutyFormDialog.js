import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  TextField,
  Typography,
  Paper,
  Box,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  IconButton,
  InputAdornment
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { Autocomplete as GooglePlacesAutocomplete, useJsApiLoader } from '@react-google-maps/api';
import {
  BRAND_COLORS,
  GOOGLE_MAPS_API_KEY,
  GOOGLE_MAPS_LIBRARIES,
  TRIP_TYPE_OPTIONS,
  COMMISSION_STATUS_OPTIONS,
  EMPTY_FORM_VALUES,
  sanitizeDigits,
  sanitizeDecimal,
  normalizeTimeForInput,
  toISTDateInputString,
  isDutyCancelled,
  detectDutyAddBy,
  getLoggedInStaffDefaults
} from './constants';

const DIGIT_ONLY_FIELDS = new Set([
  'customer_nos',
  'customer_whatsapp_nos',
  'driver_number',
  'agent_number'
]);

const DECIMAL_ONLY_FIELDS = new Set([
  'booking_amount',
  'advance_received',
  'commission_amount'
]);

const ALLOWED_NAV_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Escape',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End'
]);

const resolveVehicleCategoryValue = (rawVal, vehicleCategories = []) => {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return '';

  const strVal = String(rawVal).trim();
  const byId = vehicleCategories.find((v) => String(v.id) === strVal);

  if (byId) return String(byId.id);

  const byName = vehicleCategories.find(
    (v) => v.vehicle_type && v.vehicle_type.toLowerCase() === strVal.toLowerCase()
  );

  return byName ? String(byName.id) : strVal;
};

const normalizeCommissionStatus = (rawVal) => {
  if (!rawVal) return 'No';

  const lower = String(rawVal).trim().toLowerCase();

  if (lower === 'yes' || lower === 'received') return 'Yes';
  if (lower === 'no' || lower === 'pending') return 'No';

  return String(rawVal).trim();
};

const buildInitialFormState = (initialData, vehicleCategories = []) => {
  if (initialData) {
    const mapped = { ...EMPTY_FORM_VALUES };

    Object.keys(EMPTY_FORM_VALUES).forEach((key) => {
      const val = initialData[key];
      const strVal = val !== undefined && val !== null ? String(val) : '';

      if (DIGIT_ONLY_FIELDS.has(key)) {
        mapped[key] = sanitizeDigits(strVal);
      } else if (DECIMAL_ONLY_FIELDS.has(key)) {
        mapped[key] = sanitizeDecimal(strVal);
      } else if (key === 'vehicle_type' || key === 'driver_vehicle_type') {
        mapped[key] = resolveVehicleCategoryValue(strVal, vehicleCategories);
      } else if (key === 'commission_received_status') {
        mapped[key] = normalizeCommissionStatus(strVal);
      } else if (
        key === 'booking_date' ||
        key === 'return_date' ||
        key === 'receiving_date' ||
        key === 'commission_date'
      ) {
        mapped[key] = toISTDateInputString(strVal);
      } else if (key === 'pickup_time') {
        mapped[key] = normalizeTimeForInput(strVal);
      } else {
        mapped[key] = strVal;
      }
    });

    return mapped;
  }

  return { ...EMPTY_FORM_VALUES };
};

const SectionCard = ({ title,  children }) => (
  <Paper
    elevation={0}
    sx={{
      p: 3,
      mb: 2.5,
      backgroundColor: BRAND_COLORS.paper,
      border: `1px solid ${BRAND_COLORS.border}`,
      borderRadius: 2
    }}
  >
    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: BRAND_COLORS.primary, mb: 0.25 }}>
      {title}
    </Typography>
    <Grid container spacing={2.5}>
      {children}
    </Grid>
  </Paper>
);

const combineBookingDateTime = (bookingDate, pickupTime) => {
  if (!bookingDate) return '';

  const datePart = toISTDateInputString(bookingDate);
  const timePart = normalizeTimeForInput(pickupTime) || '00:00';

  return datePart ? `${datePart}T${timePart}` : '';
};

const ManualAdvanceDutyFormDialog = ({
  open,
  onClose,
  onSubmit,
  initialData = null,
  mode,
  vehicleCategories = [],
  submitting = false
}) => {
  const [formData, setFormData] = useState(() => buildInitialFormState(initialData, vehicleCategories));
  const pickupAutocompleteRef = useRef(null);
  const dropAutocompleteRef = useRef(null);
  const stopAutocompleteRef = useRef(null);

  const { isLoaded: isGoogleMapsLoaded } = useJsApiLoader({
    id: 'script-loader',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES
  });

  const mapsReady =
    isGoogleMapsLoaded || (typeof window !== 'undefined' && Boolean(window.google?.maps?.places));

  const isEdit = Boolean(initialData?.id);
  const isCancelledDuty = isDutyCancelled(initialData);
  const isRoundTrip = String(formData.trip_type || '').trim().toLowerCase() === 'round trip';
  const effectiveMode = mode || (isEdit ? 'edit' : 'add');
  const showBookingSections = effectiveMode === 'add' || effectiveMode === 'edit';
  const showDriverSections = effectiveMode === 'driver' || effectiveMode === 'edit';

  // Automatic Staff & Device Audit values (read-only / server-captured)
  const autoAuditInfo = useMemo(() => {
    if (isEdit && initialData) {
      return {
        staff_name: initialData.staff_name || '—',
        staff_id: initialData.staff_id || '—',
        duty_add_by: initialData.duty_add_by || '—',
        ip_or_mobile_name: initialData.ip_or_mobile_name || 'Auto-captured'
      };
    }

    const staffDefaults = getLoggedInStaffDefaults();

    return {
      staff_name: staffDefaults.staff_name || 'Auto (Logged-in user)',
      staff_id: staffDefaults.staff_id || 'Auto',
      duty_add_by: detectDutyAddBy(),
      ip_or_mobile_name: 'Auto-captured by server'
    };
  }, [isEdit, initialData]);

  // Ensure Google Places dropdown renders above MUI Dialog
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const style = document.createElement('style');
    style.innerHTML = `
      .pac-container {
        z-index: 2000 !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      if (document.head.contains(style)) {
        document.head.removeChild(style);
      }
    };
  }, []);

  useEffect(() => {
    if (open) {
      setFormData(buildInitialFormState(initialData, vehicleCategories));
    }
  }, [open, initialData, vehicleCategories]);

  const handleFieldChange = (name, value) => {
    let nextValue = value;

    if (DIGIT_ONLY_FIELDS.has(name)) {
      nextValue = sanitizeDigits(value);
    } else if (DECIMAL_ONLY_FIELDS.has(name)) {
      nextValue = sanitizeDecimal(value);
    }

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: nextValue
      };

      if (name === 'trip_type' && String(nextValue || '').trim().toLowerCase() !== 'round trip') {
        updated.stop_point = '';
        updated.return_date = '';
      }

      return updated;
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    handleFieldChange(name, value);
  };

  const handleBookingDateTimeChange = (e) => {
    const rawVal = e.target.value;

    if (!rawVal) {
      setFormData((prev) => ({
        ...prev,
        booking_date: '',
        pickup_time: ''
      }));

      return;
    }

    const [datePart = '', timePart = ''] = String(rawVal).split('T');

    setFormData((prev) => ({
      ...prev,
      booking_date: datePart,
      pickup_time: timePart.slice(0, 5)
    }));
  };

  const handleNumericKeyDown = (allowDecimal) => (e) => {
    if (e.ctrlKey || e.metaKey || ALLOWED_NAV_KEYS.has(e.key)) {
      return;
    }

    if (/^[0-9]$/.test(e.key)) {
      return;
    }

    if (allowDecimal && e.key === '.' && !String(e.target.value || '').includes('.')) {
      return;
    }

    e.preventDefault();
  };

  const handlePlaceSelect = (autocompleteRef, fieldName) => {
    const place = autocompleteRef.current?.getPlace?.();

    if (!place) return;

    const selectedAddress = place.formatted_address || place.name || '';

    if (selectedAddress) {
      handleFieldChange(fieldName, selectedAddress);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();

    if (isCancelledDuty) return;

    const payload = { ...formData };

    if (String(payload.trip_type || '').trim().toLowerCase() !== 'round trip') {
      payload.stop_point = '';
      payload.return_date = '';
    }

    if (!isEdit) {
      // Automatic Staff & Device Audit Details on create (IP auto-captured by backend)
      const staffDefaults = getLoggedInStaffDefaults();

      if (staffDefaults.staff_name) {
        payload.staff_name = staffDefaults.staff_name;
      }

      if (staffDefaults.staff_id) {
        payload.staff_id = staffDefaults.staff_id;
      }

      payload.duty_add_by = detectDutyAddBy();
    }

    onSubmit(payload);
  };

  const renderLocationInput = (fieldName, label, placeholder, autocompleteRef) => {
    const fieldElement = (
      <TextField
        fullWidth
        size="small"
        label={label}
        name={fieldName}
        value={formData[fieldName]}
        onChange={handleInputChange}
        placeholder={placeholder}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <LocationOnIcon fontSize="small" sx={{ color: BRAND_COLORS.primary }} />
            </InputAdornment>
          )
        }}
      />
    );

    if (!mapsReady) {
      return fieldElement;
    }

    return (
      <GooglePlacesAutocomplete
        onLoad={(ref) => {
          autocompleteRef.current = ref;
        }}
        onPlaceChanged={() => handlePlaceSelect(autocompleteRef, fieldName)}
      >
        {fieldElement}
      </GooglePlacesAutocomplete>
    );
  };

  const renderVehicleSelect = (fieldName, label, labelId) => {
    const currentValue = formData[fieldName] || '';

    const hasCurrentInOptions =
      !currentValue || vehicleCategories.some((v) => String(v.id) === String(currentValue));

    return (
      <FormControl fullWidth size="small">
        <InputLabel id={labelId}>{label}</InputLabel>
        <Select
          labelId={labelId}
          name={fieldName}
          value={currentValue}
          label={label}
          onChange={handleInputChange}
        >
          <MenuItem value="">
            <em>Select Vehicle Type</em>
          </MenuItem>
          {!hasCurrentInOptions && (
            <MenuItem value={currentValue}>{currentValue}</MenuItem>
          )}
          {vehicleCategories.map((v) => (
            <MenuItem key={v.id} value={String(v.id)}>
              {v.vehicle_type}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  };

  const hasCurrentTripTypeOption =
    !formData.trip_type || TRIP_TYPE_OPTIONS.includes(formData.trip_type);

  const hasCurrentCommissionOption =
    !formData.commission_received_status ||
    COMMISSION_STATUS_OPTIONS.includes(formData.commission_received_status);

  const dialogTitleText =
    effectiveMode === 'driver'
      ? `Driver & Commission Details (#${initialData?.id || ''})`
      : isEdit
        ? `Edit Manual Advance Duty (#${initialData.id})`
        : 'Add Manual Advance Duty';

  const submitButtonLabel =
    effectiveMode === 'driver'
      ? 'Save Driver Details'
      : isEdit
        ? 'Update Duty'
        : 'Submit';

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      disableEnforceFocus
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontWeight: 700,
          color: BRAND_COLORS.textPrimary,
          borderBottom: `1px solid ${BRAND_COLORS.border}`,
          pb: 1.5
        }}
      >
        <span>{dialogTitleText}</span>
        <IconButton
          size="small"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close dialog"
          sx={{
            backgroundColor: BRAND_COLORS.background,
            '&:hover': { backgroundColor: BRAND_COLORS.primaryLight }
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleFormSubmit}>
        <DialogContent
          dividers
          sx={{
            pt: 2.5,
            backgroundColor: BRAND_COLORS.background
          }}
        >
          {showBookingSections && (
            <>
              {/* 1. Booking & Customer Details */}
              <SectionCard
                title="1. Booking & Customer Details"
              >
                <Grid item xs={12} sm={6} md={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="trip-type-label">TRIP TYPE</InputLabel>
                    <Select
                      labelId="trip-type-label"
                      name="trip_type"
                      value={formData.trip_type || ''}
                      label="TRIP TYPE"
                      onChange={handleInputChange}
                    >
                      <MenuItem value="">
                        <em>Select Trip Type</em>
                      </MenuItem>
                      {!hasCurrentTripTypeOption && (
                        <MenuItem value={formData.trip_type}>{formData.trip_type}</MenuItem>
                      )}
                      {TRIP_TYPE_OPTIONS.map((opt) => (
                        <MenuItem key={opt} value={opt}>
                          {opt}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="datetime-local"
                    label="BOOKING DATE & TIME"
                    name="booking_datetime"
                    value={combineBookingDateTime(formData.booking_date, formData.pickup_time)}
                    onChange={handleBookingDateTimeChange}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="CUSTOMER NAME"
                    name="customer_name"
                    value={formData.customer_name}
                    onChange={handleInputChange}
                    placeholder="Full name"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="tel"
                    label="CUSTOMER NOS"
                    name="customer_nos"
                    value={formData.customer_nos}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(false)}
                    inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                    placeholder="Digits only"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="tel"
                    label="CUSTOMER WHATSAPP NOS"
                    name="customer_whatsapp_nos"
                    value={formData.customer_whatsapp_nos}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(false)}
                    inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                    placeholder="Digits only"
                  />
                </Grid>

                <Grid item xs={12} md={4}>
                  {renderLocationInput(
                    'pickup_location',
                    'PICKUP LOCATION',
                    'Search pickup on Google Maps',
                    pickupAutocompleteRef
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  {renderLocationInput(
                    'drop_location',
                    'DROP LOCATION',
                    'Search drop on Google Maps',
                    dropAutocompleteRef
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  {renderVehicleSelect('vehicle_type', 'VEHICLE TYPE ', 'booked-vehicle-type-label')}
                </Grid>

                {isRoundTrip && (
                  <>
                    <Grid item xs={12} md={8}>
                      {renderLocationInput(
                        'stop_point',
                        'STOP POINT',
                        'Search stop point on Google Maps',
                        stopAutocompleteRef
                      )}
                    </Grid>

                    <Grid item xs={12} sm={6} md={4}>
                      <TextField
                        fullWidth
                        size="small"
                        type="date"
                        label="RETURN DATE"
                        name="return_date"
                        value={formData.return_date}
                        onChange={handleInputChange}
                        InputLabelProps={{ shrink: true }}
                        inputProps={{ min: formData.booking_date || undefined }}
                      />
                    </Grid>
                  </>
                )}
              </SectionCard>

              {/* 2. Payment & Advance Details */}
              <SectionCard
                title="2. Payment & Advance Details"
              >
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="text"
                    label="BOOKING AMOUNT"
                    name="booking_amount"
                    value={formData.booking_amount}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(true)}
                    inputProps={{ inputMode: 'decimal' }}
                    placeholder="0.00"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="text"
                    label="ADVANCE RECEIVED"
                    name="advance_received"
                    value={formData.advance_received}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(true)}
                    inputProps={{ inputMode: 'decimal' }}
                    placeholder="0.00"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    label="RECEIVER BANK"
                    name="receiver_bank"
                    value={formData.receiver_bank}
                    onChange={handleInputChange}
                    placeholder="Bank / UPI account"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="RECEIVING DATE"
                    name="receiving_date"
                    value={formData.receiving_date}
                    onChange={handleInputChange}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    multiline
                    minRows={2}
                    label="REMARK"
                    name="remark"
                    value={formData.remark}
                    onChange={handleInputChange}
                    placeholder="Enter booking / payment remark"
                  />
                </Grid>
              </SectionCard>
            </>
          )}

          {showDriverSections && (
            <>
              {/* 3. Driver & Agent Details */}
              <SectionCard
                title="3. Driver & Agent Details"
              >
                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="DRIVER NAME"
                    name="driver_name"
                    value={formData.driver_name}
                    onChange={handleInputChange}
                    placeholder="Driver full name"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="tel"
                    label="DRIVER NUMBER"
                    name="driver_number"
                    value={formData.driver_number}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(false)}
                    inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                    placeholder="Digits only"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  {renderVehicleSelect(
                    'driver_vehicle_type',
                    'VEHICLE TYPE (Driver/Assigned)',
                    'driver-vehicle-type-label'
                  )}
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="VEHICLE NOS"
                    name="vehicle_nos"
                    value={formData.vehicle_nos}
                    onChange={handleInputChange}
                    placeholder="e.g. PB02AB1234"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    type="tel"
                    label="AGENT NUMBER"
                    name="agent_number"
                    value={formData.agent_number}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(false)}
                    inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                    placeholder="Digits only"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="BY APP"
                    name="by_app"
                    value={formData.by_app}
                    onChange={handleInputChange}
                    placeholder="e.g. BookFast, WhatsApp"
                  />
                </Grid>
              </SectionCard>

              {/* 4. Commission Details */}
              <SectionCard
                title="4. Commission Details"
              >
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="text"
                    label="COMMISSION AMT"
                    name="commission_amount"
                    value={formData.commission_amount}
                    onChange={handleInputChange}
                    onKeyDown={handleNumericKeyDown(true)}
                    inputProps={{ inputMode: 'decimal' }}
                    placeholder="0.00"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="commission-received-status-label">COMMISSION RECEIVED</InputLabel>
                    <Select
                      labelId="commission-received-status-label"
                      name="commission_received_status"
                      value={formData.commission_received_status || 'No'}
                      label="COMMISSION RECEIVED"
                      onChange={handleInputChange}
                    >
                      {!hasCurrentCommissionOption && (
                        <MenuItem value={formData.commission_received_status}>
                          {formData.commission_received_status}
                        </MenuItem>
                      )}
                      {COMMISSION_STATUS_OPTIONS.map((opt) => (
                        <MenuItem key={opt} value={opt}>
                          {opt}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    label="COMMISSION RECEIVED ACCOUNT"
                    name="commission_received_account"
                    value={formData.commission_received_account}
                    onChange={handleInputChange}
                    placeholder="Account / UPI"
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="DATE (Commission Date)"
                    name="commission_date"
                    value={formData.commission_date}
                    onChange={handleInputChange}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    multiline
                    minRows={2}
                    label="DRIVER / COMMISSION REMARK"
                    name="driver_remark"
                    value={formData.driver_remark}
                    onChange={handleInputChange}
                    placeholder="Enter driver / commission remark"
                  />
                </Grid>
              </SectionCard>
            </>
          )}

        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${BRAND_COLORS.border}` }}>
          <Button onClick={onClose} color="secondary" variant="outlined" disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" color="primary" disabled={submitting || isCancelledDuty}>
            {submitting ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              submitButtonLabel
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ManualAdvanceDutyFormDialog;
