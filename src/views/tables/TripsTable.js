import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Paper,
  Table,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
  TableContainer,
  IconButton,
  Menu,
  MenuItem,
  Button,
  Snackbar,
  Alert,
  Chip,
  Box,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { formatDate } from '../../utils/utils';

const TripsTable = ({ items = [], onDelete,totalRecords, totalPages, currentPage, perPage, onPageChange = () => {} }) => {
  const [page, setPage] = useState(currentPage || 1);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedRowId, setSelectedRowId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const router = useRouter();
  let token
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('access_token')
  }
  
  const handleClick = (event, id) => {
    setAnchorEl(event.currentTarget);
    setSelectedRowId(id);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSelectedRowId(null);
  };

  const handleEdit = (id) => {
    router.push(`/trips/edit?id=${id}`);
  };
  
  const handleDelete = (id) => {
    onDelete(id);
  };
  
  const handlePageChange = (newPage) => {
    onPageChange(newPage);
    setPage(newPage);
  };

  const renderPageNumbers = () => {
      const pages = [];
      const totalToShow = 5; // Number of page links to show at a time
      let startPage = Math.max(page - Math.floor(totalToShow / 2), 1);
      let endPage = startPage + totalToShow - 1;
    
      if (endPage > totalPages) {
        endPage = totalPages;
        startPage = Math.max(totalPages - totalToShow + 1, 1);
      }
    
      for (let i = startPage; i <= endPage; i++) {
        pages.push(
          <Button
            key={i}
            onClick={() => handlePageChange(i)}
            variant={i === page ? 'contained' : 'outlined'}
            sx={{ mx: 0.5 }}
          >
            {i}
          </Button>
        );
      }
    
      return (
        <>
          <Button
            onClick={() => handlePageChange(page - 1)}
            disabled={page === 1}
            variant="outlined"
            sx={{ mx: 0.5 }}
          >
            Prev
          </Button>
          {pages}
          <Button
            onClick={() => handlePageChange(page + 1)}
            disabled={page === totalPages}
            variant="outlined"
            sx={{ mx: 0.5 }}
          >
            Next
          </Button>
        </>
      );
    };
  
  //   return (
  //     <TableCell>
  //       {loading ? 'Checking...' : ""}
  //     </TableCell>
  //   );
  // };
  

  return (
    <>

      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow>
              <TableCell>Trip Id</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Customer Name</TableCell>
              <TableCell>Phone Number</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Driver Name</TableCell>
              <TableCell>Vehicle Number</TableCell>
              <TableCell>PickUp</TableCell>
              <TableCell>DropOff</TableCell>
              <TableCell>PickUp Distance</TableCell>
              <TableCell>Total Distance</TableCell>
              <TableCell>Total Time</TableCell>
              <TableCell>Total Fare</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Box display="flex" alignItems="center" gap={1}>
                    <span>{item.id || 'N/A'}</span>
                    {Number(item.is_bidding) === 1 && (
                      <Chip
                        label="Bidding"
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                      />
                    )}
                  </Box>
                </TableCell>
                <TableCell>{item.date || 'N/A'}</TableCell>
                <TableCell>{item.customer_name || 'N/A'}</TableCell>
                <TableCell>{item.phone_number || 'N/A'}</TableCell>
                <TableCell>{item.email || 'N/A'}</TableCell>
                <TableCell>{item.driver_name || 'N/A'}</TableCell>
                <TableCell>{item.vehicle_no || 'N/A'}</TableCell>
                <TableCell>{item.pickup_address || 'N/A'}</TableCell>
                <TableCell>{item.dropoff_address || 'N/A'}</TableCell>
                <TableCell>{item.pickup_distance || 'N/A'}</TableCell>
                <TableCell>{item.total_distance || 'N/A'}</TableCell>
                <TableCell>{item.total_time || 'N/A'}</TableCell>
                <TableCell>
                  <Box>
                    <span>{item.total_fare || 'N/A'}</span>
                    {Number(item.is_bidding) === 1 && item.final_deal_amount != null && (
                      <Box sx={{ fontSize: '0.72rem', color: 'success.main', fontWeight: 600 }}>
                        Deal: ₹{Number(item.final_deal_amount).toFixed(0)}
                      </Box>
                    )}
                  </Box>
                </TableCell>
                <TableCell>
                  <IconButton
                    aria-controls={`menu-${item.id}`}
                    aria-haspopup="true"
                    onClick={(event) => handleClick(event, item.id)}
                  >
                    <MoreVertIcon />
                  </IconButton>
                  <Menu
                    id={`menu-${item.id}`}
                    anchorEl={anchorEl}
                    keepMounted
                    open={selectedRowId === item.id}
                    onClose={handleClose}
                  >
                    <MenuItem onClick={() => handleEdit(item.id)}>Edit</MenuItem>
                    <MenuItem onClick={() => handleDelete(item.id)}>Delete</MenuItem>
                  </Menu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Box display="flex" justifyContent="center" my={2}>
        {renderPageNumbers()}
      </Box>

      <Snackbar
        open={!!successMessage}
        autoHideDuration={3000}
        onClose={() => setSuccessMessage('')}
      >
        <Alert severity="success" sx={{ width: '100%' }}>
          {successMessage}
        </Alert>
      </Snackbar>
    </>
  );
};

export default TripsTable;
