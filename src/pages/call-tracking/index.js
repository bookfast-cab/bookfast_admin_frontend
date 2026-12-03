import { useState, useEffect, useCallback } from 'react';
import {
  Grid,
  Card,
  Typography,
  Button,
  Box,
  Snackbar,
  Avatar,
  Tooltip,
  Chip,
  Link,
  TextField
} from '@mui/material';
import MuiAlert from '@mui/material/Alert';
import RefreshIcon from '@mui/icons-material/Refresh';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import TodayIcon from '@mui/icons-material/Today';
import HistoryIcon from '@mui/icons-material/History';
import ClearIcon from '@mui/icons-material/Clear';
import CommonDataTable from 'src/components/CommonDataTable';
import { toLocalDateString } from 'src/utils/utils';

const countTodayAndYesterday = (rows = []) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  let todayTotal = 0;
  let yesterdayTotal = 0;

  rows.forEach((item) => {
    if (!item?.created_at) return;

    const d = new Date(item.created_at);

    if (Number.isNaN(d.getTime())) return;

    const itemDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    if (itemDay.getTime() === today.getTime()) {
      todayTotal += 1;
    } else if (itemDay.getTime() === yesterday.getTime()) {
      yesterdayTotal += 1;
    }
  });

  return { todayTotal, yesterdayTotal };
};

const DEVICE_TYPE_COLOR_MAP = {
  desktop: 'info',
  mobile: 'success',
  tablet: 'warning'
};

const renderUrlCell = (value) => {
  if (!value) {
    return <Typography variant="body2">-</Typography>;
  }

  const isHttpUrl = /^https?:\/\//i.test(value);

  return (
    <Tooltip title={value} arrow>
      {isHttpUrl ? (
        <Link
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          underline="hover"
          variant="body2"
          noWrap
          sx={{ width: '100%', display: 'block' }}
        >
          {value}
        </Link>
      ) : (
        <Typography variant="body2" noWrap sx={{ width: '100%' }}>
          {value}
        </Typography>
      )}
    </Tooltip>
  );
};

const isWithinDateRange = (createdAt, startDate, endDate) => {
  if (!startDate && !endDate) return true;

  const itemDate = toLocalDateString(createdAt);

  if (!itemDate) return false;
  if (startDate && itemDate < startDate) return false;
  if (endDate && itemDate > endDate) return false;

  return true;
};

const getOffsetDateString = (daysOffset = 0) => {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);

  return toLocalDateString(target);
};

