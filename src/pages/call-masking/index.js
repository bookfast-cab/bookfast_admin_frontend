import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  TextField,
  Snackbar,
  Avatar,
  Chip,
  MenuItem,
  CircularProgress,
  Tooltip,
  Collapse,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider
} from '@mui/material';
import MuiAlert from '@mui/material/Alert';
import RefreshIcon from '@mui/icons-material/Refresh';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import AddIcCallIcon from '@mui/icons-material/AddIcCall';
import ClearIcon from '@mui/icons-material/Clear';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import CommonDataTable from 'src/components/CommonDataTable';
import { formatDate } from 'src/utils/utils';
import {
  fetchCallMaskingList,
  fetchCallMaskingById,
  assignCallMasking,
  releaseCallMasking
} from 'src/apis/callMaskingApis';

const STATUS_COLOR_MAP = {
  active: 'success',
  assigned: 'success',
  released: 'default',
  expired: 'warning',
  failed: 'error'
};

const normalizePhone = (value = '') => String(value).replace(/[^\d+]/g, '').trim();

const formatSafeDateTime = (value) => {
  if (!value) return '-';

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return String(value);

  return formatDate(value).trim();
};

const CallMaskingPage = () => {
  const router = useRouter();
  const [assignOpen, setAssignOpen] = useState(false);
  const [customerNumber, setCustomerNumber] = useState('');
  const [driverNumber, setDriverNumber] = useState('');
  const [tripId, setTripId] = useState('');
  const [expiryMinutes, setExpiryMinutes] = useState('');
  const [remarks, setRemarks] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [loadingDetailsId, setLoadingDetailsId] = useState(null);
  const [detailsTargetId, setDetailsTargetId] = useState(null);
  const [detailsData, setDetailsData] = useState(null);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [releasingId, setReleasingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    tripLinked: 0
  });

  const [toast, setToast] = useState({ open: false, severity: 'success', message: '' });

  const showToast = (severity, message) => {
    setToast({ open: true, severity, message });
  };

  const loadCallMaskingList = useCallback(
    async (page = currentPage, limit = perPage, overrideSearch = undefined) => {
      setLoading(true);
      try {
        const res = await fetchCallMaskingList({
          page,
          perPage: limit,
          search: overrideSearch !== undefined ? overrideSearch : searchText,
          status: statusFilter,
          fromDate,
          toDate
        });

        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res?.rows) ? res.rows : [];

        const normalizedRows = list.map((item, idx) => ({
          ...item,
          id: item.id ?? item._id ?? `${page}-${idx}`
        }));

        setRows(normalizedRows);
        setTotalRecords(Number(res?.totalRecords ?? res?.total ?? normalizedRows.length));
        setTotalPages(Number(res?.totalPages ?? 1));
        setCurrentPage(Number(res?.currentPage ?? page));

        if (res?.stats) {
          setStats({
            total: Number(res.stats.total ?? res?.totalRecords ?? normalizedRows.length),
            active: Number(res.stats.active ?? 0),
            tripLinked: Number(res.stats.tripLinked ?? 0)
          });
        } else {
          setStats({
            total: Number(res?.totalRecords ?? normalizedRows.length),
            active: normalizedRows.filter((r) => ['active', 'assigned'].includes(String(r.status).toLowerCase())).length,
            tripLinked: normalizedRows.filter((r) => Boolean(r.trip_id)).length
          });
        }
      } catch (err) {
        showToast('error', err.message || 'Failed to load call masking records');
      } finally {
        setLoading(false);
      }
    },
    [currentPage, perPage, searchText, statusFilter, fromDate, toDate]
  );

  useEffect(() => {
    loadCallMaskingList(1, perPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perPage, statusFilter, fromDate, toDate]);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();

    const cleanCustomer = normalizePhone(customerNumber);
    const cleanDriver = normalizePhone(driverNumber);
    const cleanTripId = tripId.trim();
    const cleanExpiry = expiryMinutes.trim();

    if (!cleanCustomer || cleanCustomer.length < 10) {
      showToast('error', 'Please enter a valid Customer Number (at least 10 digits)');

      return;
    }

    if (!cleanDriver || cleanDriver.length < 10) {
      showToast('error', 'Please enter a valid Driver Number (at least 10 digits)');

      return;
    }

    let parsedExpiry = null;

    if (cleanExpiry !== '') {
      parsedExpiry = Number.parseInt(cleanExpiry, 10);

      if (!Number.isInteger(parsedExpiry) || parsedExpiry < 1 || parsedExpiry > 43200) {
        showToast('error', 'Expiry minutes must be an integer between 1 and 43200');

        return;
      }
    }

    setAssigning(true);
    try {
      const payload = {
        customer_number: cleanCustomer,
        driver_number: cleanDriver,
        ...(cleanTripId ? { trip_id: cleanTripId } : {}),
        ...(parsedExpiry !== null ? { expiry_minutes: parsedExpiry } : {}),
        ...(remarks.trim() ? { remarks: remarks.trim() } : {})
      };

      const res = await assignCallMasking(payload);

      showToast('success', res?.message || 'Call masking number assigned successfully');
      setCustomerNumber('');
      setDriverNumber('');
      setTripId('');
      setExpiryMinutes('');
      setRemarks('');
      await loadCallMaskingList(1, perPage);
    } catch (err) {
      showToast('error', err.message || 'Failed to assign call masking number');
    } finally {
      setAssigning(false);
    }
  };

  const loadSessionDetails = async (id, openOnSuccess = false) => {
    if (!id) return false;

    setDetailsLoading(true);
    try {
      const res = await fetchCallMaskingById(id);

      setDetailsData(res);

      if (res?.data) {
        setRows((prev) =>
          prev.map((row) => (row.id === res.data.id ? { ...row, ...res.data } : row))
        );
      }

      if (openOnSuccess) {
        setDetailsOpen(true);
      }

      return true;
    } catch (err) {
      showToast('error', err.message || 'Failed to sync session details');

      return false;
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleOpenDetails = async (row) => {
    const targetId = row?.id || row?.edesy_ref_id;

    setDetailsTargetId(targetId);
    setLoadingDetailsId(row?.id ?? targetId);
    try {
      await loadSessionDetails(targetId, true);
    } finally {
      setLoadingDetailsId(null);
    }
  };

  const handleRelease = async (id) => {
    setReleasingId(id);
    try {
      const res = await releaseCallMasking(id);

      showToast('success', res?.message || 'Call masking released');
      await loadCallMaskingList(currentPage, perPage);

      if (detailsOpen && detailsTargetId === id) {
        await loadSessionDetails(id);
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to release call masking');
    } finally {
      setReleasingId(null);
    }
  };

  const handlePageChange = (zeroBasedPage, newPageSize) => {
    const nextPage = zeroBasedPage + 1;

    setCurrentPage(nextPage);
    setPerPage(newPageSize);
    loadCallMaskingList(nextPage, newPageSize);
  };

  const handleClearFilters = () => {
    setSearchText('');
    setStatusFilter('');
    setFromDate('');
    setToDate('');
    setCurrentPage(1);
    loadCallMaskingList(1, perPage, '');
  };

  const columns = [
    {
      field: 'id',
      headerName: 'ID',
      width: 75
    },
    {
      field: 'virtual_number',
      headerName: 'Masked / DID Number',
      minWidth: 165,
      flex: 1,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>
          {params.value || params.row?.masked_number || '-'}
        </Typography>
      )
    },
    {
      field: 'customer_number',
      headerName: 'Customer Number',
      minWidth: 145,
      flex: 1,
      renderCell: (params) => <Typography variant="body2">{params.value || '-'}</Typography>
    },
    {
      field: 'driver_number',
      headerName: 'Driver Number',
      minWidth: 145,
      flex: 1,
      renderCell: (params) => <Typography variant="body2">{params.value || '-'}</Typography>
    },
    {
      field: 'trip_id',
      headerName: 'Trip ID',
      minWidth: 110,
      renderCell: (params) =>
        params.value ? (
          <Tooltip title="Open in Trips" arrow>
            <Chip
              label={`#${params.value}`}
              size="small"
              color="info"
              variant="outlined"
              clickable
              onClick={() => router.push(`/trips?trip_id=${encodeURIComponent(params.value)}`)}
              sx={{ cursor: 'pointer', fontWeight: 600 }}
            />
          </Tooltip>
        ) : (
          <Typography variant="body2" color="textSecondary">
            -
          </Typography>
        )
    },
    {
      field: 'status',
      headerName: 'Status',
      minWidth: 110,
      renderCell: (params) => {
        const val = String(params.value || 'active').toLowerCase();

        return (
          <Chip
            label={val.toUpperCase()}
            size="small"
            color={STATUS_COLOR_MAP[val] || 'default'}
            sx={{ fontWeight: 600 }}
          />
        );
      }
    },
    {
      field: 'edesy_ref_id',
      headerName: 'Edesy Ref ID',
      minWidth: 140,
      renderCell: (params) => (
        <Tooltip title={params.value || ''} arrow>
          <Typography variant="body2" noWrap>
            {params.value || params.row?.provider_ref_id || '-'}
          </Typography>
        </Tooltip>
      )
    },
    {
      field: 'created_at',
      headerName: 'Assigned Time',
      minWidth: 185,
      renderCell: (params) => (
        <Typography variant="body2">{formatSafeDateTime(params.value || params.row?.assigned_at)}</Typography>
      )
    },
    {
      field: 'remarks',
      headerName: 'Remarks',
      minWidth: 150,
      flex: 1,
      renderCell: (params) => (
        <Tooltip title={params.value || ''} arrow>
          <Typography variant="body2" noWrap>
            {params.value || '-'}
          </Typography>
        </Tooltip>
      )
    },
    {
      field: 'actions',
      headerName: 'Action',
      minWidth: 205,
      sortable: false,
      renderCell: (params) => {
        const status = String(params.row?.status || '').toLowerCase();
        const isActive = status === 'active';

        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              size="small"
              color="info"
              variant="outlined"
              startIcon={
                loadingDetailsId === params.row.id ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <VisibilityIcon fontSize="small" />
                )
              }
              disabled={loadingDetailsId === params.row.id}
              onClick={() => handleOpenDetails(params.row)}
            >
              {loadingDetailsId === params.row.id ? 'Loading...' : 'Details'}
            </Button>
            {isActive && (
              <Button
                size="small"
                color="warning"
                variant="outlined"
                startIcon={<LinkOffIcon fontSize="small" />}
                disabled={releasingId === params.row.id}
                onClick={() => handleRelease(params.row.id)}
              >
                {releasingId === params.row.id ? 'Wait...' : 'Release'}
              </Button>
            )}
          </Box>
        );
      }
    }
  ];

  const hasFilters = Boolean(searchText || statusFilter || fromDate || toDate);

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <div>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              Assign Call Masking
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Assign Edesy virtual call masking numbers, link optional Trip ID, and track assignment history
            </Typography>
          </div>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Button
              variant="contained"
              startIcon={<AddIcCallIcon />}
              onClick={() => setAssignOpen((prev) => !prev)}
            >
              {assignOpen ? 'Close Assign' : 'Assign'}
            </Button>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => loadCallMaskingList(currentPage, perPage)}
              disabled={loading}
            >
              Refresh
            </Button>
          </Box>
        </Box>
      </Grid>

      <Grid item xs={12} sm={6} md={4}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: '#e3f2fd', color: '#1565c0', width: 48, height: 48 }}>
              <PhoneInTalkIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                TOTAL ASSIGNED
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#1565c0' }}>
                {stats.total}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={4}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: '#e8f5e9', color: '#2e7d32', width: 48, height: 48 }}>
              <CheckCircleOutlineIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                ACTIVE MASKINGS
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                {stats.active}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={4}>
        <Card sx={{ borderRadius: 2, boxShadow: 1, p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: '#fff3e0', color: '#e65100', width: 48, height: 48 }}>
              <DirectionsCarIcon />
            </Avatar>
            <div>
              <Typography variant="caption" color="textSecondary">
                TRIP LINKED
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#e65100' }}>
                {stats.tripLinked}
              </Typography>
            </div>
          </Box>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card sx={{ borderRadius: 2, boxShadow: 1 }}>
          <Box
            onClick={() => setAssignOpen((prev) => !prev)}
            sx={{
              px: 2.5,
              py: 1.75,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              borderBottom: assignOpen ? '1px solid #f0f0f0' : 'none',
              userSelect: 'none'
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Assign Number via Edesy
            </Typography>
            <IconButton size="small" aria-label={assignOpen ? 'Collapse assign section' : 'Expand assign section'}>
              {assignOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
          <Collapse in={assignOpen}>
            <CardContent>
              <Box component="form" onSubmit={handleAssignSubmit}>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      required
                      size="small"
                      label="Customer Number"
                      placeholder="e.g. 9876543210"
                      value={customerNumber}
                      onChange={(e) => setCustomerNumber(e.target.value.replace(/\D/g, ''))}
                      inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      required
                      size="small"
                      label="Driver Number"
                      placeholder="e.g. 9123456789"
                      value={driverNumber}
                      onChange={(e) => setDriverNumber(e.target.value.replace(/\D/g, ''))}
                      inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Trip ID (Optional)"
                      placeholder="e.g. ORD-4821"
                      value={tripId}
                      onChange={(e) => setTripId(e.target.value)}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Expiry Mins (Optional)"
                      placeholder="1 - 43200"
                      value={expiryMinutes}
                      onChange={(e) => setExpiryMinutes(e.target.value.replace(/\D/g, ''))}
                      inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 5 }}
                    />
                  </Grid>

                  <Grid item xs={12} md={2}>
                    <Button
                      fullWidth
                      type="submit"
                      variant="contained"
                      disabled={assigning}
                      startIcon={assigning ? <CircularProgress size={16} color="inherit" /> : <AddIcCallIcon />}
                      sx={{ height: 40 }}
                    >
                      {assigning ? 'Assigning...' : 'Assign'}
                    </Button>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Remarks (Optional)"
                      placeholder="e.g. Trip call masking"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Collapse>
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
              gap: 1.5
            }}
          >
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
              <TextField
                size="small"
                label="Search Number / Trip ID"
                placeholder="Search..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setCurrentPage(1);
                    loadCallMaskingList(1, perPage, searchText);
                  }
                }}
                sx={{ minWidth: 210 }}
              />
              <Button
                variant="contained"
                startIcon={<SearchIcon />}
                disabled={loading}
                onClick={() => {
                  setCurrentPage(1);
                  loadCallMaskingList(1, perPage, searchText);
                }}
                sx={{ height: 40 }}
              >
                Search
              </Button>
              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                sx={{ minWidth: 135 }}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="released">Released</MenuItem>
                <MenuItem value="expired">Expired</MenuItem>
                <MenuItem value="failed">Failed</MenuItem>
              </TextField>
              <TextField
                label="From Date"
                type="date"
                size="small"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 155 }}
              />
              <TextField
                label="To Date"
                type="date"
                size="small"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 155 }}
              />
              {hasFilters && (
                <Button size="small" color="inherit" startIcon={<ClearIcon />} onClick={handleClearFilters}>
                  Clear
                </Button>
              )}
            </Box>
          </Box>

          <Box
            sx={{
              width: '100%',
              '& .MuiDataGrid-root': { border: 'none' },
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#f8f9fa',
                borderBottom: '1px solid #e0e0e0'
              },
              '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 700 },
              '& .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid #f0f0f0'
              },
              '& .MuiDataGrid-row:hover': { backgroundColor: '#fafafa' }
            }}
          >
            <CommonDataTable
              columns={columns}
              items={rows}
              totalRecords={totalRecords}
              totalPages={totalPages}
              currentPage={currentPage}
              rowsPerPage={perPage}
              onPageChange={handlePageChange}
            />
          </Box>
        </Card>
      </Grid>

      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Session Details
            </Typography>
            <Chip
              size="small"
              label={detailsData?.synced ? 'Live Synced' : 'DB Record'}
              color={detailsData?.synced ? 'success' : 'default'}
              variant="outlined"
            />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={detailsLoading ? <CircularProgress size={14} /> : <RefreshIcon />}
              disabled={detailsLoading}
              onClick={() => loadSessionDetails(detailsTargetId)}
            >
              Refresh Status
            </Button>
            <IconButton size="small" onClick={() => setDetailsOpen(false)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {detailsLoading && !detailsData?.session && !detailsData?.data ? (
            <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : (
            (() => {
              const dbRow = detailsData?.data || {};
              const live = detailsData?.session || {};
              const statusVal = String(live.status || dbRow.status || 'active').toLowerCase();

              const items = [
                { label: 'Session ID', value: live.session_id || dbRow.edesy_ref_id || '-' },
                { label: 'Virtual / Masked Number', value: live.virtual_number || dbRow.virtual_number || '-' },
                {
                  label: 'Status',
                  value: (
                    <Chip
                      label={statusVal.toUpperCase()}
                      size="small"
                      color={STATUS_COLOR_MAP[statusVal] || 'default'}
                      sx={{ fontWeight: 600 }}
                    />
                  )
                },
                { label: 'Customer (Party A)', value: live.party_a || dbRow.customer_number || '-' },
                { label: 'Driver (Party B)', value: live.party_b || dbRow.driver_number || '-' },
                { label: 'Trip ID / Reference', value: live.reference || dbRow.trip_id || '-' },
                {
                  label: 'Total Calls',
                  value: live.total_calls !== undefined && live.total_calls !== null ? String(live.total_calls) : '-'
                },
                {
                  label: 'One Way',
                  value: live.one_way !== undefined && live.one_way !== null ? (live.one_way ? 'Yes' : 'No') : '-'
                },
                {
                  label: 'Max Duration',
                  value:
                    live.max_duration_sec !== undefined && live.max_duration_sec !== null
                      ? `${live.max_duration_sec} sec`
                      : '-'
                },
                { label: 'Expires At', value: formatSafeDateTime(live.expires_at) },
                { label: 'Created At', value: formatSafeDateTime(live.created_at || dbRow.created_at) },
                { label: 'Remarks', value: dbRow.remarks || '-' }
              ];

              return (
                <Grid container spacing={2} sx={{ pt: 0.5 }}>
                  {items.map((item) => (
                    <Grid item xs={12} sm={6} key={item.label}>
                      <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                        {item.label}
                      </Typography>
                      {typeof item.value === 'string' ? (
                        <Typography variant="body2" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
                          {item.value}
                        </Typography>
                      ) : (
                        <Box sx={{ mt: 0.5 }}>{item.value}</Box>
                      )}
                    </Grid>
                  ))}
                </Grid>
              );
            })()
          )}
        </DialogContent>
        <Divider />
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          {(() => {
            const dbRow = detailsData?.data || {};
            const live = detailsData?.session || {};
            const statusVal = String(live.status || dbRow.status || '').toLowerCase();
            const isActive = statusVal === 'active';

            return (
              <>
                {dbRow.id && isActive && (
                  <Button
                    color="warning"
                    variant="outlined"
                    startIcon={<LinkOffIcon />}
                    disabled={releasingId === dbRow.id}
                    onClick={() => handleRelease(dbRow.id)}
                  >
                    {releasingId === dbRow.id ? 'Releasing...' : 'Release Session'}
                  </Button>
                )}
                <Button variant="contained" onClick={() => setDetailsOpen(false)}>
                  Close
                </Button>
              </>
            );
          })()}
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <MuiAlert
          elevation={6}
          variant="filled"
          severity={toast.severity}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        >
          {toast.message}
        </MuiAlert>
      </Snackbar>
    </Grid>
  );
};

export default CallMaskingPage;
