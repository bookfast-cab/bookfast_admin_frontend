// components/CustomerDrawer.js
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Avatar,
  Divider,
  Stack,
  Grid,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
  Tabs,
  Tab,
  Card,
  CardContent,
  Chip,
  CircularProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import RefreshIcon from '@mui/icons-material/Refresh';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import { getTrips } from 'src/apis/tripApis';
import { formatDate } from 'src/utils/utils';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { keyframes } from '@emotion/react';

const InfoRow = ({ label, value }) => (
  <Grid container spacing={1} sx={{ mb: 1 }}>
    <Grid item xs={5}>
      <Typography variant="body2" fontWeight="bold">{label}</Typography>
    </Grid>
    <Grid item xs={7}>
      <Typography variant="body2">{value ?? '—'}</Typography>
    </Grid>
  </Grid>
);

const CustomerDrawer = ({ open, onClose, data = {}, vehicleList = [] }) => {

  const customer = data || {};

  const fullName = `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim();
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
  const [bgColor, setBgColor] = useState('#ccc');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [tripData, setTripData] = useState([]);
  const [tripPage, setTripPage] = useState(0);
  const [referralData, setReferralData] = useState([]);
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  const [referralError, setReferralError] = useState('');

  const fetchCustomerReferrals = useCallback(async () => {
    if (!customer.id) {
      setReferralData([]);

      return;
    }

    setLoadingReferrals(true);
    setReferralError('');

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/customer-referrals?customerId=${customer.id}&perPage=100`,
        {
          headers: {
            Authorization: `${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = await res.json();

      if (result.success && Array.isArray(result.data)) {
        setReferralData(result.data);
      } else {
        setReferralData([]);
        if (!result.success) {
          setReferralError(result.message || 'Failed to fetch referral history');
        }
      }
    } catch (err) {
      console.error('Error fetching customer referrals:', err);
      setReferralData([]);
      setReferralError('Failed to fetch referral history');
    } finally {
      setLoadingReferrals(false);
    }
  }, [customer.id, token]);

  const fetchTrips = useCallback(async () => {
    if (!customer.id) return;

    const result = await getTrips({ page: tripPage, perPage: 20, type: '', token, customer_id: customer.id });

    if (result.success) {
      setTripData(result.data);

      // setTotalRecords(result.totalItems);
      // setTotalPages(result.totalPages);
      // setCurrentPage(result.currentPage);
      // setPerPage(result.perPage);
    } else {
      console.error(result.error);
    }
  }, [tripPage, token, customer.id]);

  useEffect(() => {
    if (open && customer.id) {
      fetchTrips();
      fetchCustomerReferrals();
    } else if (!open) {
      setReferralData([]);
      setReferralError('');
    }
  }, [open, customer.id, fetchTrips, fetchCustomerReferrals]);

  const referralStats = useMemo(() => {
    let totalEarned = 0;
    let completedCount = 0;
    let pendingCount = 0;

    referralData.forEach((item) => {
      const status = (item.status || '').toLowerCase();

      if (status === 'completed' || status === 'credited') {
        totalEarned += Number(item.amount) || 0;
        completedCount += 1;
      } else {
        pendingCount += 1;
      }
    });

    return {
      total: referralData.length,
      totalEarned,
      completedCount,
      pendingCount
    };
  }, [referralData]);
  


  const handleCancelClick = () => setCancelDialogOpen(true);

  const handleDelete = async (idToDelete) => {
    fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/
    -trip/${idToDelete}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `${token}`
      }
    })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          setSuccessMessage('Trip deleted successfully!')
        } else {
          setErrorMessage(data.message)
        }
      })
      .catch(error => {
        console.error('Error:', error)
      })

  }



  const handleClose = () => {
    setReason('');
    setCancelDialogOpen(false);
  };

  const initials = fullName
    ? fullName.split(' ').map(word => word[0]).join('')
    : customer.phone_number?.slice(-4) ?? 'CU';

  const tripTypeMap = {
    1: "Local",
    2: "Rental",
    3: "Outstation",
  };

  const tripSubTypeMap = {
    1: "Oneway Trip",
    2: "Two Way Trip",
  };

  const getRandomColor = () => {
    const colors = [
      '#FFCDD2', '#F8BBD0', '#E1BEE7', '#D1C4E9',
      '#C5CAE9', '#BBDEFB', '#B3E5FC', '#B2EBF2',
      '#B2DFDB', '#C8E6C9', '#DCEDC8', '#F0F4C3',
      '#FFECB3', '#FFE0B2', '#FFCCBC'
    ];

    return colors[Math.floor(Math.random() * colors.length)];
  };



  useEffect(() => {
    if (open) {
      setBgColor(getRandomColor());
    }
  }, [open]);


  const handleSubmit = () => {

    // Submit reason to API here if needed

    handleClose();
  };

  const [tabIndex, setTabIndex] = useState(0);

  const handleTabChange = (_, newValue) => {
    setTabIndex(newValue);
  };

  const spin = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

  const TripCard = ({ trip }) => {
    return (
      <Card variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <CardContent>
          <Typography variant="subtitle2" color="text.secondary">
            Trip ID: {trip.trip_id}
          </Typography>
  
          <Typography variant="body1" fontWeight="bold" mt={1}>
            Pickup:
          </Typography>
          <Typography variant="body2">{trip.pickup_address}</Typography>
  
          <Typography variant="body1" fontWeight="bold" mt={1}>
            Drop:
          </Typography>
          <Typography variant="body2">{trip.drop_address}</Typography>
  
          <Typography variant="body2" mt={1}>
            Date: {formatDate(trip.pickup_date)}
          </Typography>
  
          <Typography variant="body2">
            Distance: {trip.distance} km
          </Typography>
  
          <Typography variant="body2" fontWeight="bold" mt={1}>
            Total: ₹{trip.total}
          </Typography>
        </CardContent>
      </Card>
    );
  };

  const ReferralCard = ({ item }) => {
    const status = (item.status || 'completed').toLowerCase();
    const isCompleted = status === 'completed' || status === 'credited';
    const statusLabel = status === 'pending' ? 'Pending Ride' : status === 'credited' ? 'Credited' : 'Completed';
    const isReferrer = item.referrer?.id === customer.id;

    return (
      <Card variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5} gap={1} flexWrap="wrap">
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="subtitle2" fontWeight={700}>
                #{item.id}
              </Typography>
              <Chip
                label={item.referralCode || '—'}
                size="small"
                sx={{
                  fontWeight: 700,
                  bgcolor: '#fff3e0',
                  color: '#e65100',
                  border: '1px solid #ffe0b2'
                }}
              />
              <Chip
                label={isReferrer ? 'Referred User' : 'Joined via Referral'}
                size="small"
                variant="outlined"
                color={isReferrer ? 'primary' : 'default'}
              />
            </Box>
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant="body2" fontWeight={700} color="#2e7d32">
                ₹{item.amount ?? 0}
              </Typography>
              <Chip
                label={statusLabel}
                color={isCompleted ? 'success' : 'warning'}
                size="small"
              />
            </Box>
          </Box>

          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary" display="block">
                Shared By (Referrer)
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {item.referrer?.name || `Customer #${item.referrer?.id ?? '—'}`}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {item.referrer?.phoneNumber || 'No phone'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary" display="block">
                Referred Customer (New User)
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {item.referred?.name || `Customer #${item.referred?.id ?? '—'}`}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {item.referred?.phoneNumber || 'No phone'}
              </Typography>
            </Grid>
          </Grid>

          <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
            Date: {item.created_at ? new Date(item.created_at).toLocaleString('en-GB') : '—'}
          </Typography>
        </CardContent>
      </Card>
    );
  };

  const renderTabContent = () => {
    switch (tabIndex) {
      case 0:
        return (
          <Box mt={2}>
            <Typography variant="subtitle1" gutterBottom>Personal Info</Typography>
            <Box>
              <InfoRow label="Phone" value={data.phone_with_code} />
              <InfoRow label="Email" value={data.email || 'N/A'} />
              <InfoRow label="Gender" value={data.gender || 'N/A'} />
              <InfoRow label="City" value={data.city || 'N/A'} />
              <InfoRow label="Referral Code" value={data.referral_code} />
              <InfoRow label="Referred By" value={data.refered_by || '—'} />
              <InfoRow label="Status" value={data.status === 1 ? 'Active' : 'Inactive'} />
              <InfoRow label="Created At" value={data.created_at ? new Date(data.created_at).toLocaleString() : '—'} />
            </Box>

            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle1" gutterBottom>Device Details</Typography>
            <Box>
              <InfoRow label="Device ID" value={data?.devicedetail?.device_id || '—'} />
              <InfoRow label="Device Brand" value={data?.devicedetail?.device_brand || '—'} />
              <InfoRow label="Device Model" value={data?.devicedetail?.device_model || '—'} />
              <InfoRow label="Device OS" value={data?.devicedetail?.device_os || '—'} />
              <InfoRow label="OS Version" value={data?.devicedetail?.os_version || '—'} />
              <InfoRow label="App Version" value={data?.devicedetail?.app_version || '—'} />
              <InfoRow label="Device IP" value={data?.devicedetail?.ip_address || '—'} />
              <InfoRow
                label="Last App Open"
                value={
                  data?.devicedetail?.created_at
                    ? new Date(data.devicedetail.created_at).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })
                    : 'N/A'
                }
              />
            </Box>
          </Box>

        );
      case 1:
        return (
          <>
          </>
         
        );
      case 2:
        return (
          <>
          {tripData.length > 0 ? (
            tripData.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))
          ) : (
            <Box
              display="flex"
              flexDirection="column"
              alignItems="center"
              justifyContent="center"
              height="200px"
              textAlign="center"
              color="text.secondary"
            >
              <InfoOutlinedIcon
                sx={{ fontSize: 50, animation: `${spin} 4s linear infinite`, mb: 1 }}
              />
              <Typography>This customer has not booked any trip.</Typography>
            </Box>
          )}
        </>
        );
      case 3:
        return (
          <Box mt={2}>
            <Typography variant="subtitle1">Customer Subscription History</Typography>
            {/* Replace with actual subscription table */}
            <Typography>Subscription history goes here...</Typography>
          </Box>
        );
      case 4:
        return (
          <Box mt={2}>
            <Grid container spacing={1.5} mb={2}>
              <Grid item xs={6}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" color="text.secondary">
                      Total Referrals
                    </Typography>
                    <Typography variant="h6" fontWeight={700}>
                      {referralStats.total}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" color="text.secondary">
                      Reward Earned
                    </Typography>
                    <Typography variant="h6" fontWeight={700} color="#2e7d32">
                      ₹{referralStats.totalEarned}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" color="text.secondary">
                      Completed
                    </Typography>
                    <Typography variant="h6" fontWeight={700}>
                      {referralStats.completedCount}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" color="text.secondary">
                      Referral Code
                    </Typography>
                    <Typography variant="h6" fontWeight={700} color="#e65100">
                      {customer.referral_code || '—'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="subtitle1" fontWeight={600}>
                Referral History ({referralData.length})
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<RefreshIcon fontSize="small" />}
                onClick={fetchCustomerReferrals}
                disabled={loadingReferrals}
              >
                Refresh
              </Button>
            </Box>

            {loadingReferrals ? (
              <Box display="flex" justifyContent="center" alignItems="center" py={5}>
                <CircularProgress size={32} />
              </Box>
            ) : referralError ? (
              <Box textAlign="center" py={4}>
                <Typography color="error" variant="body2" mb={1.5}>
                  {referralError}
                </Typography>
                <Button size="small" variant="outlined" onClick={fetchCustomerReferrals}>
                  Retry
                </Button>
              </Box>
            ) : referralData.length > 0 ? (
              referralData.map((item) => (
                <ReferralCard key={item.id} item={item} />
              ))
            ) : (
              <Box
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                height="200px"
                textAlign="center"
                color="text.secondary"
              >
                <CardGiftcardIcon sx={{ fontSize: 48, mb: 1, opacity: 0.6 }} />
                <Typography>No referral history found for this customer.</Typography>
              </Box>
            )}
          </Box>
        );
      default:
        return null;
    }
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: 600 } }}>
      <Box sx={{ p: 3, position: 'relative', height: '100%', overflowY: 'auto' }}>
        {/* Close Button */}
        <IconButton onClick={onClose} sx={{ position: 'absolute', top: 16, right: 16 }}>
          <CloseIcon />
        </IconButton>

        {data ? (
          <>
            <Stack direction="row" alignItems="center" spacing={2} mb={2}>
              <Avatar
                src={data.profile_picture}
                sx={{ width: 56, height: 56 }}
              >
                {initials}
              </Avatar>
              <Box>
                <Typography variant="h6">{fullName || 'Customer'}</Typography>
                <Typography variant="body2">{data.phone_with_code}</Typography>
              </Box>
            </Stack>

            <Divider sx={{ mb: 0 }} />

            {/* Tabs */}
            <Tabs value={tabIndex} onChange={handleTabChange} variant="scrollable" sx={{ px: 0, mx: -3 }}>
              <Tab label="Personal Info" />
              <Tab label="Wallet History" />
              <Tab label="Trips" />
              <Tab label="Subscription History" />
              <Tab label={`Referral History (${referralData.length})`} />
            </Tabs>

            {/* Tab Content */}
            <Box sx={{ mt: 0, px: 0, mx: 5 }}>
              {renderTabContent()}
            </Box>
          </>
        ) : (
          <Box mt={10} textAlign="center">
            <Typography variant="h6">Loading customer details...</Typography>
          </Box>
        )}
      </Box>
    </Drawer>
  );
};

export default CustomerDrawer;
