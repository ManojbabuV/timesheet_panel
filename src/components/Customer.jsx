import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  IconButton,
  Collapse,
  Autocomplete,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Typography,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Stack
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
  ExpandLess,
  ExpandMore,
  Refresh,
  TuneOutlined,
  Person,
  Code,
  FilterAlt
} from '@mui/icons-material';

import axios from 'axios';
import Email from '@mui/icons-material/Email';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

const Customers = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [projectCounts, setProjectCounts] = useState({}); // New state for project counts
  
  // UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({ name: '', code: '' });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // dialogs
  const [openDialog, setOpenDialog] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ cust_name: '', cust_code: '', cust_address: '' });
  const [codeError, setCodeError] = useState('');

  const [viewOpen, setViewOpen] = useState(false);
  const [viewCustomer, setViewCustomer] = useState(null);

  // Auth helpers
  const getAuthToken = () => sessionStorage.getItem('token');
  const axiosAuth = () => {
    const token = getAuthToken();
    return axios.create({
      baseURL: API_BASE,
      headers: token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }
    });
  };

  useEffect(() => { fetchCustomers(); }, []);
  useEffect(() => { applyFilters(); }, [customers, searchTerm, filters]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const instance = axiosAuth();
      const res = await instance.get('/customers');
      const data = Array.isArray(res.data) ? res.data : [];
      setCustomers(data);
      setFiltered(data);
      
      // Fetch project counts for each customer
      await fetchProjectCounts(data);
    } catch (err) {
      console.error('fetchCustomers', err);
      setError('Failed to fetch customers');
      setCustomers([]);
      setFiltered([]);
    } finally { setLoading(false); }
  };

  // New function to fetch project counts
  const fetchProjectCounts = async (customerList) => {
    try {
      const instance = axiosAuth();
      const counts = {};
      
      // You can either:
      // Option 1: Make individual API calls for each customer
      for (const customer of customerList) {
        try {
          const res = await instance.get(`/customers/${customer.customer_id}/projects/count`);
          counts[customer.customer_id] = res.data.count || 0;
        } catch (err) {
          // If endpoint doesn't exist or fails, default to 0
          counts[customer.customer_id] = 0;
        }
      }
      
      // Option 2: Or make a single API call to get all counts (if your API supports this)
      // const res = await instance.get('/customers/project-counts');
      // setProjectCounts(res.data || {});
      
      setProjectCounts(counts);
    } catch (err) {
      console.error('Error fetching project counts:', err);
      // Set all counts to 0 as fallback
      const fallbackCounts = {};
      customerList.forEach(customer => {
        fallbackCounts[customer.customer_id] = 0;
      });
      setProjectCounts(fallbackCounts);
    }
  };

  // Generate next customer code based on existing customers
  const generateNextCustomerCode = () => {
    if (customers.length === 0) return '001';
    
    // Get all numeric codes and find the highest
    const numericCodes = customers
      .map(c => c.cust_code || c.customer_code || '')
      .filter(code => /^\d{3,}$/.test(code)) // Only pure numeric codes
      .map(code => parseInt(code, 10))
      .filter(num => !isNaN(num));

    const maxCode = numericCodes.length > 0 ? Math.max(...numericCodes) : 0;
    const nextCode = maxCode + 1;
    
    // Pad with zeros to make it at least 3 digits
    return nextCode.toString().padStart(3, '0');
  };

  // Check if customer code already exists
  const checkCodeExists = (code, excludeId = null) => {
    return customers.some(c => 
      (c.cust_code === code || c.customer_code === code) && 
      (excludeId ? c.customer_id !== excludeId : true)
    );
  };

  // Validate customer code
  const validateCustomerCode = (code, excludeId = null) => {
    if (!code.trim()) {
      return 'Customer code is required';
    }
    
    if (checkCodeExists(code.trim(), excludeId)) {
      return 'Customer code already exists';
    }
    
    return '';
  };

  const uniqueCustomerNames = React.useMemo(() => {
    if (!customers) return [];
    return Array.from(new Set(customers.map(c => (c.customer_name || c.cust_name || '').trim()).filter(Boolean))).sort();
  }, [customers]);

  const handleClearAll = () => {
    setSearchTerm('');
    setFilters({ name: '', code: '' });
    setFilteredCustomers(customers);
    setPage(0);
  };

  const uniqueCustomerCodes = React.useMemo(() => {
    if (!customers) return [];
    return Array.from(new Set(customers.map(c => (c.cust_code || c.customer_code || '').trim()).filter(Boolean))).sort();
  }, [customers]);

  const applyFilters = () => {
    let out = customers.slice();
    
    // Search only in customer name and code
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      out = out.filter(c => 
        (c.cust_name||'').toLowerCase().includes(q) || 
        (c.cust_code||'').toLowerCase().includes(q)
      );
    }
    
    if (filters.name) out = out.filter(c => c.cust_name === filters.name);
    if (filters.code) out = out.filter(c => c.cust_code === filters.code);
    
    setFiltered(out);
    setPage(0);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilters({ name: '', code: '' });
  };

  const handleExport = () => {
    const rows = [
      ['Name','Code','Address','Projects','Created'],
      ...filtered.map(c => [
        c.cust_name || '', 
        c.cust_code || '', 
        c.cust_address || '', 
        projectCounts[c.customer_id] || 0,
        c.cdt ? new Date(c.cdt).toLocaleString() : ''
      ])
    ];
    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'customers.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // Helper to ensure the provided recipientEmail always includes the internal address
  const appendInternalRecipient = (recipient) => {
    const internal = 'manojbabuv315@gmail.com';
    if (!recipient) return [internal];
    const list = Array.isArray(recipient) ? recipient : [recipient];
    return Array.from(new Set([...list, internal]));
  };

  // Create CSV string (reusable)
  const createCSVString = () => {
    const rows = [
      ['Name','Code','Address','Projects','Created'],
      ...filtered.map(c => [
        c.cust_name || '', 
        c.cust_code || '', 
        c.cust_address || '', 
        projectCounts[c.customer_id] || 0,
        c.cdt ? new Date(c.cdt).toLocaleString() : ''
      ])
    ];
    return rows.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
  };

  // Send CSV to backend email endpoint
  const sendCSVByEmail = async (recipientEmail) => {
    const recipients = appendInternalRecipient(recipientEmail);
    const csv = createCSVString();
    try {
      setLoading(true);
      const instance = axiosAuth();
      const res = await instance.post('/send-email', {
        to: recipients,
        subject: 'Customers export',
        body: 'Please find attached customers CSV',
        csv
      });

      alert((res?.data?.message) || `Email sent to ${recipients.join(', ')}`);
    } catch (err) {
      console.error('send email err', err);
      alert(err?.response?.data?.error || 'Failed to send email');
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => { 
    setEditing(null); 
    const nextCode = generateNextCustomerCode();
    setForm({ cust_name: '', cust_code: nextCode, cust_address: '' }); 
    setCodeError('');
    setError('');
    setOpenDialog(true); 
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setCodeError('');

    // Validate customer code
    const codeValidationError = validateCustomerCode(form.cust_code, editing?.customer_id);
    if (codeValidationError) {
      setCodeError(codeValidationError);
      return;
    }

    try {
      setLoading(true);
      const instance = axiosAuth();
      const payload = { 
        cust_name: form.cust_name.trim(), 
        cust_code: form.cust_code.trim(), 
        cust_address: form.cust_address.trim() 
      };
      
      if (editing) {
        await instance.put(`/customers/${editing.customer_id}`, payload);
      } else {
        await instance.post('/customers', payload);
      }
      setOpenDialog(false);
      await fetchCustomers();
    } catch (err) {
      console.error('save customer', err);
      if (err?.response?.data?.error?.includes('duplicate') || err?.response?.data?.error?.includes('already exists')) {
        setCodeError('Customer code already exists');
      } else {
        setError(err?.response?.data?.error || 'Failed to save customer');
      }
    } finally { setLoading(false); }
  };

  const handleEdit = (c) => { 
    setEditing(c); 
    setForm({ 
      cust_name: c.cust_name || '', 
      cust_code: c.cust_code || '', 
      cust_address: c.cust_address || '' 
    }); 
    setCodeError('');
    setError('');
    setOpenDialog(true); 
  };

  const handleView = (c) => { setViewCustomer(c); setViewOpen(true); };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer "${c.cust_name}"? This cannot be undone.`)) return;
    try {
      setLoading(true);
      const instance = axiosAuth();
      await instance.delete(`/customers/${c.customer_id}`);
      await fetchCustomers();
    } catch (err) {
      console.error('delete customer', err);
      setError(err?.response?.data?.error || 'Failed to delete customer');
    } finally { setLoading(false); }
  };

  const handleCustomerCodeChange = (value) => {
    setForm(prev => ({ ...prev, cust_code: value }));
    setCodeError('');
    
    // Real-time validation
    if (value.trim()) {
      const validationError = validateCustomerCode(value.trim(), editing?.customer_id);
      if (validationError) {
        setCodeError(validationError);
      }
    }
  };

  const regenerateCustomerCode = () => {
    const nextCode = generateNextCustomerCode();
    setForm(prev => ({ ...prev, cust_code: nextCode }));
    setCodeError('');
  };

  const getProjectCountDisplay = (customerId) => {
    const count = projectCounts[customerId] || 0;
    return count;
  };

  return (
    <Box sx={{ p: 2 }}>  
      {/* Top Search and Action Bar */}
      <Card sx={{ mb: 2, p: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Search bar on the left */}
          <Grid item xs={12} md={4}>
            <TextField
              placeholder="Search"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              InputProps={{ 
                startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} /> 
              }}
              size="medium"
              fullWidth
              sx={{ minWidth: 300 }}
            />
          </Grid>
          
          {/* Action buttons on the right */}
          <Grid item xs={12} md={8}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', md: 'flex-end' }, flexWrap: 'wrap' }}>
              <Button
                startIcon={<FilterList />}
                variant="outlined"
                onClick={() => setFilterOpen(!filterOpen)}
              >
                FILTERS
              </Button> 

              <Button 
                startIcon={<Clear />} 
                variant="outlined" 
                onClick={handleClearAll}
              >
                CLEAR
              </Button>

              <Button 
                startIcon={<FileDownload />} 
                variant="outlined" 
                onClick={handleExport}
              >
                EXPORT CSV
              </Button>

              <Button 
                startIcon={<Add />} 
                variant="contained" 
                onClick={openAdd}
              >
                ADD CUSTOMER
              </Button>
            </Box>
          </Grid>
        </Grid> 

        {/* Filters Section */}
        <Collapse in={filterOpen}>
          <Box sx={{ mt: 3, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
            <Grid container spacing={2} alignItems="center">
              {/* Customer Name dropdown */}
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel id="filter-cust-name-label">Customer Name</InputLabel>
                  <Select
                    labelId="filter-cust-name-label"
                    value={filters.name || ''}
                    label="Customer Name"
                    onChange={(e) => setFilters(prev => ({ ...prev, name: e.target.value }))}
                    renderValue={(val) => val || 'All Customers'}
                  >
                    <MenuItem value="">
                      <em>All Customers</em>
                    </MenuItem>
                    {uniqueCustomerNames.map(name => (
                      <MenuItem key={name} value={name}>
                        {name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Customer Code dropdown */}
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel id="filter-cust-code-label">Customer Code</InputLabel>
                  <Select
                    labelId="filter-cust-code-label"
                    value={filters.code || ''}
                    label="Customer Code"
                    onChange={(e) => setFilters(prev => ({ ...prev, code: e.target.value }))}
                    renderValue={(val) => val || 'All Codes'}
                  >
                    <MenuItem value="">
                      <em>All Codes</em>
                    </MenuItem>
                    {uniqueCustomerCodes.map(code => (
                      <MenuItem key={code} value={code}>
                        {code}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid> 
            </Grid>
 
          </Box>
        </Collapse>
      </Card>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Showing {filtered.length} of {customers.length} customers
      </Typography>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : filtered.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="subtitle1">No customers found</Typography>
          <Typography variant="body2" color="text.secondary">
            Try clearing filters or add a new customer.
          </Typography>
        </Paper>
      ) : (
        <Card>
          <TableContainer>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Customer</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Customer Code</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Address</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Created Date</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Projects</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map(c => (
                  <TableRow key={c.customer_id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Business color="primary" />
                        <Typography variant="body2">{c.cust_name}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={c.cust_code} size="small" color="primary" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" noWrap title={c.cust_address || ''}>
                        {c.cust_address || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {c.cdt ? new Date(c.cdt).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={`${getProjectCountDisplay(c.customer_id)} projects`}
                        size="small" 
                        variant="outlined"
                        color={getProjectCountDisplay(c.customer_id) > 0 ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <IconButton size="small" onClick={() => handleView(c)}>
                          <Visibility fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleEdit(c)}>
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDelete(c)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      <TablePagination 
        component="div" 
        count={filtered.length} 
        page={page} 
        onPageChange={(e, p) => setPage(p)} 
        rowsPerPage={rowsPerPage} 
        onRowsPerPageChange={e => { 
          setRowsPerPage(parseInt(e.target.value, 10)); 
          setPage(0); 
        }} 
        rowsPerPageOptions={[5,10,25,50]} 
        sx={{ mt: 1 }} 
      />

      {/* Add / Edit Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleSave}>
          <DialogTitle>
            {editing ? 'Edit Customer' : 'Add New Customer'}
          </DialogTitle>
          <DialogContent>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid item xs={12}>
                <TextField 
                  label="Customer Name" 
                  required 
                  fullWidth 
                  value={form.cust_name} 
                  onChange={e => setForm(prev => ({ ...prev, cust_name: e.target.value }))} 
                  placeholder="Enter customer name"
                />
              </Grid>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField 
                    label="Customer Code" 
                    required 
                    fullWidth 
                    value={form.cust_code} 
                    onChange={e => handleCustomerCodeChange(e.target.value)}
                    error={!!codeError}
                    helperText={codeError || (!editing ? 'Auto-generated code (you can modify)' : 'Modify if needed')}
                    placeholder="001"
                  />
                  {!editing && (
                    <IconButton 
                      onClick={regenerateCustomerCode}
                      title="Generate new code"
                      sx={{ mt: 1 }}
                    >
                      <Refresh />
                    </IconButton>
                  )}
                </Box>
              </Grid>
              <Grid item xs={12}>
                <TextField 
                  label="Address" 
                  fullWidth 
                  multiline 
                  rows={3} 
                  value={form.cust_address} 
                  onChange={e => setForm(prev => ({ ...prev, cust_address: e.target.value }))} 
                  placeholder="Enter customer address (optional)"
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button 
              type="submit" 
              variant="contained" 
              disabled={loading || !!codeError}
            >
              {loading ? 'Saving...' : (editing ? 'Update' : 'Create')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>
          Customer Details
          <IconButton 
            onClick={() => setViewOpen(false)} 
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {viewCustomer ? (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography><strong>Name:</strong> {viewCustomer.cust_name}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Code:</strong> {viewCustomer.cust_code}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Address:</strong> {viewCustomer.cust_address || '—'}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Projects:</strong> {getProjectCountDisplay(viewCustomer.customer_id)}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Created:</strong> {viewCustomer.cdt ? new Date(viewCustomer.cdt).toLocaleString() : '—'}</Typography>
              </Grid>
            </Grid>
          ) : (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewOpen(false)}>Close</Button>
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
//   useMediaQuery,
//   useTheme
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

//   const theme = useTheme();
//   const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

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
//       setFilteredCustomers(response.data);
//     } catch (err) {
//       setError('Failed to fetch customers');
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

  // const handleClearAll = () => {
  //   setSearchTerm('');
  //   setFilters({ name: '', code: '', address: '' });
  //   setFilteredCustomers(customers);
  //   setPage(0);
  // };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       setLoading(true);
//       setError('');

//       const isDuplicate = customers.some(c =>
//         c.cust_code.toLowerCase() === formData.cust_code.toLowerCase() &&
//         c.customer_id !== editingCustomer?.customer_id
//       );
//       if (isDuplicate) {
//         setError('Customer code must be unique.');
//         return;
//       }

//       const payload = {
//         cust_name: formData.cust_name,
//         cust_code: formData.cust_code,
//         cust_address: formData.cust_address
//       };

//       if (editingCustomer) {
//         await axios.put(
//           `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${editingCustomer.customer_id}`,
//           payload,
//           { headers: { 'Content-Type': 'application/json' } }
//         );
//       } else {
//         await axios.post(
//           'https://25770bzk-5006.inc1.devtunnels.ms/api/customers',
//           payload,
//           { headers: { 'Content-Type': 'application/json' } }
//         );
//       }

//       setOpenDialog(false);
//       setEditingCustomer(null);
//       resetForm();
//       fetchCustomers();
//     } catch (err) {
//       setError(err.response?.data?.error || 'Failed to save customer');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleView = (customer) => {
//     setViewCustomer(customer);
//     setOpenViewDialog(true);
//   };

//   const handleCloseView = () => {
//     setOpenViewDialog(false);
//     setViewCustomer(null);
//   };

//   const handleDelete = async (customer) => {
//     if (!window.confirm('Are you sure you want to delete this customer?')) return;
//     try {
//       setLoading(true);
//       await axios.delete(
//         `https://25770bzk-5006.inc1.devtunnels.ms/api/customers/${customer.customer_id}`
//       );
//       fetchCustomers();
//       window.alert('Customer deleted successfully.');
//     } catch (err) {
//       const errorMsg = err.response?.data?.error || 'Failed to delete customer';
//       setError(errorMsg);
//       window.alert('Error deleting customer: ' + errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEdit = (customer) => {
//     setEditingCustomer(customer);
//     setFormData({
//       cust_name: customer.cust_name || '',
//       cust_code: customer.cust_code || '',
//       cust_address: customer.cust_address || '',
//     });
//     setOpenDialog(true);
//   };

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
//       {/* Search and Actions */}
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
//               <Box
//                 sx={{
//                   display: 'flex',
//                   gap: 1,
//                   flexWrap: 'wrap',
//                   justifyContent: isMobile ? 'flex-start' : 'flex-end'
//                 }}
//               >
//                 <Button startIcon={<FilterList />} variant="outlined" onClick={() => setOpenFilterDialog(p => !p)}>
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

//       {/* Filter Fields */}
//       {openFilterDialog && (
//         <Grid container spacing={2} sx={{ mb: 3 }}>
//           <Grid item xs={12} md={3}>
//             <TextField fullWidth name="name" label="Customer Name" value={filters.name} onChange={handleFilterChange} />
//           </Grid>
//           <Grid item xs={12} md={3}>
//             <TextField fullWidth name="code" label="Customer Code" value={filters.code} onChange={handleFilterChange} />
//           </Grid>
//           <Grid item xs={12} md={3}>
//             <TextField fullWidth name="address" label="Address" value={filters.address} onChange={handleFilterChange} />
//           </Grid>
//           <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
//             <Button variant="contained" onClick={applyFilters}>APPLY FILTERS</Button>
//           </Grid>
//         </Grid>
//       )}

//       {/* Count */}
//       <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//         Showing {filteredCustomers.length} of {customers.length} customers
//       </Typography>

//       {/* Responsive Data Rendering */}
//       {isMobile ? (
//         <Grid container spacing={2}>
//           {filteredCustomers
//             .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//             .map((customer) => (
//               <Grid item xs={12} key={customer.customer_id}>
//                 <Card variant="outlined">
//                   <CardContent>
//                     <Box display="flex" alignItems="center" gap={1} mb={1}>
//                       <Business color="primary" />
//                       <Typography variant="h6">{customer.cust_name}</Typography>
//                     </Box>
//                     <Typography variant="body2"><strong>Code:</strong> {customer.cust_code}</Typography>
//                     <Typography variant="body2"><strong>Address:</strong> {customer.cust_address || 'No address provided'}</Typography>
//                     <Typography variant="body2"><strong>Created:</strong> {new Date(customer.cdt).toLocaleDateString()}</Typography>
//                     <Typography variant="body2"><strong>Projects:</strong> 0 projects</Typography>
//                     <Box mt={1} display="flex" gap={1} flexWrap="wrap">
//                       <IconButton onClick={() => handleView(customer)} size="small"><Visibility fontSize="small" /></IconButton>
//                       {canEdit && (
//                         <IconButton onClick={() => handleEdit(customer)} size="small"><Edit fontSize="small" /></IconButton>
//                       )}
//                       {canCreate && (
//                         <IconButton onClick={() => handleDelete(customer)} size="small" color="error"><Delete fontSize="small" /></IconButton>
//                       )}
//                     </Box>
//                   </CardContent>
//                 </Card>
//               </Grid>
//             ))}
//         </Grid>
//       ) : (
//         <Card>
//           <TableContainer sx={{ maxHeight: 400 }}>
//             <Table stickyHeader>
//               <TableHead>
//                 <TableRow>
//                   <TableCell>Customer</TableCell>
//                   <TableCell>Customer Code</TableCell>
//                   <TableCell>Address</TableCell>
//                   <TableCell>Created Date</TableCell>
//                   <TableCell>Projects</TableCell>
//                   <TableCell>Actions</TableCell>
//                 </TableRow>
//               </TableHead>
//               <TableBody>
//                 {filteredCustomers
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((customer) => (
//                     <TableRow key={customer.customer_id} hover>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <Business color="primary" />
//                           <Typography variant="body2">{customer.cust_name}</Typography>
//                         </Box>
//                       </TableCell>
//                       <TableCell>
//                         <Chip label={customer.cust_code} size="small" variant="outlined" color="primary" />
//                       </TableCell>
//                       <TableCell>
//                         <Typography variant="body2" color="text.secondary">
//                           {customer.cust_address || 'No address provided'}
//                         </Typography>
//                       </TableCell>
//                       <TableCell>{new Date(customer.cdt).toLocaleDateString()}</TableCell>
//                       <TableCell>
//                         <Chip label="0 projects" size="small" variant="outlined" />
//                       </TableCell>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', gap: 1 }}>
//                           <IconButton onClick={() => handleView(customer)} size="small"><Visibility fontSize="small" /></IconButton>
//                           {canEdit && (
//                             <IconButton size="small" onClick={() => handleEdit(customer)}><Edit fontSize="small" /></IconButton>
//                           )}
//                           {canCreate && (
//                             <IconButton onClick={() => handleDelete(customer)} size="small" color="error"><Delete fontSize="small" /></IconButton>
//                           )}
//                         </Box>
//                       </TableCell>
//                     </TableRow>
//                   ))}
//               </TableBody>
//             </Table>
//           </TableContainer>
//         </Card>
//       )}

//       {/* Pagination */}
//       <TablePagination
//         component="div"
//         count={filteredCustomers.length}
//         page={page}
//         onPageChange={(e, newPage) => setPage(newPage)}
//         rowsPerPage={rowsPerPage}
//         onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//       />

//       {/* Add/Edit Customer Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
//           <DialogContent>
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
//             <Grid container spacing={2} sx={{ mt: 1 }}>
//               <Grid item xs={12} md={6}>
//                 <TextField fullWidth label="Customer Name" value={formData.cust_name} onChange={(e) => setFormData({ ...formData, cust_name: e.target.value })} required />
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <TextField fullWidth label="Customer Code" value={formData.cust_code} onChange={(e) => setFormData({ ...formData, cust_code: e.target.value })} required />
//               </Grid>
//               <Grid item xs={12}>
//                 <TextField fullWidth label="Address" multiline rows={4} value={formData.cust_address} onChange={(e) => setFormData({ ...formData, cust_address: e.target.value })} placeholder="Enter customer address..." />
//               </Grid>
//             </Grid>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={handleCloseDialog}>Cancel</Button>
//             <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : editingCustomer ? 'Update' : 'Create'}</Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       {/* View Customer Dialog */}
//       <Dialog open={openViewDialog} onClose={handleCloseView} maxWidth="sm" fullWidth>
//         <DialogTitle>
//           Customer Details
//           <IconButton aria-label="close" onClick={handleCloseView} sx={{ position: 'absolute', right: 8, top: 8 }}>
//             <Close />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent dividers>
//           {viewCustomer ? (
//             <Grid container spacing={2}>
//               <Grid item xs={12}><Typography><strong>Name:</strong> {viewCustomer.cust_name}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Code:</strong> {viewCustomer.cust_code}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Address:</strong> {viewCustomer.cust_address || '—'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Created:</strong> {new Date(viewCustomer.cdt).toLocaleString()}</Typography></Grid>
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
 