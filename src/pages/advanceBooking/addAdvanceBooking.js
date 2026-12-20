import { useCallback, useRef,useEffect, useState } from 'react';

// ** MUI Imports
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import MuiAlert from '@mui/material/Alert';
import FormControl from '@mui/material/FormControl';

import { useRouter } from 'next/router';
import { Autocomplete, useJsApiLoader } from '@react-google-maps/api';
import InputLabel from '@mui/material/InputLabel';
import CircularProgress from '@mui/material/CircularProgress';
import { appendAdvanceDutyDisclaimer } from 'src/utils/utils';
import {
    fetchManualAdvanceDutyById,
    assignManualAdvanceDuty,
} from 'src/apis/manualAdvanceDutyApis';
import {
    GOOGLE_MAPS_API_KEY,
    GOOGLE_MAPS_LIBRARIES,
    normalizeTimeForInput,
} from 'src/views/manual-advance-duty/constants';
import {
    buildDistanceLocationParam,
    computeEndDateFromDuration,
    createDebouncedDistanceLookup,
    formatDistanceText,
    formatDurationText,
} from 'src/apis/distanceApis';


const resolveCabCategoryId = (rawVehicleType, categories = []) => {
    if (!rawVehicleType || !Array.isArray(categories) || categories.length === 0) return '';

    const rawStr = String(rawVehicleType).trim();
    const byId = categories.find((v) => String(v.id) === rawStr);

    if (byId) return byId.id;

    const byName = categories.find(
        (v) => v.vehicle_type && v.vehicle_type.toLowerCase() === rawStr.toLowerCase()
    );

    return byName ? byName.id : '';
};


