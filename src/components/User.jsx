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
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   IconButton,
//   InputAdornment,
//   Avatar,
//   Autocomplete,
//   Paper,
//   Snackbar,
//   CircularProgress,
//   Collapse
// } from '@mui/material';
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   VisibilityOff,
//   Edit, Delete,
//   SupervisorAccount,
//   Close
// } from '@mui/icons-material'; 
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

// const Users = () => {
//   const { user } = useAuth();

//   // Auth helpers (use local/session storage fallback if context is not populated)
//    const getAuthToken = () => sessionStorage.getItem('token') || localStorage.getItem('token') || null;
//   const getCurrentUser = () => {
//     try {
//       const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
//       return raw ? JSON.parse(raw) : null;
//     } catch { return null; }
//   };
// const axiosAuth = () => {
//     const token = getAuthToken();
//     return axios.create({
//       baseURL: API_BASE,
//       headers: token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }
//     });
//   };
//   const [users, setUsers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [filteredUsers, setFilteredUsers] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);

//   // Filters
//   const [showFilters, setShowFilters] = useState(false);
//   const [filters, setFilters] = useState({ role: '', emp_id: '' });

//   // Dialogs / forms
//   const [openDialog, setOpenDialog] = useState(false);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [viewUser, setViewUser] = useState(null);
//   const [editingUser, setEditingUser] = useState(null);

//   // pagination & UI
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [deletingId, setDeletingId] = useState(null);
//   const [error, setError] = useState('');
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

//   const [formData, setFormData] = useState({
//     user_name: '',
//     emp_id: '',
//     user_role: 'Employee',
//     password: ''
//   });
//   const [confirmPassword, setConfirmPassword] = useState('');
  
//   useEffect(() => {
//     fetchUsers();
//     fetchEmployees();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   // Filtering + searching (reset page when filters/search change)
//   useEffect(() => {
//     const q = (u) =>
//       (u.user_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.user_role || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_cemail || '').toString().toLowerCase().includes(searchTerm.toLowerCase());

//     let f = users.filter(q);

//     if (filters.role) f = f.filter(u => (u.user_role || '').toString() === filters.role);
//     if (filters.emp_id) f = f.filter(u => String(u.emp_id) === String(filters.emp_id));

//     setFilteredUsers(f);
//     setPage(0);
//   }, [users, searchTerm, filters]);

//   const showSnackbar = (message, severity = 'success') => {
//     setSnackbar({ open: true, message, severity });
//   };

//   const handleCloseSnackbar = () => setSnackbar(prev => ({ ...prev, open: false }));

//   // Fetch users (includes emp_name, emp_cemail via JOIN in backend)
//   const fetchUsers = async () => {
//     try {
//       setLoading(true);
//       const instance = axiosAuth();
//       const res = await instance.get('/users');
//       setUsers(Array.isArray(res.data) ? res.data : []);
//     } catch (err) {
//       console.error('fetchUsers err', err);
//       setError(err?.response?.data?.error || 'Failed to fetch users');
//       setUsers([]);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Fetch employees for Autocomplete / filters
//   const fetchEmployees = async () => {
//     try {
//       const instance = axiosAuth();
//       const res = await instance.get('/employees');
//       const raw = Array.isArray(res.data) ? res.data : [];
//       const normalized = raw.map(e => ({
//         employee_id: e.employee_id ?? e.emp_id ?? e.id,
//         emp_name: e.emp_name ?? e.name ?? `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim(),
//         emp_cemail: e.emp_cemail ?? e.email ?? e.emp_pemail ?? '',
//         ...e
//       }));
//       setEmployees(normalized);
//     } catch (err) {
//       console.error('fetchEmployees err', err);
//       setEmployees([]);
//     }
//   };

//   const handleTogglePassword = () => setShowPassword(p => !p);
//   const handleToggleConfirmPassword = () => setShowConfirmPassword(p => !p);

//   const resetForm = () => {
//     setFormData({ user_name: '', emp_id: '', user_role: 'Employee', password: '' });
//     setConfirmPassword('');
//     setEditingUser(null);
//     setError('');
//   };

//   const handleCloseDialog = () => {
//     resetForm();
//     setOpenDialog(false);
//   };

//   // Create or update user
//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');

//     // Password confirm validation
//     if (!editingUser) {
//       if (!formData.password) {
//         setError('Password is required for new users.');
//         return;
//       }
//       if (formData.password !== confirmPassword) {
//         setError('Passwords do not match.');
//         return;
//       }
//     } else {
//       if (formData.password && formData.password !== confirmPassword) {
//         setError('Passwords do not match.');
//         return;
//       }
//     }

//     // Prevent duplicate user_name on create (optional)
//     if (!editingUser) {
//       const exists = users.some(u => u.user_name === formData.user_name);
//       if (exists) {
//         setError('User already exists. Cannot create.');
//         return;
//       }
//     }

//     try {
//       setLoading(true);
//       const instance = axiosAuth();
//       const payload = {
//         user_name: formData.user_name,
//         emp_id: formData.emp_id,
//         user_role: formData.user_role
//       };
//       if (formData.password) payload.password = formData.password;

//       if (editingUser) {
//         await instance.put(`/users/${editingUser.user_id}`, payload);
//         showSnackbar('User updated', 'success');
//       } else {
//         await instance.post('/users', payload);
//         showSnackbar('User created', 'success');
//       }

//       resetForm();
//       setOpenDialog(false);
//       await fetchUsers();
//     } catch (err) {
//       console.error('save user err', err);
//       setError(err?.response?.data?.error || 'Failed to save user');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Delete user - FIXED VERSION
// const handleDeleteUser = async () => {
  

  

//   try { 
//    const token = getAuthToken();
//       if (!token) {
//         alert('Not authenticated. Please login again.');
//         return;
//       }

//       const user = getCurrentUser();
//       if (user && user.role && user.role.toLowerCase() !== 'admin') {
//         alert('You do not have permission to delete employees.');
//         return;
//       } 
//     const res = await instance.delete(`/users/${targetUserId}`, {
//       data: {
//         actorRole: currentUser?.role ?? currentUser?.user_role ?? '',  
//         actorId: actorId
//       }
//     });

//     // success handling
//     if (res?.status === 200 || res?.data?.success) {
//       setUsers(prev => prev.filter(u => String(u.user_id ?? u.id) !== String(targetUserId)));
//       showSnackbar('User deleted', 'success');

//       if (isSelf) { 
//         sessionStorage.removeItem('token');
//         sessionStorage.removeItem('user');
//         localStorage.removeItem('token');
//         localStorage.removeItem('user');
//         window.location.href = '/login';      
//       }
//       return res.data;
//     }

//     showSnackbar(res?.data?.message || 'Delete returned unexpected response', 'error');
//   } catch (err) {
//     console.error('delete user err', err);

//     const status = err?.response?.status;
//     const serverMsg = err?.response?.data?.error ?? err?.response?.data?.message;

//     if (status === 401 || status === 403) {
//       showSnackbar(serverMsg || 'Unauthorized — please login again', 'error');
//       // optional: force logout when 401
//       // sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
//       return;
//     }

//     // show specific server message when available
//     showSnackbar(serverMsg || err.message || 'Delete failed', 'error');

//     // refresh list to reflect actual server state
//     await fetchUsers();
//   } finally {
//     setDeletingId(null);
//   }
// };


//   const handleEdit = (u) => {
//     setEditingUser(u);
//     setFormData({
//       user_name: u.user_name || '',
//       emp_id: u.emp_id || '',
//       user_role: u.user_role || 'Employee',
//       password: ''
//     });
//     setConfirmPassword('');
//     setOpenDialog(true);
//   };

//   const handleView = (u) => {
//     setViewUser(u);
//     setOpenViewDialog(true);
//   };

//   const handleExportCSV = () => {
//     const csv = [
//       ['Name','Employee','Role','Email','Last Login','Created'],
//       ...filteredUsers.map(u => [
//         u.user_name || '',
//         u.emp_name || '',
//         u.user_role || '',
//         u.emp_cemail || '',
//         u.last_login ? new Date(u.last_login).toLocaleString() : '',
//         u.cdt ? new Date(u.cdt).toLocaleDateString() : ''
//       ])
//     ].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');

//     const blob = new Blob([csv], { type: 'text/csv' });
//     const a = document.createElement('a');
//     a.href = URL.createObjectURL(blob);
//     a.download = 'users.csv';
//     a.click();
//     URL.revokeObjectURL(a.href);
//   };

//   // permission check: prefer user_role from context, fallback to "user"
//   const currentUser = getCurrentUser();
//   const currentRole = currentUser?.user_role ?? currentUser?.role ?? (user?.user_role ?? user?.role);

//   if ((currentRole || '').toString().toLowerCase() !== 'admin') {
//     return (
//       <Box p={2}>
//         <Alert severity="warning">No permission - Admin access required</Alert>
//       </Box>
//     );
//   }

//   return (
//     <Box>
//       <Card sx={{ mb: 2 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 placeholder="Search..."
//                 value={searchTerm}
//                 onChange={e => setSearchTerm(e.target.value)}
//                 InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
//                 sx={{ maxWidth: 220 }}
//               />
//             </Grid>
//             <Grid item xs>
//               <Box display="flex" justifyContent="flex-end" gap={1}>
//                 <Button
//                   startIcon={<FilterList fontSize="small" />}
//                   variant="outlined"
//                   size="small"
//                   onClick={() => setShowFilters(s => !s)}
//                 >
//                   FILTERS
//                   {(filters.role || filters.emp_id) && (
//                     <>
//                       {filters.role && <Chip label={filters.role} size="small" sx={{ ml: 1 }} />}
//                       {filters.emp_id && <Chip label={(() => {
//                         const emp = employees.find(e => String(e.employee_id) === String(filters.emp_id));
//                         return emp ? emp.emp_name : filters.emp_id;
//                       })()} size="small" sx={{ ml: 1 }} />}
//                     </>
//                   )}
//                 </Button>