const CallTrackingPage = () => {
  const [data, setData] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [yesterdayCount, setYesterdayCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [token, setToken] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const accessToken = localStorage.getItem('access_token');
      setToken(accessToken);
    }
  }, []);

  const fetchCallTracking = useCallback(
    async (page = 1, limit = 10, startDate = '', endDate = '') => {
      const activeToken =
        token || (typeof window !== 'undefined' ? localStorage.getItem('access_token') : null);

      if (!activeToken) return;

      setLoading(true);

      try {
        const params = {
          page: String(page),
          perPage: String(limit)
        };

        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const queryParams = new URLSearchParams(params).toString();

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/call-tracking?${queryParams}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `${activeToken}`
            }
          }
        );

        const result = await res.json();

        if (res.ok && (result.success || Array.isArray(result.data))) {
          const rows = Array.isArray(result.data) ? result.data : [];
          const total = result.totalRecords ?? result.total ?? rows.length;
          const hasDateFilter = Boolean(startDate || endDate);

          const apiToday =
            result.todayCount ?? result.today_count ?? result.stats?.todayCount ?? result.stats?.today_count;

          const apiYesterday =
            result.yesterdayCount ??
            result.yesterday_count ??
            result.stats?.yesterdayCount ??
            result.stats?.yesterday_count;

          const hasApiStats =
            apiToday !== undefined && apiToday !== null && apiYesterday !== undefined && apiYesterday !== null;

          if (hasApiStats) {
            setTodayCount(Number(apiToday) || 0);
            setYesterdayCount(Number(apiYesterday) || 0);
          }

          const hasOutOfRangeRow =
            hasDateFilter && rows.some((item) => !isWithinDateRange(item?.created_at, startDate, endDate));

          if (hasDateFilter && (hasOutOfRangeRow || total > rows.length)) {
            // Ensure date-wise filtering works even when backend ignores startDate/endDate or paginates unfiltered rows
            const allParams = {
              page: '1',
              perPage: String(Math.min(Math.max(total, rows.length), 5000))
            };

            if (startDate) allParams.startDate = startDate;
            if (endDate) allParams.endDate = endDate;

            const allQuery = new URLSearchParams(allParams).toString();

            const allRes = await fetch(
              `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/call-tracking?${allQuery}`,
              {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `${activeToken}`
                }
              }
            );

            const allResult = await allRes.json();
            const allRows = Array.isArray(allResult?.data) ? allResult.data : rows;
            const filteredRows = allRows.filter((item) => isWithinDateRange(item?.created_at, startDate, endDate));
            const startIndex = (page - 1) * limit;

            setData(filteredRows.slice(startIndex, startIndex + limit));
            setTotalRecords(filteredRows.length);
            setTotalPages(Math.ceil(filteredRows.length / limit) || 1);
            setCurrentPage(page);
            setPerPage(limit);

            if (!hasApiStats && allRows.length > filteredRows.length) {
              const counts = countTodayAndYesterday(allRows);

              setTodayCount(counts.todayTotal);
              setYesterdayCount(counts.yesterdayTotal);
            }

            return;
          }

          const visibleRows = hasDateFilter
            ? rows.filter((item) => isWithinDateRange(item?.created_at, startDate, endDate))
            : rows;

          const visibleTotal = hasDateFilter ? visibleRows.length : total;

          setData(visibleRows);
          setTotalRecords(visibleTotal);
          setTotalPages(hasDateFilter ? Math.ceil(visibleTotal / limit) || 1 : result.totalPages || Math.ceil(total / limit) || 1);
          setCurrentPage(result.currentPage || page);
          setPerPage(result.perPage || limit);

          if (!hasApiStats && !hasDateFilter) {
            if (total <= rows.length) {
              const counts = countTodayAndYesterday(rows);

              setTodayCount(counts.todayTotal);
              setYesterdayCount(counts.yesterdayTotal);
            } else {
              // Fallback when backend doesn't return today/yesterday counts on paginated responses
              fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/call-tracking?page=1&perPage=${Math.min(total, 5000)}`,
                {
                  method: 'GET',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `${activeToken}`
                  }
                }
              )
                .then((countRes) => countRes.json())
                .then((countResult) => {
                  const allRows = Array.isArray(countResult?.data) ? countResult.data : rows;
                  const counts = countTodayAndYesterday(allRows);

                  setTodayCount(counts.todayTotal);
                  setYesterdayCount(counts.yesterdayTotal);
                })
                .catch(() => {
                  const counts = countTodayAndYesterday(rows);

                  setTodayCount(counts.todayTotal);
                  setYesterdayCount(counts.yesterdayTotal);
                });
            }
          }
        } else {
          setErrorMessage(result.message || 'Failed to fetch call tracking records');
        }
      } catch (err) {
        console.error('Error fetching call tracking:', err);
        setErrorMessage('Error fetching call tracking records');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (token) {
      fetchCallTracking(1, 10, fromDate, toDate);
    }
  }, [token, fromDate, toDate, fetchCallTracking]);

  const handlePageChange = (zeroBasedPage, newPageSize) => {
    const pageNum = zeroBasedPage + 1;

    fetchCallTracking(pageNum, newPageSize || perPage, fromDate, toDate);
  };

  const applyDateRange = (nextFrom, nextTo) => {
    setFromDate(nextFrom);
    setToDate(nextTo);
    setCurrentPage(1);
    setPerPage(10);
  };

  const todayStr = getOffsetDateString(0);
  const yesterdayStr = getOffsetDateString(-1);
  const last7DaysStr = getOffsetDateString(-6);
  const hasDateFilter = Boolean(fromDate || toDate);

  const columns = [
    {
      field: 'id',
      headerName: 'ID',
      width: 80,
      align: 'left',
      headerAlign: 'left'
    },
    {
      field: 'phone_number',
      headerName: 'Phone Number',
      width: 155,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {params.row.phone_number || '-'}
        </Typography>
      )
    },
    {
      field: 'event_type',
      headerName: 'Event Type',
      width: 140,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) =>
        params.row.event_type ? (
          <Chip label={params.row.event_type} size="small" color="primary" variant="outlined" />
        ) : (
          <Typography variant="body2">-</Typography>
        )
    },
    {
      field: 'device_type',
      headerName: 'Device Type',
      width: 130,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => {
        const device = params.row.device_type;

        if (!device) {
          return <Typography variant="body2">-</Typography>;
        }

        const color = DEVICE_TYPE_COLOR_MAP[String(device).trim().toLowerCase()] || 'default';

        return <Chip label={device} size="small" color={color} variant="outlined" />;
      }
    },
    {
      field: 'page_url',
      headerName: 'Page URL',
      flex: 1,
      minWidth: 220,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => renderUrlCell(params.row.page_url)
    },
    {
      field: 'referrer',
      headerName: 'Referrer',
      flex: 0.8,
      minWidth: 180,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => renderUrlCell(params.row.referrer)
    },
    {
      field: 'ip_address',
      headerName: 'IP Address',
      width: 150,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {params.row.ip_address || '-'}
        </Typography>
      )
    },
    {
      field: 'user_agent',
      headerName: 'User Agent',
      flex: 1,
      minWidth: 260,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => (
        <Tooltip title={params.row.user_agent || '-'} arrow>
          <Typography variant="body2" noWrap sx={{ width: '100%' }}>
            {params.row.user_agent || '-'}
          </Typography>
        </Tooltip>
      )
    },
    {
      field: 'created_at',
      headerName: 'Created At',
      width: 190,
      align: 'left',
      headerAlign: 'left',
      renderCell: (params) => {
        if (!params.row.created_at) return <Typography variant="body2">-</Typography>;

        const d = new Date(params.row.created_at);

        return (
          <Typography variant="body2">
            {Number.isNaN(d.getTime()) ? params.row.created_at : d.toLocaleString('en-GB')}
          </Typography>
        );
      }
    }
  ];

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
           Website Call Tracking
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => fetchCallTracking(currentPage, perPage, fromDate, toDate)}
            disabled={loading}
            sx={{ borderRadius: 2 }}
          >
            Refresh
          </Button>
        </Box>
      </Grid>

      <Grid item xs={12} sm={6} md={4}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: '#e3f2fd', color: '#1976d2', width: 48, height: 48 }}>
              <PhoneInTalkIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                {hasDateFilter ? 'FILTERED CALL CLICKING' : 'TOTAL CALL CLICKING'}
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {totalRecords}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={4}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: '#e8f5e9', color: '#2e7d32', width: 48, height: 48 }}>
              <TodayIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                TODAY CALL CLICKING
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                {todayCount}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={4}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: '#fff3e0', color: '#e65100', width: 48, height: 48 }}>
              <HistoryIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                YESTERDAY CALL CLICKING
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#e65100' }}>
                {yesterdayCount}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, overflow: 'hidden' }}>
          <Box
            sx={{
              p: 2,
              borderBottom: '1px solid #f0f0f0',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2
            }}
          >
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
              <TextField
                label="From Date"
                type="date"
                size="small"
                value={fromDate}
                onChange={(e) => {
                  const nextFrom = e.target.value;

                  applyDateRange(nextFrom, toDate && nextFrom && nextFrom > toDate ? nextFrom : toDate);
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{ max: toDate || undefined }}
                sx={{ minWidth: 165 }}
              />
              <TextField
                label="To Date"
                type="date"
                size="small"
                value={toDate}
                onChange={(e) => {
                  const nextTo = e.target.value;

                  applyDateRange(fromDate && nextTo && nextTo < fromDate ? nextTo : fromDate, nextTo);
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: fromDate || undefined }}
                sx={{ minWidth: 165 }}
              />
              <Button
                size="small"
                variant={fromDate === todayStr && toDate === todayStr ? 'contained' : 'outlined'}
                onClick={() => applyDateRange(todayStr, todayStr)}
              >
                Today
              </Button>
              <Button
                size="small"
                variant={fromDate === yesterdayStr && toDate === yesterdayStr ? 'contained' : 'outlined'}
                onClick={() => applyDateRange(yesterdayStr, yesterdayStr)}
              >
                Yesterday
              </Button>
              <Button
                size="small"
                variant={fromDate === last7DaysStr && toDate === todayStr ? 'contained' : 'outlined'}
                onClick={() => applyDateRange(last7DaysStr, todayStr)}
              >
                Last 7 Days
              </Button>
              {hasDateFilter && (
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<ClearIcon />}
                  onClick={() => applyDateRange('', '')}
                >
                  Clear
                </Button>
              )}
            </Box>
            {hasDateFilter && (
              <Typography variant="body2" color="textSecondary">
                {`${fromDate || '...'} to ${toDate || '...'}`}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              width: '100%',
              '& .MuiDataGrid-root': {
                border: 'none'
              },
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#f8f9fa',
                borderBottom: '1px solid #e0e0e0'
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 700
              },
              '& .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid #f0f0f0'
              },
              '& .MuiDataGrid-row:hover': {
                backgroundColor: '#fafafa'
              }
            }}
          >
            <CommonDataTable
              key={`${fromDate}-${toDate}`}
              columns={columns}
              items={data}
              totalRecords={totalRecords}
              totalPages={totalPages}
              currentPage={currentPage}
              rowsPerPage={perPage}
              onPageChange={handlePageChange}
            />
          </Box>
        </Card>
      </Grid>

      <Snackbar
        open={!!errorMessage}
        autoHideDuration={4000}
        onClose={() => setErrorMessage('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <MuiAlert elevation={6} variant="filled" onClose={() => setErrorMessage('')} severity="error">
          {errorMessage}
        </MuiAlert>
      </Snackbar>
    </Grid>
  );
};

export default CallTrackingPage;

