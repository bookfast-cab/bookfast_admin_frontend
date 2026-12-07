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
        agent_company: ''
    });

    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

    useEffect(() => {
        if (!router.isReady || !manualDutyId) return;

        let active = true;
        geocodedDutyRef.current = false;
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

            if (pickupCoords && dropCoords) {
                const service = new window.google.maps.DistanceMatrixService();

                service.getDistanceMatrix(
                    {
                        origins: [pickupCoords],
                        destinations: [dropCoords],
                        travelMode: window.google.maps.TravelMode.DRIVING,
                        unitSystem: window.google.maps.UnitSystem.METRIC,
                    },
                    (response, status) => {
                        if (status === 'OK') {
                            const element = response?.rows?.[0]?.elements?.[0];
                            if (element?.status === 'OK') {
                                setFormData((prev) => {
                                    const durationText = element.duration?.text || '';

                                    return {
                                        ...prev,
                                        distance: element.distance?.text || prev.distance,
                                        estimatedTime: durationText || prev.estimatedTime,
                                        enddate:
                                            prev.date && durationText
                                                ? calculateEndDate(prev.date, durationText)
                                                : prev.enddate,
                                    };
                                });
                            }
                        }
                    }
                );
            }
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

    if (
      (name === 'date' || name === 'estimatedTime') &&
      updatedData.date &&
      updatedData.estimatedTime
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
            const payload = {
                ...formData,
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

 const calculateEndDate = (startDateStr, durationStr) => {
  if (!startDateStr || !durationStr) return '';

  const startDate = new Date(startDateStr);

  let minutesToAdd = 0;

  const hourMinRegex = /(\d+)\s*hour[s]?\s*(\d+)?\s*min[s]?/i;
  const hourOnlyRegex = /(\d+)\s*hour[s]?/i;
  const minOnlyRegex = /(\d+)\s*min[s]?/i;

  if (hourMinRegex.test(durationStr)) {
    const match = durationStr.match(hourMinRegex);
    minutesToAdd = parseInt(match[1]) * 60 + parseInt(match[2] || '0');
  } else if (hourOnlyRegex.test(durationStr)) {
    const match = durationStr.match(hourOnlyRegex);
    minutesToAdd = parseInt(match[1]) * 60;
  } else if (minOnlyRegex.test(durationStr)) {
    const match = durationStr.match(minOnlyRegex);
    minutesToAdd = parseInt(match[1]);
  }

  startDate.setMinutes(startDate.getMinutes() + minutesToAdd);

  const yyyy = startDate.getFullYear();
  const mm = String(startDate.getMonth() + 1).padStart(2, '0');
  const dd = String(startDate.getDate()).padStart(2, '0');
  const hh = String(startDate.getHours()).padStart(2, '0');
  const mi = String(startDate.getMinutes()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
};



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

        // Check if both pickup and drop are selected
        const pickupLat = fieldName === 'pickup' ? lat : formData.pickupLat;
        const pickupLng = fieldName === 'pickup' ? lng : formData.pickupLng;
        const dropLat = fieldName === 'drop' ? lat : formData.dropLat;
        const dropLng = fieldName === 'drop' ? lng : formData.dropLng;

        if (pickupLat && pickupLng && dropLat && dropLng && window.google) {
            const service = new window.google.maps.DistanceMatrixService();

            service.getDistanceMatrix(
                {
                    origins: [{ lat: parseFloat(pickupLat), lng: parseFloat(pickupLng) }],
                    destinations: [{ lat: parseFloat(dropLat), lng: parseFloat(dropLng) }],
                    travelMode: window.google.maps.TravelMode.DRIVING,
                    unitSystem: window.google.maps.UnitSystem.METRIC,
                },
                (response, status) => {
                    if (status === 'OK') {
                        const element = response.rows[0].elements[0];
                        if (element.status === 'OK') {
                            setFormData(prev => ({
                                ...prev,
                                distance: element.distance.text,
                                estimatedTime: element.duration.text,
                            }));
                        }
                    } else {
                        console.error('Distance Matrix failed:', status);
                    }
                }
            );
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

    const renderLocationField = (fieldName, label, autocompleteInstance, setAutocompleteInstance) => {
        const textField = (
            <TextField
                label={label}
                name={fieldName}
                value={formData[fieldName]}
                onChange={handleChange}
                required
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
                                <Grid item xs={12} md={3}>
                                    {renderLocationField('pickup', 'Pickup Location', pickupRef, setPickupRef)}
                                </Grid>
                                <Grid item xs={12} md={3}>
                                    {renderLocationField('drop', 'Drop Location', dropRef, setDropRef)}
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