// ** MUI Imports
import {
  Box,
  Grid,
  Typography,
  Avatar,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// ** Icons Imports
import AccountOutline from 'mdi-material-ui/AccountOutline';
import AccountGroup from 'mdi-material-ui/AccountGroup';
import CalendarClock from 'mdi-material-ui/CalendarClock';
import Car from 'mdi-material-ui/Car';
import AccountClock from 'mdi-material-ui/AccountClock';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';

const StatisticsCard = ({ data }) => {
  const theme = useTheme();

  const [statistics, setStatistics] = useState({
    customers: 0,
    drivers: 0,
    activeDrivers: 0,
    todayBooktripCount: 0,
    ongoingActiveRide: 0,
    busyDriver: 0,
  });

  useEffect(() => {
    setStatistics({
      customers: data.customers || 0,
      drivers: data.drivers || 0,
      activeDrivers: data.activeDrivers || 0,
      todayBooktripCount: data.todayBooktripCount || 0,
      ongoingActiveRide: data.ongoingActiveRide || 0,
      busyDriver: data.busyDriver || 0,
    });
  }, [data]);

  const statisticsData = [
    {
      stats: statistics.customers,
      title: 'Customers',
      subtitle: 'Total registered',
      color: theme.palette.primary.main,
      icon: <AccountOutline sx={{ fontSize: 26 }} />,
      link: '/customers/',
    },
    {
      stats: statistics.drivers,
      title: 'Drivers',
      subtitle: 'Total fleet partners',
      color: theme.palette.success.main,
      icon: <AccountGroup sx={{ fontSize: 26 }} />,
      link: '/drivers/',
    },
    {
      stats: statistics.activeDrivers,
      title: 'Today Active Drivers',
      subtitle: 'Online & available',
      color: theme.palette.warning.dark,
      icon: <CalendarClock sx={{ fontSize: 26 }} />,
      link: '/drivers?type=active',
    },
    {
      stats: statistics.todayBooktripCount || 0,
      title: 'Today Trips',
      subtitle: 'Booked today',
      color: theme.palette.secondary.main,
      icon: <CalendarClock sx={{ fontSize: 26 }} />,
      link: '/trips?date_type=today',
    },
    {
      stats: statistics.ongoingActiveRide || 0,
      title: 'Ongoing Active Ride',
      subtitle: 'Live in progress',
      color: theme.palette.info.main,
      icon: <Car sx={{ fontSize: 26 }} />,
      link: '/trips?type=ongoing',
    },
    {
      stats: statistics.busyDriver || 0,
      title: 'Busy Driver',
      subtitle: 'Currently on trip',
      color: theme.palette.error.main,
      icon: <AccountClock sx={{ fontSize: 26 }} />,
      link: '/drivers?driver_type=busy',
    },
  ];

  return (
    <Grid container spacing={3}>
      {statisticsData.map((item, index) => (
        <Grid item xs={12} sm={6} md={4} key={index}>
          <Link href={item.link} passHref legacyBehavior>
            <Box
              component="a"
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                p: 2.75,
                minHeight: 112,
                borderRadius: 3,
                backgroundColor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                borderTop: `3px solid ${item.color}`,
                textDecoration: 'none',
                color: 'inherit',
                boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
                  borderColor: alpha(item.color, 0.45),
                  '& .kpi-arrow': {
                    opacity: 1,
                    transform: 'translateX(3px)',
                  },
                },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.25 }}>
                <Avatar
                  variant="rounded"
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: 2.5,
                    backgroundColor: alpha(item.color, 0.12),
                    color: item.color,
                  }}
                >
                  {item.icon}
                </Avatar>
                <Box>
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      fontWeight: 600,
                      letterSpacing: '0.03em',
                      textTransform: 'uppercase',
                      color: 'text.secondary',
                      mb: 0.25,
                    }}
                  >
                    {item.title}
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 700,
                      lineHeight: 1.2,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.stats}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                    {item.subtitle}
                  </Typography>
                </Box>
              </Box>
              <ArrowForwardRoundedIcon
                className="kpi-arrow"
                sx={{
                  fontSize: 18,
                  color: item.color,
                  opacity: 0.45,
                  transition: 'opacity 0.2s ease, transform 0.2s ease',
                }}
              />
            </Box>
          </Link>
        </Grid>
      ))}
    </Grid>
  );
};

export default StatisticsCard;