//                 <Button startIcon={<Clear fontSize="small" />} variant="outlined" size="small" onClick={() => {
//                   setSearchTerm('');
//                   setFilters({ role: '', emp_id: '' });
//                 }}>
//                   CLEAR
//                 </Button>
//                 <Button startIcon={<FileDownload fontSize="small" />} variant="outlined" size="small" onClick={handleExportCSV}>
//                   EXPORT CSV
//                 </Button>
//                 <Button startIcon={<Add fontSize="small" />} variant="contained" size="small" onClick={() => { resetForm(); setOpenDialog(true); }}>
//                   ADD USER
//                 </Button>
//               </Box>
//             </Grid>
//           </Grid>

//           {/* Inline filter area */}
//           <Collapse in={showFilters}>
//             <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
//               <Grid container spacing={2} alignItems="center">
//                 <Grid item xs={12} md={4}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel id="filter-role-label">Role</InputLabel>
//                     <Select
//                       labelId="filter-role-label"
//                       value={filters.role}
//                       label="Role"
//                       onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
//                     >
//                       <MenuItem value="">All Roles</MenuItem>
//                       <MenuItem value="Admin">Admin</MenuItem>
//                       <MenuItem value="Principal">Principal</MenuItem>
//                       <MenuItem value="Employee">Employee</MenuItem>
//                     </Select>
//                   </FormControl>
//                 </Grid>

//                 <Grid item xs={12} md={4}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel id="filter-emp-label">Employee</InputLabel>
//                     <Select
//                       labelId="filter-emp-label"
//                       value={filters.emp_id}
//                       label="Employee"
//                       onChange={e => setFilters(f => ({ ...f, emp_id: e.target.value }))}
//                       renderValue={val => {
//                         if (!val) return 'All Employees';
//                         const emp = employees.find(e => String(e.employee_id) === String(val));
//                         return emp ? emp.emp_name : val;
//                       }}
//                     >
//                       <MenuItem value="">All Employees</MenuItem>
//                       {employees.map(emp => (
//                         <MenuItem key={emp.employee_id} value={emp.employee_id}>
//                           {emp.emp_name} {emp.emp_cemail ? ` — ${emp.emp_cemail}` : ''}
//                         </MenuItem>
//                       ))}
//                     </Select>
//                   </FormControl>
//                 </Grid>
//               </Grid>
//             </Card>
//           </Collapse>
//         </CardContent>
//       </Card>

//       <TableContainer component={Paper}>
//         <Table>
//           <TableHead>
//             <TableRow>
//               <TableCell>User</TableCell>
//               <TableCell>Role</TableCell>
//               <TableCell>Email</TableCell>
//               <TableCell>Last Login</TableCell>
//               <TableCell>Actions</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {loading ? (
//               <TableRow>
//                 <TableCell colSpan={5} align="center"><CircularProgress size={24} /></TableCell>
//               </TableRow>
//             ) : filteredUsers.length === 0 ? (
//               <TableRow>
//                 <TableCell colSpan={5} align="center">No users found</TableCell>
//               </TableRow>
//             ) : (
//               filteredUsers
//                 .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                 .map(u => (
//                   <TableRow key={u.user_id ?? u.id} hover>
//                     <TableCell>
//                       <Box display="flex" alignItems="center" gap={1}>
//                         <Avatar sx={{ width: 32, height: 32 }}>
//                           {((u.user_name || u.emp_name || '') + '').charAt(0).toUpperCase() || 'U'}
//                         </Avatar>
//                         <Box>
//                           <Typography variant="body2">{u.user_name || '–'}</Typography>
//                           <Typography variant="caption" color="text.secondary">
//                             {u.emp_name || ''}
//                           </Typography>
//                         </Box>
//                       </Box>
//                     </TableCell>
//                     <TableCell>
//                       <Chip
//                         label={u.user_role}
//                         color={
//                           u.user_role === 'Admin'
//                             ? 'error'
//                             : u.user_role === 'Principal'
//                               ? 'warning'
//                               : 'primary'
//                         }
//                         size="small"
//                         icon={<SupervisorAccount />}
//                       />
//                     </TableCell>
//                     <TableCell>{u.emp_cemail || ''}</TableCell>
//                     <TableCell>
//                       {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
//                     </TableCell>
//                     <TableCell>
//                       <IconButton size="small" onClick={() => handleView(u)}>
//                         <Visibility />
//                       </IconButton>
//                       <IconButton size="small" onClick={() => handleEdit(u)}>
//                         <Edit />
//                       </IconButton>
//                       {role.toLowerCase() === "admin" && (
//                         <IconButton 
//                           size="small" 
//                           onClick={() => handleDeleteUser(u)} 
//                           disabled={deletingId === (u.user_id ?? u.id)}
//                         >
//                           {deletingId === (u.user_id ?? u.id) ? (
//                             <CircularProgress size={16} />
//                           ) : (
//                             <Delete fontSize="small" />
//                           )}
//                         </IconButton>
//                       )}
//                     </TableCell>
//                   </TableRow>
//                 ))
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>

//       <TablePagination
//         component="div"
//         count={filteredUsers.length}
//         page={page}
//         onPageChange={(e, newPage) => setPage(newPage)}
//         rowsPerPage={rowsPerPage}
//         onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
//       />

//       {/* View Dialog */}
//       <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} fullWidth maxWidth="sm">
//         <DialogTitle>
//           User Details
//           <IconButton onClick={() => setOpenViewDialog(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
//             <Close />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent dividers>
//           {viewUser && (
//             <Grid container spacing={2}>
//               <Grid item xs={12}><Typography><strong>Name:</strong> {viewUser.user_name}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Employee:</strong> {viewUser.emp_name || '–'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Role:</strong> {viewUser.user_role}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Email:</strong> {viewUser.emp_cemail || '–'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Last Login:</strong> {viewUser.last_login ? new Date(viewUser.last_login).toLocaleString() : 'Never'}</Typography></Grid>
//             </Grid>
//           )}
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
//         </DialogActions>
//       </Dialog>

//       {/* Add/Edit Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} fullWidth maxWidth="sm">
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
//           <DialogContent dividers>
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
//             <Grid container spacing={2}>
//               <Grid item xs={12}>
//                 <Autocomplete
//                   options={employees}
//                   getOptionLabel={opt => `${opt.emp_name || ''} (${opt.emp_cemail || ''})`}
//                   value={employees.find(emp => String(emp.employee_id) === String(formData.emp_id)) || null}
//                   onChange={(e, val) => {
//                     if (val) {
//                       setFormData({ ...formData, emp_id: val.employee_id, user_name: val.emp_name });
//                     } else {
//                       setFormData({ ...formData, emp_id: '', user_name: '' });
//                     }
//                   }}
//                   renderInput={params => <TextField {...params} label="Search Employee" required />}
//                 />
//               </Grid>

//               <Grid item xs={12}>
//                 <FormControl fullWidth>
//                   <InputLabel id="Role-label" sx={{ background: '#fff', px: 0.5 }}>Role</InputLabel>
//                   <Select
//                     labelId="Role-label"
//                     label="Role"
//                     value={formData.user_role}
//                     onChange={e => setFormData({ ...formData, user_role: e.target.value })}
//                     required
//                   >
//                     <MenuItem value="Admin">Admin</MenuItem>
//                     <MenuItem value="Principal">Principal</MenuItem>
//                     <MenuItem value="Employee">Employee</MenuItem>
//                   </Select>
//                 </FormControl>
//               </Grid>

//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   type={showPassword ? 'text' : 'password'}
//                   label={editingUser ? 'New Password (leave blank)' : 'Password'}
//                   value={formData.password}
//                   onChange={e => setFormData({ ...formData, password: e.target.value })}
//                   required={!editingUser}
//                   helperText={editingUser ? 'Leave blank to keep current' : ''}
//                   InputProps={{
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton onClick={handleTogglePassword} edge="end">
//                           {showPassword ? <VisibilityOff /> : <Visibility />}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   }}
//                 />
//               </Grid>

//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   type={showConfirmPassword ? 'text' : 'password'}
//                   label="Confirm Password"
//                   value={confirmPassword}
//                   onChange={e => setConfirmPassword(e.target.value)}
//                   required={!editingUser}
//                   error={confirmPassword !== '' && confirmPassword !== formData.password}
//                   helperText={confirmPassword !== '' && confirmPassword !== formData.password ? 'Passwords do not match' : ''}
//                   InputProps={{
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton onClick={handleToggleConfirmPassword} edge="end">
//                           {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   }}
//                 />
//               </Grid>
//             </Grid>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={handleCloseDialog}>Cancel</Button>
//             <Button type="submit" variant="contained" disabled={loading}>
//               {loading ? 'Saving...' : (editingUser ? 'Update' : 'Create')}
//             </Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
//         <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled">
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };

// export default Users;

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
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   IconButton,
//   InputAdornment,
//   Avatar,
//   Autocomplete,
//   Paper,
//   Snackbar,
//   CircularProgress,
//   Collapse
// } from '@mui/material';
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   VisibilityOff,
//   Edit,
//   Delete,
//   SupervisorAccount,
//   Close
// } from '@mui/icons-material';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

// const Users = () => {
//   const { user } = useAuth();

