"use client";
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import Snackbar from '@mui/material/Snackbar';
import MuiAlert from '@mui/material/Alert';
import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { Button, SvgIcon, TextField, Switch, FormControlLabel, Box, Tooltip, IconButton, Chip } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { formatDate } from 'src/utils/utils';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';

// Dynamically import PlusIcon
const PlusIcon = dynamic(() => import('@heroicons/react/24/solid/PlusIcon'), { ssr: false });

const isEarningWalletRow = (row = {}) =>
  row.wallet_type === 'earning' ||
  Number(row.type) === 4 ||
  (Number(row.type) === 5 && row.action === 'dr');

const getApprovalStatusMeta = (status) => {
  if (status === 0 || status === '0') {
    return { label: 'Pending', backgroundColor: '#ff9800' };
  }

  if (status === 2 || status === '2') {
    return { label: 'Rejected', backgroundColor: '#f50c0cff' };
  }

  return { label: 'Approved', backgroundColor: '#4caf50' };
};

const MUITable = () => {
  const [data, setData] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [staffOnly, setStaffOnly] = useState(false);
  const [perPage, setPerPage] = useState(10);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const requestIdRef = useRef(0);
  const perPageRef = useRef(10);
  const router = useRouter();

  let userdata = null;

  if (typeof window !== 'undefined') {
    const rawUser = localStorage.getItem('user');

    userdata = rawUser ? JSON.parse(rawUser) : null;
  }

  // Retrieve token from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setToken(localStorage.getItem('access_token'));
    }
  }, []);

  const handleSearchClick = () => {
    getDriversWalletHistorys(0, perPage);
  };

  const handleCloseSnackbar = () => {
    setErrorMessage('');
    setSuccessMessage('');
  };

  // Fetch driver wallet histories (0-indexed page)
  const getDriversWalletHistorys = useCallback(
    (page_num = 0, pageSize = 10) => {
      if (!token) return;

      const reqId = ++requestIdRef.current;

      setIsLoading(true);

      const queryParams = new URLSearchParams({
        page: String(page_num),
        perPage: String(pageSize),
        search: searchText,
        only_staff: String(staffOnly)
      }).toString();

      fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/driver-wallet-histories?${queryParams}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token
        }
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Failed to fetch data. Status: ${response.status}`);
          }

          return response.json();
        })
        .then((result) => {
          if (reqId !== requestIdRef.current) return;

          const parsedCurrentPage = Number(result?.currentPage);
          const parsedPerPage = Number(result?.perPage);
          const nextPerPage = Number.isFinite(parsedPerPage) && parsedPerPage > 0 ? parsedPerPage : pageSize;

          perPageRef.current = nextPerPage;

          setData(Array.isArray(result?.data) ? result.data : []);
          setTotalRecords(Number(result?.totalRecords) || 0);
          setTotalPages(Number(result?.totalPages) || 0);
          setCurrentPage(
            Number.isFinite(parsedCurrentPage) && parsedCurrentPage >= 0 ? parsedCurrentPage : page_num
          );
          setPerPage(nextPerPage);
        })
        .catch((error) => {
          if (reqId !== requestIdRef.current) return;

          setErrorMessage('Failed to fetch driver wallet history data.');
          console.error(error);
        })
        .finally(() => {
          if (reqId === requestIdRef.current) {
            setIsLoading(false);
          }
        });
    },
    [token, searchText, staffOnly]
  );

  useEffect(() => {
    if (token) {
      getDriversWalletHistorys(0, perPageRef.current);
    }
  }, [token, searchText, staffOnly, getDriversWalletHistorys]);

  const handleEdit = (id) => {
    router.push(`/driver-wallet-history/edit?id=${id}`);
  };

  const handleShow = (id) => {
    router.push(`/driver-wallet-history/show?id=${id}`);
  };

  const handleDelete = (id) => {
    // Add your delete logic here
  };


  const exportToExcel = () => {
    fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/export-driver-wallet-histories`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `${token}`
      }
    })
      .then(response => response.blob())
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'driver_wallet_history.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch(error => {
        console.error('Error exporting to Excel:', error);
      });
  }

  const columns = [
    {
      field: 'id',
      headerName: 'S.No',
      width: 80,
      flex: 0.5,
    },
    {
      field: 'driverName',
      headerName: 'Driver Name',
      width: 150,
      flex: 1,
      renderCell: (params) => (
        <span>{params.row?.driver?.driverName || '-'}</span>
      )
    },
    {
      field: 'phone_number',
      headerName: 'Phone Number',
      width: 150,
      flex: 1,
      renderCell: (params) => (
        <span>{params.row?.driver?.phone_number || '-'}</span>
      )
    },
    {
      field: 'message',
      headerName: 'Message',
      width: 200,
      flex: 1.5,
      renderCell: (params) => <span>{params.row?.message || '-'}</span>
    },
    {
      field: 'wallet_type',
      headerName: 'Wallet Type',
      width: 150,
      flex: 1,
      renderCell: (params) => {
        const isEarning = isEarningWalletRow(params.row);

        return (
          <Chip
            label={isEarning ? 'Earning' : 'Wallet'}
            size="small"
            color={isEarning ? 'info' : 'primary'}
            variant="outlined"
            sx={{ fontWeight: 'bold' }}
          />
        );
      }
    },
    {
      field: 'amount',
      headerName: 'Amount',
      width: 100,
      flex: 0.8,
      renderCell: (params) => (
        <span style={{ fontWeight: 'bold' }}>₹{params.row?.amount ?? 0}</span>
      )
    },

    {
      field: 'action',
      headerName: 'Type',
      width: 100,
      flex: 0.8,
      renderCell: (params) => (
        <Chip
          label={params.row?.action === 'cr' ? 'Credit' : 'Debit'}
          size="small"
          sx={{
            backgroundColor: params.row?.action === 'cr' ? '#4caf50' : '#ff9800',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '12px',
            '&:hover': {
              backgroundColor: params.row?.action === 'cr' ? '#45a049' : '#e68900',
            }
          }}
        />
      )
    },
    {
      field: 'admin',
      headerName: 'Added By',
      width: 120,
      flex: 0.8,
      renderCell: (params) => (
        <span style={{ fontWeight: 'bold' }}>{params.row?.admin?.name || 'System'}</span>
      )
    },
    {
      field: 'admin_approve_status',
      headerName: 'Status',
      width: 110,
      flex: 0.8,
      renderCell: (params) => {
        const statusMeta = getApprovalStatusMeta(params.row?.admin_approve_status);

        return (
          <Tooltip title={params?.row?.admin_approve_status == 2 ? params.row?.admin_remark || '' : ''} arrow>
            <Chip
              label={statusMeta.label}
              size="small"
              sx={{
                backgroundColor: statusMeta.backgroundColor,
                color: 'white',
                fontWeight: 'bold',
                fontSize: '12px',
                '&:hover': {
                  backgroundColor: statusMeta.backgroundColor,
                }
              }}
            />
          </Tooltip>
        );
      }
    },
    {
      field: 'created_at',
      headerName: 'Date',
      width: 160,
      flex: 1,
      renderCell: (params) => (
        <span>{params.row?.created_at ? formatDate(params.row.created_at) : '-'}</span>
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 150,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <>
        
          <Tooltip title={(params?.row?.admin_approve_status == 0 || params?.row?.admin_approve_status == null)?"Edit":"Not Editable"} arrow>
            <IconButton
              onClick={() => (params?.row?.admin_approve_status == 0 || params?.row?.admin_approve_status == null) && handleEdit(params.row.id)}
              sx={{
                backgroundColor: '#f0f0f0',
                borderRadius: '8px',
                padding: '5px',
                marginRight: '5px',
                transition: '0.2s',
                '&:hover': {
                  backgroundColor: '#e0e0e0',
                },
              }}
            >
              <EditIcon sx={{ color: '#1976d2', fontSize: '20px' }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="View" arrow>
            <IconButton
              onClick={() => handleShow(params.row.id)}
              sx={{
                backgroundColor: '#f0f0f0',
                borderRadius: '8px',
                padding: '5px',
                marginRight: '5px',
                transition: '0.2s',
                '&:hover': {
                  backgroundColor: '#e0e0e0',
                },
              }}
            >
              <VisibilityIcon sx={{ color: '#2e7d32', fontSize: '20px' }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Delete" arrow>
            <IconButton
              onClick={() => handleDelete(params.row.id)}
              sx={{
                backgroundColor: '#f0f0f0',
                borderRadius: '8px',
                padding: '5px',
                transition: '0.2s',
                '&:hover': {
                  backgroundColor: '#e0e0e0',
                },
              }}
            >
              <DeleteIcon sx={{ color: 'red', fontSize: '20px' }} />
            </IconButton>
          </Tooltip>
        </>
      ),
    }
  ];

  return (
    <Grid container spacing={4} sx={{ bgcolor: "white", padding: 3 }}>
      <Grid item xs={12}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
              Driver Wallet History
            </Typography>
          </Grid>
          <Grid item xs={12} md={6} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
            <Button 
              startIcon={(
                <SvgIcon fontSize="small">
                  <PlusIcon />
                </SvgIcon>
              )}
              variant="contained"
              onClick={() => router.push('/driver-wallet-history/add')}
              sx={{
                backgroundColor: '#1976d2',
                '&:hover': {
                  backgroundColor: '#1565c0',
                },
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 'bold',
              }}
            >
              Add New Record
            </Button>
          </Grid>
        </Grid>
      </Grid>

      <Grid item xs={12}>
        <Card sx={{ boxShadow: 3, borderRadius: 2 }}>
          <div style={{ 
            padding: '16px', 
            borderBottom: '1px solid #e0e0e0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                Search:
              </Typography>
              <TextField
                id="search-field"
                variant="outlined"
                size="small"
                placeholder="Search records..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                sx={{ 
                  width: '300px',
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '8px',
                  }
                }}
                InputProps={{
                  endAdornment: (
                    <IconButton onClick={handleSearchClick}>
                      <SearchIcon />
                    </IconButton>
                  ),
                }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
            {userdata?.userRole == 'admin' &&(
              <FormControlLabel
                control={
                  <Switch
                    checked={staffOnly} 
                    onChange={(e) => setStaffOnly(e.target.checked)}
                    color="info"
                  />
                }
                label={
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                    Staff
                  </Typography>
                }
              />
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <Button
                variant="contained"
                onClick={() => exportToExcel()}
              >
                Export
              </Button>
            </div>
          </div>
          </div>
          
          <Box
            sx={{
              width: '100%',
              overflowX: 'auto',
              '& .MuiDataGrid-root': {
                border: 'none',
                minHeight: 420
              },
              '& .MuiDataGrid-cell': {
                borderBottom: '1px solid #f0f0f0'
              },
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: '#f8f9fa',
                borderBottom: '2px solid #e0e0e0'
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 'bold',
                color: '#1976d2'
              },
              '& .MuiDataGrid-row:hover': {
                backgroundColor: '#f8f9fa'
              }
            }}
          >
            <DataGrid
              rows={data}
              columns={columns}
              getRowId={(row) => row.id}
              rowCount={totalRecords || totalPages * perPage}
              paginationMode="server"
              paginationModel={{
                page: currentPage,
                pageSize: perPage
              }}
              onPaginationModelChange={(model) => {
                getDriversWalletHistorys(model.page, model.pageSize);
              }}
              pageSizeOptions={[10, 20, 50, 100]}
              loading={isLoading}
              disableColumnMenu
              disableRowSelectionOnClick
            />
          </Box>
        </Card>
      </Grid>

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
    </Grid>
  );
};

export default MUITable;