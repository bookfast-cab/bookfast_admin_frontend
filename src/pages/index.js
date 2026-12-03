// src/views/dashboard/Dashboard.js
import Grid from '@mui/material/Grid';
import ApexChartWrapper from 'src/@core/styles/libs/react-apexcharts';
import StatisticsCard from 'src/views/dashboard/StatisticsCard';
import UserChart from 'src/views/dashboard/UsersChart';
import BookingsChart from 'src/views/dashboard/BookingsChart';
import dynamic from 'next/dynamic'; // Import dynamic from next
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Box } from '@mui/material';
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


   const [statistics, setStatistics] = useState({
      customers: 0,
      drivers: 0,
      activeDrivers: 0,
      todayBooktripCount:0,
      todayNewCustomers:0,
      todayNewDrivers:0,
      missedTripCount:0,
      deviceDetails:[],
      ongoingActiveRide: 0,
      busyDriver: 0,
      todayCallTracking: 0,
      totalCallTracking: 0
    });


  const router = useRouter();

 
    let token;
    if (typeof window !== 'undefined') {
      token = localStorage.getItem('access_token');
    }
  
    useEffect(() => {
      let statsProvidedCallTracking = false;

      const getStatistics = async () => {
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/statistics`, {
            headers: {
              Authorization: `${token}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          });
          const data = await response.json();
          const apiTodayCall = data.data?.todayCallTracking ?? data.data?.today_call_tracking;
          const apiTotalCall = data.data?.totalCallTracking ?? data.data?.total_call_tracking;

          if (apiTodayCall !== undefined && apiTodayCall !== null && apiTotalCall !== undefined && apiTotalCall !== null) {
            statsProvidedCallTracking = true;
          }

          setStatistics((prev) => ({
            ...prev,
            customers: data.data.customers || 0,
            drivers: data.data.drivers || 0,
            activeDrivers: data.data.activeDrivers || 0,
            todayBooktripCount:data.data.todayBooktripCount || 0,
            todayNewCustomers:data.data.todayNewCustomers || 0,
            todayNewDrivers:data.data.todayNewDrivers || 0,
            missedTripCount:data.data.missedTripCount || 0,
            deviceDetails:data.data.deviceDetails || [],
            todayTripCount:data.data.todayTripCount || 0,
            todayadvanceDutyCount:data.data.todayadvanceDutyCount || 0,
            todaypartnerDutyCount:data.data.todaypartnerDutyCount || 0,
            ongoingActiveRide: data.data.ongoingActiveRide || 0,
            busyDriver: data.data.busyDriver || 0,
            todayCallTracking: apiTodayCall ?? prev.todayCallTracking,
            totalCallTracking: apiTotalCall ?? prev.totalCallTracking,
          }));
        } catch (error) {
          console.error('Error fetching statistics:', error);
        }
      };

      const getCallTracking = async () => {
        try {
          const summary = await fetchCallTrackingSummary(token);

          if (statsProvidedCallTracking) return;

          setStatistics((prev) => ({
            ...prev,
            todayCallTracking: summary.todayCallTracking,
            totalCallTracking: summary.totalCallTracking,
          }));
        } catch (error) {
          console.error('Error fetching call tracking summary:', error);
        }
      };

      getStatistics();
      getCallTracking();
    }, []);


  return (
 
      <Box
        sx={{
          backgroundColor: '#fff',
         
        }}
      >
        <Grid container spacing={6}>
          <Grid item xs={12} md={12}>
            <StatisticsCard data={statistics} />
          </Grid>
          <Grid item xs={12} md={12}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={9}>
                <Charts  data={statistics} />
              </Grid>
              <Grid item xs={12} md={3}>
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