//   const [users, setUsers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [filteredUsers, setFilteredUsers] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);

//   // Filter inline state
//   const [showFilters, setShowFilters] = useState(false);
//   const [filters, setFilters] = useState({ role: '', emp_id: '' });

//   const [openDialog, setOpenDialog] = useState(false);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [viewUser, setViewUser] = useState(null);
//   const [editingUser, setEditingUser] = useState(null);

//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);

//   const [loading, setLoading] = useState(false);
//   const [deletingId, setDeletingId] = useState(null);
//   const [error, setError] = useState('');
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

//   const [formData, setFormData] = useState({
//     user_name: '',
//     emp_id: '',
//     user_role: 'Employee',
//     password: ''
//   });
//   const [confirmPassword, setConfirmPassword] = useState('');

//   useEffect(() => {
//     fetchUsers();
//     fetchEmployees();
//   }, []);

//   useEffect(() => {
//     // Filtering + searching
//     const q = (u) =>
//       (u.user_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.user_role || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_cemail || '').toString().toLowerCase().includes(searchTerm.toLowerCase());

//     let filtered = users.filter(q);

//     if (filters.role) filtered = filtered.filter(u => u.user_role === filters.role);
//     if (filters.emp_id) filtered = filtered.filter(u => String(u.emp_id) === String(filters.emp_id));

//     setFilteredUsers(filtered);
//   }, [users, searchTerm, filters]);

//   const showSnackbar = (message, severity = 'success') => {
//     setSnackbar({ open: true, message, severity });
//   };

//   const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

//   const fetchUsers = async () => {
//     try {
//       setLoading(true);
//       const res = await axios.get(`${API_BASE}/users`);
//       setUsers(res.data || []);
//     } catch (err) {
//       console.error('fetchUsers err', err);
//       setError('Failed to fetch users');
//       setUsers([]);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchEmployees = async () => {
//     try {
//       const res = await axios.get(`${API_BASE}/employees`);
//       const raw = res.data || [];
//       // normalize employees so we consistently use employee_id / emp_name / emp_cemail
//       const normalized = raw.map(e => ({
//         employee_id: e.employee_id ?? e.emp_id ?? e.id,
//         emp_name: e.emp_name ?? e.name ?? `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim(),
//         emp_cemail: e.emp_cemail ?? e.email ?? e.emp_pemail ?? '',
//         ...e
//       }));
//       setEmployees(normalized);
//     } catch (err) {
//       console.error('fetchEmployees err', err);
//       setEmployees([]);
//     }
//   };

//   const handleTogglePassword = () => setShowPassword(prev => !prev);
//   const handleToggleConfirmPassword = () => setShowConfirmPassword(prev => !prev);

//   const resetForm = () => {
//     setFormData({ user_name: '', emp_id: '', user_role: 'Employee', password: '' });
//     setConfirmPassword('');
//     setEditingUser(null);
//     setError('');
//   };

//   const handleCloseDialog = () => {
//     resetForm();
//     setOpenDialog(false);
//   };

//   // Create or update user
//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');

//     // Password confirm validation
//     if (!editingUser) {
//       if (!formData.password) {
//         setError('Password is required for new users.');
//         return;
//       }
//       if (formData.password !== confirmPassword) {
//         setError('Passwords do not match.');
//         return;
//       }
//     } else {
//       if (formData.password && formData.password !== confirmPassword) {
//         setError('Passwords do not match.');
//         return;
//       }
//     }

//     // Prevent duplicate user_name on create
//     if (!editingUser) {
//       const exists = users.some(u => u.user_name === formData.user_name);
//       if (exists) {
//         setError('User already exists. Cannot create.');
//         return;
//       }
//     }

//     try {
//       setLoading(true);
//       const payload = {
//         user_name: formData.user_name,
//         emp_id: formData.emp_id,
//         user_role: formData.user_role
//       };
//       if (formData.password) payload.password = formData.password;

//       const token = localStorage.getItem('token');

//       if (editingUser) {
//         await axios.put(`${API_BASE}/users/${editingUser.user_id}`, payload, {
//           headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
//         });
//         showSnackbar('User updated', 'success');
//       } else {
//         await axios.post(`${API_BASE}/users`, payload, {
//           headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
//         });
//         showSnackbar('User created', 'success');
//       }

//       resetForm();
//       setOpenDialog(false);
//       await fetchUsers();
//     } catch (err) {
//       console.error('save user err', err);
//       setError(err?.response?.data?.error || 'Failed to save user');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // delete user
//   // const handleDeleteUser = async (target) => {
//   //   const targetUserId = target && typeof target === 'object' ? target.user_id : target;

//   //   if (!targetUserId) {
//   //     showSnackbar('Invalid user selected', 'error');
//   //     return;
//   //   }

//   //   if (String(targetUserId) === String(user?.user_id)) {
//   //     if (!window.confirm('You are deleting your own account. Are you sure?')) return;
//   //   } else {
//   //     if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone?')) return;
//   //   }

//   //   setDeletingId(targetUserId);

//   //   try {
//   //     const token = localStorage.getItem('token');
//   //     if (!token) {
//   //       showSnackbar('Missing auth token — please login again', 'error');
//   //       setDeletingId(null);
//   //       return;
//   //     }

//   //     const res = await axios.delete(`${API_BASE}/users/${targetUserId}`, {
//   //       headers: {
//   //         'Content-Type': 'application/json',
//   //         Authorization: `Bearer ${token}`
//   //       }
//   //     });

//   //     setUsers(prev => prev.filter(u => String(u.user_id) !== String(targetUserId)));
//   //     showSnackbar('User deleted', 'success');

//   //     return res.data;
//   //   } catch (err) {
//   //     console.error('delete user err', err);
//   //     const status = err?.response?.status;
//   //     if (status === 401 || status === 403) {
//   //       const msg = err?.response?.data?.error || 'Unauthorized — please login again';
//   //       showSnackbar(msg, 'error');
//   //       setDeletingId(null);
//   //       return;
//   //     }
//   //     const message = err?.response?.data?.error || err.message || 'Delete failed';
//   //     showSnackbar(message, 'error');
//   //     await fetchUsers();
//   //   } finally {
//   //     setDeletingId(null);
//   //   }
//   // }; 
// // improved delete with role checks + better UX
// // small auth helpers (if not already present)
// const getAuthToken = () => sessionStorage.getItem('token') || localStorage.getItem('token') || null;
// const getCurrentUser = () => {
//   try {
//     const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
//     return raw ? JSON.parse(raw) : null;
//   } catch { return null; }
// };

// const handleDeleteUser = async (target) => {
//   const isObj = target && typeof target === 'object';
//   const targetUserId = isObj ? (target.user_id ?? target.id ?? target.userId) : target;
//   const targetName = isObj ? (target.name ?? target.user_name ?? target.email ?? '') : '';
//   const targetRole = isObj ? (target.role ?? target.user_role ?? 'N/A') : 'N/A';

//   if (!targetUserId) {
//     showSnackbar('Invalid user selected', 'error');
//     return;
//   }

//   const currentUser = getCurrentUser();
//   const token = getAuthToken();
//   if (!token) { showSnackbar('Not authenticated — please login again', 'error'); return; }

//   const currentRole = (currentUser?.role ?? currentUser?.user_role ?? '').toString();
//   const currentId = String(currentUser?.user_id ?? currentUser?.id ?? '');
//   const isSelf = currentId === String(targetUserId);

//   if (!isSelf && currentRole.toLowerCase() !== 'admin') {
//     showSnackbar('You are not allowed to delete users', 'error');
//     return;
//   }

//   const confirmMsg = isSelf
//     ? 'You are deleting your own account. Are you sure?'
//     : `Delete user "${targetName || targetUserId}" (role: ${targetRole})? This cannot be undone.`;

//   if (!window.confirm(confirmMsg)) return;

//   setDeletingId(targetUserId);
//   try {
//     const res = await axios.delete(`${API_BASE}/users/${targetUserId}`, {
//       headers: {
//         'Content-Type': 'application/json',
//         Authorization: `Bearer ${token}`, 
//       }
//     });

//     if (res?.status === 200 || res?.data?.success) {
//       setUsers(prev => prev.filter(u => String(u.user_id ?? u.id) !== String(targetUserId)));
//       showSnackbar('User deleted', 'success');

//       if (isSelf) {
//         sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
//         localStorage.removeItem('token'); localStorage.removeItem('user');
//         window.location.href = '/login';
//       }
//       return res.data;
//     }

//     showSnackbar(res?.data?.message || 'Delete returned unexpected response', 'error');
//   } catch (err) {
//     console.error('delete user err', err);
//     const status = err?.response?.status;
//     if (status === 401 || status === 403) {
//       showSnackbar(err?.response?.data?.error || 'Unauthorized — please login again', 'error');
//       return;
//     }
//     showSnackbar(err?.response?.data?.error || err.message || 'Delete failed', 'error');
//     await fetchUsers();
//   } finally {
//     setDeletingId(null);
//   }
// };



//   const handleEdit = (u) => {
//     setEditingUser(u);
//     setFormData({
//       user_name: u.user_name || '',
//       emp_id: u.emp_id || '',
//       user_role: u.user_role || 'Employee',
//       password: ''
//     });
//     setConfirmPassword('');
//     setOpenDialog(true);
//   };

//   const handleView = (u) => {
//     setViewUser(u);
//     setOpenViewDialog(true);
//   };

