import { useState, useEffect, useCallback, useRef } from 'react';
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
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  IconButton
} from '@mui/material';
import MuiAlert from '@mui/material/Alert';
import { DataGrid } from '@mui/x-data-grid';
import RefreshIcon from '@mui/icons-material/Refresh';
import VisibilityIcon from '@mui/icons-material/Visibility';
import TodayIcon from '@mui/icons-material/Today';
import HistoryIcon from '@mui/icons-material/History';
import GroupIcon from '@mui/icons-material/Group';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { fetchWebsitePageviews } from 'src/apis/websitePageviewsApis';

const DEVICE_TYPE_COLOR_MAP = {
  desktop: 'info',
  mobile: 'success',
  tablet: 'warning'
};

const DEVICE_TYPE_OPTIONS = [
  { value: 'all', label: 'All Devices' },
  { value: 'desktop', label: 'Desktop' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'tablet', label: 'Tablet' }
];

const DEFAULT_SORT_COLUMN = 'visited_at';
const DEFAULT_SORT_DIRECTION = 'DESC';

const EMPTY_UNIQUE_STATS = {
  total: null,
  today: null,
  yesterday: null
};

const pickNumericStat = (candidates) => {
  for (let i = 0; i < candidates.length; i += 1) {
    const val = candidates[i];

    if (val !== undefined && val !== null && val !== '') {
      const parsed = Number(val);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
};

const getISTDateString = (daysOffset = 0) => {
  const target = new Date(Date.now() + daysOffset * 24 * 60 * 60 * 1000);

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(target);
};

const toISTDateKey = (dateValue) => {
  if (!dateValue) return '';

  const parsed = new Date(dateValue);

  if (Number.isNaN(parsed.getTime())) return '';

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(parsed);
};

const extractUniqueVisitorStats = (result, rows, totalRecords, hasActiveFilters) => {
  const uv = result?.uniqueVisitors || result?.uniqueStats || {};
  const byVisitor = uv?.byVisitorId || uv?.visitorId || uv?.visitor_id || uv || {};

  const visitorStats = {
    total: pickNumericStat([
      byVisitor.total,
      result?.totalUniqueVisitors,
      result?.uniqueVisitorsTotal,
      result?.uniqueVisitorCount,
      result?.total_unique_visitors
    ]),
    today: pickNumericStat([
      byVisitor.today,
      result?.todayUniqueVisitors,
      result?.uniqueVisitorsToday,
      result?.today_unique_visitors
    ]),
    yesterday: pickNumericStat([
      byVisitor.yesterday,
      result?.yesterdayUniqueVisitors,
      result?.uniqueVisitorsYesterday,
      result?.yesterday_unique_visitors
    ])
  };

  const hasAllBackendVisitor =
    visitorStats.total !== null && visitorStats.today !== null && visitorStats.yesterday !== null;

  if (hasAllBackendVisitor) {
    return visitorStats;
  }

  if (!hasActiveFilters && rows.length >= totalRecords) {
    const todayKey = getISTDateString(0);
    const yesterdayKey = getISTDateString(-1);
    const totalSet = new Set();
    const todaySet = new Set();
    const yesterdaySet = new Set();

    rows.forEach((row) => {
      const vid = row?.visitor_id ? String(row.visitor_id).trim() : '';

      if (!vid) return;

      const dateKey = toISTDateKey(row?.visited_at);

      totalSet.add(vid);
      if (dateKey === todayKey) todaySet.add(vid);
      if (dateKey === yesterdayKey) yesterdaySet.add(vid);
    });

    return {
      total: visitorStats.total ?? totalSet.size,
      today: visitorStats.today ?? todaySet.size,
      yesterday: visitorStats.yesterday ?? yesterdaySet.size
    };
  }

  return visitorStats;
};

const formatISTDateTime = (dateValue) => {
  if (!dateValue) return '-';

  const d = new Date(dateValue);

  if (Number.isNaN(d.getTime())) return String(dateValue);

  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

const renderTruncatedCell = (value, sx = {}) => {
  if (!value) {
    return <Typography variant="body2">-</Typography>;
  }

  return (
    <Tooltip title={value} arrow>
      <Typography variant="body2" noWrap sx={{ width: '100%', ...sx }}>
        {value}
      </Typography>
    </Tooltip>
  );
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

const EmptyPageviewsOverlay = ({ hasActiveFilters }) => (
  <Box
    sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      p: 3,
      textAlign: 'center'
    }}
  >
    <VisibilityIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
    <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.secondary' }}>
      No website pageviews found
    </Typography>
    <Typography variant="body2" color="text.secondary">
      {hasActiveFilters
        ? 'Try adjusting or resetting your search, device type, or date filters.'
        : 'Pageview activity will appear here once visitors browse the website.'}
    </Typography>
  </Box>
);

const WebsitePageviewsPage = () => {
  const [data, setData] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [yesterdayCount, setYesterdayCount] = useState(0);
  const [uniqueStats, setUniqueStats] = useState(EMPTY_UNIQUE_STATS);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [deviceType, setDeviceType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortColumn, setSortColumn] = useState(DEFAULT_SORT_COLUMN);
  const [sortDirection, setSortDirection] = useState(DEFAULT_SORT_DIRECTION);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [token, setToken] = useState(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const accessToken = localStorage.getItem('access_token');
      setToken(accessToken);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== searchInput) {
          setCurrentPage(1);
        }

        return searchInput;
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadPageviews = useCallback(async () => {
    const activeToken =
      token || (typeof window !== 'undefined' ? localStorage.getItem('access_token') : null);

    if (!activeToken) return;

    const currentRequestId = ++requestIdRef.current;

    setLoading(true);

    try {
      const result = await fetchWebsitePageviews({
        page: currentPage,
        perPage,
        search: debouncedSearch,
        device_type: deviceType,
        startDate,
        endDate,
        sortColumn,
        sort: sortDirection
      });

      if (currentRequestId !== requestIdRef.current) return;

      const rows = Array.isArray(result?.data) ? result.data : [];
      const nextTotal = Number(result?.totalRecords ?? result?.total ?? rows.length) || 0;

      const nextHasActiveFilters = Boolean(
        debouncedSearch.trim() || deviceType !== 'all' || startDate || endDate
      );

      setData(rows);
      setTotalRecords(nextTotal);
      setTodayCount(Number(result?.todayCount ?? 0) || 0);
      setYesterdayCount(Number(result?.yesterdayCount ?? 0) || 0);
      setUniqueStats(extractUniqueVisitorStats(result, rows, nextTotal, nextHasActiveFilters));
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;

      console.error('Error fetching website pageviews:', err);
      setErrorMessage(err?.message || 'Error fetching website pageviews');
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [token, currentPage, perPage, debouncedSearch, deviceType, startDate, endDate, sortColumn, sortDirection]);

  useEffect(() => {
    if (token) {
      loadPageviews();
    }
  }, [token, loadPageviews]);

  const handlePaginationModelChange = (model) => {
    const nextPage = model.page + 1;
    const nextPageSize = model.pageSize || 10;

    if (nextPageSize !== perPage) {
      setPerPage(nextPageSize);
      setCurrentPage(1);
    } else {
      setCurrentPage(nextPage);
    }
  };

  const handleSortModelChange = (model) => {
    if (Array.isArray(model) && model.length > 0 && model[0]?.field) {
      setSortColumn(model[0].field);
      setSortDirection(model[0].sort === 'asc' ? 'ASC' : 'DESC');
    } else {
      setSortColumn(DEFAULT_SORT_COLUMN);
      setSortDirection(DEFAULT_SORT_DIRECTION);
    }

    setCurrentPage(1);
  };

  const applyDateRange = (nextStart, nextEnd) => {
    setStartDate(nextStart);
    setEndDate(nextEnd);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDeviceType('all');
    setStartDate('');
    setEndDate('');
    setSortColumn(DEFAULT_SORT_COLUMN);
    setSortDirection(DEFAULT_SORT_DIRECTION);
    setCurrentPage(1);
  };

  const todayStr = getISTDateString(0);
  const yesterdayStr = getISTDateString(-1);
  const last7DaysStr = getISTDateString(-6);
  const hasDateFilter = Boolean(startDate || endDate);

  const hasActiveFilters = Boolean(
    searchInput.trim() || debouncedSearch.trim() || deviceType !== 'all' || hasDateFilter
  );

  const columns = [
    {
      field: 'id',
      headerName: 'ID',
      width: 80,
      align: 'left',
      headerAlign: 'left',
      sortable: true
    },
    {
      field: 'visitor_id',
      headerName: 'Visitor ID',
      width: 175,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => renderTruncatedCell(params.row.visitor_id, { fontWeight: 500 })
    },
    {
      field: 'page_title',
      headerName: 'Page Title',
      flex: 0.9,
      minWidth: 200,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => renderTruncatedCell(params.row.page_title)
    },
    {
      field: 'page_url',
      headerName: 'Page URL',
      flex: 1,
      minWidth: 220,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => renderUrlCell(params.row.page_url)
    },
    {
      field: 'referrer',
      headerName: 'Referrer',
      flex: 0.8,
      minWidth: 180,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => renderUrlCell(params.row.referrer)
    },
    {
      field: 'ip',
      headerName: 'IP',
      width: 145,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {params.row.ip || '-'}
        </Typography>
      )
    },
    {
      field: 'device_type',
      headerName: 'Device Type',
      width: 130,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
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
      field: 'user_agent',
      headerName: 'User Agent',
      flex: 1,
      minWidth: 240,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => renderTruncatedCell(params.row.user_agent)
    },
    {
      field: 'visited_at',
      headerName: 'Visited At',
      width: 210,
      align: 'left',
      headerAlign: 'left',
      sortable: true,
      renderCell: (params) => (
        <Typography variant="body2">{formatISTDateTime(params.row.visited_at)}</Typography>
      )
    }
  ];

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Website page tracking
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadPageviews}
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
              <VisibilityIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                TOTAL RECORDS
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
                TODAY PAGEVIEWS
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
                YESTERDAY PAGEVIEWS
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#e65100' }}>
                {yesterdayCount}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      {[
        {
          key: 'total',
          label: 'TOTAL UNIQUE VISITORS',
          icon: <GroupIcon />,
          avatarBg: '#ede7f6',
          avatarColor: '#5e35b1',
          valueColor: 'text.primary'
        },
        {
          key: 'today',
          label: 'TODAY UNIQUE VISITORS',
          icon: <TodayIcon />,
          avatarBg: '#e0f2f1',
          avatarColor: '#00695c',
          valueColor: '#00695c'
        },
        {
          key: 'yesterday',
          label: 'YESTERDAY UNIQUE VISITORS',
          icon: <HistoryIcon />,
          avatarBg: '#fce4ec',
          avatarColor: '#ad1457',
          valueColor: '#ad1457'
        }
      ].map((card) => {
        const value = uniqueStats?.[card.key];

        return (
          <Grid item xs={12} sm={6} md={4} key={card.key}>
            <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: card.avatarBg, color: card.avatarColor, width: 48, height: 48 }}>
                  {card.icon}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                    {card.label}
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: card.valueColor }}>
                    {value !== null && value !== undefined ? value : '-'}
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
        );
      })}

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
                label="Search"
                placeholder="Visitor, URL, title, IP, referrer..."
                size="small"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setDebouncedSearch(searchInput);
                    setCurrentPage(1);
                  }
                }}
                sx={{ minWidth: 240 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: searchInput ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label="Clear search"
                        onClick={() => {
                          setSearchInput('');
                          setDebouncedSearch('');
                          setCurrentPage(1);
                        }}
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null
                }}
              />

              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel id="device-type-filter-label">Device Type</InputLabel>
                <Select
                  labelId="device-type-filter-label"
                  label="Device Type"
                  value={deviceType}
                  onChange={(e) => {
                    setDeviceType(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  {DEVICE_TYPE_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Start Date"
                type="date"
                size="small"
                value={startDate}
                onChange={(e) => {
                  const nextStart = e.target.value;

                  applyDateRange(
                    nextStart,
                    endDate && nextStart && nextStart > endDate ? nextStart : endDate
                  );
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{ max: endDate || undefined }}
                sx={{ minWidth: 160 }}
              />

              <TextField
                label="End Date"
                type="date"
                size="small"
                value={endDate}
                onChange={(e) => {
                  const nextEnd = e.target.value;

                  applyDateRange(
                    startDate && nextEnd && nextEnd < startDate ? nextEnd : startDate,
                    nextEnd
                  );
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: startDate || undefined }}
                sx={{ minWidth: 160 }}
              />

              <Button
                size="small"
                variant={startDate === todayStr && endDate === todayStr ? 'contained' : 'outlined'}
                onClick={() => applyDateRange(todayStr, todayStr)}
              >
                Today
              </Button>
              <Button
                size="small"
                variant={
                  startDate === yesterdayStr && endDate === yesterdayStr ? 'contained' : 'outlined'
                }
                onClick={() => applyDateRange(yesterdayStr, yesterdayStr)}
              >
                Yesterday
              </Button>
              <Button
                size="small"
                variant={
                  startDate === last7DaysStr && endDate === todayStr ? 'contained' : 'outlined'
                }
                onClick={() => applyDateRange(last7DaysStr, todayStr)}
              >
                Last 7 Days
              </Button>

              <Button
                size="small"
                variant="outlined"
                color="inherit"
                startIcon={<RestartAltIcon />}
                onClick={handleResetFilters}
                disabled={!hasActiveFilters || loading}
              >
                Reset
              </Button>
            </Box>

            {hasDateFilter && (
              <Typography variant="body2" color="textSecondary">
                {`${startDate || '...'} to ${endDate || '...'}`}
              </Typography>
            )}
          </Box>

          <Box
            sx={{
              width: '100%',
              '& .MuiDataGrid-root': {
                border: 'none',
                minHeight: 420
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
            <DataGrid
              rows={data}
              columns={columns}
              getRowId={(row) => row.id}
              rowCount={totalRecords}
              paginationMode="server"
              paginationModel={{
                page: Math.max(0, currentPage - 1),
                pageSize: perPage
              }}
              onPaginationModelChange={handlePaginationModelChange}
              pageSizeOptions={[10, 20, 50, 100]}
              sortingMode="server"
              sortingOrder={['desc', 'asc']}
              sortModel={[
                {
                  field: sortColumn,
                  sort: sortDirection === 'ASC' ? 'asc' : 'desc'
                }
              ]}
              onSortModelChange={handleSortModelChange}
              loading={loading}
              disableColumnMenu
              disableRowSelectionOnClick
              slots={{
                noRowsOverlay: EmptyPageviewsOverlay
              }}
              slotProps={{
                noRowsOverlay: {
                  hasActiveFilters
                }
              }}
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
        <MuiAlert
          elevation={6}
          variant="filled"
          onClose={() => setErrorMessage('')}
          severity="error"
        >
          {errorMessage}
        </MuiAlert>
      </Snackbar>
    </Grid>
  );
};

export default WebsitePageviewsPage;