const AddAdvanceBooking = () => {
    const router = useRouter();
    const manualDutyId = router.isReady ? router.query?.manual_duty_id : null;
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const [vehicleCategories, setVehicleCategories] = useState([]);
    const [manualDutyLoading, setManualDutyLoading] = useState(false);
    const [manualDutyLoaded, setManualDutyLoaded] = useState(false);
    const [rawManualVehicleType, setRawManualVehicleType] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const geocodedDutyRef = useRef(false);
    const preloadedDistanceRef = useRef(false);
    const baseRouteRef = useRef(null);
    const distanceLookupRef = useRef(null);

    if (!distanceLookupRef.current) {
        distanceLookupRef.current = createDebouncedDistanceLookup(250);
    }

    useEffect(() => () => distanceLookupRef.current?.cancel(), []);

    const triggerRouteDistance = useCallback((origin, destination) => {
        if (!origin || !destination) return;

        distanceLookupRef.current.trigger(origin, destination, {
            onSuccess: (data) => {
                const distanceMeters = Number(data?.distance?.value);
                const distanceText = formatDistanceText(data?.distance);
                const durationSeconds = Number(data?.duration?.value);
                const durationText = formatDurationText(data?.duration);

                baseRouteRef.current = {
                    distanceMeters: Number.isFinite(distanceMeters) ? distanceMeters : null,
                    distanceText,
                    durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : null,
                    durationText,
                };

                setFormData((prev) => {
                    const isRoundTrip = String(prev.duty_type || '').trim().toLowerCase() === 'round trip';
                    const multiplier = isRoundTrip ? 2 : 1;

                    const scaledDistance =
                        Number.isFinite(distanceMeters) && distanceMeters > 0
                            ? formatDistanceText({ value: distanceMeters * multiplier })
                            : distanceText;

                    const scaledDurationSec =
                        Number.isFinite(durationSeconds) && durationSeconds > 0
                            ? durationSeconds * multiplier
                            : null;

                    const scaledDurationText =
                        scaledDurationSec !== null
                            ? formatDurationText({ value: scaledDurationSec })
                            : durationText;

                    return {
                        ...prev,
                        distance: scaledDistance || prev.distance,
                        estimatedTime: scaledDurationText || prev.estimatedTime,
                        enddate:
                            isRoundTrip && prev.return_date
                                ? `${prev.return_date}T23:59`
                                : prev.date && (scaledDurationText || scaledDurationSec !== null)
                                  ? computeEndDateFromDuration(prev.date, scaledDurationText, scaledDurationSec)
                                  : prev.enddate,
                    };
                });
            },
            onError: (err) => {
                console.error('Route distance error:', err);
                setErrorMessage(err?.message || 'Failed to calculate route distance');
            },
        });
    }, []);

    const { isLoaded: isGoogleMapsLoaded } = useJsApiLoader({
        id: 'script-loader',
        googleMapsApiKey: GOOGLE_MAPS_API_KEY,
        libraries: GOOGLE_MAPS_LIBRARIES,
    });

    const mapsReady =
        isGoogleMapsLoaded ||
        (typeof window !== 'undefined' && Boolean(window.google?.maps?.places));

    useEffect(() => {
        fetchVehicleCategories();
    }, []);
    

    const [formData, setFormData] = useState({
        title: '',
        message: '',
        notificationType: 2,
        image: null,
        mobileNumber: '',
        status: 1,
        pickup: '',
        pickupLat: '',
        pickupLng: '',
        drop: '',
        dropLat: '',
        dropLng: '',

        // Newly added fields
        date: '',
        enddate: '',
        fuel_type: '',
        cabCategory: '',
        commissionAmount: '',
        totalAmount: '',
        distance: '',
        estimatedTime: '',
        
        // Agent fields
        agent_name: '',
        agent_company: '',

        // Trip type & round trip fields
        duty_type: 'One Way',
        return_date: ''
    });

    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

    useEffect(() => {
        if (!router.isReady || !manualDutyId) return;

        let active = true;
        geocodedDutyRef.current = false;
        preloadedDistanceRef.current = false;
        setManualDutyLoading(true);

        const loadManualDuty = async () => {
            try {
                const res = await fetchManualAdvanceDutyById(manualDutyId);
                const duty = res?.data || res;

                if (!active || !duty) return;

                const bookingDate = duty.booking_date ? String(duty.booking_date).slice(0, 10) : '';
                const pickupTime = normalizeTimeForInput(duty.pickup_time) || '00:00';
                const formattedDate = bookingDate ? `${bookingDate}T${pickupTime}` : '';
                const rawVehicle = duty.vehicle_type || duty.driver_vehicle_type || '';
                const mobileValue = duty.customer_nos || duty.customer_whatsapp_nos || duty.agent_number || '';
                const agentNameValue = duty.agent_name || duty.staff_name || '';

                setRawManualVehicleType(rawVehicle);

                setFormData((prev) => ({
                    ...prev,
                    pickup: duty.pickup_location || prev.pickup,
                    drop: duty.drop_location || prev.drop,
                    mobileNumber: mobileValue || prev.mobileNumber,
                    date: formattedDate || prev.date,
                    agent_name: agentNameValue || prev.agent_name,
                    duty_type: duty.trip_type || prev.duty_type || 'One Way',
                    return_date: duty.return_date ? String(duty.return_date).slice(0, 10) : prev.return_date,
                }));

                setManualDutyLoaded(true);
            } catch (error) {
                console.error('Error loading manual advance duty:', error);
                if (active) {
                    setErrorMessage(error.message || 'Failed to load manual advance duty details');
                }
            } finally {
                if (active) {
                    setManualDutyLoading(false);
                }
            }
        };

        loadManualDuty();

        return () => {
            active = false;
        };
    }, [router.isReady, manualDutyId]);

    useEffect(() => {
        if (!rawManualVehicleType || vehicleCategories.length === 0) return;

        const matchedId = resolveCabCategoryId(rawManualVehicleType, vehicleCategories);

        if (matchedId) {
            setFormData((prev) => (prev.cabCategory ? prev : { ...prev, cabCategory: matchedId }));
        }
    }, [rawManualVehicleType, vehicleCategories]);

    useEffect(() => {
        if (
            !manualDutyId ||
            !manualDutyLoaded ||
            !mapsReady ||
            geocodedDutyRef.current ||
            typeof window === 'undefined' ||
            !window.google?.maps
        ) {
            return;
        }

        if (!formData.pickup && !formData.drop) return;

        geocodedDutyRef.current = true;
        const geocoder = new window.google.maps.Geocoder();

        const geocodeAddress = (address) =>
            new Promise((resolve) => {
                if (!address) {
                    resolve(null);

                    return;
                }

                geocoder.geocode({ address }, (results, status) => {
                    if (status === 'OK' && results?.[0]?.geometry?.location) {
                        resolve({
                            lat: results[0].geometry.location.lat(),
                            lng: results[0].geometry.location.lng(),
                        });
                    } else {
                        resolve(null);
                    }
                });
            });

        const resolveLocationsAndDistance = async () => {
            const pickupCoords =
                formData.pickupLat && formData.pickupLng
                    ? { lat: parseFloat(formData.pickupLat), lng: parseFloat(formData.pickupLng) }
                    : await geocodeAddress(formData.pickup);

            const dropCoords =
                formData.dropLat && formData.dropLng
                    ? { lat: parseFloat(formData.dropLat), lng: parseFloat(formData.dropLng) }
                    : await geocodeAddress(formData.drop);

            setFormData((prev) => ({
                ...prev,
                pickupLat: prev.pickupLat || pickupCoords?.lat || '',
                pickupLng: prev.pickupLng || pickupCoords?.lng || '',
                dropLat: prev.dropLat || dropCoords?.lat || '',
                dropLng: prev.dropLng || dropCoords?.lng || '',
            }));
        };

        resolveLocationsAndDistance();
    }, [
        manualDutyId,
        manualDutyLoaded,
        mapsReady,
        formData.pickup,
        formData.drop,
        formData.pickupLat,
        formData.pickupLng,
        formData.dropLat,
        formData.dropLng,
    ]);

    useEffect(() => {
        if (!manualDutyId || !manualDutyLoaded || preloadedDistanceRef.current) {
            return;
        }

        const origin = buildDistanceLocationParam(formData.pickup);
        const destination = buildDistanceLocationParam(formData.drop);

        if (!origin || !destination) {
            return;
        }

        preloadedDistanceRef.current = true;
        triggerRouteDistance(origin, destination);
    }, [
        manualDutyId,
        manualDutyLoaded,
        formData.pickup,
        formData.drop,
        triggerRouteDistance,
    ]);

    const handleCloseSnackbar = () => {
        setErrorMessage('');
        setSuccessMessage('');
    };

    const handleChange = (event) => {
  const { name, value, type, checked } = event.target;

  setFormData((prevData) => {
    const updatedData = {
      ...prevData,
      [name]: type === 'checkbox' ? checked : value,
    };

    if (name === 'return_date') {
      if (value && String(updatedData.duty_type || '').trim().toLowerCase() === 'round trip') {
        updatedData.enddate = `${value}T23:59`;
      } else if (updatedData.date && updatedData.estimatedTime) {
        updatedData.enddate = calculateEndDate(updatedData.date, updatedData.estimatedTime);
      }
    }

    if (name === 'duty_type') {
      const nextIsRoundTrip = String(value || '').trim().toLowerCase() === 'round trip';

      if (!nextIsRoundTrip) {
        updatedData.return_date = '';
      }

      if (baseRouteRef.current) {
        const multiplier = nextIsRoundTrip ? 2 : 1;
        const { distanceMeters, distanceText, durationSeconds, durationText } = baseRouteRef.current;

        if (Number.isFinite(distanceMeters) && distanceMeters > 0) {
          updatedData.distance = formatDistanceText({ value: distanceMeters * multiplier });
        } else if (distanceText) {
          updatedData.distance = distanceText;
        }

        if (Number.isFinite(durationSeconds) && durationSeconds > 0) {
          const scaledDurSec = durationSeconds * multiplier;
          const scaledDurText = formatDurationText({ value: scaledDurSec });

          updatedData.estimatedTime = scaledDurText;
          if (nextIsRoundTrip && updatedData.return_date) {
            updatedData.enddate = `${updatedData.return_date}T23:59`;
          } else if (updatedData.date) {
            updatedData.enddate = computeEndDateFromDuration(updatedData.date, scaledDurText, scaledDurSec);
          }
        } else if (durationText) {
          updatedData.estimatedTime = durationText;
        }
      } else if (nextIsRoundTrip && updatedData.return_date) {
        updatedData.enddate = `${updatedData.return_date}T23:59`;
      }
    }

    if (
      (name === 'date' || name === 'estimatedTime') &&
      updatedData.date &&
      updatedData.estimatedTime &&
      !(String(updatedData.duty_type || '').trim().toLowerCase() === 'round trip' && updatedData.return_date)
    ) {
      updatedData.enddate = calculateEndDate(updatedData.date, updatedData.estimatedTime);
    }

    return updatedData;
  });
};


 
    const fetchVehicleCategories = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/get-vehicle-categories`, {
        headers: {
          Authorization: `${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setVehicleCategories(data.data);
      }
    } catch (error) {
      console.error('Error fetching vehicle categories:', error);
    }
  }


    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);

        try {
            const isRoundTripPayload = String(formData.duty_type || '').trim().toLowerCase() === 'round trip';

            const payload = {
                ...formData,
                duty_type: formData.duty_type || 'One Way',
                return_date: isRoundTripPayload ? formData.return_date || null : null,
                message: appendAdvanceDutyDisclaimer(formData.message),
                ...(manualDutyId ? { manual_duty_id: Number(manualDutyId) || manualDutyId } : {}),
            };

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/createAdvanceTrip`, {
                method: 'POST',
                headers: {
                'Content-Type': 'application/json',
                    Authorization: `${token}`,
                },
                body: JSON.stringify(payload),
            });
            const data = await response.json();

            if (data.success) {
                const createdAdvanceId =
                    data?.data?.id ?? data?.id ?? data?.insertId ?? data?.advance_trip_id ?? null;

                if (manualDutyId && createdAdvanceId && !data?.manual_duty_updated) {
                    try {
                        await assignManualAdvanceDuty(manualDutyId, createdAdvanceId);
                    } catch (assignErr) {
                        console.error('Error linking manual duty assign_advance_duty_id:', assignErr);
                        setErrorMessage(
                            assignErr.message ||
                                'Advance duty created, but failed to save Assign ID on manual duty'
                        );
                        setSubmitting(false);

                        return;
                    }
                }

                setSuccessMessage(data.message);
                setTimeout(() => {
                    router.push(manualDutyId ? '/manual-advance-duty' : '/advanceBooking');
                }, 1000);
            } else {
                setErrorMessage(data.message);
            }
        } catch (error) {
            console.error('Error:', error);
            setErrorMessage('An error occurred. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const [pickupRef, setPickupRef] = useState(null);
    const [dropRef, setDropRef] = useState(null);

 const calculateEndDate = (startDateStr, durationStr) =>
  computeEndDateFromDuration(startDateStr, durationStr);

    const handlePlaceSelect = async (place, fieldName) => {
        if (!place?.geometry) return;

        const location = place.formatted_address || place.name;
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();

        const updatedForm = {
            ...formData,
            [fieldName]: location,
            [`${fieldName}Lat`]: lat,
            [`${fieldName}Lng`]: lng,
        };

        setFormData(updatedForm);

        const origin = buildDistanceLocationParam(updatedForm.pickup);
        const destination = buildDistanceLocationParam(updatedForm.drop);

        if (origin && destination) {
            triggerRouteDistance(origin, destination);
        }
    };


    const googleRef = useRef(null);
    const mapRef = useRef(null);
    const [googleLoaded, setGoogleLoaded] = useState(false);

    const onLoad = useCallback((mapInstance) => {
        mapRef.current = mapInstance;
        if (window.google) {
            googleRef.current = window.google;
            setGoogleLoaded(true);
        }
    }, []);

    const renderLocationField = (fieldName, label, autocompleteInstance, setAutocompleteInstance, isRequired = true) => {
        const textField = (
            <TextField
                label={label}
                name={fieldName}
                value={formData[fieldName]}
                onChange={handleChange}
                required={isRequired}
                fullWidth
            />
        );

        if (!mapsReady) {
            return textField;
        }

        return (
            <Autocomplete
                onLoad={(ref) => setAutocompleteInstance(ref)}
                onPlaceChanged={() => handlePlaceSelect(autocompleteInstance?.getPlace?.(), fieldName)}
            >
                {textField}
            </Autocomplete>
        );
    };

    return (
        <Card>
                <CardContent>
                    <Grid container spacing={6}>
                        <Grid item xs={6}>
                            <Typography variant="h6">Add Notification Message</Typography>
                        </Grid>
                        <Grid item xs={6} style={{ textAlign: 'right' }}>
                            <Button
                                variant="contained"
                                onClick={() =>
                                    router.push(manualDutyId ? '/manual-advance-duty' : '/trip-notifications')
                                }
                            >
                                Back
                            </Button>
                        </Grid>
                    </Grid>

                    {manualDutyId && (
                        <MuiAlert
                            severity="info"
                            sx={{ mt: 2, mb: 1 }}
                            icon={manualDutyLoading ? <CircularProgress size={18} /> : undefined}
                        >
                            {manualDutyLoading
                                ? `Loading Manual Advance Duty #${manualDutyId} details...`
                                : `Assigning Manual Advance Duty #${manualDutyId}.`}
                        </MuiAlert>
                    )}

                    <form onSubmit={handleSubmit}>
                        
                        <TextField
                            label="Title"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            required
                            fullWidth
                            margin="normal"
                        />
                        <TextField
                            label="Message"
                            name="message"
                            value={formData.message}
                            onChange={handleChange}
                            required
                            fullWidth
                            margin="normal"
                            multiline
                            rows={4}
                        />

                        {/* Agent Information Section */}
                        <Box sx={{ mt: 2 }}>
                            <Grid container spacing={2}>
                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Agent Name"
                                        name="agent_name"
                                        value={formData.agent_name}
                                        onChange={handleChange}
                                        required
                                        fullWidth
                                    />
                                </Grid>
                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Agent Company"
                                        name="agent_company"
                                        value={formData.agent_company}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </Grid>
                            </Grid>
                        </Box>

                        <Box sx={{ mt: 2 }}>
                            <Grid container spacing={2}>
                                <Grid item xs={12} md={4}>
                                    <FormControl fullWidth>
                                        <InputLabel id="duty-type-label">Trip Type</InputLabel>
                                        <Select
                                            labelId="duty-type-label"
                                            label="Trip Type"
                                            name="duty_type"
                                            value={formData.duty_type || 'One Way'}
                                            onChange={handleChange}
                                        >
                                            <MenuItem value="One Way">One Way</MenuItem>
                                            <MenuItem value="Round Trip">Round Trip</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>

                                {String(formData.duty_type || '').trim().toLowerCase() === 'round trip' && (
                                    <Grid item xs={12} md={4}>
                                        <TextField
                                            label="Return Date"
                                            name="return_date"
                                            type="date"
                                            value={formData.return_date}
                                            onChange={handleChange}
                                            fullWidth
                                            InputLabelProps={{ shrink: true }}
                                            inputProps={{ min: formData.date ? formData.date.slice(0, 10) : undefined }}
                                        />
                                    </Grid>
                                )}
                            </Grid>
                        </Box>

                        <Box sx={{ mt: 2 }}>
                            <Grid container spacing={2}>
                                <Grid item xs={12} md={3}>
                                    {renderLocationField('pickup', 'Pickup Location', pickupRef, setPickupRef)}
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    {renderLocationField(
                                        'drop',
                                        String(formData.duty_type || '').trim().toLowerCase() === 'round trip'
                                            ? 'Stop Point'
                                            : 'Drop Location',
                                        dropRef,
                                        setDropRef
                                    )}
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    <TextField
                                        label="Distance"
                                        name="distance"
                                        value={formData.distance}
                                        onChange={handleChange}
                                        fullWidth
                                        InputProps={{ readOnly: true }}
                                    />
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    <TextField
                                        label="Estimated Time"
                                        name="estimatedTime"
                                        value={formData.estimatedTime}
                                        onChange={handleChange}
                                        fullWidth
                                        InputProps={{ readOnly: true }}
                                    />
                                </Grid>
                            </Grid>
                        </Box>

                        <Box sx={{ mt: 2 }}>
                            <TextField
                                label="Mobile Number"
                                name="mobileNumber"
                                value={formData.mobileNumber}
                                onChange={handleChange}
                                required
                                fullWidth
                            />
                        </Box>

                        {/* === Additional Trip Fields === */}
                        <TextField
                            label="Date"
                            name="date"
                           type="datetime-local"
                            value={formData.date}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                        />
 <TextField
                            label="Estimated End date/time"
                            name="end_date"
                            type="text"
                            value={formData.enddate}
                           
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                        />
                        <Box sx={{ mt: 2 }}>
                            <Grid container spacing={2}>
                                {/* <Grid item xs={12} md={4}>
                                    <TextField
                                        label="Toll Tax"
                                        name="tollTax"
                                        type="number"
                                        value={formData.tollTax}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </Grid> */}

                                <Grid item xs={12} md={4}>
                                    <TextField
                                        label="Commission Amount"
                                        name="commissionAmount"
                                        type="number"
                                        value={formData.commissionAmount}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </Grid>

                                <Grid item xs={12} md={4}>
                                    <TextField
                                        label="Total Amount"
                                        name="totalAmount"
                                        type="number"
                                        value={formData.totalAmount}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </Grid>
                            </Grid>
                        </Box>

                        <Box sx={{ mt: 2 }}>
                            <Grid container spacing={2}>
                                <Grid item xs={12} md={6}>
                                    <FormControl
                                        fullWidth
                                        sx={{ mb: 2 }}
                                        >
                                        <InputLabel>Vehicle Type</InputLabel>
                                        <Select
                                            name="cabCategory"
                                            value={formData.cabCategory}
                                            label="Vehicle Type"
                                            onChange={handleChange}
                                        >
                                            {vehicleCategories.map(v => (
                                            (v.vehicle_type != 'Bike' && v.vehicle_type != 'AUTO' && v.vehicle_type != 'HatchBack' ) &&
                                            <MenuItem key={v.id} value={v.id}>
                                                {v.vehicle_type}
                                            </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Fuel Type"
                                        name="fuel_type"
                                        value={formData.fuel_type}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </Grid>
                            </Grid>
                        </Box>


                        <Button sx={{ mt: 3 }} variant="contained" color="primary" type="submit" disabled={submitting}>
                            {submitting ? 'Submitting...' : 'Submit'}
                        </Button>

                        {/* Snackbars */}
                        <Snackbar open={!!errorMessage} autoHideDuration={3000} onClose={handleCloseSnackbar}>
                            <MuiAlert elevation={6} variant="filled" onClose={handleCloseSnackbar} severity="error">
                                {errorMessage}
                            </MuiAlert>
                        </Snackbar>

                        <Snackbar open={!!successMessage} autoHideDuration={3000} onClose={handleCloseSnackbar}>
                            <MuiAlert elevation={6} variant="filled" onClose={handleCloseSnackbar} severity="success">
                                {successMessage}
                            </MuiAlert>
                        </Snackbar>
                    </form>
                </CardContent>
        </Card>
    );
};

export default AddAdvanceBooking;