//   const handleExportCSV = () => {
//     const csv = [
//       ['Name','Employee','Role','Email','Last Login','Created'],
//       ...filteredUsers.map(u => [
//         u.user_name || '',
//         u.emp_name || '',
//         u.user_role || '',
//         u.emp_cemail || '',
//         u.last_login ? new Date(u.last_login).toLocaleString() : '',
//         u.cdt ? new Date(u.cdt).toLocaleDateString() : ''
//       ])
//     ].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');

//     const blob = new Blob([csv], { type: 'text/csv' });
//     const a = document.createElement('a');
//     a.href = URL.createObjectURL(blob);
//     a.download = 'users.csv';
//     a.click();
//     URL.revokeObjectURL(a.href);
//   };

//   if (user?.role !== 'Admin') {
//     return (
//       <Box p={2}>
//         <Alert severity="warning">No permission</Alert>
//       </Box>
//     );
//   }

//   return (
//     <Box>
//       <Card sx={{ mb: 2 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 placeholder="Search..."
//                 value={searchTerm}
//                 onChange={e => setSearchTerm(e.target.value)}
//                 InputProps={{ startAdornment: <Search fontSize="small" /> }}
//                 sx={{ maxWidth: 220 }}
//               />
//             </Grid>
//             <Grid item xs>
//               <Box display="flex" justifyContent="flex-end" gap={1}>
//                 <Button
//                   startIcon={<FilterList fontSize="small" />}
//                   variant="outlined"
//                   size="small"
//                   onClick={() => setShowFilters(s => !s)}
//                 >
//                   FILTERS
//                   {(filters.role || filters.emp_id) && (
//                     <>
//                       {filters.role && <Chip label={filters.role} size="small" sx={{ ml: 1 }} />}
//                       {filters.emp_id && <Chip label={(() => {
//                         const emp = employees.find(e => String(e.employee_id) === String(filters.emp_id));
//                         return emp ? emp.emp_name : filters.emp_id;
//                       })()} size="small" sx={{ ml: 1 }} />}
//                     </>
//                   )}
//                 </Button>

//                 <Button startIcon={<Clear fontSize="small" />} variant="outlined" size="small" onClick={() => {
//   setSearchTerm('');
//   setFilters({ role: '', emp_id: '' });
// }}
// >
//                   CLEAR
//                 </Button>
//                 <Button startIcon={<FileDownload fontSize="small" />} variant="outlined" size="small" onClick={handleExportCSV}>
//                   EXPORT CSV
//                 </Button>
//                 <Button startIcon={<Add fontSize="small" />} variant="contained" size="small" onClick={() => { resetForm(); setOpenDialog(true); }}>
//                   ADD USER
//                 </Button>
//               </Box>
//             </Grid>
//           </Grid>

//           {/* Inline filter area */}
//           <Collapse in={showFilters}>
//             <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
//               <Grid container spacing={2} alignItems="center">
//                 <Grid item xs={12} md={4}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel id="filter-role-label">Role</InputLabel>
//                     <Select
//                       labelId="filter-role-label"
//                       value={filters.role}
//                       label="Role"
//                       onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
//                     >
//                       <MenuItem value="">All Roles</MenuItem>
//                       <MenuItem value="Admin">Admin</MenuItem>
//                       <MenuItem value="Principal">Principal</MenuItem>
//                       <MenuItem value="Employee">Employee</MenuItem>
//                     </Select>
//                   </FormControl>
//                 </Grid>

//                 <Grid item xs={12} md={4}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel id="filter-emp-label">Employee</InputLabel>
//                     <Select
//                       labelId="filter-emp-label"
//                       value={filters.emp_id}
//                       label="Employee"
//                       onChange={e => setFilters(f => ({ ...f, emp_id: e.target.value }))}
//                       renderValue={val => {
//                         if (!val) return 'All Employees';
//                         const emp = employees.find(e => String(e.employee_id) === String(val));
//                         return emp ? emp.emp_name : val;
//                       }}
//                     >
//                       <MenuItem value="">All Employees</MenuItem>
//                       {employees.map(emp => (
//                         <MenuItem key={emp.employee_id} value={emp.employee_id}>
//                           {emp.emp_name} {emp.emp_cemail ? ` — ${emp.emp_cemail}` : ''}
//                         </MenuItem>
//                       ))}
//                     </Select>
//                   </FormControl>
//                 </Grid> 
//               </Grid>
//             </Card>
//           </Collapse>
//         </CardContent>
//       </Card>
 
//       <TableContainer component={Paper}>
//   <Table>
//     <TableHead>
//       <TableRow>
//         <TableCell>User</TableCell>
//         <TableCell>Role</TableCell>
//         <TableCell>Email</TableCell>
//         <TableCell>Last Login</TableCell>
//         <TableCell>Actions</TableCell>
//       </TableRow>
//     </TableHead>
//     <TableBody>
//       {filteredUsers
//         .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//         .map(u => (
//           <TableRow key={u.user_id} hover>
//             <TableCell>
//               <Box display="flex" alignItems="center" gap={1}>
//                 <Avatar sx={{ width: 32, height: 32 }}>
//                   {(u.user_name || '').charAt(0)}
//                 </Avatar>
//                 <Box>
//                   <Typography variant="body2">{u.user_name || '–'}</Typography>
//                   <Typography variant="caption" color="text.secondary">
//                     {u.emp_name || ''}
//                   </Typography>
//                 </Box>
//               </Box>
//             </TableCell>
//             <TableCell>
//               <Chip
//                 label={u.user_role}
//                 color={
//                   u.user_role === 'Admin'
//                     ? 'error'
//                     : u.user_role === 'Principal'
//                     ? 'warning'
//                     : 'primary'
//                 }
//                 size="small"
//                 icon={<SupervisorAccount />}
//               />
//             </TableCell>
//             <TableCell>{u.emp_cemail || ''}</TableCell>
//             <TableCell>
//               {u.last_login
//                 ? new Date(u.last_login).toLocaleString()
//                 : 'Never'}
//             </TableCell>
//             <TableCell>
//               <IconButton size="small" onClick={() => handleView(u)}>
//                 <Visibility />
//               </IconButton>
//               <IconButton size="small" onClick={() => handleEdit(u)}>
//                 <Edit />
//               </IconButton>
//               <IconButton size="small" onClick={() => handleDeleteUser(u)}>
//                 <Delete />
//               </IconButton>
//             </TableCell>
//           </TableRow>
//         ))}
//     </TableBody>
//   </Table>
// </TableContainer>


//       <TablePagination
//         component="div"
//         count={filteredUsers.length}
//         page={page}
//         onPageChange={(e, newPage) => setPage(newPage)}
//         rowsPerPage={rowsPerPage}
//         onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
//       />

//       {/* View Dialog */}
//       <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} fullWidth maxWidth="sm">
//         <DialogTitle>
//           User Details
//           <IconButton onClick={() => setOpenViewDialog(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
//             <Close />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent dividers>
//           {viewUser && (
//             <Grid container spacing={2}>
//               <Grid item xs={12}><Typography><strong>Name:</strong> {viewUser.user_name}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Employee:</strong> {viewUser.emp_name || '–'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Role:</strong> {viewUser.user_role}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Email:</strong> {viewUser.emp_cemail || '–'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Last Login:</strong> {viewUser.last_login ? new Date(viewUser.last_login).toLocaleString() : 'Never'}</Typography></Grid>
//             </Grid>
//           )}
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
//         </DialogActions>
//       </Dialog>

//       {/* Add/Edit Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} fullWidth maxWidth="sm">
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
//           <DialogContent dividers>
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
//             <Grid container spacing={2}>
//               <Grid item xs={12}>
//                 <Autocomplete
//                   options={employees}
//                   getOptionLabel={opt => `${opt.emp_name || ''} (${opt.emp_cemail || opt.emp_pemail || ''})`}
//                   value={employees.find(emp => String(emp.employee_id) === String(formData.emp_id)) || null}
//                   onChange={(e, val) => {
//                     if (val) {
//                       setFormData({ ...formData, emp_id: val.employee_id, user_name: val.emp_name });
//                     } else {
//                       setFormData({ ...formData, emp_id: '', user_name: '' });
//                     }
//                   }}
//                   renderInput={params => <TextField {...params} label="Search Employee" required />}
//                 />
//               </Grid>

//               <Grid item xs={12}>
//                 <FormControl fullWidth>
//                   <InputLabel id="Role-label" sx={{ background: '#fff', px: 0.5 }}>Role</InputLabel>
//                   <Select
//                     labelId="Role-label"
//                     label="Role"
//                     value={formData.user_role}
//                     onChange={e => setFormData({ ...formData, user_role: e.target.value })}
//                     required
//                   >
//                     <MenuItem value="Admin">Admin</MenuItem>
//                     <MenuItem value="Principal">Principal</MenuItem>
//                     <MenuItem value="Employee">Employee</MenuItem>
//                   </Select>
//                 </FormControl>
//               </Grid>

//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   type={showPassword ? 'text' : 'password'}
//                   label={editingUser ? 'New Password (leave blank)' : 'Password'}
//                   value={formData.password}
//                   onChange={e => setFormData({ ...formData, password: e.target.value })}
//                   required={!editingUser}
//                   helperText={editingUser ? 'Leave blank to keep current' : ''}
//                   InputProps={{
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton onClick={handleTogglePassword} edge="end">
//                           {showPassword ? <VisibilityOff /> : <Visibility />}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   }}
//                 />
//               </Grid>

