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
  IconButton,InputAdornment,
  Avatar,
  Autocomplete,
  Paper,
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
  SupervisorAccount,
  Lock,VisibilityOff,
  Close,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext'; 
const Users = () => {
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
   const [showPassword, setShowPassword] = useState(false);
  // Filter dialog state
  const [openFilterDialog, setOpenFilterDialog] = useState(false);
  const [filters, setFilters] = useState({
    role: '',
    emp_id: ''
  });
  const [openDialog, setOpenDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [viewUser, setViewUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    user_name: '',
    emp_id: '',
    user_role: 'Employee',
    password: '',
  });

  useEffect(() => {
    fetchUsers();
    fetchEmployees();
  }, []);
  const handleTogglePassword = () => {
    setShowPassword((prev) => !prev);
  };
  useEffect(() => {
    let filtered = users.filter(u =>
      u.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.emp_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.user_role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.emp_cemail || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    // Apply role filter
    if (filters.role) {
      filtered = filtered.filter(u => u.user_role === filters.role);
    }
    // Apply employee filter
    if (filters.emp_id) {
      filtered = filtered.filter(u => String(u.emp_id) === String(filters.emp_id));
    }
    setFilteredUsers(filtered);
  }, [users, searchTerm, filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/users');
      setUsers(response.data);
    } catch {
      setError('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
      setEmployees(response.data);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // Check duplicate user_name for create
    if (!editingUser) {
      const exists = users.some(u => u.user_name === formData.user_name);
      if (exists) {
        setError('User already exists. Cannot create.');
        return;
      }
    }
    try {
      setLoading(true);
      // Only send fields backend expects
      const payload = {
        user_name: formData.user_name,
        emp_id: formData.emp_id,
        user_role: formData.user_role
      };
      if (formData.password) payload.password = formData.password;

      if (editingUser) {
        await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/users/${editingUser.user_id}`, payload, {
          headers: {
            'Content-Type': 'application/json',
            // 'Authorization': `Bearer ${token}`
          }
        });
      } else {
        await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/users', payload, {
          headers: {
            'Content-Type': 'application/json',
            // 'Authorization': `Bearer ${token}`
          }
        });
      }

      setOpenDialog(false);
      setEditingUser(null);
      resetForm();
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save user');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (u) => {
    setEditingUser(u);
    setFormData({
      user_name: u.user_name,
      emp_id: u.emp_id || '',
      user_role: u.user_role,
      password: '',
    });
    setOpenDialog(true);
  };

  const handleView = (u) => {
    setViewUser(u);
    setOpenViewDialog(true);
  };

  const handleCloseView = () => {
    setOpenViewDialog(false);
    setViewUser(null);
  };

  const resetForm = () => {
    setFormData({ user_name: '', emp_id: '', user_role: 'Employee', password: '' });
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingUser(null);
    setError('');
    resetForm();
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin': return 'error';
      case 'Principal': return 'warning';
      default: return 'primary';
    }
  }; 
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
const [confirmPassword, setConfirmPassword] = useState('');
  const handleExportCSV = () => {
    const csv = [
      ['Name','Employee','Role','Email','Last Login','Created'],
      ...filteredUsers.map(u => [
        u.user_name, u.emp_name||'', u.user_role, u.emp_cemail||'',
        u.last_login?new Date(u.last_login).toLocaleString():'',
        new Date(u.cdt).toLocaleDateString()
      ])
    ].map(r=>r.join(',')).join('\n');
    const blob = new Blob([csv],{type:'text/csv'});
    const a = document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='users.csv'; a.click();
  };

  if (user?.role !== 'Admin') return (<Box p={2}><Alert severity="warning">No permission</Alert></Box>);

  return (
    <Box > 
      <Card sx={{ mb:2 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search..."
                value={searchTerm}
                onChange={e=>setSearchTerm(e.target.value)}
                InputProps={{ startAdornment:<Search fontSize="small" /> }}
                sx={{ maxWidth: 220 }}
              />
            </Grid>
            <Grid item xs>
              <Box display="flex" justifyContent="flex-end" gap={1}>
                <Button startIcon={<FilterList fontSize="small" />} variant="outlined" size="small" onClick={() => setOpenFilterDialog(true)}>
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
      {/* Filter Dialog */}
      <Dialog open={openFilterDialog} onClose={() => setOpenFilterDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Filter Users</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Role</InputLabel>
                <Select
                  value={filters.role}
                  onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
                  label="Role"
                >
                  <MenuItem value="">All Roles</MenuItem>
                  <MenuItem value="Admin">Admin</MenuItem>
                  <MenuItem value="Principal">Principal</MenuItem>
                  <MenuItem value="Employee">Employee</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Employee</InputLabel>
                <Select
                  value={filters.emp_id}
                  onChange={e => setFilters(f => ({ ...f, emp_id: e.target.value }))}
                  label="Employee"
                  renderValue={val => {
                    const emp = employees.find(e => String(e.employee_id) === String(val));
                    return emp ? emp.emp_name : '';
                  }}
                >
                  <MenuItem value="">All Employees</MenuItem>
                  {employees.map(emp => (
                    <MenuItem key={emp.employee_id} value={emp.employee_id}>{emp.emp_name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenFilterDialog(false)}>Close</Button>
          <Button onClick={() => { setFilters({ role: '', emp_id: '' }); setOpenFilterDialog(false); }}>Clear</Button>
        </DialogActions>
      </Dialog>
                <Button startIcon={<Clear fontSize="small" />} variant="outlined" size="small" onClick={()=>setSearchTerm('')}>CLEAR</Button>
                <Button startIcon={<FileDownload fontSize="small" />} variant="outlined" size="small" onClick={handleExportCSV}>EXPORT CSV</Button>
                <Button startIcon={<Add fontSize="small" />} variant="contained" size="small" onClick={()=>setOpenDialog(true)}>ADD USER</Button>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ maxHeight: 400, overflowY: 'auto' }}>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Last Login</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredUsers.slice(page*rowsPerPage, page*rowsPerPage+rowsPerPage)
              .map(u=> (
              <TableRow key={u.user_id} hover>
                {/* <TableCell>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Avatar>{u.user_name.charAt(0)}</Avatar>
                    {u.user_name}
                  </Box>
                </TableCell> */}
                <TableCell>{u.emp_name||'–'}</TableCell>
                <TableCell><Chip label={u.user_role} color={getRoleColor(u.user_role)} size="small" icon={<SupervisorAccount />} /></TableCell>
                <TableCell>{u.emp_cemail||''}</TableCell>
                <TableCell>{u.last_login?new Date(u.last_login).toLocaleString():'Never'}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={()=>handleView(u)}><Visibility /></IconButton>
                  <IconButton size="small" onClick={()=>handleEdit(u)}><Edit /></IconButton>
                  <IconButton size="small" color="error"><Delete /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={filteredUsers.length}
        page={page}
        onPageChange={(e,newPage)=>setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={e=>setRowsPerPage(parseInt(e.target.value,10))}
      />

      {/* View Dialog */}
      <Dialog open={openViewDialog} onClose={handleCloseView} fullWidth maxWidth="sm">
        <DialogTitle>
          User Details
          <IconButton onClick={handleCloseView} sx={{ position: 'absolute', right: 8, top: 8 }}><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {viewUser && (
            <Grid container spacing={2}>
              <Grid item xs={12}><Typography><strong>Name:</strong> {viewUser.user_name}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Employee:</strong> {viewUser.emp_name||'–'}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Role:</strong> {viewUser.user_role}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Email:</strong> {viewUser.emp_cemail||'–'}</Typography></Grid>
              <Grid item xs={12}><Typography><strong>Last Login:</strong> {viewUser.last_login?new Date(viewUser.last_login).toLocaleString():'Never'}</Typography></Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseView}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
          <DialogContent dividers>
            {error && <Alert severity="error" sx={{ mb:2 }}>{error}</Alert>}
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Autocomplete
                  options={employees}
                  getOptionLabel={opt => opt.emp_name + ' (' + (opt.emp_cemail||opt.emp_pemail) + ')'}
                  value={employees.find(emp => emp.employee_id === formData.emp_id) || null}
                  onChange={(e,val) => {
                    if (val) {
                      setFormData({
                        ...formData,
                        emp_id: val.employee_id,
                        user_name: val.emp_name
                      });
                    } else {
                      setFormData({...formData, emp_id:'', user_name:''});
                    }
                  }}
                  renderInput={params => <TextField {...params} label="Search Employee" required />}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel id="Role-label" sx={{ background: '#fff', px: 0.5 }}>Role</InputLabel>
                  <Select labelId= "Role-label" label="Role" value={formData.user_role} onChange={e=>setFormData({...formData,user_role:e.target.value})} required>
                    <MenuItem value="Admin">Admin</MenuItem>
                    <MenuItem value="Principal">Principal</MenuItem>
                    <MenuItem value="Employee">Employee</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              {/* <Grid item xs={12}>
                <TextField
                  fullWidth
                  type="password"
                  label={editingUser?"New Password (leave blank)":"Password"}
                  value={formData.password}
                  onChange={e=>setFormData({...formData,password:e.target.value})}
                  required={!editingUser}
                  helperText={editingUser?"Leave blank to keep current":''}
                />
              </Grid> */}
              <Grid item xs={12}>
               <TextField
    fullWidth
    type={showPassword ? 'text' : 'password'}
    label={editingUser ? 'New Password (leave blank)' : 'Password'}
    value={formData.password}
    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
    required={!editingUser}
    helperText={editingUser ? 'Leave blank to keep current' : ''}
    InputProps={{
      endAdornment: (
        <InputAdornment position="end">
          <IconButton onClick={() => setShowPassword((prev) => !prev)} edge="end">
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
    onChange={(e) => setConfirmPassword(e.target.value)}
    required={!editingUser}
    error={confirmPassword !== '' && confirmPassword !== formData.password}
    helperText={
      confirmPassword !== '' && confirmPassword !== formData.password
        ? 'Passwords do not match'
        : ''
    }
    InputProps={{
      endAdornment: (
        <InputAdornment position="end">
          <IconButton onClick={() => setShowConfirmPassword((prev) => !prev)} edge="end">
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
            <Button type="submit" variant="contained" disabled={loading}>{loading?'Saving...':editingUser?'Update':'Create'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Users;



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
//   Avatar,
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
//   SupervisorAccount,
//   Lock,
// } from '@mui/icons-material';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Users = () => {
//   const [users, setUsers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [filteredUsers, setFilteredUsers] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [openDialog, setOpenDialog] = useState(false);
//   const [editingUser, setEditingUser] = useState(null);
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const { user } = useAuth();

//   const [formData, setFormData] = useState({
//     user_name: '',
//     emp_id: '',
//     user_role: 'Employee',
//     password: '',
//   });

//   useEffect(() => {
//     fetchUsers();
//     fetchEmployees();
//   }, []);

//   useEffect(() => {
//     const filtered = users.filter(u =>
//       u.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//       u.user_role.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_cemail || '').toLowerCase().includes(searchTerm.toLowerCase())
//     );
//     setFilteredUsers(filtered);
//   }, [users, searchTerm]);

//   const fetchUsers = async () => {
//     try {
//       setLoading(true);
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/users');
//       setUsers(response.data);
//     } catch (error) {
//       setError('Failed to fetch users');
//       console.error('Error:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchEmployees = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
//       setEmployees(response.data);
//     } catch (error) {
//       console.error('Error fetching employees:', error);
//     }
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       setLoading(true);
//       setError('');

//       if (editingUser) {
//         const updateData = { ...formData };
//         if (!updateData.password) {
//           delete updateData.password; // Don't update password if empty
//         }
//         await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/users/${editingUser.user_id}`, updateData);
//       } else {
//         await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/users', formData);
//       }

//       setOpenDialog(false);
//       setEditingUser(null);
//       resetForm();
//       fetchUsers();
//     } catch (error) {
//       setError(error.response?.data?.error || 'Failed to save user');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEdit = (userItem) => {
//     setEditingUser(userItem);
//     setFormData({
//       user_name: userItem.user_name || '',
//       emp_id: userItem.emp_id || '',
//       user_role: userItem.user_role || 'Employee',
//       password: '', // Don't pre-fill password
//     });
//     setOpenDialog(true);
//   };

//   const resetForm = () => {
//     setFormData({
//       user_name: '',
//       emp_id: '',
//       user_role: 'Employee',
//       password: '',
//     });
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingUser(null);
//     setError('');
//     resetForm();
//   };

//   const getRoleColor = (role) => {
//     switch (role) {
//       case 'Admin': return 'error';
//       case 'Principal': return 'warning';
//       case 'Employee': return 'primary';
//       default: return 'default';
//     }
//   };

//   const handleExportCSV = () => {
//     const csvContent = [
//       ['User Name', 'Employee Name', 'Role', 'Email', 'Last Login', 'Created Date'],
//       ...filteredUsers.map(u => [
//         u.user_name,
//         u.emp_name || '',
//         u.user_role,
//         u.emp_cemail || '',
//         u.last_login ? new Date(u.last_login).toLocaleString() : 'Never',
//         new Date(u.cdt).toLocaleDateString()
//       ])
//     ].map(row => row.join(',')).join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'users.csv';
//     a.click();
//   };

//   const canEdit = user?.role === 'Admin';
//   const canCreate = user?.role === 'Admin';

//   // Only show if user is Admin
//   if (user?.role !== 'Admin') {
//     return (
//       <Box>
//         <Alert severity="warning">
//           You don't have permission to access this page.
//         </Alert>
//       </Box>
//     );
//   }

//   return (
//     <Box>
//       <Typography variant="h4" gutterBottom>
//         User Management
//       </Typography>
//       <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
//         Manage user accounts and permissions
//       </Typography>

//       {/* Action Bar */}
//       <Card sx={{ mb: 3 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 placeholder="Search users..."
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 InputProps={{
//                   startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                 }}
//               />
//             </Grid>
//             <Grid item xs={12} md={8}>
//               <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
//                 <Button startIcon={<FilterList />} variant="outlined">
//                   FILTERS
//                 </Button>
//                 <Button startIcon={<Clear />} variant="outlined">
//                   CLEAR
//                 </Button>
//                 <Button
//                   startIcon={<FileDownload />}
//                   variant="outlined"
//                   onClick={handleExportCSV}
//                 >
//                   EXPORT CSV
//                 </Button>
//                 {canCreate && (
//                   <Button
//                     startIcon={<Add />}
//                     variant="contained"
//                     onClick={() => setOpenDialog(true)}
//                   >
//                     ADD USER
//                   </Button>
//                 )}
//               </Box>
//             </Grid>
//           </Grid>
//         </CardContent>
//       </Card>

//       {/* User Count */}
//       <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//         Showing {filteredUsers.length} of {users.length} users
//       </Typography>

//       {/* Users Table */}
//       <Card>
//         <TableContainer>
//           <Table>
//             <TableHead>
//               <TableRow>
//                 <TableCell>User</TableCell>
//                 <TableCell>Employee</TableCell>
//                 <TableCell>Role</TableCell>
//                 <TableCell>Email</TableCell>
//                 <TableCell>Last Login</TableCell> 
//                 <TableCell>Actions</TableCell>
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {filteredUsers
//                 .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                 .map((userItem) => (
//                   <TableRow key={userItem.user_id}>
//                     <TableCell>
//                       <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                         <Avatar sx={{ bgcolor: 'primary.main' }}>
//                           {userItem.user_name.charAt(0)}
//                         </Avatar>
//                         <Typography variant="body2">
//                           {userItem.user_name}
//                         </Typography>
//                       </Box>
//                     </TableCell>
//                     <TableCell>
//                       <Typography variant="body2">
//                         {userItem.emp_name || 'Not linked'}
//                       </Typography>
//                     </TableCell>
//                     <TableCell>
//                       <Chip
//                         label={userItem.user_role}
//                         color={getRoleColor(userItem.user_role)}
//                         size="small"
//                         icon={<SupervisorAccount />}
//                       />
//                     </TableCell>
//                     <TableCell>
//                       <Typography variant="body2" color="text.secondary">
//                         {userItem.last_login 
//                           ? new Date(userItem.last_login).toLocaleString()
//                           : 'Never'
//                         }
//                       </Typography>
//                     </TableCell>
//                     <TableCell>
//                       <Chip
//                         label="Active"
//                         color="success"
//                         size="small"
//                       />
//                     </TableCell>
//                     <TableCell>
//                       <Box sx={{ display: 'flex', gap: 1 }}>
//                         <IconButton size="small">
//                           <Visibility fontSize="small" />
//                         </IconButton>
//                         {canEdit && (
//                           <IconButton size="small" onClick={() => handleEdit(userItem)}>
//                             <Edit fontSize="small" />
//                           </IconButton>
//                         )}
//                         <IconButton size="small" color="warning">
//                           <Lock fontSize="small" />
//                         </IconButton>
//                         {canCreate && (
//                           <IconButton size="small" color="error">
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
//           count={filteredUsers.length}
//           page={page}
//           onPageChange={(e, newPage) => setPage(newPage)}
//           rowsPerPage={rowsPerPage}
//           onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//         />
//       </Card>

//       {/* Add/Edit User Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>
//             {editingUser ? 'Edit User' : 'Add New User'}
//           </DialogTitle>
//           <DialogContent>
//             {error && (
//               <Alert severity="error" sx={{ mb: 2 }}>
//                 {error}
//               </Alert>
//             )}
//             <Grid container spacing={2} sx={{ mt: 1 }}>
//               <Grid item xs={12}>
//                 <TextField
//                   fullWidth
//                   label="User Name"
//                   value={formData.user_name}
//                   onChange={(e) => setFormData({ ...formData, user_name: e.target.value })}
//                   required
//                 />
//               </Grid>
//               {/* <Grid item xs={12}>
//                 <FormControl fullWidth>
//                   <InputLabel>Link Employee</InputLabel>
//                   <Select
//                     value={formData.emp_id}
//                     onChange={(e) => {
//                       const selectedEmployee = employees.find(emp => emp.employee_id === e.target.value);
//                       setFormData({ 
//                         ...formData, 
//                         emp_id: e.target.value,
//                         user_name: selectedEmployee ? selectedEmployee.emp_name : formData.user_name
//                       });
//                     }}
//                     required
//                   >
//                     {employees.map((employee) => (
//                       <MenuItem key={employee.employee_id} value={employee.employee_id}>
//                         {employee.emp_name} - {employee.emp_cemail}
//                       </MenuItem>
//                     ))}
//                   </Select>
//                 </FormControl>
//               </Grid> */}
//               <Grid item xs={12}>
//                 <FormControl fullWidth>
//                   <InputLabel>Role</InputLabel>
//                   <Select
//                     value={formData.user_role}
//                     onChange={(e) => setFormData({ ...formData, user_role: e.target.value })}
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
//                   label={editingUser ? "New Password (leave blank to keep current)" : "Password"}
//                   type="password"
//                   value={formData.password}
//                   onChange={(e) => setFormData({ ...formData, password: e.target.value })}
//                   required={!editingUser}
//                   helperText={editingUser ? "Leave blank to keep current password" : ""}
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
//     </Box>
//   );
// };

// export default Users;