import React from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Grid,
  Chip,
  Button,
  Paper,
  Stack,
  CircularProgress,
  Alert
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Cancel';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import BadgeIcon from '@mui/icons-material/Badge';
import SendIcon from '@mui/icons-material/Send';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { formatDate } from 'src/utils/utils';
import {
  BRAND_COLORS,
  formatCurrency,
  formatDateOnly,
  formatTimeDisplay,
  getCommissionStatusColor,
  getVehicleTypeLabel,
  isDutyCancelled
} from './constants';

const InfoRow = ({ label, value, highlight = false, onClick }) => (
  <Grid container spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
    <Grid item xs={6}>
      <Typography
        variant="body2"
        fontWeight={600}
        color={BRAND_COLORS.textSecondary}
        sx={{ whiteSpace: 'nowrap' }}
      >
        {label}:
      </Typography>
    </Grid>
    <Grid item xs={6}>
      <Typography
        variant="body2"
        color={highlight || onClick ? BRAND_COLORS.primary : BRAND_COLORS.textPrimary}
        fontWeight={highlight || onClick ? 600 : 400}
        onClick={onClick}
        sx={{
          wordBreak: 'break-word',
          ...(onClick
            ? {
                cursor: 'pointer',
                textDecoration: 'underline',
                display: 'inline-block',
                '&:hover': { opacity: 0.8 }
              }
            : {})
        }}
      >
        {value !== undefined && value !== null && String(value).trim() !== '' ? value : '—'}
      </Typography>
    </Grid>
  </Grid>
);

const SectionPaper = ({ title, children }) => (
  <Paper
    elevation={0}
    sx={{
      p: 3,
      mb: 3,
      backgroundColor: BRAND_COLORS.paper,
      border: `1px solid ${BRAND_COLORS.border}`,
      borderRadius: 2
    }}
  >
    {title && (
      <Typography variant="h6" fontWeight={600} color={BRAND_COLORS.textPrimary} mb={2}>
        {title}
      </Typography>
    )}
    {children}
  </Paper>
);

