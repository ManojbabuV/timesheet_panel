import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Alert,
  IconButton,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  Add,
  Search,
  FilterList,
  Clear,
  FileDownload,
  Visibility,
  Edit,
  Delete,
  Business,
  Close,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [viewCustomer, setViewCustomer] = useState(null);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [formData, setFormData] = useState({
    cust_name: '',
    cust_code: '',
    cust_address: '',
  });

  const [filters, setFilters] = useState({
    name: '',
    code: '',
    address: '',
  });
  const [openFilterDialog, setOpenFilterDialog] = useState(false);

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    const filtered = customers.filter(customer =>
      customer.cust_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.cust_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.cust_address || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCustomers(filtered);
  }, [customers, searchTerm]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/customers');
      setCustomers(response.data);
      setFilteredCustomers(response.data);
    } catch (err) {
      setError('Failed to fetch customers');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const applyFilters = () => {
    const filtered = customers.filter(customer => {
      return (
        (!filters.name || customer.cust_name.toLowerCase().includes(filters.name.toLowerCase())) &&
        (!filters.code || customer.cust_code.toLowerCase().includes(filters.code.toLowerCase())) &&
        (!filters.address || (customer.cust_address || '').toLowerCase().includes(filters.address.toLowerCase()))
      );
    });
    setFilteredCustomers(filtered);
    setPage(0);
    setOpenFilterDialog(false);
  };

  const handleClearAll = () => {
    setSearchTerm('');
    setFilters({ name: '', code: '', address: '' });
    setFilteredCustomers(customers);
    setPage(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');

      const isDuplicate = customers.some(c =>
        c.cust_code.toLowerCase() === formData.cust_code.toLowerCase() &&
        c.customer_id !== editingCustomer?.customer_id
      );
      if (isDuplicate) {
        setError('Customer code must be unique.');
        return;
      }

      const payload = {
        cust_name: formData.cust_name,
        cust_code: formData.cust_code,
        cust_address: formData.cust_address
      };

      if (editingCustomer) {
        await axios.put(
          `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${editingCustomer.customer_id}`,
          payload,
          { headers: { 'Content-Type': 'application/json' } }
        );
      } else {
        await axios.post(
          'https://25770bzk-5006.inc1.devtunnels.ms/api/customers',
          payload,
          { headers: { 'Content-Type': 'application/json' } }
        );
      }

      setOpenDialog(false);
      setEditingCustomer(null);
      resetForm();
      fetchCustomers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save customer');
    } finally {
      setLoading(false);
    }
  };

  const handleView = (customer) => {
    setViewCustomer(customer);
    setOpenViewDialog(true);
  };

  const handleCloseView = () => {
    setOpenViewDialog(false);
    setViewCustomer(null);
  };

  const handleDelete = async (customer) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      setLoading(true);
      await axios.delete(
        `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${customer.customer_id}`
      );
      fetchCustomers();
      window.alert('Customer deleted successfully.');
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to delete customer';
      setError(errorMsg);
      window.alert('Error deleting customer: ' + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      cust_name: customer.cust_name || '',
      cust_code: customer.cust_code || '',
      cust_address: customer.cust_address || '',
    });
    setOpenDialog(true);
  };

  const resetForm = () => {
    setFormData({ cust_name: '', cust_code: '', cust_address: '' });
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingCustomer(null);
    setError('');
    resetForm();
  };

  const handleExportCSV = () => {
    const csvContent = [
      ['Customer Name', 'Customer Code', 'Address', 'Created Date'],
      ...filteredCustomers.map(customer => [
        customer.cust_name,
        customer.cust_code,
        customer.cust_address || '',
        new Date(customer.cdt).toLocaleDateString()
      ])
    ]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customers.csv';
    a.click();
  };

  const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
  const canCreate = user?.role === 'Admin';

  return (
    <Box>
      {/* Search and Actions */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search customers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  flexWrap: 'wrap',
                  justifyContent: isMobile ? 'flex-start' : 'flex-end'
                }}
              >
                <Button startIcon={<FilterList />} variant="outlined" onClick={() => setOpenFilterDialog(p => !p)}>
                  FILTERS
                </Button>
                <Button startIcon={<Clear />} variant="outlined" onClick={handleClearAll}>
                  CLEAR
                </Button>
                <Button startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
                  EXPORT CSV
                </Button>
                {canCreate && (
                  <Button startIcon={<Add />} variant="contained" onClick={() => setOpenDialog(true)}>
                    ADD CUSTOMER
                  </Button>
                )}
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Filter Fields */}
      {openFilterDialog && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <TextField fullWidth name="name" label="Customer Name" value={filters.name} onChange={handleFilterChange} />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth name="code" label="Customer Code" value={filters.code} onChange={handleFilterChange} />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth name="address" label="Address" value={filters.address} onChange={handleFilterChange} />
          </Grid>
          <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
            <Button variant="contained" onClick={applyFilters}>APPLY FILTERS</Button>
          </Grid>
        </Grid>
      )}

      {/* Count */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Showing {filteredCustomers.length} of {customers.length} customers
      </Typography>

      {/* Responsive Data Rendering */}
      {isMobile ? (
        <Grid container spacing={2}>
          {filteredCustomers
            .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
            .map((customer) => (
              <Grid item xs={12} key={customer.customer_id}>
                <Card variant="outlined">
                  <CardContent>
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <Business color="primary" />
                      <Typography variant="h6">{customer.cust_name}</Typography>
                    </Box>
                    <Typography variant="body2"><strong>Code:</strong> {customer.cust_code}</Typography>
                    <Typography variant="body2"><strong>Address:</strong> {customer.cust_address || 'No address provided'}</Typography>
                    <Typography variant="body2"><strong>Created:</strong> {new Date(customer.cdt).toLocaleDateString()}</Typography>
                    <Typography variant="body2"><strong>Projects:</strong> 0 projects</Typography>
                    <Box mt={1} display="flex" gap={1} flexWrap="wrap">
                      <IconButton onClick={() => handleView(customer)} size="small"><Visibility fontSize="small" /></IconButton>
                      {canEdit && (
                        <IconButton onClick={() => handleEdit(customer)} size="small"><Edit fontSize="small" /></IconButton>
                      )}
                      {canCreate && (
                        <IconButton onClick={() => handleDelete(customer)} size="small" color="error"><Delete fontSize="small" /></IconButton>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
        </Grid>
      ) : (
        <Card>
          <TableContainer sx={{ maxHeight: 400 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Customer</TableCell>
                  <TableCell>Customer Code</TableCell>
                  <TableCell>Address</TableCell>
                  <TableCell>Created Date</TableCell>
                  <TableCell>Projects</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredCustomers
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((customer) => (
                    <TableRow key={customer.customer_id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Business color="primary" />
                          <Typography variant="body2">{customer.cust_name}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip label={customer.cust_code} size="small" variant="outlined" color="primary" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {customer.cust_address || 'No address provided'}
                        </Typography>
                      </TableCell>
                      <TableCell>{new Date(customer.cdt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip label="0 projects" size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <IconButton onClick={() => handleView(customer)} size="small"><Visibility fontSize="small" /></IconButton>
                          {canEdit && (
                            <IconButton size="small" onClick={() => handleEdit(customer)}><Edit fontSize="small" /></IconButton>
                          )}
                          {canCreate && (
                            <IconButton onClick={() => handleDelete(customer)} size="small" color="error"><Delete fontSize="small" /></IconButton>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Pagination */}
      <TablePagination
        component="div"
        count={filteredCustomers.length}
        page={page}
        onPageChange={(e, newPage) => setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
      />

      {/* Add/Edit Customer Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
          <DialogContent>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Customer Name" value={formData.cust_name} onChange={(e) => setFormData({ ...formData, cust_name: e.target.value })} required />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Customer Code" value={formData.cust_code} onChange={(e) => setFormData({ ...formData, cust_code: e.target.value })} required />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Address" multiline rows={4} value={formData.cust_address} onChange={(e) => setFormData({ ...formData, cust_address: e.target.value })} placeholder="Enter customer address..." />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : editingCustomer ? 'Update' : 'Create'}</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* View Customer Dialog */}
      <Dialog open={openViewDialog} onClose={handleCloseView} maxWidth="sm" fullWidth>
        <DialogTitle>
          Customer Details
          <IconButton aria-label="close" onClick={handleCloseView} sx={{ position: 'absolute', right: 8, top: 8 }}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {viewCustomer ? (
            <Grid container spacing={2}>
              <Grid item xs={12}><Typography><strong>Name:</strong> {viewCustomer.cust_name}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Code:</strong> {viewCustomer.cust_code}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Address:</strong> {viewCustomer.cust_address || '—'}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Created:</strong> {new Date(viewCustomer.cdt).toLocaleString()}</Typography></Grid>
            </Grid>
          ) : (
            <Typography>Loading…</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseView}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Customers;

// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Card,
//   CardContent,
//   Typography,
//   Button,
//   TextField,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogActions,
//   Grid,
//   Chip,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   TablePagination,
//   Alert,
//   IconButton,
// } from '@mui/material';
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   Edit,
//   Delete,
//   Business,
//   Close,
// } from '@mui/icons-material';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Customers = () => {
//   const [customers, setCustomers] = useState([]);
//   const [filteredCustomers, setFilteredCustomers] = useState([]);
//   const [viewCustomer, setViewCustomer] = useState(null);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [openDialog, setOpenDialog] = useState(false);
//   const [editingCustomer, setEditingCustomer] = useState(null);
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const { user } = useAuth(); 

//   const [formData, setFormData] = useState({
//     cust_name: '',
//     cust_code: '',
//     cust_address: '',
//   });

//   const [filters, setFilters] = useState({
//     name: '',
//     code: '',
//     address: '',
//   });
//   const [openFilterDialog, setOpenFilterDialog] = useState(false);

//   useEffect(() => {
//     fetchCustomers();
//   }, []);

//   useEffect(() => {
//     // update filteredCustomers when customers or search changes
//     const filtered = customers.filter(customer =>
//       customer.cust_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       customer.cust_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (customer.cust_address || '').toLowerCase().includes(searchTerm.toLowerCase())
//     );
//     setFilteredCustomers(filtered);
//   }, [customers, searchTerm]);

//   const fetchCustomers = async () => {
//     try {
//       setLoading(true);
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/customers');
//       setCustomers(response.data);
//       setFilteredCustomers(response.data); // initialize all
//     } catch (err) {
//       setError('Failed to fetch customers');
//       console.error(err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleFilterChange = (e) => {
//     setFilters({
//       ...filters,
//       [e.target.name]: e.target.value,
//     });
//   };

//   const applyFilters = () => {
//     const filtered = customers.filter(customer => {
//       return (
//         (!filters.name || customer.cust_name.toLowerCase().includes(filters.name.toLowerCase())) &&
//         (!filters.code || customer.cust_code.toLowerCase().includes(filters.code.toLowerCase())) &&
//         (!filters.address || (customer.cust_address || '').toLowerCase().includes(filters.address.toLowerCase()))
//       );
//     });
//     setFilteredCustomers(filtered);
//     setPage(0);
//     setOpenFilterDialog(false);
//   };

//   const handleClearAll = () => {
//     setSearchTerm('');
//     setFilters({ name: '', code: '', address: '' });
//     setFilteredCustomers(customers);
//     setPage(0);
//   };

//   // const handleSubmit = async (e) => {
//   //   e.preventDefault();
//   //   try {
//   //     setLoading(true);
//   //     setError('');

//   //     const isDuplicate = customers.some(c =>
//   //       c.cust_code.toLowerCase() === formData.cust_code.toLowerCase() &&
//   //       c.customer_id !== editingCustomer?.customer_id
//   //     );

//   //     if (isDuplicate) {
//   //       setError('Customer code must be unique.');
//   //       return;
//   //     }

//   //     if (editingCustomer) {
//   //       await axios.put(
//   //         `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${editingCustomer.customer_id}`,
//   //         formData
//   //       );
//   //     } else {
//   //       await axios.post(
//   //         'https://25770bzk-5006.inc1.devtunnels.ms/api/customers',
//   //         formData
//   //       );
//   //     }

//   //     setOpenDialog(false);
//   //     setEditingCustomer(null);
//   //     resetForm();
//   //     fetchCustomers();
//   //   } catch (err) {
//   //     setError(err.response?.data?.error || 'Failed to save customer');
//   //   } finally {
//   //     setLoading(false);
//   //   }
//   // };

// const handleSubmit = async (e) => {
//   e.preventDefault();
//   try {
//     setLoading(true);
//     setError('');
 
//     const isDuplicate = customers.some(c =>
//       c.cust_code.toLowerCase() === formData.cust_code.toLowerCase() &&
//       c.customer_id !== editingCustomer?.customer_id
//     );
//     if (isDuplicate) {
//       setError('Customer code must be unique.');
//       return;
//     }

//     if (editingCustomer) { 
//       const id = editingCustomer.customer_id;
//       // Only send the fields the backend expects
//       const payload = {
//         cust_name: formData.cust_name,
//         cust_code: formData.cust_code,
//         cust_address: formData.cust_address
//       };
//       await axios.put(
//         `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${id}`,
//         payload,
//         {
//           headers: {
//             'Content-Type': 'application/json',
//             // If you use JWT auth, add the token here:
//             // 'Authorization': `Bearer ${token}`
//           }
//         }
//       );
//     } else {
//       const payload = {
//         cust_name: formData.cust_name,
//         cust_code: formData.cust_code,
//         cust_address: formData.cust_address
//       };
//       await axios.post(
//         'https://25770bzk-5006.inc1.devtunnels.ms/api/customers',
//         payload,
//         {
//           headers: {
//             'Content-Type': 'application/json',
//             // 'Authorization': `Bearer ${token}`
//           }
//         }
//       );
//     }  
//     setOpenDialog(false);
//     setEditingCustomer(null);
//     resetForm();
//     fetchCustomers(); 
//   } catch (err) {
//     setError(err.response?.data?.error || 'Failed to save customer');
//   } finally {
//     setLoading(false);
//   }
// };

//   const handleView = (customer) => {
//     setViewCustomer(customer);
//     setOpenViewDialog(true);
//   };

//   const handleCloseView = () => {
//     setOpenViewDialog(false);
//     setViewCustomer(null);
//   };
//   const handleDelete = async (customer) => {
//     if (!window.confirm('Are you sure you want to delete this customer?')) {
//       return;
//     }

//     try {
//       setLoading(true);
//       setError('');
//       const response = await axios.delete(
//         `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${customer.customer_id}`
//       );
//       fetchCustomers();
//       window.alert('Customer deleted successfully.');
//     } catch (err) {
//       console.error('Error deleting customer:', err);
//       const errorMsg = err.response?.data?.error || err.message || 'Failed to delete customer';
//       setError(errorMsg);
//       window.alert('Error deleting customer: ' + errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };


// const handleEdit = (customer) => {
//   setEditingCustomer(customer);         
//   setFormData({
//     cust_name:    customer.cust_name    || '',
//     cust_code:    customer.cust_code    || '',
//     cust_address: customer.cust_address || '',
//   });
//   setOpenDialog(true);
// };


//   const resetForm = () => {
//     setFormData({ cust_name: '', cust_code: '', cust_address: '' });
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingCustomer(null);
//     setError('');
//     resetForm();
//   };

//   const handleExportCSV = () => {
//     const csvContent = [
//       ['Customer Name', 'Customer Code', 'Address', 'Created Date'],
//       ...filteredCustomers.map(customer => [
//         customer.cust_name,
//         customer.cust_code,
//         customer.cust_address || '',
//         new Date(customer.cdt).toLocaleDateString()
//       ])
//     ]
//       .map(row => row.join(','))
//       .join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'customers.csv';
//     a.click();
//   };

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Admin';

//   return (
//     <Box>
//       <Card sx={{ mb: 3 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 placeholder="Search customers..."
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 InputProps={{
//                   startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                 }}
//               />
//             </Grid>
//             <Grid item xs={12} md={8}>
//               <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
//                 <Button
//                   startIcon={<FilterList />}
//                   variant="outlined"
//                   onClick={() => setOpenFilterDialog((prev) => !prev)}
//                 >
//                   FILTERS
//                 </Button>
//                 <Button startIcon={<Clear />} variant="outlined" onClick={handleClearAll}>
//                   CLEAR
//                 </Button>
//                 <Button startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
//                   EXPORT CSV
//                 </Button>
//                 {canCreate && (
//                   <Button startIcon={<Add />} variant="contained" onClick={() => setOpenDialog(true)}>
//                     ADD CUSTOMER
//                   </Button>
//                 )}
//               </Box>
//             </Grid>
//           </Grid>
//         </CardContent>
//       </Card>

//       {openFilterDialog && (
//         <Grid container spacing={2} sx={{ mb: 3 }}>
//           <Grid item xs={12} md={3}>
//             <TextField
//               fullWidth
//               name="name"
//               label="Customer Name"
//               value={filters.name}
//               onChange={handleFilterChange}
//             />
//           </Grid>
//           <Grid item xs={12} md={3}>
//             <TextField
//               fullWidth
//               name="code"
//               label="Customer Code"
//               value={filters.code}
//               onChange={handleFilterChange}
//             />
//           </Grid>
//           <Grid item xs={12} md={3}>
//             <TextField
//               fullWidth
//               name="address"
//               label="Address"
//               value={filters.address}
//               onChange={handleFilterChange}
//             />
//           </Grid>
//           <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
//             <Button variant="contained" onClick={applyFilters}>
//               APPLY FILTERS
//             </Button>
//           </Grid>
//         </Grid>
//       )}

//       <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//         Showing {filteredCustomers.length} of {customers.length} customers
//       </Typography>

//       <Card>
//         <TableContainer sx={{ maxHeight: 400 }}>
//           <Table stickyHeader>
//             <TableHead>
//               <TableRow>
//                 <TableCell>Customer</TableCell>
//                 <TableCell>Customer Code</TableCell>
//                 <TableCell>Address</TableCell>
//                 <TableCell>Created Date</TableCell>
//                 <TableCell>Projects</TableCell>
//                 <TableCell>Actions</TableCell>
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {filteredCustomers
//                 .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                 .map((customer) => (
//                   <TableRow key={customer.customer_id} hover>
//                     <TableCell>
//                       <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                         <Business color="primary" />
//                         <Typography variant="body2">{customer.cust_name}</Typography>
//                       </Box>
//                     </TableCell>
//                     <TableCell>
//                       <Chip label={customer.cust_code} size="small" variant="outlined" color="primary" />
//                     </TableCell>
//                     <TableCell>
//                       <Typography variant="body2" color="text.secondary">
//                         {customer.cust_address || 'No address provided'}
//                       </Typography>
//                     </TableCell>
//                     <TableCell>{new Date(customer.cdt).toLocaleDateString()}</TableCell>
//                     <TableCell>
//                       <Chip label="0 projects" size="small" variant="outlined" />
//                     </TableCell>
//                     <TableCell>
//                       <Box sx={{ display: 'flex', gap: 1 }}>
//                         <IconButton onClick={() => handleView(customer)} size="small">
//                           <Visibility fontSize="small" />
//                         </IconButton>
//                         {canEdit && (
//                           <IconButton size="small" onClick={() => handleEdit(customer)}>
//                             <Edit fontSize="small" />
//                           </IconButton>
//                         )}
//                         {canCreate && (
//                           <IconButton onClick={() => handleDelete(customer)} size="small" color="error">
//                             <Delete fontSize="small" />
//                           </IconButton>
//                         )}
//                       </Box>
//                     </TableCell>
//                   </TableRow>
//                 ))}
//             </TableBody>
//           </Table>
//         </TableContainer>
//         <TablePagination
//           component="div"
//           count={filteredCustomers.length}
//           page={page}
//           onPageChange={(e, newPage) => setPage(newPage)}
//           rowsPerPage={rowsPerPage}
//           onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//         />
//       </Card>

//       {/* Add/Edit Customer Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
//           <DialogContent>
//             {error && (
//               <Alert severity="error" sx={{ mb: 2 }}>
//                 {error}
//               </Alert>
//             )}
//             <Grid container spacing={2} sx={{ mt: 1 }}>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   label="Customer Name"
//                   value={formData.cust_name}
//                   onChange={(e) => setFormData({ ...formData, cust_name: e.target.value })}
//                   required
//                 />
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   label="Customer Code"
//                   value={formData.cust_code}
//                   onChange={(e) => setFormData({ ...formData, cust_code: e.target.value })}
//                   required
//                 />
//               </Grid>
//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   label="Address"
//                   multiline
//                   rows={4}
//                   value={formData.cust_address}
//                   onChange={(e) => setFormData({ ...formData, cust_address: e.target.value })}
//                   placeholder="Enter customer address..."
//                 />
//               </Grid>
//             </Grid>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={handleCloseDialog}>Cancel</Button>
//             <Button type="submit" variant="contained" disabled={loading}>
//               {loading ? 'Saving...' : editingCustomer ? 'Update' : 'Create'}
//             </Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       {/* View Customer Details Dialog */}
//       <Dialog open={openViewDialog} onClose={handleCloseView} maxWidth="sm" fullWidth>
//         <DialogTitle>
//           Customer Details
//           <IconButton
//             aria-label="close"
//             onClick={handleCloseView}
//             sx={{ position: 'absolute', right: 8, top: 8 }}
//           >
//             <Close />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent dividers>
//           {viewCustomer ? (
//             <Grid container spacing={2}>
//               <Grid item xs={12}>
//                 <Typography><strong>Name:</strong> {viewCustomer.cust_name}</Typography>
//               </Grid>
//               <Grid item xs={12}>
//                 <Typography><strong>Code:</strong> {viewCustomer.cust_code}</Typography>
//               </Grid>
//               <Grid item xs={12}>
//                 <Typography><strong>Address:</strong> {viewCustomer.cust_address || '—'}</Typography>
//               </Grid>
//               <Grid item xs={12}>
//                 <Typography><strong>Created:</strong> {new Date(viewCustomer.cdt).toLocaleString()}</Typography>
//               </Grid>
//             </Grid>
//           ) : (
//             <Typography>Loading…</Typography>
//           )}
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={handleCloseView}>Close</Button>
//         </DialogActions>
//       </Dialog>
//     </Box>
//   );
// };

// export default Customers;
