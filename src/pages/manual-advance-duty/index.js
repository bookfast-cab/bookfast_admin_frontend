import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import {
  Grid,
  Card,
  Typography,
  Button,
  TextField,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  TablePagination,
  TableSortLabel,
  Chip,
  Box,
  Tooltip,
  Snackbar,
  CircularProgress,
  SvgIcon,
  Collapse,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputAdornment
} from '@mui/material';
import MuiAlert from '@mui/material/Alert';
import PlusIcon from '@heroicons/react/24/solid/PlusIcon';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import BadgeIcon from '@mui/icons-material/Badge';
import SendIcon from '@mui/icons-material/Send';
import TodayIcon from '@mui/icons-material/Today';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import ClearIcon from '@mui/icons-material/Clear';
import {
  fetchManualAdvanceDuties,
  fetchManualAdvanceDutyById,
  createManualAdvanceDuty,
  updateManualAdvanceDuty,
  cancelManualAdvanceDuty,
  exportManualAdvanceDutiesCsv,
  fetchVehicleCategoryOptions,
  sendManualAdvanceDutyCustomerWhatsapp,
  sendManualAdvanceDutyDriverWhatsapp,
  sendManualAdvanceDutyMsgToDriver
} from 'src/apis/manualAdvanceDutyApis';
import ManualAdvanceDutyFormDialog from 'src/views/manual-advance-duty/ManualAdvanceDutyFormDialog';
import ManualAdvanceDutyViewDrawer from 'src/views/manual-advance-duty/ManualAdvanceDutyViewDrawer';
import {
  TRIP_TYPE_OPTIONS,
  COMMISSION_STATUS_OPTIONS,
  DUTY_ADD_BY_OPTIONS,
  DATE_FIELD_OPTIONS,
  formatCurrency,
  formatDateOnly,
  formatTimeDisplay,
  getCommissionStatusColor,
  getVehicleTypeLabel,
  toISTDateInputString,
  isDutyCancelled,
  sanitizeDecimal
} from 'src/views/manual-advance-duty/constants';

const TABLE_COLUMNS = [
  { id: 'id', label: 'ID', minWidth: 70, align: 'left' },
  { id: 'booking_id', label: 'Booking ID', minWidth: 115 },
  { id: 'status', label: 'Status', minWidth: 110 },
  { id: 'booking_date', label: 'Booking Date', minWidth: 145 },
  { id: 'customer_name', label: 'Customer', minWidth: 150 },
  { id: 'pickup_location', label: 'Pickup', minWidth: 185 },
  { id: 'drop_location', label: 'Drop', minWidth: 185 },
  { id: 'vehicle_type', label: 'Vehicle', minWidth: 120 },
  { id: 'booking_amount', label: 'Booking Amt', minWidth: 120, align: 'right' },
  { id: 'advance_received', label: 'Advance Amt', minWidth: 120, align: 'right' },
  { id: 'commission_received_status', label: 'Commission Status', minWidth: 150 },
  { id: 'assign_advance_duty_id', label: 'Assigned Advance ID', minWidth: 160 },
  { id: 'remark', label: 'Remark', minWidth: 180 }
];

const INITIAL_FILTERS = {
  search: '',
  trip_type: '',
  commission_received_status: '',
  duty_add_by: '',
  by_app: '',
  staff_id: '',
  dateField: 'booking_date',
  startDate: '',
  endDate: ''
};

const actionButtonSx = {
  backgroundColor: '#f0f0f0',
  borderRadius: '8px',
  padding: '5px',
  marginRight: '5px',
  transition: '0.2s',
  '&:hover': {
    backgroundColor: '#e0e0e0'
  }
};

const getTodayISTDateString = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

const isDriverAssigned = (row) =>
  Boolean(
    String(row?.driver_name || '').trim() ||
      String(row?.driver_number || '').trim() ||
      row?.assign_advance_duty_id
  );

const matchesDateIST = (val, targetDate) => {
  if (!val || !targetDate) return false;

  return toISTDateInputString(val) === targetDate;
};

