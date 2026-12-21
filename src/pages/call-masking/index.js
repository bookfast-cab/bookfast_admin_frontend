import { useState, useEffect, useCallback } from 'react';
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
  Divider,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper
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
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import HistoryIcon from '@mui/icons-material/History';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import DownloadIcon from '@mui/icons-material/Download';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import CommonDataTable from 'src/components/CommonDataTable';
import { formatDate } from 'src/utils/utils';
import {
  fetchCallMaskingList,
  fetchCallMaskingById,
  assignCallMasking,
  releaseCallMasking,
  fetchCallMaskingLogs,
  fetchCallMaskingRecording
} from 'src/apis/callMaskingApis';

const STATUS_COLOR_MAP = {
  active: 'success',
  assigned: 'success',
  released: 'default',
  expired: 'warning',
  failed: 'error'
};

const CALL_LOG_STATUS_COLOR_MAP = {
  completed: 'success',
  answered: 'info',
  initiated: 'default',
  ringing: 'warning',
  failed: 'error',
  'no-answer': 'warning',
  missed: 'error'
};

const normalizePhone = (value = '') => String(value).replace(/[^\d+]/g, '').trim();

const formatMaskedDisplayNumber = (value) => {
  if (!value) return '-';

  const digits = String(value).replace(/\D/g, '');

  if (!digits) return String(value).trim();
  if (digits.startsWith('91') && digits.length >= 12) return `0${digits.slice(2)}`;
  if (digits.startsWith('0') && digits.length >= 11) return digits;

  return `0${digits}`;
};

const formatSafeDateTime = (value) => {
  if (!value) return '-';

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return String(value);

  return formatDate(value).trim();
};

const getMinDateTimeLocal = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
};

