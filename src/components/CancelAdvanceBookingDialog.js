import React, { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
  Typography
} from '@mui/material'

const CancelAdvanceBookingDialog = ({ open, booking, token, onClose, onSuccess, onError }) => {
  const hasDriverId = Boolean(booking?.driver_id) && String(booking.driver_id) !== '0'

  const hasDriverObj = Boolean(
    booking?.driver && (booking.driver.id || booking.driver.driverName || booking.driver.phone_number)
  )

  const hasAssignedDriver = hasDriverId || hasDriverObj

  const [applyPenalty, setApplyPenalty] = useState(true)
  const [reason, setReason] = useState('')
  const [penaltyAmount, setPenaltyAmount] = useState(null)
  const [loadingCharges, setLoadingCharges] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const resetState = (defaultPenalty = true) => {
    setApplyPenalty(defaultPenalty)
    setReason('')
    setPenaltyAmount(null)
    setLoadingCharges(false)
    setSubmitting(false)
    setSubmitError('')
  }

  useEffect(() => {
    if (!open) {
      resetState(true)

      return
    }

    resetState(hasAssignedDriver)

    if (!hasAssignedDriver) {
      return
    }

    const controller = new AbortController()

    const fetchCancellationPenalty = async () => {
      setLoadingCharges(true)
      try {
        const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('access_token') : '')

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/charges`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authToken
          },
          signal: controller.signal
        })

        const result = await res.json()

        if (res.ok && result.success && result.data) {
          setPenaltyAmount(result.data.cancellation_penalties ?? null)
        } else {
          setPenaltyAmount(null)
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Error fetching cancellation penalty:', err)
          setPenaltyAmount(null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCharges(false)
        }
      }
    }

    fetchCancellationPenalty()

    return () => {
      controller.abort()
    }
  }, [open, booking?.id, hasAssignedDriver, token])

  const handleDialogClose = () => {
    if (submitting) {
      return
    }

    resetState(true)
    onClose()
  }

  const handleConfirm = async () => {
    if (!booking?.id || submitting) {
      return
    }

    setSubmitting(true)
    setSubmitError('')

    try {
      const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('access_token') : '')

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/cancelAdvanceTrip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authToken
        },
        body: JSON.stringify({
          bookingId: booking.id,
          applyPenalty: hasAssignedDriver ? applyPenalty : false,
          reason: reason.trim()
        })
      })

      const result = await res.json()

      if (res.ok && result.success) {
        const successMsg = result.message || 'Advance duty cancelled successfully'
        resetState(true)
        onSuccess(successMsg)
      } else {
        const errMsg = result.message || 'Failed to cancel advance duty'
        setSubmitError(errMsg)
        if (onError) {
          onError(errMsg)
        }
      }
    } catch (err) {
      console.error('Error cancelling advance duty:', err)
      const errMsg = 'Something went wrong while cancelling advance duty.'
      setSubmitError(errMsg)
      if (onError) {
        onError(errMsg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const driverName =
    booking?.driver?.driverName ||
    booking?.driver_name ||
    (booking?.driver_id ? `Driver #${booking.driver_id}` : 'N/A')

  const driverPhone = booking?.driver?.phone_number || booking?.driver_phone || 'N/A'

  const penaltyLabel = loadingCharges
    ? 'Apply Cancellation Penalty (Loading...)'
    : penaltyAmount !== null && penaltyAmount !== undefined && penaltyAmount !== ''
    ? `Apply Cancellation Penalty (₹${penaltyAmount})`
    : 'Apply Cancellation Penalty'

  return (
    <Dialog open={open} onClose={handleDialogClose} fullWidth maxWidth='sm'>
      <DialogTitle>Cancel Advance Duty</DialogTitle>
      <DialogContent>
        <Typography variant='body2' sx={{ mb: 2 }}>
          Are you sure you want to cancel Advance Duty <b>#{booking?.id}</b>?
        </Typography>

        {hasAssignedDriver && (
          <Box
            sx={{
              p: 2,
              mb: 2,
              borderRadius: 1,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}
          >
            <Typography variant='subtitle2' sx={{ fontWeight: 600, mb: 1 }}>
              Assigned Driver Details
            </Typography>
            <Typography variant='body2'>
              <b>Name:</b> {driverName}
            </Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>
              <b>Phone:</b> {driverPhone}
            </Typography>

            <FormControlLabel
              control={
                <Checkbox
                  checked={applyPenalty}
                  onChange={(e) => setApplyPenalty(e.target.checked)}
                  disabled={submitting}
                />
              }
              label={penaltyLabel}
            />
          </Box>
        )}

        <TextField
          fullWidth
          multiline
          rows={3}
          label='Reason (Optional)'
          placeholder='Enter cancellation reason...'
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={submitting}
          sx={{ mt: 1 }}
        />

        {submitError && (
          <Alert severity='error' sx={{ mt: 2 }}>
            {submitError}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleDialogClose} disabled={submitting} color='inherit' variant='outlined'>
          Close
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={submitting}
          color='error'
          variant='contained'
          startIcon={submitting ? <CircularProgress size={18} color='inherit' /> : null}
        >
          {submitting ? 'Cancelling...' : 'Confirm Cancel'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default CancelAdvanceBookingDialog

