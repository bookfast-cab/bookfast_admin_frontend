// ** MUI Imports
import {
  Box,
  Card,
  Avatar,
  Typography,
  Divider,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// ** Icons Imports
import AccountOutline from 'mdi-material-ui/AccountOutline';
import AccountGroup from 'mdi-material-ui/AccountGroup';
import ReportProblemRounded from '@mui/icons-material/ReportProblemRounded';
import { BusinessCenter, EventAvailable, LocalTaxi, PhoneInTalk, PhoneAndroid } from '@mui/icons-material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';

const StatisticsCardSide = ({ data }) => {
  const theme = useTheme();

  const [statistics, setStatistics] = useState({
    todayNewCustomers: 0,
    todayNewDrivers: 0,
    activeDrivers: 0,
    missedTripCount: 0,
    todayTripCount: 0,
    todayadvanceDutyCount: 0,
    todaypartnerDutyCount: 0,
    todayCallTracking: 0,
    totalCallTracking: 0,
  });

  useEffect(() => {
    setStatistics({
      todayNewCustomers: data.todayNewCustomers || 0,
      todayNewDrivers: data.todayNewDrivers || 0,
      activeDrivers: data.activeDrivers || 0,
      todayBooktripCount: data.todayBooktripCount || 0,
      missedTripCount: data.missedTripCount || 0,
      todayTripCount: data.todayTripCount || 0,
      todayadvanceDutyCount: data.todayadvanceDutyCount || 0,
      todaypartnerDutyCount: data.todaypartnerDutyCount || 0,
      todayCallTracking: data.todayCallTracking || 0,
      totalCallTracking: data.totalCallTracking || 0,
    });
  }, [data]);

  const statisticsData = [
    {
      stats: statistics.todayNewCustomers,
      title: 'Today New Customers',
      color: theme.palette.info.main,
      icon: <AccountOutline sx={{ fontSize: 22 }} />,
      link: '/customers/',
    },
    {
      stats: statistics.todayNewDrivers,
      title: 'Today New Drivers',
      color: theme.palette.success.dark,
      icon: <AccountGroup sx={{ fontSize: 22 }} />,
      link: '/drivers/',
    },
    {
      stats: statistics.missedTripCount,
      title: 'Today Missed Trip',
      color: theme.palette.error.main,
      icon: <ReportProblemRounded sx={{ fontSize: 22 }} />,
      link: '/trips?type=9',
    },
    {
      stats: statistics.todayTripCount,
      title: 'Today Rides',
      color: theme.palette.info.main,
      icon: <LocalTaxi sx={{ fontSize: 22 }} />,
      link: '/trips/',
    },
    {
      stats: statistics.todayadvanceDutyCount,
      title: 'Today Advance Duty',
      color: theme.palette.success.dark,
      icon: <EventAvailable sx={{ fontSize: 22 }} />,
      link: '/advanceBooking/',
    },
    {
      stats: statistics.todaypartnerDutyCount,
      title: 'Total Partner Duty',
      color: theme.palette.warning.dark,
      icon: <BusinessCenter sx={{ fontSize: 22 }} />,
      link: '/driver-duty-post/',
    },
    {
      stats: statistics.todayCallTracking,
      title: 'Today Call Tracking',
      color: theme.palette.success.main,
      icon: <PhoneInTalk sx={{ fontSize: 22 }} />,
      link: '/call-tracking/',
    },
    {
      stats: statistics.totalCallTracking,
      title: 'Total Call Tracking',
      color: theme.palette.primary.main,
      icon: <PhoneAndroid sx={{ fontSize: 22 }} />,
      link: '/call-tracking/',
    },
  ];

  return (
    <Card
      sx={{
        height: '100%',
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          Today &amp; Call Activity
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Quick operational pulse
        </Typography>
      </Box>

      <Box sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.75, flexGrow: 1 }}>
        {statisticsData.map((item, index) => (
          <Box key={item.title}>
            <Link href={item.link} passHref legacyBehavior>
              <Box
                component="a"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  px: 1.5,
                  py: 1.25,
                  borderRadius: 2,
                  textDecoration: 'none',
                  color: 'inherit',
                  transition: 'background-color 0.18s ease, transform 0.18s ease',
                  '&:hover': {
                    backgroundColor: alpha(item.color, 0.06),
                    transform: 'translateX(2px)',
                  },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                  <Avatar
                    variant="rounded"
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: 2,
                      backgroundColor: alpha(item.color, 0.12),
                      color: item.color,
                    }}
                  >
                    {item.icon}
                  </Avatar>
                  <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }} noWrap>
                    {item.title}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 1 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 700,
                      color: item.color,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.stats}
                  </Typography>
                  <ChevronRightRoundedIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
                </Box>
              </Box>
            </Link>
            {index < statisticsData.length - 1 && (
              <Divider sx={{ mx: 1.5, opacity: 0.5 }} />
            )}
          </Box>
        ))}
      </Box>
    </Card>
  );
};

export default StatisticsCardSide;