const CallMaskingPage = () => {
  const [assignOpen, setAssignOpen] = useState(false);
  const [customerNumber, setCustomerNumber] = useState('');
  const [driverNumber, setDriverNumber] = useState('');
  const [tripId, setTripId] = useState('');
  const [expiryDateTime, setExpiryDateTime] = useState('');
  const [remarks, setRemarks] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [loadingDetailsId, setLoadingDetailsId] = useState(null);
  const [detailsTargetId, setDetailsTargetId] = useState(null);
  const [detailsData, setDetailsData] = useState(null);

  const [logsOpen, setLogsOpen] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [loadingLogsRowId, setLoadingLogsRowId] = useState(null);
  const [logsContext, setLogsContext] = useState({ session_id: '', masked_number: '', label: 'All Call Logs' });
  const [callLogs, setCallLogs] = useState([]);
  const [logsMeta, setLogsMeta] = useState({ total: 0, page: 1, per_page: 20, total_pages: 1 });
  const [logsStatus, setLogsStatus] = useState('');
  const [logsDirection, setLogsDirection] = useState('');
  const [logsPhone, setLogsPhone] = useState('');
  const [recordingCache, setRecordingCache] = useState({});
  const [recordingLoadingId, setRecordingLoadingId] = useState(null);
  const [activeRecording, setActiveRecording] = useState(null);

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
    const cleanExpiryDateTime = expiryDateTime.trim();

    if (!cleanCustomer || cleanCustomer.length < 10) {
      showToast('error', 'Please enter a valid Customer Number (at least 10 digits)');

      return;
    }

    if (!cleanDriver || cleanDriver.length < 10) {
      showToast('error', 'Please enter a valid Driver Number (at least 10 digits)');

      return;
    }

    let expiryAtIso = null;

    if (cleanExpiryDateTime !== '') {
      const targetDate = new Date(cleanExpiryDateTime);
      const targetMs = targetDate.getTime();

      if (Number.isNaN(targetMs)) {
        showToast('error', 'Please select a valid Expiry Date & Time');

        return;
      }

      const diffMs = targetMs - Date.now();

      if (diffMs <= 0) {
        showToast('error', 'Expiry Date & Time must be in the future');

        return;
      }

      if (diffMs > 43200 * 60000) {
        showToast('error', 'Expiry Date & Time cannot be more than 30 days in the future');

        return;
      }

      expiryAtIso = targetDate.toISOString();
    }

    setAssigning(true);
    try {
      const payload = {
        customer_number: cleanCustomer,
        driver_number: cleanDriver,
        ...(cleanTripId ? { trip_id: cleanTripId } : {}),
        ...(expiryAtIso ? { expiry_at: expiryAtIso } : {}),
        ...(remarks.trim() ? { remarks: remarks.trim() } : {})
      };

      const res = await assignCallMasking(payload);

      showToast('success', res?.message || 'Call masking number assigned successfully');
      setCustomerNumber('');
      setDriverNumber('');
      setTripId('');
      setExpiryDateTime('');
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

  const loadCallLogs = async ({
    page = 1,
    status = logsStatus,
    direction = logsDirection,
    phone = logsPhone,
    contextOverride = null,
    openOnSuccess = false
  } = {}) => {
    const ctx = contextOverride || logsContext;

    setLogsLoading(true);
    try {
      const res = await fetchCallMaskingLogs({
        page,
        per_page: 20,
        ...(ctx.session_id ? { session_id: ctx.session_id } : {}),
        ...(ctx.masked_number ? { masked_number: ctx.masked_number } : {}),
        ...(status ? { status } : {}),
        ...(direction ? { direction } : {}),
        ...(phone ? { phone } : {})
      });

      setCallLogs(Array.isArray(res?.data) ? res.data : []);
      setLogsMeta(
        res?.meta || {
          total: Array.isArray(res?.data) ? res.data.length : 0,
          page,
          per_page: 20,
          total_pages: 1
        }
      );

      if (openOnSuccess) {
        setLogsContext(ctx);
        setActiveRecording(null);
        setLogsOpen(true);
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to fetch call logs');
    } finally {
      setLogsLoading(false);
    }
  };

  const handleOpenRowCallLogs = async (row) => {
    const rowId = row?.id;

    const sessionId = row?.edesy_ref_id || '';

    const contextOverride = {
      session_id: sessionId,
      masked_number: sessionId ? '' : row?.virtual_number || row?.masked_number || '',
      label: row?.trip_id
        ? `Trip #${row.trip_id}`
        : row?.virtual_number || row?.customer_number || 'Session'
    };

    setLoadingLogsRowId(rowId);
    setLogsStatus('');
    setLogsDirection('');
    setLogsPhone('');
    try {
      await loadCallLogs({
        page: 1,
        status: '',
        direction: '',
        phone: '',
        contextOverride,
        openOnSuccess: true
      });
    } finally {
      setLoadingLogsRowId(null);
    }
  };

  const handleOpenAllCallLogs = async () => {
    setLoadingLogsRowId('all');
    setLogsStatus('');
    setLogsDirection('');
    setLogsPhone('');
    try {
      await loadCallLogs({
        page: 1,
        status: '',
        direction: '',
        phone: '',
        contextOverride: { session_id: '', masked_number: '', label: 'All Call Logs' },
        openOnSuccess: true
      });
    } finally {
      setLoadingLogsRowId(null);
    }
  };

  const getOrFetchRecordingUrl = async (callSid) => {
    if (recordingCache[callSid]) {
      return recordingCache[callSid];
    }

    const res = await fetchCallMaskingRecording(callSid);
    const url = res?.data?.recording_url || res?.data?.url;

    if (!url) {
      throw new Error('Recording URL not available');
    }

    setRecordingCache((prev) => ({ ...prev, [callSid]: url }));

    return url;
  };

  const handlePlayRecording = async (callSid, callMeta = null) => {
    if (!callSid) return;

    setRecordingLoadingId(`play-${callSid}`);
    try {
      const url = await getOrFetchRecordingUrl(callSid);

      setActiveRecording({ callSid, url, callMeta });
    } catch (err) {
      const msg =
        err?.status === 404
          ? 'No recording available for this call/session'
          : err.message || 'No recording available for this call/session';

      showToast('error', msg);
    } finally {
      setRecordingLoadingId(null);
    }
  };

  const handleDownloadRecording = async (callSid) => {
    if (!callSid) return;

    setRecordingLoadingId(`dl-${callSid}`);
    try {
      const url = await getOrFetchRecordingUrl(callSid);

      try {
        const resp = await fetch(url);

        if (!resp.ok) throw new Error('Download failed');
        const blob = await resp.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = blobUrl;
        link.download = `recording-${callSid}.mp3`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      } catch (fetchErr) {
        const link = document.createElement('a');

        link.href = url;
        link.download = `recording-${callSid}.mp3`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      const msg =
        err?.status === 404
          ? 'No recording available for this call/session'
          : err.message || 'No recording available for this call/session';

      showToast('error', msg);
    } finally {
      setRecordingLoadingId(null);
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
          {formatMaskedDisplayNumber(params.value || params.row?.masked_number)}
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
          <Chip label={`#${params.value}`} size="small" color="info" variant="outlined" sx={{ fontWeight: 600 }} />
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
      headerName: 'Ref ID',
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
      width: 470,
      minWidth: 470,
      sortable: false,
      renderCell: (params) => {
        const status = String(params.row?.status || '').toLowerCase();
        const isActive = status === 'active';

        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'nowrap' }}>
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
              sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              {loadingDetailsId === params.row.id ? 'Loading...' : 'Details'}
            </Button>
            <Button
              size="small"
              color="secondary"
              variant="outlined"
              startIcon={
                loadingLogsRowId === params.row.id ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <HistoryIcon fontSize="small" />
                )
              }
              disabled={loadingLogsRowId === params.row.id}
              onClick={() => handleOpenRowCallLogs(params.row)}
              sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              {loadingLogsRowId === params.row.id ? 'Wait...' : 'Call Logs / Recording'}
            </Button>
            {isActive && (
              <Button
                size="small"
                color="warning"
                variant="outlined"
                startIcon={<LinkOffIcon fontSize="small" />}
                disabled={releasingId === params.row.id}
                onClick={() => handleRelease(params.row.id)}
                sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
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
          </div>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              startIcon={<AddIcCallIcon />}
              onClick={() => setAssignOpen((prev) => !prev)}
            >
              {assignOpen ? 'Close Assign' : 'Assign'}
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              startIcon={loadingLogsRowId === 'all' ? <CircularProgress size={16} /> : <HistoryIcon />}
              disabled={loadingLogsRowId === 'all'}
              onClick={handleOpenAllCallLogs}
            >
              {loadingLogsRowId === 'all' ? 'Loading...' : 'All Call Logs'}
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

      <Grid item xs={12} sx={{ pt: assignOpen ? undefined : '0 !important' }}>
        <Collapse in={assignOpen} unmountOnExit>
          <Card
            sx={{
              borderRadius: 2,
              boxShadow: 2,
              border: '1px solid',
              borderColor: 'divider',
              overflow: 'hidden'
            }}
          >
            <Box
              sx={{
                px: 2.5,
                py: 1.75,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                bgcolor: 'action.hover',
                borderBottom: '1px solid',
                borderColor: 'divider'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{ bgcolor: 'primary.main', color: '#fff', width: 36, height: 36 }}>
                  <AddIcCallIcon fontSize="small" />
                </Avatar>
                <div>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    Assign Number
                  </Typography>
                </div>
              </Box>
              <IconButton
                size="small"
                aria-label="Close assign section"
                onClick={() => setAssignOpen(false)}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
            <CardContent sx={{ p: 2.5 }}>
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

                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Trip ID (Optional)"
                      placeholder="e.g. ORD-4821"
                      value={tripId}
                      onChange={(e) => setTripId(e.target.value)}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} md={3}>
                    <TextField
                      fullWidth
                      size="small"
                      type="datetime-local"
                      label="Expiry Date & Time (Optional)"
                      value={expiryDateTime}
                      onChange={(e) => setExpiryDateTime(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: getMinDateTimeLocal() }}
                    />
                  </Grid>

                  <Grid item xs={12} md={9}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Remarks (Optional)"
                      placeholder="e.g. Trip call masking"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <Button
                      fullWidth
                      type="submit"
                      variant="contained"
                      disabled={assigning}
                      startIcon={assigning ? <CircularProgress size={16} color="inherit" /> : <AddIcCallIcon />}
                      sx={{ height: 40, fontWeight: 600 }}
                    >
                      {assigning ? 'Assigning...' : 'Assign Number'}
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>
        </Collapse>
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
                {
                  label: 'Virtual / Masked Number',
                  value: formatMaskedDisplayNumber(live.virtual_number || dbRow.virtual_number)
                },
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

      <Dialog
        open={logsOpen}
        onClose={() => {
          setLogsOpen(false);
          setActiveRecording(null);
        }}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Call Logs
            </Typography>
            <Chip size="small" label={logsContext.label} color="primary" variant="outlined" />
            <Typography variant="caption" color="textSecondary">
              Total: {logsMeta?.total ?? callLogs.length}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={logsLoading ? <CircularProgress size={14} /> : <RefreshIcon />}
              disabled={logsLoading}
              onClick={() => loadCallLogs({ page: logsMeta?.page || 1 })}
            >
              Refresh
            </Button>
            <IconButton
              size="small"
              onClick={() => {
                setLogsOpen(false);
                setActiveRecording(null);
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 2 }}>
            <TextField
              select
              size="small"
              label="Status"
              value={logsStatus}
              onChange={(e) => {
                const next = e.target.value;

                setLogsStatus(next);
                loadCallLogs({ page: 1, status: next });
              }}
              sx={{ minWidth: 145 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="initiated">Initiated</MenuItem>
              <MenuItem value="ringing">Ringing</MenuItem>
              <MenuItem value="answered">Answered</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="failed">Failed</MenuItem>
              <MenuItem value="no-answer">No Answer</MenuItem>
              <MenuItem value="missed">Missed</MenuItem>
            </TextField>

            <TextField
              select
              size="small"
              label="Direction"
              value={logsDirection}
              onChange={(e) => {
                const next = e.target.value;

                setLogsDirection(next);
                loadCallLogs({ page: 1, direction: next });
              }}
              sx={{ minWidth: 155 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="a_to_b">A to B</MenuItem>
              <MenuItem value="b_to_a">B to A</MenuItem>
              <MenuItem value="click_to_call">Click to Call</MenuItem>
              <MenuItem value="extension">Extension</MenuItem>
            </TextField>

            <TextField
              size="small"
              label="Phone"
              placeholder="Party A / B digits"
              value={logsPhone}
              onChange={(e) => setLogsPhone(e.target.value.replace(/\D/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  loadCallLogs({ page: 1 });
                }
              }}
              inputProps={{ inputMode: 'numeric', maxLength: 15 }}
              sx={{ minWidth: 180 }}
            />

            <Button
              variant="contained"
              size="small"
              startIcon={<SearchIcon />}
              disabled={logsLoading}
              onClick={() => loadCallLogs({ page: 1 })}
              sx={{ height: 40 }}
            >
              Search
            </Button>

            {(logsStatus || logsDirection || logsPhone) && (
              <Button
                size="small"
                color="inherit"
                startIcon={<ClearIcon />}
                onClick={() => {
                  setLogsStatus('');
                  setLogsDirection('');
                  setLogsPhone('');
                  loadCallLogs({ page: 1, status: '', direction: '', phone: '' });
                }}
              >
                Clear
              </Button>
            )}
          </Box>

          {activeRecording && (
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                mb: 2,
                borderColor: 'primary.main',
                bgcolor: 'rgba(25, 118, 210, 0.04)',
                borderRadius: 2
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Avatar sx={{ bgcolor: 'primary.main', color: '#fff', width: 28, height: 28 }}>
                    <VolumeUpIcon fontSize="small" />
                  </Avatar>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {activeRecording.callMeta?.caller_number
                      ? `${activeRecording.callMeta.caller_number} → ${activeRecording.callMeta.target_number || '-'}`
                      : 'Call Recording'}
                  </Typography>
                  <Chip size="small" label={activeRecording.callSid} variant="outlined" />
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Tooltip title="Download Recording" arrow>
                    <span>
                      <IconButton
                        size="small"
                        color="success"
                        disabled={recordingLoadingId === `dl-${activeRecording.callSid}`}
                        onClick={() => handleDownloadRecording(activeRecording.callSid)}
                      >
                        {recordingLoadingId === `dl-${activeRecording.callSid}` ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <DownloadIcon fontSize="small" />
                        )}
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Close Player" arrow>
                    <IconButton size="small" onClick={() => setActiveRecording(null)}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
              <audio
                key={activeRecording.url}
                controls
                autoPlay
                src={activeRecording.url}
                style={{ width: '100%', height: 40 }}
              />
            </Paper>
          )}

          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Caller Number</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Target Number</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Masked Number</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Direction</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Duration</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Price</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Started At</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">
                    Recording
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {logsLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <CircularProgress size={28} />
                    </TableCell>
                  </TableRow>
                ) : callLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="textSecondary">
                        No call logs found
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  callLogs.map((call) => {
                    const callStatus = String(call.status || '').toLowerCase();

                    const callSid = call.jambonz_call_sid || call.id;
                    const isPlaying = activeRecording?.callSid === callSid;

                    return (
                      <TableRow
                        key={callSid}
                        hover
                        selected={isPlaying}
                        sx={isPlaying ? { bgcolor: 'rgba(25, 118, 210, 0.06)' } : undefined}
                      >
                        <TableCell>{call.caller_number || '-'}</TableCell>
                        <TableCell>{call.target_number || '-'}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{call.masked_number || '-'}</TableCell>
                        <TableCell>{call.direction || '-'}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={callStatus ? callStatus.toUpperCase() : '-'}
                            color={CALL_LOG_STATUS_COLOR_MAP[callStatus] || 'default'}
                            sx={{ fontWeight: 600 }}
                          />
                        </TableCell>
                        <TableCell>
                          {call.duration_sec !== undefined && call.duration_sec !== null
                            ? `${call.duration_sec} sec`
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {call.price !== undefined && call.price !== null ? call.price : '-'}
                        </TableCell>
                        <TableCell>{formatSafeDateTime(call.started_at)}</TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                            <Tooltip title="Play Recording" arrow>
                              <span>
                                <IconButton
                                  size="small"
                                  color={isPlaying ? 'secondary' : 'primary'}
                                  disabled={recordingLoadingId === `play-${callSid}`}
                                  onClick={() =>
                                    handlePlayRecording(callSid, {
                                      caller_number: call.caller_number,
                                      target_number: call.target_number
                                    })
                                  }
                                >
                                  {recordingLoadingId === `play-${callSid}` ? (
                                    <CircularProgress size={16} color="inherit" />
                                  ) : (
                                    <PlayArrowIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Tooltip title="Download Recording" arrow>
                              <span>
                                <IconButton
                                  size="small"
                                  color="success"
                                  disabled={recordingLoadingId === `dl-${callSid}`}
                                  onClick={() => handleDownloadRecording(callSid)}
                                >
                                  {recordingLoadingId === `dl-${callSid}` ? (
                                    <CircularProgress size={16} color="inherit" />
                                  ) : (
                                    <DownloadIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ px: 3, py: 1.5, justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              size="small"
              variant="outlined"
              disabled={logsLoading || (logsMeta?.page || 1) <= 1}
              onClick={() => loadCallLogs({ page: Math.max(1, (logsMeta?.page || 1) - 1) })}
            >
              Prev
            </Button>
            <Typography variant="body2" color="textSecondary">
              Page {logsMeta?.page || 1} of {logsMeta?.total_pages || 1}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              disabled={logsLoading || (logsMeta?.page || 1) >= (logsMeta?.total_pages || 1)}
              onClick={() => loadCallLogs({ page: (logsMeta?.page || 1) + 1 })}
            >
              Next
            </Button>
          </Box>
          <Button
            variant="contained"
            onClick={() => {
              setLogsOpen(false);
              setActiveRecording(null);
            }}
          >
            Close
          </Button>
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