//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   type={showConfirmPassword ? 'text' : 'password'}
//                   label="Confirm Password"
//                   value={confirmPassword}
//                   onChange={e => setConfirmPassword(e.target.value)}
//                   required={!editingUser}
//                   error={confirmPassword !== '' && confirmPassword !== formData.password}
//                   helperText={confirmPassword !== '' && confirmPassword !== formData.password ? 'Passwords do not match' : ''}
//                   InputProps={{
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton onClick={handleToggleConfirmPassword} edge="end">
//                           {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   }}
//                 />
//               </Grid>
//             </Grid>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={handleCloseDialog}>Cancel</Button>
//             <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : (editingUser ? 'Update' : 'Create')}</Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
//         <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled">
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };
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
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  IconButton,
  InputAdornment,
  Avatar,
  Autocomplete,
  Paper,
  Snackbar,
  CircularProgress,
  Collapse
} from '@mui/material';
import {
  Add,
  Search,
  FilterList,
  Clear,
  FileDownload,
  Visibility,
  VisibilityOff,
  Edit, Delete,
  SupervisorAccount,
  Close
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

const Users = () => {
  const { user } = useAuth();

  const getAuthToken = () =>
    sessionStorage.getItem('token') || localStorage.getItem('token') || null;

  const getCurrentUser = () => {
    try {
      const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn('Could not parse stored user', err);
      return null;
    }
  };

  const axiosAuth = () => {
    const token = getAuthToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return axios.create({ baseURL: API_BASE, headers });
  };

  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ role: '', emp_id: '' });

  const [openDialog, setOpenDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [viewUser, setViewUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const [formData, setFormData] = useState({
    user_name: '',
    emp_id: '',
    user_role: 'Employee',
    password: ''
  });
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const q = (u) =>
      (u.user_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.emp_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.user_role || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.emp_cemail || '').toString().toLowerCase().includes(searchTerm.toLowerCase());

    let f = users.filter(q);

    if (filters.role) f = f.filter(u => (u.user_role || '').toString() === filters.role);
    if (filters.emp_id) f = f.filter(u => String(u.emp_id) === String(filters.emp_id));

    setFilteredUsers(f);
    setPage(0);
  }, [users, searchTerm, filters]);

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };
  const handleCloseSnackbar = () => setSnackbar(prev => ({ ...prev, open: false }));

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const instance = axiosAuth();
      const res = await instance.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('fetchUsers err', err);
      setError(err?.response?.data?.error || 'Failed to fetch users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const instance = axiosAuth();
      const res = await instance.get('/employees');
      const raw = Array.isArray(res.data) ? res.data : [];
      const normalized = raw.map(e => ({
        employee_id: e.employee_id ?? e.emp_id ?? e.id,
        emp_name: e.emp_name ?? e.name ?? `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim(),
        emp_cemail: e.emp_cemail ?? e.email ?? e.emp_pemail ?? '',
        ...e
      }));
      setEmployees(normalized);
    } catch (err) {
      console.error('fetchEmployees err', err);
      setEmployees([]);
    }
  };

  const handleTogglePassword = () => setShowPassword(p => !p);
  const handleToggleConfirmPassword = () => setShowConfirmPassword(p => !p);

  const resetForm = () => {
    setFormData({ user_name: '', emp_id: '', user_role: 'Employee', password: '' });
    setConfirmPassword('');
    setEditingUser(null);
    setError('');
  };

  const handleCloseDialog = () => {
    resetForm();
    setOpenDialog(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!editingUser) {
      if (!formData.password) {
        setError('Password is required for new users.');
        return;
      }
      if (formData.password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else {
      if (formData.password && formData.password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    if (!editingUser) {
      const exists = users.some(u => u.user_name === formData.user_name);
      if (exists) {
        setError('User already exists. Cannot create.');
        return;
      }
    }

    try {
      setLoading(true);
      const instance = axiosAuth();
      const payload = {
        user_name: formData.user_name,
        emp_id: formData.emp_id,
        user_role: formData.user_role
      };
      if (formData.password) payload.password = formData.password;

      if (editingUser) {
        await instance.put(`/users/${editingUser.user_id}`, payload);
        showSnackbar('User updated', 'success');
      } else {
        await instance.post('/users', payload);
        showSnackbar('User created', 'success');
      }

      resetForm();
      setOpenDialog(false);
      await fetchUsers();
    } catch (err) {
      console.error('save user err', err);
      setError(err?.response?.data?.error || 'Failed to save user');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (target) => {
    const isObj = target && typeof target === 'object';
    const targetUserId = isObj ? (target.user_id ?? target.id ?? target.userId) : target;
    const targetName = isObj ? (target.user_name ?? target.name ?? '') : '';

    const currentUser = getCurrentUser();
    const token = getAuthToken();
    if (!token || !currentUser) {
      showSnackbar('Not authenticated — please login again', 'error');
      return;
    }

    const currentRole = (currentUser?.user_role ?? currentUser?.role ?? '');
    const actorId = currentUser?.user_id ?? currentUser?.id ?? currentUser?.userId ?? '';
    const isSelf = String(actorId) === String(targetUserId);

    if (!isSelf && currentRole !== 'Admin') {
      showSnackbar('You are not allowed to delete users', 'error');
      return;
    }

    const confirmMsg = isSelf
      ? 'You are deleting your own account. Are you sure?'
      : `Delete user "${targetName || targetUserId}"? This cannot be undone.`;
    if (!window.confirm(confirmMsg)) return;

    setDeletingId(targetUserId);
    try {
      const instance = axiosAuth();
      const res = await instance.delete(`/users/${targetUserId}`, {
        data: { actorRole: currentUser?.role ?? currentUser?.user_role ?? '', actorId }
      });

      if (res?.status === 200 || res?.data?.success) {
        setUsers(prev => prev.filter(u => String(u.user_id ?? u.id) !== String(targetUserId)));
        showSnackbar('User deleted', 'success');

        if (isSelf) {
          sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
          localStorage.removeItem('token'); localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return res.data;
      }

      showSnackbar(res?.data?.message || 'Delete returned unexpected response', 'error');
    } catch (err) {
      console.error('delete user err', err);
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        showSnackbar(err?.response?.data?.error || 'Unauthorized — please login again', 'error');
        return;
      }
      showSnackbar(err?.response?.data?.error || err.message || 'Delete failed', 'error');
      await fetchUsers();
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (u) => {
    setEditingUser(u);
    setFormData({
      user_name: u.user_name || '',
      emp_id: u.emp_id || '',
      user_role: u.user_role || 'Employee',
      password: ''
    });
    setConfirmPassword('');
    setOpenDialog(true);
  };

  const handleView = (u) => {
    setViewUser(u);
    setOpenViewDialog(true);
  };

  const handleExportCSV = () => {
    const csv = [
      ['Name','Employee','Role','Email','Last Login','Created'],
      ...filteredUsers.map(u => [
        u.user_name || '',
        u.emp_name || '',
        u.user_role || '',
        u.emp_cemail || '',
        u.last_login ? new Date(u.last_login).toLocaleString() : '',
        u.cdt ? new Date(u.cdt).toLocaleDateString() : ''
      ])
    ].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'users.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const currentUser = getCurrentUser();
  const currentRole = currentUser?.user_role ?? currentUser?.role ?? (user?.user_role ?? user?.role);

  if ((currentRole || '').toString() !== 'Admin') {
    return (
      <Box p={2}>
        <Alert severity="warning">No permission</Alert>
      </Box>
    );
  }

  return (
    // Outer container fills the viewport and prevents whole-page scroll.
    // Adjust the `96px` offset to match your top appbar height.
    <Box sx={{ p: 2, height: 'calc(100vh - 96px)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Top controls - remain visible because only the table area scrolls */}
      <Card sx={{ mb: 0 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
                sx={{ maxWidth: 320 }}
              />
            </Grid>
            <Grid item xs>
              <Box display="flex" justifyContent="flex-end" gap={1}>
                <Button
                  startIcon={<FilterList fontSize="small" />}
                  variant="outlined"
                  size="small"
                  onClick={() => setShowFilters(s => !s)}
                >
                  FILTERS
                  {(filters.role || filters.emp_id) && (
                    <>
                      {filters.role && <Chip label={filters.role} size="small" sx={{ ml: 1 }} />}
                      {filters.emp_id && <Chip label={(() => {
                        const emp = employees.find(e => String(e.employee_id) === String(filters.emp_id));
                        return emp ? emp.emp_name : filters.emp_id;
                      })()} size="small" sx={{ ml: 1 }} />}
                    </>
                  )}
                </Button>

                <Button startIcon={<Clear fontSize="small" />} variant="outlined" size="small" onClick={() => {
                  setSearchTerm('');
                  setFilters({ role: '', emp_id: '' });
                }}>
                  CLEAR
                </Button>
                <Button startIcon={<FileDownload fontSize="small" />} variant="outlined" size="small" onClick={handleExportCSV}>
                  EXPORT CSV
                </Button>
                <Button startIcon={<Add fontSize="small" />} variant="contained" size="small" onClick={() => { resetForm(); setOpenDialog(true); }}>
                  ADD USER
                </Button>
              </Box>
            </Grid>
          </Grid>

          <Collapse in={showFilters}>
            <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="filter-role-label">Role</InputLabel>
                    <Select
                      labelId="filter-role-label"
                      value={filters.role}
                      label="Role"
                      onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
                    >
                      <MenuItem value="">All Roles</MenuItem>
                      <MenuItem value="Admin">Admin</MenuItem>
                      <MenuItem value="Principal">Principal</MenuItem>
                      <MenuItem value="Employee">Employee</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="filter-emp-label">Employee</InputLabel>
                    <Select
                      labelId="filter-emp-label"
                      value={filters.emp_id}
                      label="Employee"
                      onChange={e => setFilters(f => ({ ...f, emp_id: e.target.value }))}
                      renderValue={val => {
                        if (!val) return 'All Employees';
                        const emp = employees.find(e => String(e.employee_id) === String(val));
                        return emp ? emp.emp_name : val;
                      }}
                    >
                      <MenuItem value="">All Employees</MenuItem>
                      {employees.map(emp => (
                        <MenuItem key={emp.employee_id} value={emp.employee_id}>
                          {emp.emp_name} {emp.emp_cemail ? ` — ${emp.emp_cemail}` : ''}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Card>
          </Collapse>
        </CardContent>
      </Card>

      {/* Table area - this is the only scrollable area */}
      <TableContainer component={Paper} sx={{ flex: 1, overflow: 'auto' }}>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell sx={{ backgroundColor: 'background.paper' }}>User</TableCell>
              <TableCell sx={{ backgroundColor: 'background.paper' }}>Role</TableCell>
              <TableCell sx={{ backgroundColor: 'background.paper' }}>Email</TableCell>
              <TableCell sx={{ backgroundColor: 'background.paper' }}>Last Login</TableCell>
              <TableCell sx={{ backgroundColor: 'background.paper' }}>Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} align="center"><CircularProgress size={24} /></TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">No users found</TableCell>
              </TableRow>
            ) : (
              filteredUsers
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map(u => (
                  <TableRow key={u.user_id ?? u.id} hover>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Avatar sx={{ width: 32, height: 32 }}>
                          {((u.user_name || u.emp_name || '') + '').charAt(0).toUpperCase() || 'U'}
                        </Avatar>
                        <Box>
                          <Typography variant="body2">{u.user_name || '–'}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {u.emp_name || ''}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={u.user_role}
                        color={
                          u.user_role === 'Admin'
                            ? 'error'
                            : u.user_role === 'Principal'
                              ? 'warning'
                              : 'primary'
                        }
                        size="small"
                        icon={<SupervisorAccount />}
                      />
                    </TableCell>
                    <TableCell>{u.emp_cemail || ''}</TableCell>
                    <TableCell>
                      {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" onClick={() => handleView(u)}>
                        <Visibility />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleEdit(u)}>
                        <Edit />
                      </IconButton>
                      {(getCurrentUser()?.role ?? getCurrentUser()?.user_role ?? '') === 'Admin' && (
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteUser(u)}
                          disabled={deletingId === (u.user_id ?? u.id)}
                        >
                          {deletingId === (u.user_id ?? u.id) ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination stays visible below the table area */}
      <Box>
        <TablePagination
          component="div"
          count={filteredUsers.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
        />
      </Box>

      {/* View & Add/Edit Dialogs + Snackbar (unchanged) */}
      <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>
          User Details
          <IconButton onClick={() => setOpenViewDialog(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {viewUser && (
            <Grid container spacing={2}>
              <Grid item xs={12}><Typography><strong>Name:</strong> {viewUser.user_name}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Employee:</strong> {viewUser.emp_name || '–'}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Role:</strong> {viewUser.user_role}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Email:</strong> {viewUser.emp_cemail || '–'}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Last Login:</strong> {viewUser.last_login ? new Date(viewUser.last_login).toLocaleString() : 'Never'}</Typography></Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openDialog} onClose={handleCloseDialog} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
          <DialogContent dividers>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Autocomplete
                  options={employees}
                  getOptionLabel={opt => `${opt.emp_name || ''} (${opt.emp_cemail || ''})`}
                  value={employees.find(emp => String(emp.employee_id) === String(formData.emp_id)) || null}
                  onChange={(e, val) => {
                    if (val) {
                      setFormData({ ...formData, emp_id: val.employee_id, user_name: val.emp_name });
                    } else {
                      setFormData({ ...formData, emp_id: '', user_name: '' });
                    }
                  }}
                  renderInput={params => <TextField {...params} label="Search Employee" required />}
                />
              </Grid>

              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel id="Role-label" sx={{ background: '#fff', px: 0.5 }}>Role</InputLabel>
                  <Select
                    labelId="Role-label"
                    label="Role"
                    value={formData.user_role}
                    onChange={e => setFormData({ ...formData, user_role: e.target.value })}
                    required
                  >
                    <MenuItem value="Admin">Admin</MenuItem>
                    <MenuItem value="Principal">Principal</MenuItem>
                    <MenuItem value="Employee">Employee</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type={showPassword ? 'text' : 'password'}
                  label={editingUser ? 'New Password (leave blank)' : 'Password'}
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  required={!editingUser}
                  helperText={editingUser ? 'Leave blank to keep current' : ''}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={handleTogglePassword} edge="end">
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type={showConfirmPassword ? 'text' : 'password'}
                  label="Confirm Password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required={!editingUser}
                  error={confirmPassword !== '' && confirmPassword !== formData.password}
                  helperText={confirmPassword !== '' && confirmPassword !== formData.password ? 'Passwords do not match' : ''}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={handleToggleConfirmPassword} edge="end">
                          {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : (editingUser ? 'Update' : 'Create')}</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Users;

// // export default Users;
//  import React, { useState, useEffect } from 'react';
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
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   IconButton,
//   InputAdornment,
//   Avatar,
//   Autocomplete,
//   Paper,
//   Snackbar,
//   CircularProgress,
//   Collapse
// } from '@mui/material';
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   VisibilityOff,
//   Edit, Delete,
//   SupervisorAccount,
//   Close
// } from '@mui/icons-material'; 
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api'; // keep as you had

// const Users = () => {
//   const { user } = useAuth();

//   // Auth helpers (use local/session storage fallback if context is not populated)
// //   const getAuthToken = () => sessionStorage.getItem('token') ;
// //  const getCurrentUser = () => {
// //   try {
// //     const raw = sessionStorage.getItem("user");
// //     return raw ? JSON.parse(raw) : null;
// //   } catch {
// //     return null;
// //   }
// // };

// // const role = getCurrentUser()?.role || ""; 
// // Auth helpers (use sessionStorage first, then fallback to localStorage)
// const getAuthToken = () =>
//   sessionStorage.getItem('token') || localStorage.getItem('token') || null;

// const getCurrentUser = () => {
//   try {
//     const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
//     return raw ? JSON.parse(raw) : null;
//   } catch (err) {
//     console.warn('Could not parse stored user', err);
//     return null;
//   }
// };

// // canonical normalized role (lowercase) for checks & rendering
// const currentUserStored = getCurrentUser();
// const currentRoleNormalized = (currentUserStored?.role ?? currentUserStored?.user_role ?? '')
//   .toString()
//   .toLowerCase(); 

//   // create axios instance with token (call each time to pick up new token)
//   // const axiosAuth = () => {
//   //   const token = getAuthToken();
//   //   return axios.create({
//   //     baseURL: API_BASE,
//   //     headers: token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }
//   //   });
//   // };
// // ----------------------
// // axios instance that always uses available token
// const axiosAuth = () => {
//   const token = getAuthToken();
//   const headers = { 'Content-Type': 'application/json' };
//   if (token) headers.Authorization = `Bearer ${token}`;
//   return axios.create({ baseURL: API_BASE, headers });
// };

// // ----------------------

//   const [users, setUsers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [filteredUsers, setFilteredUsers] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);

//   // Filters
//   const [showFilters, setShowFilters] = useState(false);
//   const [filters, setFilters] = useState({ role: '', emp_id: '' });

//   // Dialogs / forms
//   const [openDialog, setOpenDialog] = useState(false);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [viewUser, setViewUser] = useState(null);
//   const [editingUser, setEditingUser] = useState(null);

//   // pagination & UI
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [deletingId, setDeletingId] = useState(null);
//   const [error, setError] = useState('');
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

//   const [formData, setFormData] = useState({
//     user_name: '',
//     emp_id: '',
//     user_role: 'Employee',
//     password: ''
//   });
//   const [confirmPassword, setConfirmPassword] = useState('');

//   useEffect(() => {
//     fetchUsers();
//     fetchEmployees();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   // Filtering + searching (reset page when filters/search change)
//   useEffect(() => {
//     const q = (u) =>
//       (u.user_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.user_role || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_cemail || '').toString().toLowerCase().includes(searchTerm.toLowerCase());

//     let f = users.filter(q);

//     if (filters.role) f = f.filter(u => (u.user_role || '').toString() === filters.role);
//     if (filters.emp_id) f = f.filter(u => String(u.emp_id) === String(filters.emp_id));

//     setFilteredUsers(f);
//     setPage(0);
//   }, [users, searchTerm, filters]);

//   const showSnackbar = (message, severity = 'success') => {
//     setSnackbar({ open: true, message, severity });
//   };

//   const handleCloseSnackbar = () => setSnackbar(prev => ({ ...prev, open: false }));

//   // Fetch users (includes emp_name, emp_cemail via JOIN in backend)
//   const fetchUsers = async () => {
//     try {
//       setLoading(true);
//       const instance = axiosAuth();
//       const res = await instance.get('/users');
//       setUsers(Array.isArray(res.data) ? res.data : []);
//     } catch (err) {
//       console.error('fetchUsers err', err);
//       setError(err?.response?.data?.error || 'Failed to fetch users');
//       setUsers([]);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Fetch employees for Autocomplete / filters
//   const fetchEmployees = async () => {
//     try {
//       const instance = axiosAuth();
//       const res = await instance.get('/employees');
//       const raw = Array.isArray(res.data) ? res.data : [];
//       const normalized = raw.map(e => ({
//         employee_id: e.employee_id ?? e.emp_id ?? e.id,
//         emp_name: e.emp_name ?? e.name ?? `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim(),
//         emp_cemail: e.emp_cemail ?? e.email ?? e.emp_pemail ?? '',
//         ...e
//       }));
//       setEmployees(normalized);
//     } catch (err) {
//       console.error('fetchEmployees err', err);
//       setEmployees([]);
//     }
//   };

//   const handleTogglePassword = () => setShowPassword(p => !p);
//   const handleToggleConfirmPassword = () => setShowConfirmPassword(p => !p);

//   const resetForm = () => {
//     setFormData({ user_name: '', emp_id: '', user_role: 'Employee', password: '' });
//     setConfirmPassword('');
//     setEditingUser(null);
//     setError('');
//   };

//   const handleCloseDialog = () => {
//     resetForm();
//     setOpenDialog(false);
//   };

//   // Create or update user
//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');

//     // Password confirm validation
//     if (!editingUser) {
//       if (!formData.password) {
//         setError('Password is required for new users.');
//         return;
//       }
//       if (formData.password !== confirmPassword) {
//         setError('Passwords do not match.');
//         return;
//       }
//     } else {
//       if (formData.password && formData.password !== confirmPassword) {
//         setError('Passwords do not match.');
//         return;
//       }
//     }

//     // Prevent duplicate user_name on create (optional)
//     if (!editingUser) {
//       const exists = users.some(u => u.user_name === formData.user_name);
//       if (exists) {
//         setError('User already exists. Cannot create.');
//         return;
//       }
//     }

//     try {
//       setLoading(true);
//       const instance = axiosAuth();
//       const payload = {
//         user_name: formData.user_name,
//         emp_id: formData.emp_id,
//         user_role: formData.user_role
//       };
//       if (formData.password) payload.password = formData.password;

//       if (editingUser) {
//         await instance.put(`/users/${editingUser.user_id}`, payload);
//         showSnackbar('User updated', 'success');
//       } else {
//         await instance.post('/users', payload);
//         showSnackbar('User created', 'success');
//       }

//       resetForm();
//       setOpenDialog(false);
//       await fetchUsers();
//     } catch (err) {
//       console.error('save user err', err);
//       setError(err?.response?.data?.error || 'Failed to save user');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Delete user
//   // const handleDeleteUser = async (target) => {
//   //   const isObj = target && typeof target === 'object';
//   //   const targetUserId = isObj ? (target.user_id ?? target.id ?? target.userId) : target;
//   //   const targetName = isObj ? (target.user_name ?? target.name ?? '') : '';

//   //    console.log(targetUserId,targetName);
     

//   //   const currentUser = getCurrentUser();
//   //   const token = getAuthToken();
//   //   if (!token) { showSnackbar('Not authenticated — please login again', 'error'); return; }

//   //   const currentRole = (currentUser?.user_role ?? currentUser?.role ?? '').toString();
//   //   const currentId = String(currentUser?.user_id ?? currentUser?.id ?? '');
//   //   const isSelf = currentId === String(targetUserId);

//   //   // Only allow Admin to delete other users; self-delete allowed after confirmation
//   //   if (!isSelf && currentRole.toLowerCase() !== 'Admin') {
//   //     showSnackbar('You are not allowed to delete users', 'error');
//   //     return;
//   //   }

//   //   const confirmMsg = isSelf
//   //     ? 'You are deleting your own account. Are you sure?'
//   //     : `Delete user "${targetName || targetUserId}"? This cannot be undone.`;

//   //   if (!window.confirm(confirmMsg)) return;

//   //   setDeletingId(targetUserId);
//   //   try {
//   //     const instance = axiosAuth();
//   //     const res = await instance.delete(`/users/${targetUserId}`);

//   //     if (res?.status === 200 || res?.data?.success) {
//   //       setUsers(prev => prev.filter(u => String(u.user_id ?? u.id) !== String(targetUserId)));
//   //       showSnackbar('User deleted', 'success');

//   //       if (isSelf) {
//   //         // force logout locally if user deleted themselves
//   //         sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
//   //         localStorage.removeItem('token'); localStorage.removeItem('user');
//   //         window.location.href = '/login';
//   //       }
//   //       return res.data;
//   //     }

//   //     showSnackbar(res?.data?.message || 'Delete returned unexpected response', 'error');
//   //   } catch (err) {
//   //     console.error('delete user err', err);
//   //     const status = err?.response?.status;
//   //     if (status === 401 || status === 403) {
//   //       showSnackbar(err?.response?.data?.error || 'Unauthorized — please login again', 'error');
//   //       return;
//   //     }
//   //     showSnackbar(err?.response?.data?.error || err.message || 'Delete failed', 'error');
//   //     await fetchUsers();
//   //   } finally {
//   //     setDeletingId(null);
//   //   }
//   // };
//   // ----------------------
// // Fixed handleDeleteUser: accepts either object or id; sends actor info in body
// const handleDeleteUser = async (target) => {
//   const isObj = target && typeof target === 'object';
//   const targetUserId = isObj ? (target.user_id ?? target.id ?? target.userId) : target;
//   const targetName = isObj ? (target.user_name ?? target.name ?? '') : '';

//   console.log('Attempt delete:', { targetUserId, targetName });
// debugger
//   const currentUser = getCurrentUser();
//   const token = getAuthToken();
//   if (!token || !currentUser) {
//     showSnackbar('Not authenticated — please login again', 'error');
//     return;
//   }

//   // IMPORTANT: do NOT normalize role — use exactly what is stored
//   const currentRole = (currentUser?.user_role ?? currentUser?.role ?? '');
//   const actorId = currentUser?.user_id ?? currentUser?.id ?? currentUser?.userId ?? '';
//   const isSelf = String(actorId) === String(targetUserId);
// console.log('Current user:', { currentRole, actorId, isSelf });

//   // require Admin (exact match) for deleting others; allow self-delete after confirm
//   if (!isSelf && currentRole !== 'Admin') {
//     showSnackbar('You are not allowed to delete users', 'error');
//     return;
//   }

//   const confirmMsg = isSelf
//     ? 'You are deleting your own account. Are you sure?'
//     : `Delete user "${targetName || targetUserId}"? This cannot be undone.`;
//   if (!window.confirm(confirmMsg)) return;

//   setDeletingId(targetUserId);
//   try {
//     const instance = axiosAuth();

//     // include actor info in body for logging/audit (server must still verify JWT)
//     const res = await instance.delete(`/users/${targetUserId}`, {
//       data: { actorRole: currentUser?.role ?? currentUser?.user_role ?? '', actorId }
//     });

//     if (res?.status === 200 || res?.data?.success) {
//       setUsers(prev => prev.filter(u => String(u.user_id ?? u.id) !== String(targetUserId)));
//       showSnackbar('User deleted', 'success');

//       if (isSelf) {
//         sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
//         localStorage.removeItem('token'); localStorage.removeItem('user');
//         window.location.href = '/login';
//       }
//       return res.data;
//     }

//     showSnackbar(res?.data?.message || 'Delete returned unexpected response', 'error');
//   } catch (err) {
//     console.error('delete user err', err);
//     const status = err?.response?.status;
//     if (status === 401 || status === 403) {
//       showSnackbar(err?.response?.data?.error || 'Unauthorized — please login again', 'error');
//       return;
//     }
//     showSnackbar(err?.response?.data?.error || err.message || 'Delete failed', 'error');
//     await fetchUsers();
//   } finally {
//     setDeletingId(null);
//   }
// };

 

//   const handleEdit = (u) => {
//     setEditingUser(u);
//     setFormData({
//       user_name: u.user_name || '',
//       emp_id: u.emp_id || '',
//       user_role: u.user_role || 'Employee',
//       password: ''
//     });
//     setConfirmPassword('');
//     setOpenDialog(true);
//   };

//   const handleView = (u) => {
//     setViewUser(u);
//     setOpenViewDialog(true);
//   };

//   const handleExportCSV = () => {
//     const csv = [
//       ['Name','Employee','Role','Email','Last Login','Created'],
//       ...filteredUsers.map(u => [
//         u.user_name || '',
//         u.emp_name || '',
//         u.user_role || '',
//         u.emp_cemail || '',
//         u.last_login ? new Date(u.last_login).toLocaleString() : '',
//         u.cdt ? new Date(u.cdt).toLocaleDateString() : ''
//       ])
//     ].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');

//     const blob = new Blob([csv], { type: 'text/csv' });
//     const a = document.createElement('a');
//     a.href = URL.createObjectURL(blob);
//     a.download = 'users.csv';
//     a.click();
//     URL.revokeObjectURL(a.href);
//   };

//   // permission check: prefer user_role from context, fallback to "user"
//   const currentUser = getCurrentUser();
//   const currentRole = currentUser?.user_role ?? currentUser?.role ?? (user?.user_role ?? user?.role);

//   if ((currentRole || '').toString() !== 'Admin') {
//     return (
//       <Box p={2}>
//         <Alert severity="warning">No permission</Alert>
//       </Box>
//     );
//   }

//   return (
//     <Box>
//       <Card sx={{ mb: 2 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 placeholder="Search"
//                 value={searchTerm}
//                 onChange={e => setSearchTerm(e.target.value)}
//                 InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
//                 sx={{ maxWidth: 220 }}
//               />
//             </Grid>
//             <Grid item xs>
//               <Box display="flex" justifyContent="flex-end" gap={1}>
//                 <Button
//                   startIcon={<FilterList fontSize="small" />}
//                   variant="outlined"
//                   size="small"
//                   onClick={() => setShowFilters(s => !s)}
//                 >
//                   FILTERS
//                   {(filters.role || filters.emp_id) && (
//                     <>
//                       {filters.role && <Chip label={filters.role} size="small" sx={{ ml: 1 }} />}
//                       {filters.emp_id && <Chip label={(() => {
//                         const emp = employees.find(e => String(e.employee_id) === String(filters.emp_id));
//                         return emp ? emp.emp_name : filters.emp_id;
//                       })()} size="small" sx={{ ml: 1 }} />}
//                     </>
//                   )}
//                 </Button>

//                 <Button startIcon={<Clear fontSize="small" />} variant="outlined" size="small" onClick={() => {
//                   setSearchTerm('');
//                   setFilters({ role: '', emp_id: '' });
//                 }}>
//                   CLEAR
//                 </Button>
//                 <Button startIcon={<FileDownload fontSize="small" />} variant="outlined" size="small" onClick={handleExportCSV}>
//                   EXPORT CSV
//                 </Button>
//                 <Button startIcon={<Add fontSize="small" />} variant="contained" size="small" onClick={() => { resetForm(); setOpenDialog(true); }}>
//                   ADD USER
//                 </Button>
//               </Box>
//             </Grid>
//           </Grid>

//           {/* Inline filter area */}
//           <Collapse in={showFilters}>
//             <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
//               <Grid container spacing={2} alignItems="center">
//                 <Grid item xs={12} md={4}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel id="filter-role-label">Role</InputLabel>
//                     <Select
//                       labelId="filter-role-label"
//                       value={filters.role}
//                       label="Role"
//                       onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
//                     >
//                       <MenuItem value="">All Roles</MenuItem>
//                       <MenuItem value="Admin">Admin</MenuItem>
//                       <MenuItem value="Principal">Principal</MenuItem>
//                       <MenuItem value="Employee">Employee</MenuItem>
//                     </Select>
//                   </FormControl>
//                 </Grid>

//                 <Grid item xs={12} md={4}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel id="filter-emp-label">Employee</InputLabel>
//                     <Select
//                       labelId="filter-emp-label"
//                       value={filters.emp_id}
//                       label="Employee"
//                       onChange={e => setFilters(f => ({ ...f, emp_id: e.target.value }))}
//                       renderValue={val => {
//                         if (!val) return 'All Employees';
//                         const emp = employees.find(e => String(e.employee_id) === String(val));
//                         return emp ? emp.emp_name : val;
//                       }}
//                     >
//                       <MenuItem value="">All Employees</MenuItem>
//                       {employees.map(emp => (
//                         <MenuItem key={emp.employee_id} value={emp.employee_id}>
//                           {emp.emp_name} {emp.emp_cemail ? ` — ${emp.emp_cemail}` : ''}
//                         </MenuItem>
//                       ))}
//                     </Select>
//                   </FormControl>
//                 </Grid>
//               </Grid>
//             </Card>
//           </Collapse>
//         </CardContent>
//       </Card>

//       <TableContainer component={Paper}>
//         <Table>
//           <TableHead>
//             <TableRow>
//               <TableCell>User</TableCell>
//               <TableCell>Role</TableCell>
//               <TableCell>Email</TableCell>
//               <TableCell>Last Login</TableCell>
//               <TableCell>Actions</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {loading ? (
//               <TableRow>
//                 <TableCell colSpan={5} align="center"><CircularProgress size={24} /></TableCell>
//               </TableRow>
//             ) : filteredUsers.length === 0 ? (
//               <TableRow>
//                 <TableCell colSpan={5} align="center">No users found</TableCell>
//               </TableRow>
//             ) : (
//               filteredUsers
//                 .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                 .map(u => (
//                   <TableRow key={u.user_id ?? u.id} hover>
//                     <TableCell>
//                       <Box display="flex" alignItems="center" gap={1}>
//                         <Avatar sx={{ width: 32, height: 32 }}>
//                           {((u.user_name || u.emp_name || '') + '').charAt(0).toUpperCase() || 'U'}
//                         </Avatar>
//                         <Box>
//                           <Typography variant="body2">{u.user_name || '–'}</Typography>
//                           <Typography variant="caption" color="text.secondary">
//                             {u.emp_name || ''}
//                           </Typography>
//                         </Box>
//                       </Box>
//                     </TableCell>
//                     <TableCell>
//                       <Chip
//                         label={u.user_role}
//                         color={
//                           u.user_role === 'Admin'
//                             ? 'error'
//                             : u.user_role === 'Principal'
//                               ? 'warning'
//                               : 'primary'
//                         }
//                         size="small"
//                         icon={<SupervisorAccount />}
//                       />
//                     </TableCell>
//                     <TableCell>{u.emp_cemail || ''}</TableCell>
//                     <TableCell>
//                       {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
//                     </TableCell>
//                     <TableCell>
//                       <IconButton size="small" onClick={() => handleView(u)}>
//                         <Visibility />
//                       </IconButton>
//                       <IconButton size="small" onClick={() => handleEdit(u)}>
//                         <Edit />
//                        </IconButton>
//                        {/* {role === "Admin" && (<IconButton onClick={() => handleDeleteUser(user.user_id)} size="small">
//                         <Delete fontSize="small" />
//                         </IconButton>
//                        )} */}
//                       {(getCurrentUser()?.role ?? getCurrentUser()?.user_role ?? '') === 'Admin' && (
//   <IconButton
//     size="small"
//     onClick={() => handleDeleteUser(u)}
//     disabled={deletingId === (u.user_id ?? u.id)}
//   >
//     {deletingId === (u.user_id ?? u.id) ? <CircularProgress size={16} /> : <Delete fontSize="small" />}
//   </IconButton>
// )}

                        
//                       {/* <IconButton size="small" onClick={() => handleDeleteUser(u)} disabled={deletingId === (u.user_id ?? u.id)}>
//                         <Delete />
//                       </IconButton> */}
//                     </TableCell>
//                   </TableRow>
//                 ))
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>

//       <TablePagination
//         component="div"
//         count={filteredUsers.length}
//         page={page}
//         onPageChange={(e, newPage) => setPage(newPage)}
//         rowsPerPage={rowsPerPage}
//         onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
//       />

//       {/* View Dialog */}
//       <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} fullWidth maxWidth="sm">
//         <DialogTitle>
//           User Details
//           <IconButton onClick={() => setOpenViewDialog(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
//             <Close />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent dividers>
//           {viewUser && (
//             <Grid container spacing={2}>
//               <Grid item xs={12}><Typography><strong>Name:</strong> {viewUser.user_name}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Employee:</strong> {viewUser.emp_name || '–'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Role:</strong> {viewUser.user_role}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Email:</strong> {viewUser.emp_cemail || '–'}</Typography></Grid>
//               <Grid item xs={12}><Typography><strong>Last Login:</strong> {viewUser.last_login ? new Date(viewUser.last_login).toLocaleString() : 'Never'}</Typography></Grid>
//             </Grid>
//           )}
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
//         </DialogActions>
//       </Dialog>

//       {/* Add/Edit Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} fullWidth maxWidth="sm">
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
//           <DialogContent dividers>
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
//             <Grid container spacing={2}>
//               <Grid item xs={12}>
//                 <Autocomplete
//                   options={employees}
//                   getOptionLabel={opt => `${opt.emp_name || ''} (${opt.emp_cemail || ''})`}
//                   value={employees.find(emp => String(emp.employee_id) === String(formData.emp_id)) || null}
//                   onChange={(e, val) => {
//                     if (val) {
//                       setFormData({ ...formData, emp_id: val.employee_id, user_name: val.emp_name });
//                     } else {
//                       setFormData({ ...formData, emp_id: '', user_name: '' });
//                     }
//                   }}
//                   renderInput={params => <TextField {...params} label="Search Employee" required />}
//                 />
//               </Grid>

//               <Grid item xs={12}>
//                 <FormControl fullWidth>
//                   <InputLabel id="Role-label" sx={{ background: '#fff', px: 0.5 }}>Role</InputLabel>
//                   <Select
//                     labelId="Role-label"
//                     label="Role"
//                     value={formData.user_role}
//                     onChange={e => setFormData({ ...formData, user_role: e.target.value })}
//                     required
//                   >
//                     <MenuItem value="Admin">Admin</MenuItem>
//                     <MenuItem value="Principal">Principal</MenuItem>
//                     <MenuItem value="Employee">Employee</MenuItem>
//                   </Select>
//                 </FormControl>
//               </Grid>

//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   type={showPassword ? 'text' : 'password'}
//                   label={editingUser ? 'New Password (leave blank)' : 'Password'}
//                   value={formData.password}
//                   onChange={e => setFormData({ ...formData, password: e.target.value })}
//                   required={!editingUser}
//                   helperText={editingUser ? 'Leave blank to keep current' : ''}
//                   InputProps={{
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton onClick={handleTogglePassword} edge="end">
//                           {showPassword ? <VisibilityOff /> : <Visibility />}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   }}
//                 />
//               </Grid>

//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   type={showConfirmPassword ? 'text' : 'password'}
//                   label="Confirm Password"
//                   value={confirmPassword}
//                   onChange={e => setConfirmPassword(e.target.value)}
//                   required={!editingUser}
//                   error={confirmPassword !== '' && confirmPassword !== formData.password}
//                   helperText={confirmPassword !== '' && confirmPassword !== formData.password ? 'Passwords do not match' : ''}
//                   InputProps={{
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton onClick={handleToggleConfirmPassword} edge="end">
//                           {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   }}
//                 />
//               </Grid>
//             </Grid>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={handleCloseDialog}>Cancel</Button>
//             <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : (editingUser ? 'Update' : 'Create')}</Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
//         <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled">
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };

// export default Users;