const ManualAdvanceDutyViewDrawer = ({
  open,
  onClose,
  duty,
  vehicleCategories = [],
  loading = false,
  onEdit,
  onDriverDetails,
  onCancel,
  onAssign,
  onViewAdvanceDuty,
  onSendCustomer,
  onSendDriver,
  onSendMsgToDriver,
  sendingAction = null
}) => {
  const statusChipColor = getCommissionStatusColor(duty?.commission_received_status);
  const isCancelled = isDutyCancelled(duty);
  const isRoundTrip = String(duty?.trip_type || '').trim().toLowerCase() === 'round trip';

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 750 },
          backgroundColor: BRAND_COLORS.background
        }
      }}
    >
      <Box sx={{ p: 3, position: 'relative', height: '100%', overflowY: 'auto' }}>
        {/* Floating Close Button matching AdvanceBookingDrawer */}
        <IconButton
          onClick={onClose}
          aria-label="Close drawer"
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            backgroundColor: BRAND_COLORS.paper,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            '&:hover': {
              backgroundColor: BRAND_COLORS.primaryLight
            }
          }}
        >
          <CloseIcon />
        </IconButton>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 12 }}>
            <CircularProgress />
          </Box>
        ) : !duty ? (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              mt: 4,
              backgroundColor: BRAND_COLORS.paper,
              border: `1px solid ${BRAND_COLORS.border}`,
              borderRadius: 2,
              textAlign: 'center'
            }}
          >
            <Typography variant="body1" color={BRAND_COLORS.textSecondary}>
              No duty record selected.
            </Typography>
          </Paper>
        ) : (
          <>
            {/* Top Action Bar */}
            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 3, pr: 6 }}>
              <Button
                variant="contained"
                size="small"
                disabled={isCancelled}
                startIcon={<EditIcon />}
                onClick={() => onEdit && onEdit(duty)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Edit Duty
              </Button>
              <Button
                variant="contained"
                color="secondary"
                size="small"
                disabled={isCancelled}
                startIcon={<BadgeIcon />}
                onClick={() => onDriverDetails && onDriverDetails(duty)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Driver Details
              </Button>
              <Button
                variant="contained"
                color="info"
                size="small"
                disabled={isCancelled || Boolean(duty.assign_advance_duty_id)}
                startIcon={<AssignmentIndIcon />}
                onClick={() => onAssign && onAssign(duty)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {duty.assign_advance_duty_id
                  ? `Assigned (#${duty.assign_advance_duty_id})`
                  : 'Assign'}
              </Button>
              <Button
                variant="contained"
                color="success"
                size="small"
                disabled={
                  isCancelled || Number(duty.send_customer_msg) === 1 || Boolean(sendingAction)
                }
                startIcon={
                  sendingAction === 'customer' ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <WhatsAppIcon />
                  )
                }
                onClick={() => onSendCustomer && onSendCustomer(duty)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {sendingAction === 'customer'
                  ? 'Sending...'
                  : Number(duty.send_customer_msg) === 1
                    ? 'Sent'
                    : 'Send'}
              </Button>
              <Button
                variant="outlined"
                color="success"
                size="small"
                disabled={
                  isCancelled || Number(duty.send_customer_driver_msg) === 1 || Boolean(sendingAction)
                }
                startIcon={
                  sendingAction === 'driver' ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <DirectionsCarIcon />
                  )
                }
                onClick={() => onSendDriver && onSendDriver(duty)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {sendingAction === 'driver'
                  ? 'Sending...'
                  : Number(duty.send_customer_driver_msg) === 1
                    ? 'Driver Sent'
                    : 'Send Driver'}
              </Button>
              <Button
                variant="contained"
                size="small"
                disabled={isCancelled || Boolean(sendingAction)}
                startIcon={
                  sendingAction === 'driver-msg' ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <SendIcon />
                  )
                }
                onClick={() => onSendMsgToDriver && onSendMsgToDriver(duty)}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  backgroundColor: '#0288d1',
                  '&:hover': { backgroundColor: '#0277bd' }
                }}
              >
                {sendingAction === 'driver-msg' ? 'Sending...' : 'Send Msg to Driver'}
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="small"
                disabled={isCancelled}
                startIcon={<CancelIcon />}
                onClick={() => onCancel && onCancel(duty)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {isCancelled ? 'Cancelled' : 'Cancel Duty'}
              </Button>
            </Box>

            {isCancelled && (
              <Alert severity="error" sx={{ mb: 3 }}>
                <Typography variant="body2" fontWeight={600}>
                  This manual advance duty has been cancelled. All edit and messaging actions are disabled.
                </Typography>
                {duty.cancel_reason && (
                  <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                    Reason: {duty.cancel_reason}
                  </Typography>
                )}
              </Alert>
            )}

            {/* Booking Details Header Card */}
            <SectionPaper title="Booking Details">
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <CalendarMonthIcon sx={{ color: BRAND_COLORS.primary, fontSize: 20 }} />
                    <Typography variant="body2" fontWeight={600} color={BRAND_COLORS.textSecondary}>
                      Created:
                    </Typography>
                    <Typography variant="body2" color={BRAND_COLORS.textPrimary}>
                      {formatDateOnly(duty.create_date)}
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} md={4}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <CalendarMonthIcon sx={{ color: BRAND_COLORS.warning, fontSize: 20 }} />
                    <Typography variant="body2" fontWeight={600} color={BRAND_COLORS.textSecondary}>
                      Booking Date:
                    </Typography>
                    <Typography variant="body2" color={BRAND_COLORS.textPrimary}>
                      {formatDateOnly(duty.booking_date)}
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} md={4}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <AccessTimeIcon sx={{ color: BRAND_COLORS.success, fontSize: 20 }} />
                    <Typography variant="body2" fontWeight={600} color={BRAND_COLORS.textSecondary}>
                      Time:
                    </Typography>
                    <Typography variant="body2" color={BRAND_COLORS.textPrimary}>
                      {formatTimeDisplay(duty.pickup_time)}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </SectionPaper>

            {/* Booking & Customer Information */}
            <SectionPaper>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{
                      p: 2,
                      backgroundColor: BRAND_COLORS.background,
                      borderRadius: 1,
                      border: `1px solid ${BRAND_COLORS.border}`
                    }}
                  >
                    <Typography variant="body1" fontWeight={600} color={BRAND_COLORS.textPrimary}>
                      #{duty.id} {duty.booking_id ? `• Booking ID: ${duty.booking_id}` : ''}
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      {isCancelled && (
                        <Chip
                          label="Cancelled"
                          color="error"
                          size="small"
                          sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                        />
                      )}
                      <Chip
                        label={duty.commission_received_status || 'Pending'}
                        color={statusChipColor}
                        size="small"
                        sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                      />
                    </Stack>
                  </Stack>
                </Grid>

                <Grid item xs={12}>
                  <InfoRow label="Pickup Address" value={duty.pickup_location} />
                  <InfoRow label="Drop Address" value={duty.drop_location} />
                  {(isRoundTrip || duty.stop_point) && (
                    <InfoRow label="Stop Point" value={duty.stop_point} />
                  )}
                </Grid>

                <Grid item xs={12} sm={6}>
                  <InfoRow label="Trip Type" value={duty.trip_type} highlight />
                </Grid>
                {(isRoundTrip || duty.return_date) && (
                  <Grid item xs={12} sm={6}>
                    <InfoRow label="Return Date" value={formatDateOnly(duty.return_date)} highlight />
                  </Grid>
                )}
                <Grid item xs={12} sm={6}>
                  <InfoRow
                    label="Vehicle Type"
                    value={getVehicleTypeLabel(duty.vehicle_type, vehicleCategories)}
                    highlight
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Customer Name" value={duty.customer_name} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Customer Nos" value={duty.customer_nos} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="WhatsApp Nos" value={duty.customer_whatsapp_nos} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="By App" value={duty.by_app} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow
                    label="Assigned Advance ID"
                    value={duty.assign_advance_duty_id ? `#${duty.assign_advance_duty_id}` : 'Not Assigned'}
                    highlight={Boolean(duty.assign_advance_duty_id)}
                    onClick={
                      duty.assign_advance_duty_id && onViewAdvanceDuty
                        ? () => onViewAdvanceDuty(duty.assign_advance_duty_id)
                        : undefined
                    }
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow
                    label="Customer WhatsApp"
                    value={Number(duty.send_customer_msg) === 1 ? 'Sent' : 'Not Sent'}
                    highlight={Number(duty.send_customer_msg) === 1}
                  />
                </Grid>
              </Grid>
            </SectionPaper>

            {/* Payment & Advance Details */}
            <SectionPaper title="Payment Details">
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Booking Amount" value={formatCurrency(duty.booking_amount)} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Advance Received" value={formatCurrency(duty.advance_received)} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Receiver Bank" value={duty.receiver_bank} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Receiving Date" value={formatDateOnly(duty.receiving_date)} />
                </Grid>
                <Grid item xs={12}>
                  <InfoRow label="Remark" value={duty.remark} />
                </Grid>
              </Grid>

              <Box
                sx={{
                  p: 2,
                  backgroundColor: BRAND_COLORS.primaryLight,
                  borderRadius: 1,
                  textAlign: 'center',
                  mt: 2
                }}
              >
                <Typography variant="h6" fontWeight={700} color={BRAND_COLORS.primary}>
                  Booking Amount: {formatCurrency(duty.booking_amount)} • Advance:{' '}
                  {formatCurrency(duty.advance_received)}
                </Typography>
              </Box>
            </SectionPaper>

            {/* Driver & Agent Details */}
            <SectionPaper title="Driver Details">
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Driver Name" value={duty.driver_name} highlight />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Driver Number" value={duty.driver_number} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow
                    label="Driver Vehicle Type"
                    value={getVehicleTypeLabel(duty.driver_vehicle_type, vehicleCategories)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Vehicle Nos" value={duty.vehicle_nos} highlight />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Agent Number" value={duty.agent_number} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow
                    label="Driver WhatsApp"
                    value={Number(duty.send_customer_driver_msg) === 1 ? 'Sent' : 'Not Sent'}
                    highlight={Number(duty.send_customer_driver_msg) === 1}
                  />
                </Grid>
              </Grid>
            </SectionPaper>

            {/* Commission Details */}
            <SectionPaper title="Commission Details">
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Commission Amount" value={formatCurrency(duty.commission_amount)} highlight />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Commission Received" value={duty.commission_received_status} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Commission Account" value={duty.commission_received_account} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Commission Date" value={formatDateOnly(duty.commission_date)} />
                </Grid>
                <Grid item xs={12}>
                  <InfoRow label="Driver / Commission Remark" value={duty.driver_remark} />
                </Grid>
              </Grid>
            </SectionPaper>

            {/* Staff & Device Audit Details */}
            <SectionPaper title="Staff Audit Details">
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Staff Name" value={duty.staff_name} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Staff ID" value={duty.staff_id} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Duty Add By" value={duty.duty_add_by} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="IP / Mobile Name" value={duty.ip_or_mobile_name} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Created At" value={duty.created_at ? formatDate(duty.created_at) : '—'} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <InfoRow label="Updated At" value={duty.updated_at ? formatDate(duty.updated_at) : '—'} />
                </Grid>
              </Grid>
            </SectionPaper>
          </>
        )}
      </Box>
    </Drawer>
  );
};

export default ManualAdvanceDutyViewDrawer;
