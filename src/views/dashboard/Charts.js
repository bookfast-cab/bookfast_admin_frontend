import React from 'react';
import dynamic from 'next/dynamic';
import {
  Card,
  CardContent,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Box,
  Chip
} from '@mui/material';

// Dynamically import Chart with SSR disabled
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const CARD_SX = {
  height: '100%',
  borderRadius: 3,
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)'
};

const createDonutOptions = (labels, colors) => ({
  chart: {
    type: 'donut',
    fontFamily: 'inherit'
  },
  labels,
  colors,
  stroke: {
    width: 2,
    colors: ['#ffffff']
  },
  legend: {
    position: 'bottom',
    fontSize: '12px',
    markers: {
      radius: 12
    }
  },
  dataLabels: {
    enabled: false
  },
  plotOptions: {
    pie: {
      donut: {
        size: '68%',
        labels: {
          show: true,
          total: {
            show: true,
            label: 'Total',
            fontSize: '12px',
            fontWeight: 600,
            color: '#64748b'
          }
        }
      }
    }
  }
});

const Charts = ({ data }) => {
  const userData = [data.customers || 0, data.drivers || 0];
  const driverData = [data.drivers || 0, data.activeDrivers || 0];

  // ✅ Use all device details: android & iOS for both user types
  const deviceStats = data.deviceDetails || [];

  const deviceLabels = deviceStats.map(
    (item) =>
      `${item.user_type.charAt(0).toUpperCase() + item.user_type.slice(1)} (${item.device_os})`
  );

  const deviceCounts = deviceStats.map((item) => item.count);

  const userOptions = createDonutOptions(['Customers', 'Drivers'], ['#6366F1', '#10B981']);
  const driverOptions = createDonutOptions(['Drivers', 'Active Drivers'], ['#EC4899', '#3B82F6']);
  const deviceOptions = createDonutOptions(deviceLabels, ['#F59E0B', '#06B6D4', '#6366F1', '#10B981']);

  return (
    <Grid container spacing={3} sx={{ height: '100%' }}>
      <Grid item xs={12} md={6}>
        <Card sx={CARD_SX}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Users Distribution
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Customers vs Drivers
            </Typography>
            <Chart options={userOptions} series={userData} type="donut" height={220} />
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card sx={CARD_SX}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Driver Activity
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Total Drivers vs Active Today
            </Typography>
            <Chart options={driverOptions} series={driverData} type="donut" height={220} />
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card sx={CARD_SX}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Device Stats
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
              Android &amp; iOS breakdown
            </Typography>
            <Chart options={deviceOptions} series={deviceCounts} type="donut" height={220} />
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card sx={CARD_SX}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Device Counting
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Platform-wise active installs
            </Typography>
            <TableContainer
              component={Box}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                overflow: 'hidden'
              }}
            >
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, fontSize: 12, color: 'text.secondary' }}>User Type</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 12, color: 'text.secondary' }}>Device OS</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, fontSize: 12, color: 'text.secondary' }}>
                      Count
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {deviceStats.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No device data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    deviceStats.map((item, index) => {
                      const userLabel = item.user_type
                        ? item.user_type.charAt(0).toUpperCase() + item.user_type.slice(1)
                        : '-';

                      const isAndroid = String(item.device_os || '').toLowerCase() === 'android';

                      return (
                        <TableRow key={index} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                          <TableCell sx={{ fontWeight: 500 }}>{userLabel}</TableCell>
                          <TableCell>
                            <Chip
                              label={item.device_os || '-'}
                              size="small"
                              color={isAndroid ? 'success' : 'info'}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            {item.count}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};

export default Charts;
