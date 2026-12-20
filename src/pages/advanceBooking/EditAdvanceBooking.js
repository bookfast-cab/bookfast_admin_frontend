import { useCallback, useEffect, useRef, useState } from 'react';

// ** MUI Imports
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import Snackbar from '@mui/material/Snackbar';
import MuiAlert from '@mui/material/Alert';
import { useRouter } from 'next/router';
import { Autocomplete, LoadScript } from '@react-google-maps/api';
import dayjs from 'dayjs';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { appendAdvanceDutyDisclaimer } from 'src/utils/utils';
import {
  buildDistanceLocationParam,
  computeEndDateFromDuration,
  createDebouncedDistanceLookup,
  formatDistanceText,
  formatDurationText,
} from 'src/apis/distanceApis';

const EditAdvanceBooking = () => {
  const router = useRouter();
  const { id } = router.query; // booking id from URL
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const token =
    typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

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
    date: '',
    enddate: '',
    fuel_type: '',
    cabCategory: '',
    commissionAmount: '',
    totalAmount: '',
    distance: '',
    estimatedTime: '',
    agent_name: '',
    agent_company: '',
    duty_type: 'One Way',
    return_date: '',
  });

    const [vehicleCategories, setVehicleCategories] = useState([]);

    useEffect(() => {
        fetchVehicleCategories();
    }, []);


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
    
  // fetch booking details on mount
  useEffect(() => {
    if (!id) return;

    const fetchBooking = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/getAdvanceTripById/${id}`,
          {
            headers: {
              Authorization: `${token}`,
            },
          }
        );
        const data = await res.json();
        if (data.success && data.data) {
  const trip = data.data;

  setFormData({
    title: trip.title || '',
    message: trip.description || '',
    notificationType: 2, // or map from API if needed
    image: null,
    mobileNumber: trip.contact_mobile || '',
    status: trip.status ?? 1,
    pickup: trip.pickup_address || '',
    pickupLat: trip.pickup_lat || '',
    pickupLng: trip.pickup_lng || '',
    drop: trip.drop_address || '',
    dropLat: trip.drop_lat || '',
    dropLng: trip.drop_lng || '',
    date: trip.pickup_date  ? dayjs(trip.pickup_date).format("YYYY-MM-DDTHH:mm") : '',
    enddate: trip.end_time || '',
    fuel_type: trip.fuel_type || '',
    cabCategory: trip.vehicle_type || '',
    commissionAmount: trip.commission_amount || '',
    totalAmount: trip.total_amount || '',
    distance: trip.distance || '',
    estimatedTime: trip.estimated_time || '',
    agent_name: trip.agent_name || '',
    agent_company: trip.agent_company || '',
    duty_type: trip.duty_type || 'One Way',
    return_date: trip.return_date ? String(trip.return_date).slice(0, 10) : '',
  });
}
 else {
          setErrorMessage(data.message || 'Failed to load booking details');
        }
      } catch (err) {
        console.error(err);
        setErrorMessage('Error loading booking details');
      }
    };

    fetchBooking();
  }, [id]);

  const handleCloseSnackbar = () => {
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      };

      if (name === 'return_date') {
        if (value && String(updated.duty_type || '').trim().toLowerCase() === 'round trip') {
          updated.enddate = `${value}T23:59`;
        } else if (updated.date && updated.estimatedTime) {
          updated.enddate = calculateEndDate(updated.date, updated.estimatedTime);
        }
      }

      if (name === 'duty_type') {
        const nextIsRoundTrip = String(value || '').trim().toLowerCase() === 'round trip';

        if (!nextIsRoundTrip) {
          updated.return_date = '';
        }

        if (baseRouteRef.current) {
          const multiplier = nextIsRoundTrip ? 2 : 1;
          const { distanceMeters, distanceText, durationSeconds, durationText } = baseRouteRef.current;

          if (Number.isFinite(distanceMeters) && distanceMeters > 0) {
            updated.distance = formatDistanceText({ value: distanceMeters * multiplier });
          } else if (distanceText) {
            updated.distance = distanceText;
          }

          if (Number.isFinite(durationSeconds) && durationSeconds > 0) {
            const scaledDurSec = durationSeconds * multiplier;
            const scaledDurText = formatDurationText({ value: scaledDurSec });

            updated.estimatedTime = scaledDurText;
            if (nextIsRoundTrip && updated.return_date) {
              updated.enddate = `${updated.return_date}T23:59`;
            } else if (updated.date) {
              updated.enddate = computeEndDateFromDuration(updated.date, scaledDurText, scaledDurSec);
            }
          } else if (durationText) {
            updated.estimatedTime = durationText;
          }
        } else {
          if (nextIsRoundTrip && updated.return_date) {
            updated.enddate = `${updated.return_date}T23:59`;
          }

          const origin = buildDistanceLocationParam(updated.pickup);
          const destination = buildDistanceLocationParam(updated.drop);

          if (origin && destination) {
            triggerRouteEstimate(origin, destination);
          }
        }
      }
      if (
        (name === 'date' || name === 'estimatedTime') &&
        updated.date &&
        updated.estimatedTime &&
        !(String(updated.duty_type || '').trim().toLowerCase() === 'round trip' && updated.return_date)
      ) {
        updated.enddate = calculateEndDate(
          updated.date,
          updated.estimatedTime
        );
      }

      console.log(name,value);

      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const isRoundTripPayload = String(formData.duty_type || '').trim().toLowerCase() === 'round trip';

      const payload = {
        ...formData,
        duty_type: formData.duty_type || 'One Way',
        return_date: isRoundTripPayload ? formData.return_date || null : null,
        message: appendAdvanceDutyDisclaimer(formData.message),
      };

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/updateAdvanceTrip/${id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `${token}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (data.success) {
        setSuccessMessage(data.message);
        setTimeout(() => router.push('/advanceBooking'), 1000);
      } else {
        setErrorMessage(data.message);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('An error occurred. Please try again.');
    }
  };

  const calculateEndDate = (startDateStr, durationStr) =>
    computeEndDateFromDuration(startDateStr, durationStr);

  const [pickupRef, setPickupRef] = useState(null);
  const [dropRef, setDropRef] = useState(null);
  const baseRouteRef = useRef(null);
  const distanceLookupRef = useRef(null);

  if (!distanceLookupRef.current) {
    distanceLookupRef.current = createDebouncedDistanceLookup(250);
  }

  useEffect(() => () => distanceLookupRef.current?.cancel(), []);

  const triggerRouteEstimate = useCallback((origin, destination) => {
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

  const handlePlaceSelect = async (place, fieldName) => {
    if (!place?.geometry) return;
    const location = place.formatted_address || place.name;
    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();

    const updated = {
      ...formData,
      [fieldName]: location,
      [`${fieldName}Lat`]: lat,
      [`${fieldName}Lng`]: lng,
    };

    setFormData(updated);

    const origin = buildDistanceLocationParam(updated.pickup);
    const destination = buildDistanceLocationParam(updated.drop);

    if (origin && destination) {
      triggerRouteEstimate(origin, destination);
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

  return (
    <Card>
        <LoadScript
                googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ''}
                libraries={['places', 'drawing']}
            >
        <CardContent>
          <Grid container spacing={6}>
            <Grid item xs={6}>
              <Typography variant="h6">Edit Advance Booking</Typography>
            </Grid>
            <Grid item xs={6} sx={{ textAlign: 'right' }}>
              <Button variant="contained" onClick={() => router.push('/advanceBooking')}>
                Back
              </Button>
            </Grid>
          </Grid>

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
                                                 <InputLabel id="edit-duty-type-label">Trip Type</InputLabel>
                                                 <Select
                                                     labelId="edit-duty-type-label"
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
                                             <Autocomplete
                                                 onLoad={(ref) => setPickupRef(ref)}
                                                 onPlaceChanged={() => handlePlaceSelect(pickupRef.getPlace(), 'pickup')}
                                             >
                                                 <TextField
                                                     label="Pickup Location"
                                                     name="pickup"
                                                     value={formData.pickup}
                                                     onChange={handleChange}
                                                     required
                                                     fullWidth
                                                 />
                                             </Autocomplete>
                                         </Grid>
                                         <Grid item xs={12} md={3}>
                                             <Autocomplete
                                                 onLoad={(ref) => setDropRef(ref)}
                                                 onPlaceChanged={() => handlePlaceSelect(dropRef.getPlace(), 'drop')}
                                             >
                                                 <TextField
                                                     label={
                                                         String(formData.duty_type || '').trim().toLowerCase() === 'round trip'
                                                             ? 'Stop Point'
                                                             : 'Drop Location'
                                                     }
                                                     name="drop"
                                                     value={formData.drop}
                                                     onChange={handleChange}
                                                     required
                                                     fullWidth
                                                 />
                                             </Autocomplete>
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
         
         
                                 <Button sx={{ mt: 3 }} variant="contained" color="primary" type="submit">
                                     Update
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
      </LoadScript>
    </Card>
  );
};

export default EditAdvanceBooking;