const ManualAdvanceDutyPage = () => {
  const router = useRouter();
  const [hasAccess, setHasAccess] = useState(true);
  const [rows, setRows] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(false);

  // Filters & sorting
  const [showFilters, setShowFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [sortColumn, setSortColumn] = useState('id');
  const [sortDirection, setSortDirection] = useState('desc');
  const [activeQuickCard, setActiveQuickCard] = useState(null);

  const [summaryCounts, setSummaryCounts] = useState({
    todayAdded: 0,
    todayBooking: 0,
    todayAssigned: 0,
    todayPending: 0
  });
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Vehicle categories from API
  const [vehicleCategories, setVehicleCategories] = useState([]);

  // Form dialog (Add / Edit / Driver Details)
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [editingDuty, setEditingDuty] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // View drawer
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingDuty, setViewingDuty] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Cancel duty dialog
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Send WhatsApp msg to driver (with amount) dialog
  const [driverMsgDialogOpen, setDriverMsgDialogOpen] = useState(false);
  const [driverMsgTarget, setDriverMsgTarget] = useState(null);
  const [driverMsgAmount, setDriverMsgAmount] = useState('');

  // Export state
  const [exporting, setExporting] = useState(false);

  // WhatsApp send state keyed by `${rowId}-${type}`
  const [sendingWhatsappMap, setSendingWhatsappMap] = useState({});

  // Snackbars matching advanceBooking/index.js
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleCloseSnackbar = () => {
    setErrorMessage('');
    setSuccessMessage('');
  };

  // Check privilege on mount (mirrors vertical navigation check)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const userRole = localStorage.getItem('userRole') || 'admin';

    if (userRole === 'admin') {
      setHasAccess(true);

      return;
    }

    try {
      const rawUser = localStorage.getItem('user');
      const userObj = rawUser ? JSON.parse(rawUser) : null;

      const privileges = userObj?.privilege
        ? typeof userObj.privilege === 'string'
          ? JSON.parse(userObj.privilege)
          : userObj.privilege
        : [];

      setHasAccess(Array.isArray(privileges) && privileges.includes('manual-advance-duty'));
    } catch (_) {
      setHasAccess(false);
    }
  }, []);

  // Load vehicle categories from API
  useEffect(() => {
    let active = true;

    const loadVehicles = async () => {
      try {
        const res = await fetchVehicleCategoryOptions();

        if (active && Array.isArray(res?.data)) {
          setVehicleCategories(res.data);
        }
      } catch (_) {
        // Ignore silently
      }
    };

    loadVehicles();

    return () => {
      active = false;
    };
  }, []);

  const fetchAllMatchingDuties = useCallback(async (extraParams = {}) => {
    const firstRes = await fetchManualAdvanceDuties({
      page: 1,
      perPage: 200,
      ...extraParams
    });

    const firstRows = Array.isArray(firstRes?.data) ? firstRes.data : [];
    const total = Number(firstRes?.totalRecords) || firstRows.length;
    const effectivePerPage = firstRows.length || 200;
    const totalPagesCount = Number(firstRes?.totalPages) || Math.ceil(total / effectivePerPage) || 1;

    if (firstRows.length >= total || totalPagesCount <= 1) {
      return firstRows;
    }

    const maxPages = Math.min(totalPagesCount, 25);
    const pagePromises = [];

    for (let p = 2; p <= maxPages; p += 1) {
      pagePromises.push(
        fetchManualAdvanceDuties({
          page: p,
          perPage: effectivePerPage,
          ...extraParams
        })
      );
    }

    const restResults = await Promise.all(pagePromises);
    const combined = [...firstRows];

    restResults.forEach((res) => {
      if (Array.isArray(res?.data)) {
        combined.push(...res.data);
      }
    });

    return combined;
  }, []);

  const loadSummaryCounts = useCallback(async () => {
    if (!hasAccess) return;

    setSummaryLoading(true);

    try {
      const todayIST = getTodayISTDateString();

      const [bookingRes, createRes, recentRes] = await Promise.allSettled([
        fetchAllMatchingDuties({
          dateField: 'booking_date',
          startDate: todayIST,
          endDate: todayIST
        }),
        fetchAllMatchingDuties({
          dateField: 'create_date',
          startDate: todayIST,
          endDate: todayIST
        }),
        fetchManualAdvanceDuties({
          page: 1,
          perPage: 200,
          sortColumn: 'id',
          sort: 'DESC'
        })
      ]);

      const bookingDateRows = bookingRes.status === 'fulfilled' ? bookingRes.value : [];
      const createDateRows = createRes.status === 'fulfilled' ? createRes.value : [];
      const recentRowsRes = recentRes.status === 'fulfilled' ? recentRes.value : null;

      const recentRows = Array.isArray(recentRowsRes?.data) ? recentRowsRes.data : [];
      const totalInDb = Number(recentRowsRes?.totalRecords) || recentRows.length;

      let fallbackAllRows = [];

      if (bookingDateRows.length === 0 && totalInDb > recentRows.length) {
        try {
          fallbackAllRows = await fetchAllMatchingDuties({
            sortColumn: 'id',
            sort: 'DESC'
          });
        } catch (_) {
          fallbackAllRows = [];
        }
      }

      const bookingMap = new Map();

      bookingDateRows.forEach((row) => {
        if (row?.id !== undefined && row?.id !== null) {
          bookingMap.set(row.id, row);
        }
      });

      [...recentRows, ...fallbackAllRows].forEach((row) => {
        if (
          row?.id !== undefined &&
          row?.id !== null &&
          matchesDateIST(row?.booking_date, todayIST)
        ) {
          bookingMap.set(row.id, row);
        }
      });

      const todayBookingRows = Array.from(bookingMap.values()).filter((row) =>
        matchesDateIST(row?.booking_date, todayIST)
      );

      let todayAssigned = 0;
      let todayPending = 0;

      todayBookingRows.forEach((row) => {
        if (isDriverAssigned(row)) {
          todayAssigned += 1;
        } else {
          todayPending += 1;
        }
      });

      const addedMap = new Map();

      createDateRows.forEach((row) => {
        if (row?.id !== undefined && row?.id !== null) {
          addedMap.set(row.id, row);
        }
      });

      [...recentRows, ...fallbackAllRows].forEach((row) => {
        if (row?.id !== undefined && row?.id !== null) {
          addedMap.set(row.id, row);
        }
      });

      const todayAdded = Array.from(addedMap.values()).filter((row) =>
        matchesDateIST(row?.create_date || row?.created_at, todayIST)
      ).length;

      setSummaryCounts({
        todayAdded,
        todayBooking: todayBookingRows.length,
        todayAssigned,
        todayPending
      });
    } catch (error) {
      console.error('Error fetching manual advance duty summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  }, [hasAccess, fetchAllMatchingDuties]);

  const loadDuties = useCallback(async () => {
    if (!hasAccess) return;

    setLoading(true);

    try {
      if (activeQuickCard) {
        const todayIST = getTodayISTDateString();
        const isBookingCard = activeQuickCard !== 'today_added';

        let allRows = await fetchAllMatchingDuties({
          search: appliedFilters.search,
          trip_type: appliedFilters.trip_type,
          commission_received_status: appliedFilters.commission_received_status,
          duty_add_by: appliedFilters.duty_add_by,
          by_app: appliedFilters.by_app,
          staff_id: appliedFilters.staff_id,
          dateField: isBookingCard ? 'booking_date' : appliedFilters.dateField,
          startDate: isBookingCard ? todayIST : '',
          endDate: isBookingCard ? todayIST : '',
          sortColumn,
          sort: sortDirection.toUpperCase()
        });

        if (isBookingCard && allRows.length === 0) {
          allRows = await fetchAllMatchingDuties({
            search: appliedFilters.search,
            trip_type: appliedFilters.trip_type,
            commission_received_status: appliedFilters.commission_received_status,
            duty_add_by: appliedFilters.duty_add_by,
            by_app: appliedFilters.by_app,
            staff_id: appliedFilters.staff_id,
            sortColumn,
            sort: sortDirection.toUpperCase()
          });
        }

        const filteredRows = allRows.filter((row) => {
          if (activeQuickCard === 'today_added') {
            return matchesDateIST(row?.create_date || row?.created_at, todayIST);
          }

          if (!matchesDateIST(row?.booking_date, todayIST)) {
            return false;
          }

          if (activeQuickCard === 'today_assigned') {
            return isDriverAssigned(row);
          }

          if (activeQuickCard === 'today_pending') {
            return !isDriverAssigned(row);
          }

          return true;
        });

        const startIdx = page * perPage;

        setRows(filteredRows.slice(startIdx, startIdx + perPage));
        setTotalRecords(filteredRows.length);

        return;
      }

      const result = await fetchManualAdvanceDuties({
        page: page + 1,
        perPage,
        search: appliedFilters.search,
        trip_type: appliedFilters.trip_type,
        commission_received_status: appliedFilters.commission_received_status,
        duty_add_by: appliedFilters.duty_add_by,
        by_app: appliedFilters.by_app,
        staff_id: appliedFilters.staff_id,
        dateField: appliedFilters.dateField,
        startDate: appliedFilters.startDate,
        endDate: appliedFilters.endDate,
        sortColumn,
        sort: sortDirection.toUpperCase()
      });

      setRows(Array.isArray(result.data) ? result.data : []);
      setTotalRecords(Number(result.totalRecords) || 0);
    } catch (error) {
      console.error('Error fetching manual advance duties:', error);
      setErrorMessage(error.message || 'Failed to fetch manual advance duties');
    } finally {
      setLoading(false);
    }
  }, [hasAccess, page, perPage, appliedFilters, sortColumn, sortDirection, activeQuickCard, fetchAllMatchingDuties]);

  useEffect(() => {
    loadSummaryCounts();
  }, [loadSummaryCounts]);

  useEffect(() => {
    loadDuties();
  }, [loadDuties]);

  const handleQuickCardClick = (cardKey) => {
    if (activeQuickCard === cardKey) {
      setActiveQuickCard(null);
      setDraftFilters((prev) => ({
        ...prev,
        dateField: 'booking_date',
        startDate: '',
        endDate: ''
      }));
      setAppliedFilters((prev) => ({
        ...prev,
        dateField: 'booking_date',
        startDate: '',
        endDate: ''
      }));
      setPage(0);

      return;
    }

    const todayIST = getTodayISTDateString();
    const targetDateField = cardKey === 'today_added' ? 'create_date' : 'booking_date';

    setActiveQuickCard(cardKey);
    setDraftFilters((prev) => ({
      ...prev,
      dateField: targetDateField,
      startDate: todayIST,
      endDate: todayIST
    }));
    setAppliedFilters((prev) => ({
      ...prev,
      dateField: targetDateField,
      startDate: todayIST,
      endDate: todayIST
    }));
    setPage(0);
  };

  // Live search matching advanceBooking/index.js behavior
  const handleSearchInputChange = (value) => {
    setDraftFilters((prev) => ({ ...prev, search: value }));
    setAppliedFilters((prev) => ({ ...prev, search: value }));
    setPage(0);
  };

  const handleDraftFilterChange = (name, value) => {
    setDraftFilters((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    setActiveQuickCard(null);
    setPage(0);
    setAppliedFilters({ ...draftFilters });
  };

  const handleResetFilters = () => {
    setActiveQuickCard(null);
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setSortColumn('id');
    setSortDirection('desc');
    setPage(0);
  };

  const handleRequestSort = (columnId) => {
    const isAsc = sortColumn === columnId && sortDirection === 'asc';
    setSortDirection(isAsc ? 'desc' : 'asc');
    setSortColumn(columnId);
    setPage(0);
  };

  const handleOpenAdd = () => {
    setFormMode('add');
    setEditingDuty(null);
    setFormOpen(true);
  };

  const handleOpenEdit = async (row) => {
    if (isDutyCancelled(row)) return;

    setFormMode('edit');
    setEditingDuty(row);
    setFormOpen(true);

    try {
      const res = await fetchManualAdvanceDutyById(row.id);

      if (res?.data) {
        setEditingDuty(res.data);
      }
    } catch (_) {
      // Keep row data if single-fetch fails
    }
  };

  const handleOpenDriverDetails = async (row) => {
    if (isDutyCancelled(row)) return;

    setFormMode('driver');
    setEditingDuty(row);
    setFormOpen(true);

    try {
      const res = await fetchManualAdvanceDutyById(row.id);

      if (res?.data) {
        setEditingDuty(res.data);
      }
    } catch (_) {
      // Keep row data if single-fetch fails
    }
  };

  const handleOpenView = async (row) => {
    setViewingDuty(row);
    setViewOpen(true);
    setViewLoading(true);

    try {
      const res = await fetchManualAdvanceDutyById(row.id);

      if (res?.data) {
        setViewingDuty(res.data);
      }
    } catch (error) {
      setErrorMessage(error.message || 'Failed to fetch duty details');
    } finally {
      setViewLoading(false);
    }
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);

    try {
      if (editingDuty?.id) {
        const res = await updateManualAdvanceDuty(editingDuty.id, payload);
        setSuccessMessage(res?.message || 'Manual advance duty updated successfully');

        if (viewingDuty?.id === editingDuty.id && res?.data) {
          setViewingDuty(res.data);
        }
      } else {
        const res = await createManualAdvanceDuty(payload);
        setSuccessMessage(res?.message || 'Manual advance duty created successfully');
      }

      setFormOpen(false);
      setEditingDuty(null);
      loadDuties();
      loadSummaryCounts();
    } catch (error) {
      console.error('Error saving manual advance duty:', error);
      setErrorMessage(error.message || 'Failed to save manual advance duty');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCancelDialog = (row) => {
    if (!row?.id || isDutyCancelled(row)) return;

    setCancelTarget(row);
    setCancelReason('');
    setCancelDialogOpen(true);
  };

  const handleCloseCancelDialog = () => {
    if (cancelling) return;

    setCancelDialogOpen(false);
    setCancelTarget(null);
    setCancelReason('');
  };

  const handleConfirmCancel = async (e) => {
    if (e) e.preventDefault();
    if (!cancelTarget?.id || cancelling) return;

    const targetId = cancelTarget.id;
    const trimmedReason = cancelReason.trim();

    setCancelling(true);

    try {
      const res = await cancelManualAdvanceDuty(targetId, trimmedReason);

      const updatedRecord =
        res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
          ? res.data.data && typeof res.data.data === 'object'
            ? res.data.data
            : res.data
          : null;

      const cancelPatch = {
        status: 'cancelled',
        is_cancelled: 1,
        ...(trimmedReason ? { cancel_reason: trimmedReason } : {}),
        ...(updatedRecord || {})
      };

      setRows((prevRows) =>
        prevRows.map((item) => (item.id === targetId ? { ...item, ...cancelPatch } : item))
      );

      setViewingDuty((prevDuty) =>
        prevDuty?.id === targetId ? { ...prevDuty, ...cancelPatch } : prevDuty
      );

      setSuccessMessage(res?.message || 'Manual advance duty cancelled successfully!');
      setCancelDialogOpen(false);
      setCancelTarget(null);
      setCancelReason('');
      loadDuties();
      loadSummaryCounts();
    } catch (error) {
      console.error('Error cancelling manual advance duty:', error);
      setErrorMessage(error.message || 'Failed to cancel manual advance duty');
    } finally {
      setCancelling(false);
    }
  };

  const handleOpenDriverMsgDialog = (row) => {
    if (!row?.id || isDutyCancelled(row)) return;

    if (!row.driver_number || !String(row.driver_number).trim()) {
      setErrorMessage('Driver number is required before sending message to driver');

      return;
    }

    setDriverMsgTarget(row);
    setDriverMsgAmount(row.commission_amount ? sanitizeDecimal(row.commission_amount) : '');
    setDriverMsgDialogOpen(true);
  };

  const handleCloseDriverMsgDialog = () => {
    if (driverMsgTarget && sendingWhatsappMap[`${driverMsgTarget.id}-driver-msg`]) return;

    setDriverMsgDialogOpen(false);
    setDriverMsgTarget(null);
    setDriverMsgAmount('');
  };

  const handleConfirmSendDriverMsg = async (e) => {
    if (e) e.preventDefault();
    if (!driverMsgTarget?.id) return;

    const parsedAmount = Number(driverMsgAmount);

    if (!driverMsgAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMessage('Please enter a valid amount greater than 0');

      return;
    }

    const targetId = driverMsgTarget.id;
    const actionKey = `${targetId}-driver-msg`;

    setSendingWhatsappMap((prev) => ({ ...prev, [actionKey]: true }));

    try {
      const res = await sendManualAdvanceDutyMsgToDriver(targetId, parsedAmount);

      const updatedRecord =
        res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
          ? res.data.data && typeof res.data.data === 'object'
            ? res.data.data
            : res.data
          : null;

      if (updatedRecord) {
        setRows((prevRows) =>
          prevRows.map((item) => (item.id === targetId ? { ...item, ...updatedRecord } : item))
        );

        setViewingDuty((prevDuty) =>
          prevDuty?.id === targetId ? { ...prevDuty, ...updatedRecord } : prevDuty
        );
      }

      setSuccessMessage(res?.message || 'WhatsApp message sent to driver!');
      setDriverMsgDialogOpen(false);
      setDriverMsgTarget(null);
      setDriverMsgAmount('');
    } catch (error) {
      console.error('Error sending WhatsApp message to driver:', error);
      setErrorMessage(error.message || 'Failed to send WhatsApp message to driver');
    } finally {
      setSendingWhatsappMap((prev) => {
        const next = { ...prev };
        delete next[actionKey];

        return next;
      });
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);

    try {
      const blob = await exportManualAdvanceDutiesCsv({
        search: appliedFilters.search,
        trip_type: appliedFilters.trip_type,
        commission_received_status: appliedFilters.commission_received_status,
        duty_add_by: appliedFilters.duty_add_by,
        by_app: appliedFilters.by_app,
        staff_id: appliedFilters.staff_id,
        dateField: appliedFilters.dateField,
        startDate: appliedFilters.startDate,
        endDate: appliedFilters.endDate
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `manual_advance_duties_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setSuccessMessage('Export downloaded successfully!');
    } catch (error) {
      console.error('Error exporting CSV:', error);
      setErrorMessage(error.message || 'Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  const handleSendWhatsapp = async (row, type) => {
    if (!row?.id || isDutyCancelled(row)) return;

    if (type === 'customer' && Number(row.send_customer_msg) === 1) return;
    if (type === 'driver' && Number(row.send_customer_driver_msg) === 1) return;

    const customerPhone = row.customer_whatsapp_nos || row.customer_nos;

    if (!customerPhone || !String(customerPhone).trim()) {
      setErrorMessage('Customer WhatsApp number or phone number is required');

      return;
    }

    if (type === 'driver' && (!row.driver_name || !row.driver_number)) {
      setErrorMessage('Driver name and driver number are required before sending driver details');

      return;
    }

    const actionKey = `${row.id}-${type}`;
    setSendingWhatsappMap((prev) => ({ ...prev, [actionKey]: true }));

    try {
      const res =
        type === 'driver'
          ? await sendManualAdvanceDutyDriverWhatsapp(row.id)
          : await sendManualAdvanceDutyCustomerWhatsapp(row.id);

      const updatedRecord =
        res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
          ? res.data.data && typeof res.data.data === 'object'
            ? res.data.data
            : res.data
          : null;

      const statusPatch =
        type === 'driver'
          ? { send_customer_driver_msg: 1 }
          : { send_customer_msg: 1 };

      const mergedPatch = updatedRecord ? { ...updatedRecord, ...statusPatch } : statusPatch;

      setRows((prevRows) =>
        prevRows.map((item) => (item.id === row.id ? { ...item, ...mergedPatch } : item))
      );

      setViewingDuty((prevDuty) =>
        prevDuty?.id === row.id ? { ...prevDuty, ...mergedPatch } : prevDuty
      );

      setSuccessMessage(
        res?.message ||
          (type === 'driver'
            ? 'Driver details sent to customer on WhatsApp!'
            : 'Booking message sent to customer on WhatsApp!')
      );
    } catch (error) {
      console.error(`Error sending ${type} WhatsApp message:`, error);
      setErrorMessage(error.message || 'Failed to send WhatsApp message');
    } finally {
      setSendingWhatsappMap((prev) => {
        const next = { ...prev };
        delete next[actionKey];

        return next;
      });
    }
  };

  const handleAssignAdvanceDuty = (row) => {
    if (!row?.id || row.assign_advance_duty_id || isDutyCancelled(row)) return;

    router.push({
      pathname: '/advanceBooking/addAdvanceBooking',
      query: { manual_duty_id: row.id }
    });
  };

  const handleViewAdvanceDuty = (assignId) => {
    if (!assignId) return;

    router.push({
      pathname: '/advanceBooking',
      query: { id: assignId }
    });
  };

  const activeFilterCount = [
    appliedFilters.trip_type,
    appliedFilters.commission_received_status,
    appliedFilters.duty_add_by,
    appliedFilters.by_app,
    appliedFilters.staff_id,
    appliedFilters.startDate,
    appliedFilters.endDate
  ].filter(Boolean).length;

  const renderCellValue = (row, columnId) => {
    switch (columnId) {
      case 'id':
        return (
          <span
            style={{
              cursor: 'pointer',
              color: '#1976d2',
              textDecoration: 'underline',
              fontWeight: 500
            }}
            onClick={() => handleOpenView(row)}
          >
            {row.id}
          </span>
        );
      case 'status': {
        const cancelled = isDutyCancelled(row);

        return (
          <Chip
            label={cancelled ? 'Cancelled' : 'Active'}
            color={cancelled ? 'error' : 'success'}
            variant={cancelled ? 'filled' : 'outlined'}
            size="small"
            sx={{ fontWeight: 600 }}
          />
        );
      }
      case 'booking_date':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {formatDateOnly(row.booking_date)}
            </Typography>
            {row.pickup_time && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {formatTimeDisplay(row.pickup_time)}
              </Typography>
            )}
            {row.return_date && (
              <Typography variant="caption" color="primary.main" sx={{ display: 'block' }}>
                Return: {formatDateOnly(row.return_date)}
              </Typography>
            )}
          </Box>
        );
      case 'customer_name':
        return (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {row.customer_name || '—'}
            </Typography>
            {row.customer_nos && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {row.customer_nos}
              </Typography>
            )}
          </Box>
        );
      case 'pickup_location':
        return row.pickup_location ? (
          <Tooltip title={row.pickup_location} arrow>
            <span
              style={{
                cursor: 'pointer',
                color: '#1976d2',
                textDecoration: 'underline'
              }}
              onClick={() => handleOpenView(row)}
            >
              {row.pickup_location.length > 36
                ? `${row.pickup_location.slice(0, 36)}...`
                : row.pickup_location}
            </span>
          </Tooltip>
        ) : (
          '—'
        );
      case 'drop_location':
        return row.drop_location || row.stop_point ? (
          <Box>
            {row.drop_location ? (
              <Tooltip title={row.drop_location} arrow>
                <span>
                  {row.drop_location.length > 36
                    ? `${row.drop_location.slice(0, 36)}...`
                    : row.drop_location}
                </span>
              </Tooltip>
            ) : (
              '—'
            )}
            {row.stop_point && (
              <Tooltip title={`Stop: ${row.stop_point}`} arrow>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Stop:{' '}
                  {row.stop_point.length > 28
                    ? `${row.stop_point.slice(0, 28)}...`
                    : row.stop_point}
                </Typography>
              </Tooltip>
            )}
          </Box>
        ) : (
          '—'
        );
      case 'create_date':
      case 'booking_date':
      case 'receiving_date':
      case 'commission_date':
        return formatDateOnly(row[columnId]);
      case 'pickup_time':
        return formatTimeDisplay(row[columnId]);
      case 'vehicle_type':
      case 'driver_vehicle_type':
        return getVehicleTypeLabel(row[columnId], vehicleCategories);
      case 'booking_amount':
      case 'advance_received':
      case 'commission_amount':
        return formatCurrency(row[columnId]);
      case 'commission_received_status':
        return row.commission_received_status ? (
          <Chip
            label={row.commission_received_status}
            color={getCommissionStatusColor(row.commission_received_status)}
            size="small"
          />
        ) : (
          '—'
        );
      case 'duty_add_by':
        return row.duty_add_by ? (
          <Chip
            label={row.duty_add_by}
            color={row.duty_add_by.toLowerCase() === 'mobile' ? 'success' : 'info'}
            size="small"
            variant="outlined"
          />
        ) : (
          '—'
        );
      case 'assign_advance_duty_id':
        return row.assign_advance_duty_id ? (
          <Tooltip title={`Open Advance Duty #${row.assign_advance_duty_id}`} arrow>
            <Chip
              label={`#${row.assign_advance_duty_id}`}
              color="info"
              size="small"
              clickable
              onClick={() => handleViewAdvanceDuty(row.assign_advance_duty_id)}
            />
          </Tooltip>
        ) : (
          '—'
        );
      case 'remark': {
        const primaryRemark = row.remark || row.driver_remark;

        const tooltipText = [
          row.remark ? `Remark: ${row.remark}` : null,
          row.driver_remark ? `Driver Remark: ${row.driver_remark}` : null
        ]
          .filter(Boolean)
          .join(' | ');

        return primaryRemark ? (
          <Tooltip title={tooltipText || primaryRemark} arrow>
            <span>
              {String(primaryRemark).length > 30
                ? `${String(primaryRemark).slice(0, 30)}...`
                : primaryRemark}
            </span>
          </Tooltip>
        ) : (
          '—'
        );
      }
      default:
        return row[columnId] !== undefined && row[columnId] !== null && String(row[columnId]).trim() !== ''
          ? row[columnId]
          : '—';
    }
  };

  if (!hasAccess) {
    return (
      <Card sx={{ p: 4 }}>
        <MuiAlert severity="error">
          You do not have permission to access Manual Advance Duty. Please contact an administrator.
        </MuiAlert>
      </Card>
    );
  }

  const quickSummaryCards = [
    {
      key: 'today_added',
      title: 'TODAY ADDED',
      count: summaryCounts.todayAdded,
      color: '#1976d2',
      bg: '#e3f2fd',
      activeBg: '#f5f9ff',
      icon: <TodayIcon />
    },
    {
      key: 'today_booking',
      title: 'TODAY BOOKING DATE',
      count: summaryCounts.todayBooking,
      color: '#6d28d9',
      bg: '#ede9fe',
      activeBg: '#f8f5ff',
      icon: <EventAvailableIcon />
    },
    {
      key: 'today_assigned',
      title: 'TODAY DRIVER ASSIGNED',
      count: summaryCounts.todayAssigned,
      color: '#2e7d32',
      bg: '#e8f5e9',
      activeBg: '#f4fbf4',
      icon: <CheckCircleOutlineIcon />
    },
    {
      key: 'today_pending',
      title: 'TODAY DRIVER PENDING',
      count: summaryCounts.todayPending,
      color: '#e65100',
      bg: '#fff3e0',
      activeBg: '#fffaf2',
      icon: <PendingActionsIcon />
    }
  ];

  const activeCardMeta = quickSummaryCards.find((card) => card.key === activeQuickCard);

  return (
    <Grid container spacing={6}>
      {/* Header matching advanceBooking/index.js */}
      <Grid item xs={6}>
        <Typography variant="h5">Manual Advance Duty</Typography>
      </Grid>
      <Grid item xs={6} style={{ textAlign: 'right' }}>
        <Button
          startIcon={
            <SvgIcon fontSize="small">
              <PlusIcon />
            </SvgIcon>
          }
          variant="contained"
          onClick={handleOpenAdd}
        >
          Add
        </Button>
      </Grid>

      {/* Clickable Today Summary Cards */}
      <Grid item xs={12}>
        <Grid container spacing={3}>
          {quickSummaryCards.map((card) => {
            const isActive = activeQuickCard === card.key;

            return (
              <Grid item xs={12} sm={6} md={3} key={card.key}>
                <Card
                  role="button"
                  tabIndex={0}
                  onClick={() => handleQuickCardClick(card.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleQuickCardClick(card.key);
                    }
                  }}
                  sx={{
                    borderRadius: 2,
                    boxShadow: isActive ? 3 : 1,
                    p: 2,
                    cursor: 'pointer',
                    border: isActive ? `2px solid ${card.color}` : '2px solid transparent',
                    backgroundColor: isActive ? card.activeBg : '#fff',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      boxShadow: 3,
                      transform: 'translateY(-1px)'
                    }
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ bgcolor: card.bg, color: card.color, width: 48, height: 48 }}>
                        {card.icon}
                      </Avatar>
                      <div>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                          {card.title}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700, color: card.color }}>
                          {summaryLoading ? '...' : card.count}
                        </Typography>
                      </div>
                    </Box>
                    {isActive && (
                      <Chip
                        label="Filtered"
                        size="small"
                        sx={{
                          backgroundColor: card.color,
                          color: '#fff',
                          fontWeight: 600,
                          fontSize: '0.7rem'
                        }}
                      />
                    )}
                  </Box>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Grid>

      {/* Search + Filter Toggle + Export matching advanceBooking/index.js */}
      <Grid
        item
        xs={12}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span style={{ fontWeight: 'bold' }}>Search:</span>
          <TextField
            id="search-field"
            variant="outlined"
            size="small"
            placeholder="Search Manual Advance Duties"
            value={draftFilters.search}
            onChange={(e) => handleSearchInputChange(e.target.value)}
            style={{ width: '300px' }}
          />
          <Button
            variant={showFilters || activeFilterCount > 0 ? 'contained' : 'outlined'}
            size="small"
            startIcon={<FilterListIcon />}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
          </Button>
          {activeCardMeta && (
            <Chip
              label={`Card Filter: ${activeCardMeta.title}`}
              color="primary"
              size="small"
              onDelete={() => handleQuickCardClick(activeCardMeta.key)}
              deleteIcon={<ClearIcon />}
              sx={{ fontWeight: 600 }}
            />
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Button variant="contained" onClick={handleExportCsv} disabled={exporting}>
            {exporting ? <CircularProgress size={24} color="inherit" /> : 'Export'}
          </Button>
        </div>
      </Grid>

      {/* Collapsible Advanced Filters */}
      <Grid item xs={12} sx={{ pt: showFilters ? undefined : '0 !important' }}>
        <Collapse in={showFilters}>
          <Card sx={{ p: 2.5 }}>
            <form onSubmit={handleApplyFilters}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="filter-trip-type-label">Trip Type</InputLabel>
                    <Select
                      labelId="filter-trip-type-label"
                      value={draftFilters.trip_type}
                      label="Trip Type"
                      onChange={(e) => handleDraftFilterChange('trip_type', e.target.value)}
                    >
                      <MenuItem value="">All</MenuItem>
                      {TRIP_TYPE_OPTIONS.map((opt) => (
                        <MenuItem key={opt} value={opt}>
                          {opt}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="filter-commission-status-label">Commission Received</InputLabel>
                    <Select
                      labelId="filter-commission-status-label"
                      value={draftFilters.commission_received_status}
                      label="Commission Received"
                      onChange={(e) =>
                        handleDraftFilterChange('commission_received_status', e.target.value)
                      }
                    >
                      <MenuItem value="">All</MenuItem>
                      {COMMISSION_STATUS_OPTIONS.map((status) => (
                        <MenuItem key={status} value={status}>
                          {status}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={1.5}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="filter-duty-add-by-label">Duty Add By</InputLabel>
                    <Select
                      labelId="filter-duty-add-by-label"
                      value={draftFilters.duty_add_by}
                      label="Duty Add By"
                      onChange={(e) => handleDraftFilterChange('duty_add_by', e.target.value)}
                    >
                      <MenuItem value="">All</MenuItem>
                      {DUTY_ADD_BY_OPTIONS.map((opt) => (
                        <MenuItem key={opt} value={opt}>
                          {opt}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={2}>
                  <TextField
                    fullWidth
                    size="small"
                    label="By App"
                    placeholder="Enter app/source"
                    value={draftFilters.by_app}
                    onChange={(e) => handleDraftFilterChange('by_app', e.target.value)}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={1.5}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Staff ID"
                    placeholder="Exact ID"
                    value={draftFilters.staff_id}
                    onChange={(e) => handleDraftFilterChange('staff_id', e.target.value)}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="filter-date-field-label">Date Field</InputLabel>
                    <Select
                      labelId="filter-date-field-label"
                      value={draftFilters.dateField}
                      label="Date Field"
                      onChange={(e) => handleDraftFilterChange('dateField', e.target.value)}
                    >
                      {DATE_FIELD_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Start Date"
                    value={draftFilters.startDate}
                    onChange={(e) => handleDraftFilterChange('startDate', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="End Date"
                    value={draftFilters.endDate}
                    onChange={(e) => handleDraftFilterChange('endDate', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid item xs={12} md={6} sx={{ display: 'flex', gap: 1, justifyContent: { md: 'flex-end' } }}>
                  <Button type="submit" variant="contained" color="primary">
                    Apply Filters
                  </Button>
                  <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<RefreshIcon />}
                    onClick={handleResetFilters}
                  >
                    Reset
                  </Button>
                </Grid>
              </Grid>
            </form>
          </Card>
        </Collapse>
      </Grid>

      {/* Data Table Card */}
      <Grid item xs={12}>
        <Card>
          <TableContainer component={Paper} sx={{ maxWidth: '100%', overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1150 }} aria-label="Manual Advance Duty Table">
              <TableHead>
                <TableRow sx={{ backgroundColor: (theme) => theme.palette.grey[100] }}>
                  {TABLE_COLUMNS.map((col) => (
                    <TableCell
                      key={col.id}
                      align={col.align || 'left'}
                      sx={{
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        minWidth: col.minWidth
                      }}
                      sortDirection={sortColumn === col.id ? sortDirection : false}
                    >
                      <TableSortLabel
                        active={sortColumn === col.id}
                        direction={sortColumn === col.id ? sortDirection : 'asc'}
                        onClick={() => handleRequestSort(col.id)}
                      >
                        {col.label}
                      </TableSortLabel>
                    </TableCell>
                  ))}

                  {/* Actions Column Header */}
                  <TableCell
                    align="center"
                    sx={{
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      minWidth: 230
                    }}
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={TABLE_COLUMNS.length + 1} align="center" sx={{ py: 8 }}>
                      <CircularProgress size={36} />
                      <Typography variant="body2" sx={{ mt: 1.5, color: 'text.secondary' }}>
                        Loading manual advance duties...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={TABLE_COLUMNS.length + 1} align="center" sx={{ py: 8 }}>
                      <Typography variant="body1" color="text.secondary">
                        No manual advance duties found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => {
                    const isCancelled = isDutyCancelled(row);
                    const isAssigned = Boolean(row.assign_advance_duty_id);
                    const isCustomerSent = Number(row.send_customer_msg) === 1;
                    const isDriverSent = Number(row.send_customer_driver_msg) === 1;
                    const isSendingCustomer = Boolean(sendingWhatsappMap[`${row.id}-customer`]);
                    const isSendingDriver = Boolean(sendingWhatsappMap[`${row.id}-driver`]);
                    const isSendingDriverMsg = Boolean(sendingWhatsappMap[`${row.id}-driver-msg`]);

                    return (
                    <TableRow
                      key={row.id}
                      hover
                      sx={
                        isCancelled
                          ? {
                              backgroundColor: '#fff5f5',
                              opacity: 0.85
                            }
                          : undefined
                      }
                    >
                      {TABLE_COLUMNS.map((col) => (
                        <TableCell
                          key={col.id}
                          align={col.align || 'left'}
                          sx={{ whiteSpace: 'nowrap' }}
                        >
                          {renderCellValue(row, col.id)}
                        </TableCell>
                      ))}

                      {/* Actions Cell */}
                      <TableCell
                        align="center"
                        sx={{
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                          <Tooltip title="View" arrow>
                            <IconButton onClick={() => handleOpenView(row)} sx={{ ...actionButtonSx, marginRight: 0 }}>
                              <VisibilityIcon sx={{ color: '#2e7d32', fontSize: '20px' }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={isCancelled ? 'Cancelled duty cannot be edited' : 'Edit'} arrow>
                            <span>
                              <IconButton
                                disabled={isCancelled}
                                onClick={() => handleOpenEdit(row)}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled ? 0.55 : 1
                                }}
                              >
                                <EditIcon sx={{ color: isCancelled ? '#9e9e9e' : 'blue', fontSize: '20px' }} />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={isCancelled ? 'Cancelled duty cannot be updated' : 'Driver Details'}
                            arrow
                          >
                            <span>
                              <IconButton
                                disabled={isCancelled}
                                onClick={() => handleOpenDriverDetails(row)}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled ? 0.55 : 1
                                }}
                              >
                                <BadgeIcon
                                  sx={{
                                    color: isCancelled ? '#9e9e9e' : '#7b1fa2',
                                    fontSize: '20px'
                                  }}
                                />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={
                              isCancelled
                                ? 'Cancelled duty cannot be assigned'
                                : isAssigned
                                  ? `Already assigned to Advance Duty #${row.assign_advance_duty_id}`
                                  : 'Assign to Advance Duty'
                            }
                            arrow
                          >
                            <span>
                              <IconButton
                                disabled={isCancelled || isAssigned}
                                onClick={() => handleAssignAdvanceDuty(row)}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled || isAssigned ? 0.55 : 1
                                }}
                              >
                                <AssignmentIndIcon
                                  sx={{
                                    color: isCancelled || isAssigned ? '#9e9e9e' : '#1976d2',
                                    fontSize: '20px'
                                  }}
                                />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={
                              isCancelled
                                ? 'Duty is cancelled'
                                : isCustomerSent
                                  ? 'Customer WhatsApp already sent'
                                  : 'Send booking message to customer on WhatsApp'
                            }
                            arrow
                          >
                            <span>
                              <IconButton
                                disabled={isCancelled || isCustomerSent || isSendingCustomer}
                                onClick={() => handleSendWhatsapp(row, 'customer')}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled || isCustomerSent ? 0.55 : 1
                                }}
                              >
                                {isSendingCustomer ? (
                                  <CircularProgress size={16} />
                                ) : (
                                  <WhatsAppIcon
                                    sx={{
                                      color: isCancelled || isCustomerSent ? '#9e9e9e' : '#25D366',
                                      fontSize: '20px'
                                    }}
                                  />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={
                              isCancelled
                                ? 'Duty is cancelled'
                                : isDriverSent
                                  ? 'Driver WhatsApp already sent'
                                  : 'Send driver details to customer on WhatsApp'
                            }
                            arrow
                          >
                            <span>
                              <IconButton
                                disabled={isCancelled || isDriverSent || isSendingDriver}
                                onClick={() => handleSendWhatsapp(row, 'driver')}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled || isDriverSent ? 0.55 : 1
                                }}
                              >
                                {isSendingDriver ? (
                                  <CircularProgress size={16} />
                                ) : (
                                  <DirectionsCarIcon
                                    sx={{
                                      color: isCancelled || isDriverSent ? '#9e9e9e' : '#ed6c02',
                                      fontSize: '20px'
                                    }}
                                  />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={
                              isCancelled
                                ? 'Duty is cancelled'
                                : 'Send WhatsApp template message to driver (with amount)'
                            }
                            arrow
                          >
                            <span>
                              <IconButton
                                disabled={isCancelled || isSendingDriverMsg}
                                onClick={() => handleOpenDriverMsgDialog(row)}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled ? 0.55 : 1
                                }}
                              >
                                {isSendingDriverMsg ? (
                                  <CircularProgress size={16} />
                                ) : (
                                  <SendIcon
                                    sx={{
                                      color: isCancelled ? '#9e9e9e' : '#0288d1',
                                      fontSize: '20px'
                                    }}
                                  />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={isCancelled ? 'Duty already cancelled' : 'Cancel Duty'}
                            arrow
                          >
                            <span>
                              <IconButton
                                disabled={isCancelled}
                                onClick={() => handleOpenCancelDialog(row)}
                                sx={{
                                  ...actionButtonSx,
                                  marginRight: 0,
                                  opacity: isCancelled ? 0.55 : 1
                                }}
                              >
                                <CancelIcon
                                  sx={{
                                    color: isCancelled ? '#9e9e9e' : '#d32f2f',
                                    fontSize: '20px'
                                  }}
                                />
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

          <TablePagination
            rowsPerPageOptions={[10, 25, 50, 100, 200]}
            component="div"
            count={totalRecords}
            rowsPerPage={perPage}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </Card>
      </Grid>

      {/* Snackbars matching advanceBooking/index.js */}
      <Snackbar
        open={!!errorMessage}
        autoHideDuration={3000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <MuiAlert elevation={6} variant="filled" onClose={handleCloseSnackbar} severity="error">
          {errorMessage}
        </MuiAlert>
      </Snackbar>

      <Snackbar
        open={!!successMessage}
        autoHideDuration={3000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <MuiAlert elevation={6} variant="filled" onClose={handleCloseSnackbar} severity="success">
          {successMessage}
        </MuiAlert>
      </Snackbar>

      {/* Cancel Duty Dialog */}
      <Dialog open={cancelDialogOpen} onClose={handleCloseCancelDialog} fullWidth maxWidth="xs">
        <form onSubmit={handleConfirmCancel}>
          <DialogTitle sx={{ fontWeight: 700, color: '#d32f2f' }}>
            Cancel Manual Advance Duty
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Are you sure you want to cancel Duty <b>#{cancelTarget?.id}</b>? Once cancelled, all edit and messaging actions will be disabled.
            </Typography>
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              label="Cancel Reason (Optional)"
              placeholder="Enter cancellation reason..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              disabled={cancelling}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={handleCloseCancelDialog} disabled={cancelling} color="inherit" variant="outlined">
              Close
            </Button>
            <Button
              type="submit"
              disabled={cancelling}
              color="error"
              variant="contained"
              startIcon={cancelling ? <CircularProgress size={16} color="inherit" /> : null}
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Send WhatsApp Message to Driver (with Amount) Dialog */}
      <Dialog open={driverMsgDialogOpen} onClose={handleCloseDriverMsgDialog} fullWidth maxWidth="xs">
        <form onSubmit={handleConfirmSendDriverMsg}>
          <DialogTitle sx={{ fontWeight: 700, color: '#0288d1' }}>
            Send Msg to Driver
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Duty <b>#{driverMsgTarget?.id}</b> • Driver:{' '}
              <b>{driverMsgTarget?.driver_name || 'N/A'}</b> ({driverMsgTarget?.driver_number || '—'})
            </Typography>
            <TextField
              fullWidth
              size="small"
              autoFocus
              required
              label="Amount"
              placeholder="Enter amount"
              value={driverMsgAmount}
              onChange={(e) => setDriverMsgAmount(sanitizeDecimal(e.target.value))}
              inputProps={{ inputMode: 'decimal' }}
              InputProps={{
                startAdornment: <InputAdornment position="start">₹</InputAdornment>
              }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={handleCloseDriverMsgDialog}
              disabled={Boolean(driverMsgTarget && sendingWhatsappMap[`${driverMsgTarget.id}-driver-msg`])}
              color="inherit"
              variant="outlined"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={Boolean(driverMsgTarget && sendingWhatsappMap[`${driverMsgTarget.id}-driver-msg`])}
              startIcon={
                driverMsgTarget && sendingWhatsappMap[`${driverMsgTarget.id}-driver-msg`] ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SendIcon />
                )
              }
              sx={{ backgroundColor: '#0288d1', '&:hover': { backgroundColor: '#0277bd' } }}
            >
              {driverMsgTarget && sendingWhatsappMap[`${driverMsgTarget.id}-driver-msg`]
                ? 'Sending...'
                : 'Send WhatsApp'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Add / Edit / Driver Details Modal */}
      <ManualAdvanceDutyFormDialog
        open={formOpen}
        onClose={() => {
          if (!submitting) {
            setFormOpen(false);
            setEditingDuty(null);
          }
        }}
        onSubmit={handleFormSubmit}
        initialData={editingDuty}
        mode={formMode}
        vehicleCategories={vehicleCategories}
        submitting={submitting}
      />

      {/* View Drawer matching AdvanceBookingDrawer */}
      <ManualAdvanceDutyViewDrawer
        open={viewOpen}
        onClose={() => {
          setViewOpen(false);
          setViewingDuty(null);
        }}
        duty={viewingDuty}
        vehicleCategories={vehicleCategories}
        loading={viewLoading}
        onEdit={(duty) => {
          setViewOpen(false);
          handleOpenEdit(duty);
        }}
        onDriverDetails={(duty) => {
          setViewOpen(false);
          handleOpenDriverDetails(duty);
        }}
        onCancel={(duty) => {
          handleOpenCancelDialog(duty);
        }}
        onAssign={(duty) => {
          setViewOpen(false);
          handleAssignAdvanceDuty(duty);
        }}
        onViewAdvanceDuty={(assignId) => {
          setViewOpen(false);
          handleViewAdvanceDuty(assignId);
        }}
        onSendCustomer={(duty) => handleSendWhatsapp(duty, 'customer')}
        onSendDriver={(duty) => handleSendWhatsapp(duty, 'driver')}
        onSendMsgToDriver={(duty) => handleOpenDriverMsgDialog(duty)}
        sendingAction={
          viewingDuty
            ? sendingWhatsappMap[`${viewingDuty.id}-customer`]
              ? 'customer'
              : sendingWhatsappMap[`${viewingDuty.id}-driver`]
                ? 'driver'
                : sendingWhatsappMap[`${viewingDuty.id}-driver-msg`]
                  ? 'driver-msg'
                  : null
            : null
        }
      />
    </Grid>
  );
};

export default ManualAdvanceDutyPage;
