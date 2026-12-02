// src/views/dashboard/Dashboard.js
import Grid from '@mui/material/Grid';
import StatisticsCard from 'src/views/dashboard/StatisticsCard';
import UserChart from 'src/views/dashboard/UsersChart';
import BookingsChart from 'src/views/dashboard/BookingsChart';
import dynamic from 'next/dynamic';
import { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Button } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import StatisticsCardSide from 'src/views/dashboard/StatisticsCardSide';
import { toLocalDateString } from 'src/utils/utils';

const Charts = dynamic(() => import('src/views/dashboard/Charts'), { ssr: false });

const countTodayRows = (rows = [], todayStr = '') =>
  rows.filter((item) => toLocalDateString(item?.created_at) === todayStr).length;

const fetchCallTrackingSummary = async (activeToken) => {
  if (!activeToken) return { totalCallTracking: 0, todayCallTracking: 0 };

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `${activeToken}`
  };

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/call-tracking?page=1&perPage=10`, {
    method: 'GET',
    headers
  });

  const result = await res.json();

  if (!res.ok || (!result.success && !Array.isArray(result.data))) {
    return { totalCallTracking: 0, todayCallTracking: 0 };
  }

  const rows = Array.isArray(result.data) ? result.data : [];
  const totalCallTracking = Number(result.totalRecords ?? result.total ?? rows.length) || 0;

  const apiToday =
    result.todayCount ?? result.today_count ?? result.stats?.todayCount ?? result.stats?.today_count;

  if (apiToday !== undefined && apiToday !== null) {
    return { totalCallTracking, todayCallTracking: Number(apiToday) || 0 };
  }

  const todayStr = toLocalDateString(new Date());

  if (totalCallTracking <= rows.length) {
    return { totalCallTracking, todayCallTracking: countTodayRows(rows, todayStr) };
  }

  const todayQuery = new URLSearchParams({
    page: '1',
    perPage: '10',
    startDate: todayStr,
    endDate: todayStr
  }).toString();

  const todayRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/call-tracking?${todayQuery}`, {
    method: 'GET',
    headers
  });

  const todayResult = await todayRes.json();
  const todayRows = Array.isArray(todayResult?.data) ? todayResult.data : [];
  const todayTotal = Number(todayResult?.totalRecords ?? todayResult?.total ?? todayRows.length) || 0;

  if (todayRows.every((item) => toLocalDateString(item?.created_at) === todayStr) && todayTotal <= todayRows.length) {
    return { totalCallTracking, todayCallTracking: todayTotal };
  }

  const allRes = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/call-tracking?page=1&perPage=${Math.min(totalCallTracking, 5000)}`,
    {
      method: 'GET',
      headers
    }
  );

  const allResult = await allRes.json();
  const allRows = Array.isArray(allResult?.data) ? allResult.data : rows;

  return { totalCallTracking, todayCallTracking: countTodayRows(allRows, todayStr) };
};

const Dashboard = () => {

  const [customerData, setCustomerData] = useState([0, 0]); // For membership data

  const [loading, setLoading] = useState(false);

  const [statistics, setStatistics] = useState({
    customers: 0,
    drivers: 0,
    activeDrivers: 0,
    todayBooktripCount: 0,
    todayNewCustomers: 0,
    todayNewDrivers: 0,
    missedTripCount: 0,
    deviceDetails: [],
    ongoingActiveRide: 0,
    busyDriver: 0,
    todayCallTracking: 0,
    totalCallTracking: 0,
  });

  const getStatistics = useCallback(async () => {
    const activeToken = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

    if (!activeToken) return;

    setLoading(true);

    try {
      const [statsSettled, callTrackingSettled] = await Promise.allSettled([
        fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/statistics`, {
          headers: {
            Authorization: `${activeToken}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }).then((res) => res.json()),
        fetchCallTrackingSummary(activeToken),
      ]);

      const statsData =
        statsSettled.status === 'fulfilled' && statsSettled.value?.data ? statsSettled.value.data : {};

      const callSummary =
        callTrackingSettled.status === 'fulfilled'
          ? callTrackingSettled.value
          : { totalCallTracking: 0, todayCallTracking: 0 };

      setStatistics({
        customers: statsData.customers || 0,
        drivers: statsData.drivers || 0,
        activeDrivers: statsData.activeDrivers || 0,
        todayBooktripCount: statsData.todayBooktripCount || 0,
        todayNewCustomers: statsData.todayNewCustomers || 0,
        todayNewDrivers: statsData.todayNewDrivers || 0,
        missedTripCount: statsData.missedTripCount || 0,
        deviceDetails: statsData.deviceDetails || [],
        todayTripCount: statsData.todayTripCount || 0,
        todayadvanceDutyCount: statsData.todayadvanceDutyCount || 0,
        todaypartnerDutyCount: statsData.todaypartnerDutyCount || 0,
        ongoingActiveRide: statsData.ongoingActiveRide || 0,
        busyDriver: statsData.busyDriver || 0,
        todayCallTracking:
          statsData.todayCallTracking ?? statsData.today_call_tracking ?? callSummary.todayCallTracking,
        totalCallTracking:
          statsData.totalCallTracking ?? statsData.total_call_tracking ?? callSummary.totalCallTracking,
      });
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getStatistics();
  }, [getStatistics]);

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          mb: 3,
        }}
      >
        <div>
          <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
            Dashboard Overview
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Live fleet operations, registrations, device analytics &amp; call tracking
          </Typography>
        </div>
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon />}
          onClick={getStatistics}
          disabled={loading}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <StatisticsCard data={statistics} />
        </Grid>

        <Grid item xs={12}>
          <Grid container spacing={3} alignItems="stretch">
            <Grid item xs={12} lg={8}>
              <Charts data={statistics} />
            </Grid>
            <Grid item xs={12} lg={4}>
              <StatisticsCardSide data={statistics} />
            </Grid>
          </Grid>
        </Grid>

        <Grid item xs={12} md={6}>
          <UserChart />
        </Grid>
        <Grid item xs={12} md={6}>
          <BookingsChart />
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
