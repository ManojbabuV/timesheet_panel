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
//   Paper,
//   TablePagination,
//   Alert,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   IconButton,
//   Autocomplete,
//   Tooltip,
//   CircularProgress,
//   Snackbar,
//   Menu,
//   ListItemIcon,
//   ListItemText,
//   Divider,
//   Stack,
//   Badge,
//   InputAdornment,
//   List,
//   ListItem,
// } from '@mui/material'
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   Edit,
//   Delete,
//   Work,
//   MoreVert,
//   History,
//   Assignment,
//   Schedule,
//   AttachMoney,
//   People,
//   Close,
//   Code,
//   CreateNewFolder,
//   Archive,
// } from '@mui/icons-material';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Projects = () => {
//   const [projects, setProjects] = useState([]);
//   const [customers, setCustomers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [users, setUsers] = useState([]);
//   const [filteredProjects, setFilteredProjects] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [openDialog, setOpenDialog] = useState(false);
//   const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
//   const [openHistoryDialog, setOpenHistoryDialog] = useState(false);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [editingProject, setEditingProject] = useState(null);
//   const [deletingProject, setDeletingProject] = useState(null);
//   const [projectHistory, setProjectHistory] = useState({ codeHistory: [], recordTracking: [] });
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
//   const [anchorEl, setAnchorEl] = useState(null);
//   const [selectedProject, setSelectedProject] = useState(null);
//   const [generatedJobCode, setGeneratedJobCode] = useState('');
//   const [previousCodes, setPreviousCodes] = useState([]);
//   const [isJobCodeEditable, setIsJobCodeEditable] = useState(false);
//   const [existingProjects, setExistingProjects] = useState([]);
//   const [selectedExistingProject, setSelectedExistingProject] = useState(null);
//   const [isManualJobName, setIsManualJobName] = useState(false); // New state for manual input mode
//   const [openFilterDialog, setOpenFilterDialog] = useState(false);
//   const [filters, setFilters] = useState({
//     status: '',
//     customer: ''
//   });
//   const { user } = useAuth();
  
//   const [formData, setFormData] = useState({
//     job_name: '',
//     customer_id: '',
//     p_manager_id: '',
//     p_assigned_emp: [],
//     p_total_cost: 0,
//     p_total_hours: 0,
//     status: 'Open',
//     job_code: '', 
//   });

//   useEffect(() => {
//     fetchProjects();
//     fetchCustomers();
//     fetchEmployees();
//     fetchUsers();
//   }, []);

//   useEffect(() => {
//     let filtered = projects.filter(project =>
//       project.job_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       project.cust_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (project.pro_code?.code || '').toLowerCase().includes(searchTerm.toLowerCase())
//     );
//     // Apply status filter
//     if (filters.status) {
//       filtered = filtered.filter(project => project.status === filters.status);
//     }
//     // Apply customer filter
//     if (filters.customer) {
//       filtered = filtered.filter(project => String(project.customer_id) === String(filters.customer));
//     }
//     setFilteredProjects(filtered);
//   }, [projects, searchTerm, filters]);

//   // Fetch existing projects for job name suggestions
//   useEffect(() => {
//     if (formData.job_name && formData.job_name.length >= 2 && !isManualJobName) {
//       fetchExistingProjects(formData.job_name);
//     } else {
//       setExistingProjects([]);
//       setSelectedExistingProject(null);
//     }
//   }, [formData.job_name, isManualJobName]);

//   // Auto-generate job code when customer is selected
//   useEffect(() => {
//     if (formData.customer_id && formData.job_name && !editingProject && !isJobCodeEditable && !selectedExistingProject) {
//       generateJobCode(formData.customer_id, formData.job_name);
//     }
//   }, [formData.customer_id, formData.job_name, editingProject, isJobCodeEditable, selectedExistingProject]);

//   // Fetch previous codes when customer/job name changes
//   useEffect(() => {
//     if (formData.customer_id && formData.job_name.trim() && !selectedExistingProject) {
//       fetchPreviousCodes(formData.customer_id, formData.job_name.trim());
//     } else {
//       setPreviousCodes([]);
//     }
//   }, [formData.customer_id, formData.job_name, selectedExistingProject]);

//   const fetchProjects = async () => {
//     setLoading(true);
//     try {
//       const { data } = await axios.get(
//         'https://25770bzk-5006.inc1.devtunnels.ms/api/projects'
//       );
//       setProjects(Array.isArray(data) ? data : []);
//     } catch (err) {
//       const message = err.response?.data?.error || 'Failed to fetch projects';
//       showSnackbar(message, 'error');
//       console.error('Error fetching projects:', err);
//       setProjects([]);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchExistingProjects = async (jobNameQuery) => {
//     try {
//       const response = await axios.get(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/search-by-name?q=${encodeURIComponent(jobNameQuery)}`);
//       setExistingProjects(response.data || []);
//     } catch (error) {
//       console.error('Error fetching existing projects:', error);
//       setExistingProjects([]);
//     }
//   };

//   const generateJobCode = async (customerId, jobName) => {
//     if (!customerId || !jobName.trim()) {
//       setGeneratedJobCode('');
//       return;
//     }

//     try {
//       const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/projects/generate-code', {
//         customer_id: customerId,
//         job_name: jobName.trim()
//       });
//       setGeneratedJobCode(response.data.code);
//       setFormData(prev => ({ ...prev, job_code: response.data.code }));
//     } catch (error) {
//       console.error('Error generating job code:', error);
//       setGeneratedJobCode('Auto-generated on save');
//       setFormData(prev => ({ ...prev, job_code: '' }));
//     }
//   };

//   const fetchPreviousCodes = async (customerId, jobName) => {
//     try {
//       const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/projects/previous-codes', {
//         customer_id: customerId,
//         job_name: jobName
//       });
//       setPreviousCodes(response.data.codes || []);
//     } catch (error) {
//       console.error('Error fetching previous codes:', error);
//       setPreviousCodes([]);
//     }
//   };

//   const checkDuplicateProject = async (customerId, jobName) => {
//     try {
//       const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/projects/check-duplicate', {
//         customer_id: customerId,
//         job_name: jobName.trim()
//       });
//       return response.data.exists;
//     } catch (error) {
//       console.error('Error checking duplicate:', error);
//       return false;
//     }
//   };

//   const fetchCustomers = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/customers');
//       setCustomers(response.data);
//     } catch (error) {
//       console.error('Error fetching customers:', error);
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

//   const fetchUsers = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/users');
//       setUsers(response.data.filter(u => u.user_role === 'Principal'));
//     } catch (error) {
//       console.error('Error fetching users:', error);
//     }
//   };

//   const fetchProjectHistory = async (projectId) => {
//     try {
//       const response = await axios.get(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${projectId}/history`);
//       setProjectHistory(response.data);
//     } catch (error) {
//       showSnackbar('Failed to fetch project history', 'error');
//     }
//   };

//   const showSnackbar = (message, severity = 'success') => {
//     setSnackbar({ open: true, message, severity });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       setLoading(true);
//       setError('');

//       // Clone and clean form data
//       const cleanedFormData = { ...formData };

//       // Ensure p_manager_id is null if empty string
//       if (cleanedFormData.p_manager_id === '') {
//         cleanedFormData.p_manager_id = null;
//       }

//       // Clean whitespace from job_name
//       cleanedFormData.job_name = cleanedFormData.job_name?.trim();

//       // Use custom job code if provided, otherwise use generated
//       if (!cleanedFormData.job_code && !isJobCodeEditable) {
//         cleanedFormData.job_code = generatedJobCode;
//       }

//       // Check for duplicate project if creating new
//       if (!editingProject) {
//         const isDuplicate = await checkDuplicateProject(
//           cleanedFormData.customer_id,
//           cleanedFormData.job_name
//         );

//         if (isDuplicate) {
//           setError('A project with this name already exists for the selected customer');
//           return;
//         }
//       }

//       if (editingProject) {
//         await axios.put(
//           `https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${editingProject.project_id}`,
//           cleanedFormData
//         );
//         showSnackbar('Project updated successfully');
//       } else {
//         await axios.post(
//           'https://25770bzk-5006.inc1.devtunnels.ms/api/projects',
//           cleanedFormData
//         );
//         showSnackbar('Project created successfully');
//       }

//       setOpenDialog(false);
//       setEditingProject(null);
//       resetForm();
//       fetchProjects();
//     } catch (error) {
//       setError(error.response?.data?.error || 'Failed to save project');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = async () => {
//     if (!deletingProject) return;

//     try {
//       setLoading(true);
//       await axios.delete(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${deletingProject.project_id}`);
//       showSnackbar('Project deleted successfully');
//       setOpenDeleteDialog(false);
//       setDeletingProject(null);
//       fetchProjects();
//     } catch (error) {
//       // If deletion is blocked due to timesheets, offer to archive
//       if (error.response && error.response.data && error.response.data.error &&
//           error.response.data.error.includes('archive')) {
//         showSnackbar('Project has timesheets. Archiving instead...', 'warning');
//         await handleArchive(deletingProject);
//         setOpenDeleteDialog(false);
//         setDeletingProject(null);
//       } else if (error.response && error.response.data && error.response.data.error) {
//         showSnackbar(error.response.data.error, 'error');
//       } else {
//         showSnackbar('Failed to delete project', 'error');
//       }
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Archive handler: set status to Archived
//   const handleArchive = async (project) => {
//     if (!project) return;
//     try {
//       setLoading(true);
//       await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${project.project_id}`, {
//         ...project,
//         status: 'Archived'
//       });
//       showSnackbar('Project archived successfully', 'info');
//       fetchProjects();
//     } catch (error) {
//       showSnackbar('Failed to archive project', 'error');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEdit = (project) => {
//     setEditingProject(project);
//     setFormData({
//       job_name: project.job_name || '',
//       customer_id: project.customer_id || '',
//       p_manager_id: project.p_manager_id || '',
//       p_assigned_emp: project.p_assigned_emp || [],
//       p_total_cost: project.p_total_cost || 0,
//       p_total_hours: project.p_total_hours || 0,
//       status: project.status || 'Open',
//       job_code: project.pro_code?.code || '',
//     });
//     setGeneratedJobCode(project.pro_code?.code || '');
//     setIsJobCodeEditable(true); // Allow editing existing job code
//     setIsManualJobName(true); // Set manual mode when editing
//     setOpenDialog(true);
//     handleMenuClose();
//   };

//   const handleHistory = async (project) => {
//     setSelectedProject(project); 
//     await fetchProjectHistory(project.project_id);
//     setOpenHistoryDialog(true);
//     handleMenuClose();
//   };

//   const handleDeleteClick = (project) => {
//     setDeletingProject(project);
//     setOpenDeleteDialog(true);
//     handleMenuClose();
//   };

//   const handleExistingProjectSelect = (project) => {
//     setSelectedExistingProject(project);
//     setFormData({
//       ...formData,
//       job_name: project.job_name,
//       customer_id: project.customer_id,
//       job_code: project.pro_code?.code || ''
//     });
//     setGeneratedJobCode(project.pro_code?.code || '');
//     setIsJobCodeEditable(true);
//     setIsManualJobName(false);
//   };

//   const handleJobNameChange = (event, newValue, reason) => {
//     if (reason === 'input') {
//       // User is typing
//       setFormData({ ...formData, job_name: newValue });
//       setSelectedExistingProject(null);
//     } else if (reason === 'selectOption') {
//       // User selected an option
//       handleExistingProjectSelect(newValue);
//     } else if (reason === 'clear') {
//       // User cleared the field
//       setFormData({ ...formData, job_name: '' });
//       setSelectedExistingProject(null);
//       setIsManualJobName(false);
//     }
//   };

//   const toggleManualMode = () => {
//     setIsManualJobName(true);
//     setExistingProjects([]);
//     setSelectedExistingProject(null);
//   };

//   const resetForm = () => {
//     setFormData({
//       job_name: '',
//       customer_id: '',
//       p_manager_id: '',
//       p_assigned_emp: [],
//       p_total_cost: 0,
//       p_total_hours: 0,
//       status: 'Open',
//       job_code: '',
//     });
//     setGeneratedJobCode('');
//     setPreviousCodes([]);
//     setIsJobCodeEditable(false);
//     setExistingProjects([]);
//     setSelectedExistingProject(null);
//     setIsManualJobName(false);
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingProject(null);
//     setError('');
//     resetForm();
//   };

//   const handleView = (project) => {
//     setSelectedProject(project);
//     setOpenViewDialog(true);
//     handleMenuClose();
//   };

//   const handleCloseView = () => {
//     setOpenViewDialog(false);
//     setSelectedProject(null);
//   };

//   const handleMenuClick = (event, project) => {
//     setAnchorEl(event.currentTarget);
//     setSelectedProject(project);
//   };

//   const handleMenuClose = () => {
//     setAnchorEl(null);
//     // Do not clear selectedProject here, so the View dialog can show the correct data
//   };

//   const getStatusColor = (status) => {
//     switch (status) {
//       case 'Open': return 'primary';
//       case 'In-progress': return 'warning';
//       case 'Completed': return 'success';
//       default: return 'default';
//     }
//   };

//   const handleEmployeeAssignment = (selectedEmployees) => {
//     const assignedEmp = selectedEmployees.map(emp => ({
//       employeeId: emp.employee_id,
//       employeeName: emp.emp_name,
//       perHourCharge: emp.per_hours || 0,
//       hours: 0,
//       empAmount: 0,
//     }));
//     setFormData({ ...formData, p_assigned_emp: assignedEmp });
//   };

//   const updateEmployeeHours = (index, hours) => {
//     const updatedEmp = [...formData.p_assigned_emp];
//     updatedEmp[index].hours = parseFloat(hours) || 0;
//     updatedEmp[index].empAmount = updatedEmp[index].perHourCharge * updatedEmp[index].hours;
    
//     const totalCost = updatedEmp.reduce((sum, emp) => sum + emp.empAmount, 0);
//     const totalHours = updatedEmp.reduce((sum, emp) => sum + emp.hours, 0);
    
//     setFormData({ 
//       ...formData, 
//       p_assigned_emp: updatedEmp,
//       p_total_cost: totalCost,
//       p_total_hours: totalHours,
//     });
//   };

//   const exportToCSV = () => {
//     const csvData = filteredProjects.map(project => ({
//       'Job Name': project.job_name,
//       'Job Code': project.pro_code?.code || 'N/A',
//       'Customer': project.cust_name || 'N/A',
//       'Status': project.status,
//       'Total Cost': project.p_total_cost || 0,
//       'Total Hours': project.p_total_hours || 0,
//       'Assigned Employees': Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp.length : 0,
//     }));

//     const csvContent = [
//       Object.keys(csvData[0]).join(','),
//       ...csvData.map(row => Object.values(row).join(','))
//     ].join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'projects.csv';
//     a.click();
//     window.URL.revokeObjectURL(url);
//   };

//   const clearFilters = () => {
//     setFilters({ status: '', customer: '' });
//     setSearchTerm('');
//     setFilteredProjects(projects); // Reset filtered list
//   };

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Admin';
//   const canDelete = user?.role === 'Admin';

//   return (
//     <Box>   
//       {/* Action Bar */}
//       <Card sx={{ mb: 3 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 placeholder="Search projects..."
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 InputProps={{
//                   startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                 }}
//               />
//             </Grid>
//             <Grid item xs={12} md={8}>
//               <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
//                 <Button 
//                   startIcon={<FilterList />} 
//                   variant="outlined"
//                   onClick={() => setOpenFilterDialog(true)}
//                 >
//                   FILTERS
//                   {(filters.status || filters.customer) && (
//                     <>
//                       {filters.status && <Chip label={filters.status} size="small" sx={{ ml: 1 }} />}
//                       {filters.customer && <Chip label={(() => {
//                         const c = customers.find(cu => String(cu.customer_id) === String(filters.customer));
//                         return c ? c.cust_name : filters.customer;
//                       })()} size="small" sx={{ ml: 1 }} />}
//                     </>
//                   )}
//                 </Button>
//                 <Button 
//                   startIcon={<Clear />} 
//                   variant="outlined"
//                   onClick={clearFilters}
//                 >
//                   CLEAR
//                 </Button>
//                 <Button 
//                   startIcon={<FileDownload />} 
//                   variant="outlined"
//                   onClick={exportToCSV}
//                 >
//                   EXPORT CSV
//                 </Button>
//                 {canCreate && (
//                   <Button
//                     startIcon={<Add />}
//                     variant="contained"
//                     onClick={() => setOpenDialog(true)}
//                   >
//                     ADD PROJECT
//                   </Button>
//                 )}
//               </Box>
//             </Grid>
//           </Grid>

//           {/* Filter Dialog */}
//           <Dialog open={openFilterDialog} onClose={() => setOpenFilterDialog(false)} maxWidth="xs" fullWidth>
//             <DialogTitle>Filter Projects</DialogTitle>
//             <DialogContent dividers>
//               <Grid container spacing={2}>
//                 <Grid item xs={12}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel>Status</InputLabel>
//                     <Select
//                       value={filters.status}
//                       onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
//                       label="Status"
//                     >
//                       <MenuItem value="">All Statuses</MenuItem>
//                       <MenuItem value="Open">Open</MenuItem>
//                       <MenuItem value="In-progress">In Progress</MenuItem>
//                       <MenuItem value="Completed">Completed</MenuItem>
//                     </Select>
//                   </FormControl>
//                 </Grid>
//                 <Grid item xs={12}>
//                   <FormControl fullWidth size="small">
//                     <InputLabel>Customer</InputLabel>
//                     <Select
//                       value={filters.customer}
//                       onChange={e => setFilters(f => ({ ...f, customer: e.target.value }))}
//                       label="Customer"
//                     >
//                       <MenuItem value="">All Customers</MenuItem>
//                       {customers.map((customer) => (
//                         <MenuItem key={customer.customer_id} value={customer.customer_id}>
//                           {customer.cust_name}
//                         </MenuItem>
//                       ))}
//                     </Select>
//                   </FormControl>
//                 </Grid>
//               </Grid>
//             </DialogContent>
//             <DialogActions>
//               <Button onClick={() => setOpenFilterDialog(false)}>Close</Button>
//               <Button onClick={() => { setFilters({ status: '', customer: '' }); setOpenFilterDialog(false); }}>Clear</Button>
//             </DialogActions>
//           </Dialog>
//         </CardContent>
//       </Card>

//       {/* Project Stats */}
//       <Grid container spacing={2} sx={{ mb: 3 }}>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <Work color="primary" />
//                 <Box>
//                   <Typography variant="h6">{projects.length}</Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     Total Projects
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <Schedule color="warning" />
//                 <Box>
//                   <Typography variant="h6">
//                     {projects.filter(p => p.status === 'In-progress').length}
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     In Progress
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <Assignment color="success" />
//                 <Box>
//                   <Typography variant="h6">
//                     {projects.filter(p => p.status === 'Completed').length}
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     Completed
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <AttachMoney color="info" />
//                 <Box>
//                   <Typography variant="h6">
//                     {'$' +
//                       (projects && Array.isArray(projects)
//                         ? projects
//                             .reduce(
//                               (sum, p) =>
//                                 sum + (parseFloat(p.p_total_cost) || 0),
//                               0
//                             )
//                             .toFixed(0)
//                         : '0')}
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     Total Value
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//       </Grid>

//       {/* Project Count */}
//       <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//         Showing {filteredProjects.length} of {projects.length} projects
//       </Typography>

//       {/* Projects Table */}
//       <Card>
//         <TableContainer>
//           <Table component={Paper} sx={{ maxHeight: 400, overflowY: 'auto' }}>
//             <TableHead>
//               <TableRow>
//                 <TableCell>Job name</TableCell>
//                 <TableCell>Job Code</TableCell>
//                 <TableCell>Customer</TableCell>
//                 <TableCell>Status</TableCell>
//                 <TableCell>Total Cost</TableCell>
//                 <TableCell>Total Hours</TableCell>
//                 <TableCell>Employees</TableCell>
//                 <TableCell>Actions</TableCell>
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {loading ? (
//                 <TableRow>
//                   <TableCell colSpan={8} align="center">
//                     <CircularProgress />
//                   </TableCell>
//                 </TableRow>
//               ) : filteredProjects.length === 0 ? (
//                 <TableRow>
//                   <TableCell colSpan={8} align="center">
//                     <Typography variant="body2" color="text.secondary">
//                       No projects found
//                     </Typography>
//                   </TableCell>
//                 </TableRow>
//               ) : (
//                 filteredProjects
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((project) => (
//                     <TableRow key={project.project_id} hover>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <Work color="primary" />
//                           <Box>
//                             <Typography variant="body2" fontWeight="medium">
//                               {project.job_name}
//                             </Typography>
//                             <Typography variant="caption" color="text.secondary">
//                               Created {new Date(project.cdt).toLocaleDateString()}
//                             </Typography>
//                           </Box>
//                         </Box>
//                       </TableCell>
//                       <TableCell>
//                         <Chip
//                           label={project.pro_code?.code || 'N/A'}
//                           size="small"
//                           variant="outlined"
//                         />
//                       </TableCell>
//                       <TableCell>{project.cust_name || 'N/A'}</TableCell>
//                       <TableCell>
//                         <Chip
//                           label={project.status}
//                           color={getStatusColor(project.status)}
//                           size="small"
//                         />
//                       </TableCell>
//                       <TableCell>
//                         <Typography  variant="body2" fontWeight="medium">
//                           ${project.p_total_cost}
//                         </Typography>
//                       </TableCell>
//                       <TableCell>
//                         <Typography variant="body2">
//                           {project.p_total_hours || 0}h
//                         </Typography>
//                       </TableCell>
//                       <TableCell>
//                         <Badge 
//                           badgeContent={Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp.length : 0}
//                           color="primary"
//                         >
//                           <People />
//                         </Badge>
//                       </TableCell>
//                       <TableCell>
//                         <IconButton
//                           size="small"
//                           onClick={(e) => handleMenuClick(e, project)}
//                         >
//                           <MoreVert />
//                         </IconButton>
//                       </TableCell>
//                     </TableRow>
//                   ))
//               )}
//             </TableBody>
//           </Table>
//         </TableContainer>
//         <TablePagination
//           component="div"
//           count={filteredProjects.length}
//           page={page}
//           onPageChange={(e, newPage) => setPage(newPage)}
//           rowsPerPage={rowsPerPage}
//           onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//         />
//       </Card>

//       {/* Context Menu */}
//       <Menu
//         anchorEl={anchorEl}
//         open={Boolean(anchorEl)}
//         onClose={handleMenuClose}
//       > 
//         <MenuItem onClick={() => handleView(selectedProject)}>
//           <ListItemIcon>
//             <Visibility fontSize="small" />
//           </ListItemIcon>
//           <ListItemText>View Details</ListItemText>
//         </MenuItem>

//         {canEdit && (
//           <MenuItem onClick={() => handleEdit(selectedProject)}>
//             <ListItemIcon>
//               <Edit fontSize="small" />
//             </ListItemIcon>
//             <ListItemText>Edit Project</ListItemText>
//           </MenuItem>
//         )}
//         <MenuItem onClick={() => handleHistory(selectedProject)}>
//           <ListItemIcon>
//             <History fontSize="small" />
//           </ListItemIcon>
//           <ListItemText>View History</ListItemText>
//         </MenuItem>
//         {canDelete && (
//           <>
//             <Divider />
//             <MenuItem onClick={() => handleDeleteClick(selectedProject)} sx={{ color: 'error.main' }}>
//               <ListItemIcon>
//                 <Delete fontSize="small" color="error" />
//               </ListItemIcon>
//               <ListItemText>Delete Project</ListItemText>
//             </MenuItem>
//             <MenuItem onClick={() => handleArchive(selectedProject)} sx={{ color: 'warning.main' }}>
//               <ListItemIcon>
//                 <Archive fontSize="small" color="warning" />
//               </ListItemIcon>
//               <ListItemText>Archive Project</ListItemText>
//             </MenuItem>
//           </>
//         )}
//       </Menu>

//       {/* Add/Edit Project Dialog */} 
//       <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>
//             <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//               {editingProject ? 'Edit Project' : 'Add New Project'}
//               <IconButton onClick={handleCloseDialog}>
//                 <Close />
//               </IconButton>
//             </Box>
//           </DialogTitle>

//           <DialogContent dividers>
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

//             <Grid container spacing={2}>
//               {/* LEFT COLUMN: Core Fields */}
//               <Grid item xs={12} md={6}>
//                 <Grid container spacing={2}>
//                   {/* Updated Job Name Field with Searchable Dropdown */}
//                   <Grid item xs={12}>
//                     <Box sx={{ position: 'relative' }}>
//                       <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
//                         {!isManualJobName && !editingProject && (
//                           <Autocomplete
//                             fullWidth
//                             freeSolo
//                             options={existingProjects}
//                             getOptionLabel={(option) => 
//                               typeof option === 'string' ? option : option.job_name || ''
//                             }
//                             value={selectedExistingProject || formData.job_name}
//                             onInputChange={handleJobNameChange}
//                             onChange={(event, newValue) => {
//                               if (newValue && typeof newValue === 'object') {
//                                 handleExistingProjectSelect(newValue);
//                               }
//                             }}
//                             renderOption={(props, option) => (
//                               <Box component="li" {...props}>
//                                 <Box sx={{ flexGrow: 1 }}>
//                                   <Typography variant="body2" fontWeight="medium">
//                                     {option.job_name}
//                                   </Typography>
//                                   <Typography variant="caption" color="text.secondary">
//                                     Code: {option.pro_code?.code || 'N/A'} | 
//                                     Customer: {option.cust_name} | 
//                                     Status: {option.status}
//                                   </Typography>
//                                 </Box>
//                               </Box>
//                             )}
//                             renderInput={(params) => (
//                               <TextField
//                                 {...params}
//                                 label="Job Name"
//                                 required
//                                 size="small"
//                                 InputProps={{
//                                   ...params.InputProps,
//                                   endAdornment: (
//                                     <>
//                                       {existingProjects.length > 0 && (
//                                         <InputAdornment position="end">
//                                           <Chip 
//                                             label={`${existingProjects.length} found`} 
//                                             size="small" 
//                                             color="info" 
//                                             variant="outlined" 
//                                           />
//                                         </InputAdornment>
//                                       )}
//                                       {params.InputProps.endAdornment}
//                                     </>
//                                   )
//                                 }}
//                               />
//                             )}
//                             noOptionsText="No existing projects found"
//                             loadingText="Searching projects..."
//                           />
//                         )}
                        
//                         {(isManualJobName || editingProject) && (
//                           <TextField
//                             fullWidth
//                             label="Job Name"
//                             value={formData.job_name}
//                             onChange={(e) => {
//                               setFormData({ ...formData, job_name: e.target.value });
//                               setSelectedExistingProject(null);
//                             }}
//                             required
//                             size="small"
//                           />
//                         )}

//                         {!editingProject && (
//                           <Tooltip title={isManualJobName ? "Switch to search mode" : "Create new project manually"}>
//                             <IconButton
//                               onClick={toggleManualMode}
//                               color={isManualJobName ? "primary" : "default"}
//                               size="small"
//                             >
//                               <CreateNewFolder />
//                             </IconButton>
//                           </Tooltip>
//                         )}
//                       </Box>
                      
//                       {/* Manual Mode Indicator */}
//                       {isManualJobName && !editingProject && (
//                         <Alert 
//                           severity="info" 
//                           sx={{ mb: 1 }}
//                           action={
//                             <IconButton
//                               size="small"
//                               onClick={() => {
//                                 setIsManualJobName(false);
//                                 setFormData({ ...formData, job_name: '' });
//                               }}
//                             >
//                               <Close fontSize="small" />
//                             </IconButton>
//                           }
//                         >
//                           <Typography variant="body2">
//                             Manual mode: Creating new project name
//                           </Typography>
//                         </Alert>
//                       )}
                      
//                       {/* Selected Existing Project Display */}
//                       {selectedExistingProject && (
//                         <Alert 
//                           severity="success" 
//                           sx={{ mb: 1 }}
//                           action={
//                             <IconButton
//                               size="small"
//                               onClick={() => {
//                                 setSelectedExistingProject(null);
//                                 setFormData({ 
//                                   ...formData, 
//                                   job_name: '',
//                                   customer_id: '',
//                                   job_code: ''
//                                 });
//                                 setGeneratedJobCode('');
//                                 setIsManualJobName(false);
//                               }}
//                             >
//                               <Close fontSize="small" />
//                             </IconButton>
//                           }
//                         >
//                           <Typography variant="body2">
//                             Using existing project: <strong>{selectedExistingProject.job_name}</strong>
//                           </Typography>
//                           <Typography variant="caption" display="block">
//                             Code: {selectedExistingProject.pro_code?.code} | 
//                             Customer: {selectedExistingProject.cust_name} | 
//                             Status: {selectedExistingProject.status}
//                           </Typography>
//                         </Alert>
//                       )}
//                     </Box>
//                   </Grid>
                  
//                   <Grid item xs={12}>
//                     <FormControl fullWidth size="small" required>
//                       <InputLabel>Customer</InputLabel>
//                       <Select
//                         value={formData.customer_id}
//                         label="Customer"
//                         onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
//                       >
//                         {customers.map(c => (
//                           <MenuItem key={c.customer_id} value={c.customer_id}>{c.cust_name}</MenuItem>
//                         ))}
//                       </Select>
//                     </FormControl> 
//                   </Grid>

//                   {/* Job Code Field - Now Editable */}
//                   <Grid item xs={12}>
//                     <TextField
//                       fullWidth
//                       size="small"
//                       label="Job Code"
//                       value={formData.job_code}
//                       onChange={e => {
//                         setFormData({ ...formData, job_code: e.target.value });
//                         setIsJobCodeEditable(true);
//                       }}
//                       InputProps={{
//                         endAdornment: (
//                           <InputAdornment position="end">
//                             <Tooltip title="Toggle auto-generation">
//                               <IconButton
//                                 size="small"
//                                 onClick={() => {
//                                   if (isJobCodeEditable) {
//                                     setIsJobCodeEditable(false);
//                                     if (formData.customer_id && formData.job_name && !selectedExistingProject) {
//                                       generateJobCode(formData.customer_id, formData.job_name);
//                                     }
//                                   } else {
//                                     setIsJobCodeEditable(true);
//                                   }
//                                 }}
//                                 disabled={!!selectedExistingProject}
//                               >
//                                 <Code color={isJobCodeEditable ? 'primary' : 'action'} />
//                               </IconButton>
//                             </Tooltip>
//                           </InputAdornment>
//                         )
//                       }}
//                       helperText={
//                         selectedExistingProject 
//                           ? "Using code from selected existing project"
//                           : isJobCodeEditable 
//                           ? "Custom job code (click code icon to auto-generate)" 
//                           : "Auto-generated (click code icon to edit manually)"
//                       }
//                     />
                    
//                     {/* Display current code prominently */}
//                     {formData.job_code && (
//                       <Box sx={{ mt: 1, p: 1, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
//                         <Typography variant="body2" color="primary.main">
//                           <Code fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
//                           Current Code: <strong>{formData.job_code}</strong>
//                         </Typography>
//                         {selectedExistingProject && (
//                           <Typography variant="caption" color="text.secondary" display="block">
//                             From existing project: {selectedExistingProject.job_name}
//                           </Typography>
//                         )}
//                       </Box>
//                     )}
//                   </Grid>

//                   {/* Previous Job Codes Display - Only show when not using existing project */}
//                   {previousCodes.length > 0 && !selectedExistingProject && (
//                     <Grid item xs={12}>
//                       <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
//                         <Typography variant="subtitle2" gutterBottom>
//                           Previous Codes for this Job:
//                         </Typography>
//                         <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
//                           {previousCodes.map((code, index) => (
//                             <Chip
//                               key={index}
//                               label={code}
//                               size="small"
//                               variant="outlined"
//                               color="info"
//                               onClick={() => {
//                                 setFormData({ ...formData, job_code: code });
//                                 setIsJobCodeEditable(true);
//                               }}
//                               sx={{ cursor: 'pointer' }}
//                             />
//                           ))}
//                         </Box>
//                         <Typography variant="caption" color="text.secondary">
//                           Click on any previous code to use it
//                         </Typography>
//                       </Box>
//                     </Grid>
//                   )}

//                   <Grid item xs={12}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Status</InputLabel>
//                       <Select
//                         value={formData.status}
//                         label="Status"
//                         onChange={e => setFormData({ ...formData, status: e.target.value })}
//                       >
//                         <MenuItem value="Open">Open</MenuItem>
//                         <MenuItem value="In-progress">In Progress</MenuItem>
//                         <MenuItem value="Completed">Completed</MenuItem>
//                       </Select>
//                     </FormControl>
//                   </Grid>
//                 </Grid>
//               </Grid>

//               {/* RIGHT COLUMN: Employee Search + Assignment */}
//               <Grid item xs={12} md={6}>
//                 <Typography variant="subtitle1" gutterBottom>
//                   Assign Employees
//                 </Typography>
//                 <Autocomplete
//                   multiple
//                   options={employees}
//                   getOptionLabel={opt => `${opt.emp_name} — ${opt.emp_designation}`}
//                   value={employees.filter(emp =>
//                     formData.p_assigned_emp.some(a => a.employeeId === emp.employee_id)
//                   )}
//                   onChange={(e, newList) => handleEmployeeAssignment(newList)}
//                   renderInput={params => (
//                     <TextField
//                       {...params}
//                       size="small"
//                       placeholder="Search employees..."
//                     />
//                   )}
//                   sx={{ mb: 2 }}
//                 />

//                 {/* Hours Table will update as employees are added */}
//                 <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
//                   <Table size="small" stickyHeader>
//                     <TableHead>
//                       <TableRow>
//                         <TableCell>Employee</TableCell>
//                         <TableCell>Rate/Hour</TableCell>
//                         <TableCell>Hours</TableCell>
//                         <TableCell>Amount</TableCell>
//                       </TableRow>
//                     </TableHead>
//                     <TableBody>
//                       {formData.p_assigned_emp.map((emp, idx) => (
//                         <TableRow key={emp.employeeId}>
//                           <TableCell>{emp.employeeName}</TableCell>
//                           <TableCell>${emp.perHourCharge}</TableCell>
//                           <TableCell>
//                             <TextField
//                               type="number"
//                               size="small"
//                               value={emp.hours}
//                               onChange={e => updateEmployeeHours(idx, e.target.value)}
//                               inputProps={{ min: 0, step: 0.5 }}
//                               sx={{ width: 80 }}
//                             />
//                           </TableCell>
//                           <TableCell>${emp.empAmount}</TableCell>
//                         </TableRow>
//                       ))}
//                     </TableBody>
//                   </Table>
//                 </TableContainer>
//               </Grid>
//             </Grid>

//             {/* BOTTOM ROW: Totals */}
//             <Grid container spacing={2} sx={{ mt: 2 }}>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   label="Total Hours" 
//                   value={formData.p_total_hours}
//                   InputProps={{ readOnly: true }}
//                 />
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   label="Total Cost"
//                   value={`${formData.p_total_cost}`}
//                   InputProps={{ readOnly: true }}
//                 />
//               </Grid>
//             </Grid>
//           </DialogContent>

//           <DialogActions>
//             <Button onClick={handleCloseDialog} variant="outlined">
//               Cancel
//             </Button>
//             <Button
//               type="submit"
//               variant="contained"
//               disabled={loading}
//               startIcon={loading ? <CircularProgress size={20} /> : null}
//             >
//               {editingProject ? 'Update Project' : 'Create Project'}
//             </Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       {/* View Project Dialog */}
//       <Dialog
//         open={openViewDialog}
//         onClose={handleCloseView}
//         maxWidth="md"
//         fullWidth
//       >
//         <DialogTitle>
//           <Box display="flex" alignItems="center" justifyContent="space-between">
//             <Typography variant="h6">
//               Project Details
//             </Typography>
//             <IconButton onClick={handleCloseView}>
//               <Close />
//             </IconButton>
//           </Box>
//         </DialogTitle>

//         <DialogContent dividers>
//           {selectedProject ? (
//             <Grid container spacing={2}>
//               <Grid item xs={12} md={6}>
//                 <Typography><strong>Job Name:</strong> {selectedProject.job_name}</Typography>
//                 <Typography><strong>Job Code:</strong> {selectedProject.pro_code?.code || 'N/A'}</Typography>
//                 <Typography><strong>Customer:</strong> {selectedProject.cust_name}</Typography>
//                 <Typography><strong>Status:</strong> {selectedProject.status}</Typography>
//                 <Typography><strong>Created:</strong> {new Date(selectedProject.cdt).toLocaleString()}</Typography>
//               </Grid>

//               <Grid item xs={12} md={6}>
//                 <Typography><strong>Total Hours:</strong> {selectedProject.p_total_hours || 0}h</Typography>
//                 <Typography><strong>Total Cost:</strong> ${selectedProject.p_total_cost || 0}</Typography>
//                 <Typography><strong> </strong> {
//                   users.find(u => u.user_id === selectedProject.p_manager_id)?.name
//                 }</Typography>  
//                <Typography>
//   <strong>Assigned Employees:</strong>{' '}
//   {Array.isArray(selectedProject.p_assigned_emp) && selectedProject.p_assigned_emp.length > 0
//     ? selectedProject.p_assigned_emp.map((emp, index) => (
//         <span key={emp.employeeId}>
//           {emp.employeeName} ({emp.hours}h @ {emp.perHourCharge}/h = {emp.empAmount})
//           {index !== selectedProject.p_assigned_emp.length - 1 && ', '}
//         </span>
//       ))
//     : <Typography component="span" color="text.secondary">None</Typography>
//   }
// </Typography>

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

//       {/* Delete Confirmation Dialog */}
//       <Dialog
//         open={openDeleteDialog}
//         onClose={() => setOpenDeleteDialog(false)}
//         maxWidth="sm"
//         fullWidth
//       >
//         <DialogTitle>Confirm Delete</DialogTitle>
//         <DialogContent>
//           <Typography>
//             Are you sure you want to delete the project "{deletingProject?.job_name}"?
//           </Typography>
//           <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
//             This action cannot be undone and will permanently remove all project data.
//           </Typography>
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
//           <Button
//             onClick={handleDelete}
//             color="error"
//             variant="contained"
//             disabled={loading}
//             startIcon={loading ? <CircularProgress size={20} /> : null}
//           >
//             Delete
//           </Button>
//         </DialogActions>
//       </Dialog>
 
//       <Dialog
//   open={openHistoryDialog}
//   onClose={() => setOpenHistoryDialog(false)}
//   maxWidth="md"
//   fullWidth
// >
//   <DialogTitle>
//     <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//       <Typography variant="h6">
//         History: {selectedProject?.job_name}
//       </Typography>
//       <IconButton onClick={() => setOpenHistoryDialog(false)}>
//         <Close />
//       </IconButton>
//     </Box>
//   </DialogTitle>

//   <DialogContent dividers>
//     <Box>
//       <Typography variant="subtitle1" gutterBottom>
//         Record Changes
//       </Typography>
//       <TableContainer component={Paper} variant="outlined">
//         <Table size="small">
//           <TableHead>
//             <TableRow>
//               <TableCell>Date</TableCell>
//               <TableCell>Action</TableCell>
//               <TableCell>Field</TableCell>
//               <TableCell>Changed By</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {projectHistory.recordTracking.length > 0 ? (
//               projectHistory.recordTracking.map((tracking, idx) => (
//                 <TableRow key={idx}>
//                   <TableCell>
//                     {new Date(tracking.modifiedAt).toLocaleString()}
//                   </TableCell>
//                   <TableCell>{tracking.method}</TableCell>
//                   <TableCell>
//                     {Object.keys(tracking.changedFields || {}).join(', ') || 'N/A'}
//                   </TableCell>
//                   <TableCell>{tracking.userName}</TableCell>
//                 </TableRow>
//               ))
//             ) : (
//               <TableRow>
//                 <TableCell colSpan={4} align="center">
//                   <Typography variant="body2" color="text.secondary">
//                     No record changes available
//                   </Typography>
//                 </TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>
//     </Box>
//   </DialogContent>

//   <DialogActions>
//     <Button onClick={() => setOpenHistoryDialog(false)}>Close</Button>
//   </DialogActions>
// </Dialog>


//       {/* Snackbar Notifications */}
//       <Snackbar
//         open={snackbar.open}
//         autoHideDuration={6000}
//         onClose={() => setSnackbar({ ...snackbar, open: false })}
//         anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
//       >
//         <Alert
//           onClose={() => setSnackbar({ ...snackbar, open: false })}
//           severity={snackbar.severity}
//           sx={{ width: '100%' }}
//         >
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };

// export default Projects;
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
  Paper,
  TablePagination,
  Alert,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  IconButton,
  Autocomplete,
  Tooltip,
  CircularProgress,
  Snackbar,
  Menu,
  ListItemIcon,
  ListItemText,
  Divider,
  Stack,
  Badge,
  InputAdornment,
  List,
  ListItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material'
import {
  Add,
  Search,
  FilterList,
  Clear,
  FileDownload,
  Visibility,
  Edit,
  Delete,
  Work,
  MoreVert,
  History,
  Assignment,
  Schedule,
  AttachMoney,
  People,
  Close,
  Code,
  CreateNewFolder,
  Archive,
  ExpandMore,
  Timeline,
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

// Base API URL - make this configurable
const API_BASE_URL = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [users, setUsers] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openHistoryDialog, setOpenHistoryDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [projectHistory, setProjectHistory] = useState({ codeHistory: [], recordTracking: [] });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [generatedJobCode, setGeneratedJobCode] = useState('');
  const [previousCodes, setPreviousCodes] = useState([]);
  const [isJobCodeEditable, setIsJobCodeEditable] = useState(false);
  const [existingProjects, setExistingProjects] = useState([]);
  const [selectedExistingProject, setSelectedExistingProject] = useState(null);
  const [isManualJobName, setIsManualJobName] = useState(false);
  const [openFilterDialog, setOpenFilterDialog] = useState(false);
  const [jobCodeHistory, setJobCodeHistory] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    customer: ''
  });
  const { user } = useAuth();
  
  const [formData, setFormData] = useState({
    job_name: '',
    customer_id: '',
    p_manager_id: '',
    p_assigned_emp: [],
    p_total_cost: 0,
    p_total_hours: 0,
    status: 'Open',
    job_code: '', 
  });

  // API helper function with better error handling
  const apiCall = async (method, url, data = null) => {
    try {
      const config = {
        method,
        url: `${API_BASE_URL}${url}`,
        timeout: 10000, // 10 second timeout
        headers: {
          'Content-Type': 'application/json',
        }
      };
      
      if (data) {
        config.data = data;
      }
      
      const response = await axios(config);
      return response.data;
    } catch (error) {
      console.error(`API call failed: ${method} ${url}`, error);
      
      if (error.code === 'ERR_NETWORK') {
        throw new Error('Network error: Unable to connect to server. Please check your connection and try again.');
      } else if (error.response) {
        throw new Error(error.response.data?.error || error.response.data?.message || `Server error: ${error.response.status}`);
      } else {
        throw new Error(error.message || 'An unexpected error occurred');
      }
    }
  };

  useEffect(() => {
    fetchProjects();
    fetchCustomers();
    fetchEmployees();
    fetchUsers();
  }, []);

  useEffect(() => {
    let filtered = projects.filter(project =>
      project.job_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.cust_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (project.pro_code?.code || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (filters.status) {
      filtered = filtered.filter(project => project.status === filters.status);
    }
    if (filters.customer) {
      filtered = filtered.filter(project => String(project.customer_id) === String(filters.customer));
    }
    setFilteredProjects(filtered);
  }, [projects, searchTerm, filters]);

  // Fetch existing projects for job name suggestions
  useEffect(() => {
    if (formData.job_name && formData.job_name.length >= 2 && !isManualJobName) {
      fetchExistingProjects(formData.job_name);
    } else {
      setExistingProjects([]);
      setSelectedExistingProject(null);
    }
  }, [formData.job_name, isManualJobName]);

  // Auto-generate job code when customer is selected
  useEffect(() => {
    if (formData.customer_id && formData.job_name && !editingProject && !isJobCodeEditable && !selectedExistingProject) {
      generateJobCode(formData.customer_id, formData.job_name);
    }
  }, [formData.customer_id, formData.job_name, editingProject, isJobCodeEditable, selectedExistingProject]);

  // Fetch job code history when customer/job name changes
  useEffect(() => {
    if (formData.customer_id && formData.job_name.trim()) {
      fetchJobCodeHistory(formData.customer_id, formData.job_name.trim());
    } else {
      setJobCodeHistory([]);
      setPreviousCodes([]);
    }
  }, [formData.customer_id, formData.job_name]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await apiCall('GET', '/projects');
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      showSnackbar(err.message, 'error');
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchExistingProjects = async (jobNameQuery) => {
    try {
      const data = await apiCall('GET', `/projects/search-by-name?q=${encodeURIComponent(jobNameQuery)}`);
      setExistingProjects(data || []);
    } catch (error) {
      console.error('Error fetching existing projects:', error);
      setExistingProjects([]);
    }
  };

  const fetchJobCodeHistory = async (customerId, jobName) => {
    try {
      const data = await apiCall('POST', '/projects/code-history', {
        customer_id: customerId,
        job_name: jobName.trim()
      });
      
      const history = data.codes || [];
      setJobCodeHistory(history);
      setPreviousCodes(history.map(h => h.code));
    } catch (error) {
      console.error('Error fetching job code history:', error);
      setJobCodeHistory([]);
      setPreviousCodes([]);
    }
  };

  const generateJobCode = async (customerId, jobName) => {
    if (!customerId || !jobName.trim()) {
      setGeneratedJobCode('');
      return;
    }

    try {
      const data = await apiCall('POST', '/projects/generate-code', {
        customer_id: customerId,
        job_name: jobName.trim()
      });
      setGeneratedJobCode(data.code);
      setFormData(prev => ({ ...prev, job_code: data.code }));
    } catch (error) {
      console.error('Error generating job code:', error);
      setGeneratedJobCode('Auto-generated on save');
      setFormData(prev => ({ ...prev, job_code: '' }));
    }
  };

  const checkDuplicateProject = async (customerId, jobName, excludeProjectId = null) => {
    try {
      const data = await apiCall('POST', '/projects/check-duplicate', {
        customer_id: customerId,
        job_name: jobName.trim(),
        exclude_project_id: excludeProjectId
      });
      return data.exists;
    } catch (error) {
      console.error('Error checking duplicate:', error);
      return false;
    }
  };

  const fetchCustomers = async () => {
    try {
      const data = await apiCall('GET', '/customers');
      setCustomers(data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
      setCustomers([]);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await apiCall('GET', '/employees');
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      setEmployees([]);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await apiCall('GET', '/users');
      setUsers((data || []).filter(u => u.user_role === 'Principal'));
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    }
  };

  const fetchProjectHistory = async (projectId) => {
    try {
      const data = await apiCall('GET', `/projects/${projectId}/history`);
      setProjectHistory(data || { codeHistory: [], recordTracking: [] });
    } catch (error) {
      showSnackbar('Failed to fetch project history', 'error');
    }
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleDelete = async () => {
    if (!deletingProject) return;

    try {
      setLoading(true);
      const data = await apiCall('DELETE', `/projects/${deletingProject.project_id}`);
      
      showSnackbar(data.message || 'Project deleted successfully');
      setOpenDeleteDialog(false);
      setDeletingProject(null);
      fetchProjects();
    } catch (error) {
      showSnackbar(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async (project) => {
    if (!project) return;
    try {
      setLoading(true);
      const updateData = {
        ...project,
        status: 'Archived'
      };
      
      await apiCall('PUT', `/projects/${project.project_id}`, updateData);
      showSnackbar('Project archived successfully', 'info');
      fetchProjects();
      handleMenuClose();
    } catch (error) {
      showSnackbar(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleHistory = async (project) => {
    setSelectedProject(project); 
    await fetchProjectHistory(project.project_id);
    setOpenHistoryDialog(true);
    handleMenuClose();
  };

  const handleDeleteClick = (project) => {
    setDeletingProject(project);
    setOpenDeleteDialog(true);
    handleMenuClose();
  };

  const handleExistingProjectSelect = (project) => {
    setSelectedExistingProject(project);
    setFormData({
      ...formData,
      job_name: project.job_name,
      customer_id: project.customer_id,
      job_code: project.pro_code?.code || ''
    });
    setGeneratedJobCode(project.pro_code?.code || '');
    setIsJobCodeEditable(true);
    setIsManualJobName(false);
  };

  const handleJobNameChange = (event, newValue, reason) => {
    if (reason === 'input') {
      setFormData({ ...formData, job_name: newValue });
      setSelectedExistingProject(null);
    } else if (reason === 'selectOption') {
      handleExistingProjectSelect(newValue);
    } else if (reason === 'clear') {
      setFormData({ ...formData, job_name: '' });
      setSelectedExistingProject(null);
      setIsManualJobName(false);
    }
  };

  const toggleManualMode = () => {
    setIsManualJobName(true);
    setExistingProjects([]);
    setSelectedExistingProject(null);
  };

  const resetForm = () => {
    setFormData({
      job_name: '',
      customer_id: '',
      p_manager_id: '',
      p_assigned_emp: [],
      p_total_cost: 0,
      p_total_hours: 0,
      status: 'Open',
      job_code: '',
    });
    setGeneratedJobCode('');
    setPreviousCodes([]);
    setJobCodeHistory([]);
    setIsJobCodeEditable(false);
    setExistingProjects([]);
    setSelectedExistingProject(null);
    setIsManualJobName(false);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingProject(null);
    setError('');
    resetForm();
  };

  const handleView = (project) => {
    setSelectedProject(project);
    setOpenViewDialog(true);
    handleMenuClose();
  };

  const handleCloseView = () => {
    setOpenViewDialog(false);
    setSelectedProject(null);
  };

  const handleMenuClick = (event, project) => {
    setAnchorEl(event.currentTarget);
    setSelectedProject(project);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return 'primary';
      case 'In-progress': return 'warning';
      case 'Completed': return 'success';
      case 'Archived': return 'default';
      default: return 'default';
    }
  };

  const handleEmployeeAssignment = (selectedEmployees) => {
    const assignedEmp = selectedEmployees.map(emp => ({
      employeeId: emp.employee_id,
      employeeName: emp.emp_name,
      perHourCharge: parseFloat(emp.per_hours) || 0,
      hours: 0,
      empAmount: 0,
    }));
    setFormData({ ...formData, p_assigned_emp: assignedEmp });
  };

  const updateEmployeeHours = (index, hours) => {
    const updatedEmp = [...formData.p_assigned_emp];
    const hoursValue = parseFloat(hours) || 0;
    updatedEmp[index].hours = hoursValue;
    updatedEmp[index].empAmount = updatedEmp[index].perHourCharge * hoursValue;
    
    const totalCost = updatedEmp.reduce((sum, emp) => sum + emp.empAmount, 0);
    const totalHours = updatedEmp.reduce((sum, emp) => sum + emp.hours, 0);
    
    setFormData({ 
      ...formData, 
      p_assigned_emp: updatedEmp,
      p_total_cost: totalCost,
      p_total_hours: totalHours,
    });
  };

  // Fixed submit handler with proper data validation
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');

      // Validate required fields
      if (!formData.job_name.trim()) {
        setError('Job name is required');
        return;
      }
      
      if (!formData.customer_id) {
        setError('Customer is required');
        return;
      }

      // Clone and clean form data
      const cleanedFormData = { ...formData };

      // Ensure p_manager_id is null if empty string
      if (cleanedFormData.p_manager_id === '') {
        cleanedFormData.p_manager_id = null;
      }

      // Clean whitespace from job_name
      cleanedFormData.job_name = cleanedFormData.job_name?.trim();

      // Use custom job code if provided, otherwise use generated
      if (!cleanedFormData.job_code && !isJobCodeEditable) {
        cleanedFormData.job_code = generatedJobCode;
      }

      // Ensure employee assignment data is properly formatted
      if (cleanedFormData.p_assigned_emp) {
        cleanedFormData.p_assigned_emp = cleanedFormData.p_assigned_emp.map(emp => ({
          employeeId: parseInt(emp.employeeId) || emp.employeeId,
          employeeName: emp.employeeName || '',
          perHourCharge: parseFloat(emp.perHourCharge) || 0,
          hours: parseFloat(emp.hours) || 0,
          empAmount: parseFloat(emp.empAmount) || 0
        }));
      }

      // Ensure totals are numbers
      cleanedFormData.p_total_cost = parseFloat(cleanedFormData.p_total_cost) || 0;
      cleanedFormData.p_total_hours = parseFloat(cleanedFormData.p_total_hours) || 0;
      cleanedFormData.customer_id = parseInt(cleanedFormData.customer_id);

      // Check for duplicate project if creating new or if job name/customer changed
      if (!editingProject || 
          (editingProject && (editingProject.job_name !== cleanedFormData.job_name || 
                              editingProject.customer_id !== cleanedFormData.customer_id))) {
        const isDuplicate = await checkDuplicateProject(
          cleanedFormData.customer_id,
          cleanedFormData.job_name,
          editingProject?.project_id
        );

        if (isDuplicate) {
          setError('A project with this name already exists for the selected customer');
          return;
        }
      }

      console.log('Submitting data:', cleanedFormData);

      let data;
      if (editingProject) {
        data = await apiCall('PUT', `/projects/${editingProject.project_id}`, cleanedFormData);
        showSnackbar('Project updated successfully');
      } else {
        data = await apiCall('POST', '/projects', cleanedFormData);
        showSnackbar('Project created successfully');
      }

      setOpenDialog(false);
      setEditingProject(null);
      resetForm();
      fetchProjects();
    } catch (error) {
      console.error('Error saving project:', error);
      setError(error.message);
      showSnackbar(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fixed edit handler to properly parse existing data
  const handleEdit = (project) => {
    setEditingProject(project);
    
    // Parse existing employee assignments and ensure proper data types
    const parsedAssignedEmp = Array.isArray(project.p_assigned_emp) 
      ? project.p_assigned_emp.map(emp => ({
          employeeId: emp.employeeId,
          employeeName: emp.employeeName,
          perHourCharge: parseFloat(emp.perHourCharge) || 0,
          hours: parseFloat(emp.hours) || 0,
          empAmount: parseFloat(emp.empAmount) || 0,
        }))
      : [];

    setFormData({
      job_name: project.job_name || '',
      customer_id: project.customer_id || '',
      p_manager_id: project.p_manager_id || '',
      p_assigned_emp: parsedAssignedEmp,
      p_total_cost: parseFloat(project.p_total_cost) || 0,
      p_total_hours: parseFloat(project.p_total_hours) || 0,
      status: project.status || 'Open',
      job_code: project.pro_code?.code || '',
    });
    setGeneratedJobCode(project.pro_code?.code || '');
    setIsJobCodeEditable(true);
    setIsManualJobName(true);
    setOpenDialog(true);
    handleMenuClose();
  };

  const exportToCSV = () => {
    const csvData = filteredProjects.map(project => ({
      'Job Name': project.job_name,
      'Job Code': project.pro_code?.code || 'N/A',
      'Customer': project.cust_name || 'N/A',
      'Status': project.status,
      'Total Cost': project.p_total_cost || 0,
      'Total Hours': project.p_total_hours || 0,
      'Assigned Employees': Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp.length : 0,
    }));

    const csvContent = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projects.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setFilters({ status: '', customer: '' });
    setSearchTerm('');
    setFilteredProjects(projects);
  };

  const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
  const canCreate = user?.role === 'Admin';
  const canDelete = user?.role === 'Admin';

  return (
    <Box>   
      {/* Action Bar */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                placeholder="Search projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <Button 
                  startIcon={<FilterList />} 
                  variant="outlined"
                  onClick={() => setOpenFilterDialog(true)}
                >
                  FILTERS
                  {(filters.status || filters.customer) && (
                    <>
                      {filters.status && <Chip label={filters.status} size="small" sx={{ ml: 1 }} />}
                      {filters.customer && <Chip label={(() => {
                        const c = customers.find(cu => String(cu.customer_id) === String(filters.customer));
                        return c ? c.cust_name : filters.customer;
                      })()} size="small" sx={{ ml: 1 }} />}
                    </>
                  )}
                </Button>
                <Button 
                  startIcon={<Clear />} 
                  variant="outlined"
                  onClick={clearFilters}
                >
                  CLEAR
                </Button>
                <Button 
                  startIcon={<FileDownload />} 
                  variant="outlined"
                  onClick={exportToCSV}
                >
                  EXPORT CSV
                </Button>
                {canCreate && (
                  <Button
                    startIcon={<Add />}
                    variant="contained"
                    onClick={() => setOpenDialog(true)}
                  >
                    ADD PROJECT
                  </Button>
                )}
              </Box>
            </Grid>
          </Grid>

          {/* Filter Dialog */}
          <Dialog open={openFilterDialog} onClose={() => setOpenFilterDialog(false)} maxWidth="xs" fullWidth>
            <DialogTitle>Filter Projects</DialogTitle>
            <DialogContent dividers>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={filters.status}
                      onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                      label="Status"
                    >
                      <MenuItem value="">All Statuses</MenuItem>
                      <MenuItem value="Open">Open</MenuItem>
                      <MenuItem value="In-progress">In Progress</MenuItem>
                      <MenuItem value="Completed">Completed</MenuItem>
                      <MenuItem value="Archived">Archived</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Customer</InputLabel>
                    <Select
                      value={filters.customer}
                      onChange={e => setFilters(f => ({ ...f, customer: e.target.value }))}
                      label="Customer"
                    >
                      <MenuItem value="">All Customers</MenuItem>
                      {customers.map((customer) => (
                        <MenuItem key={customer.customer_id} value={customer.customer_id}>
                          {customer.cust_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpenFilterDialog(false)}>Close</Button>
              <Button onClick={() => { setFilters({ status: '', customer: '' }); setOpenFilterDialog(false); }}>Clear</Button>
            </DialogActions>
          </Dialog>
        </CardContent>
      </Card>

      {/* Project Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Work color="primary" />
                <Box>
                  <Typography variant="h6">{projects.length}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Projects
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Schedule color="warning" />
                <Box>
                  <Typography variant="h6">
                    {projects.filter(p => p.status === 'In-progress').length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    In Progress
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Assignment color="success" />
                <Box>
                  <Typography variant="h6">
                    {projects.filter(p => p.status === 'Completed').length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Completed
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <AttachMoney color="info" />
                <Box>
                  <Typography variant="h6">
                    {'$' +
                      (projects && Array.isArray(projects)
                        ? projects
                            .reduce(
                              (sum, p) =>
                                sum + (parseFloat(p.p_total_cost) || 0),
                              0
                            )
                            .toFixed(0)
                        : '0')}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Value
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Project Count */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Showing {filteredProjects.length} of {projects.length} projects
      </Typography>

      {/* Projects Table */}
      <Card>
        <TableContainer>
          <Table component={Paper} sx={{ maxHeight: 400, overflowY: 'auto' }}>
            <TableHead>
              <TableRow>
                <TableCell>Job name</TableCell>
                <TableCell>Job Code</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Total Cost</TableCell>
                <TableCell>Total Hours</TableCell>
                <TableCell>Employees</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : filteredProjects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Typography variant="body2" color="text.secondary">
                      No projects found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredProjects
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((project) => (
                    <TableRow key={project.project_id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Work color="primary" />
                          <Box>
                            <Typography variant="body2" fontWeight="medium">
                              {project.job_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Created {new Date(project.cdt).toLocaleDateString()}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={project.pro_code?.code || 'N/A'}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{project.cust_name || 'N/A'}</TableCell>
                      <TableCell>
                        <Chip
                          label={project.status}
                          color={getStatusColor(project.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography  variant="body2" fontWeight="medium">
                          ${project.p_total_cost}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {project.p_total_hours || 0}h
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          badgeContent={Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp.length : 0}
                          color="primary"
                        >
                          <People />
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuClick(e, project)}
                        >
                          <MoreVert />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={filteredProjects.length}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
        />
      </Card>

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      > 
        <MenuItem onClick={() => handleView(selectedProject)}>
          <ListItemIcon>
            <Visibility fontSize="small" />
          </ListItemIcon>
          <ListItemText>View Details</ListItemText>
        </MenuItem>

        {canEdit && (
          <MenuItem onClick={() => handleEdit(selectedProject)}>
            <ListItemIcon>
              <Edit fontSize="small" />
            </ListItemIcon>
            <ListItemText>Edit Project</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={() => handleHistory(selectedProject)}>
          <ListItemIcon>
            <History fontSize="small" />
          </ListItemIcon>
          <ListItemText>View History</ListItemText>
        </MenuItem>
        {canDelete && (
          <>
            <Divider />
            <MenuItem onClick={() => handleDeleteClick(selectedProject)} sx={{ color: 'error.main' }}>
              <ListItemIcon>
                <Delete fontSize="small" color="error" />
              </ListItemIcon>
              <ListItemText>Delete Project</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => handleArchive(selectedProject)} sx={{ color: 'warning.main' }}>
              <ListItemIcon>
                <Archive fontSize="small" color="warning" />
              </ListItemIcon>
              <ListItemText>Archive Project</ListItemText>
            </MenuItem>
          </>
        )}
      </Menu>

      {/* Add/Edit Project Dialog */} 
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              {editingProject ? 'Edit Project' : 'Add New Project'}
              <IconButton onClick={handleCloseDialog}>
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>

          <DialogContent dividers>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Grid container spacing={2}>
              {/* LEFT COLUMN: Core Fields */}
              <Grid item xs={12} md={6}>
                <Grid container spacing={2}>
                  {/* Updated Job Name Field with Searchable Dropdown */}
                  <Grid item xs={12}>
                    <Box sx={{ position: 'relative' }}>
                      <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                        {!isManualJobName && !editingProject && (
                          <Autocomplete
                            fullWidth
                            freeSolo
                            options={existingProjects}
                            getOptionLabel={(option) => 
                              typeof option === 'string' ? option : option.job_name || ''
                            }
                            value={selectedExistingProject || formData.job_name}
                            onInputChange={handleJobNameChange}
                            onChange={(event, newValue) => {
                              if (newValue && typeof newValue === 'object') {
                                handleExistingProjectSelect(newValue);
                              }
                            }}
                            renderOption={(props, option) => (
                              <Box component="li" {...props}>
                                <Box sx={{ flexGrow: 1 }}>
                                  <Typography variant="body2" fontWeight="medium">
                                    {option.job_name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Code: {option.pro_code?.code || 'N/A'} | 
                                    Customer: {option.cust_name} | 
                                    Status: {option.status}
                                  </Typography>
                                </Box>
                              </Box>
                            )}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="Job Name"
                                required
                                size="small"
                                InputProps={{
                                  ...params.InputProps,
                                  endAdornment: (
                                    <>
                                      {existingProjects.length > 0 && (
                                        <InputAdornment position="end">
                                          <Chip 
                                            label={`${existingProjects.length} found`} 
                                            size="small" 
                                            color="info" 
                                            variant="outlined" 
                                          />
                                        </InputAdornment>
                                      )}
                                      {params.InputProps.endAdornment}
                                    </>
                                  )
                                }}
                              />
                            )}
                            noOptionsText="No existing projects found"
                            loadingText="Searching projects..."
                          />
                        )}
                        
                        {(isManualJobName || editingProject) && (
                          <TextField
                            fullWidth
                            label="Job Name"
                            value={formData.job_name}
                            onChange={(e) => {
                              setFormData({ ...formData, job_name: e.target.value });
                              setSelectedExistingProject(null);
                            }}
                            required
                            size="small"
                          />
                        )}

                        {!editingProject && (
                          <Tooltip title={isManualJobName ? "Switch to search mode" : "Create new project manually"}>
                            <IconButton
                              onClick={toggleManualMode}
                              color={isManualJobName ? "primary" : "default"}
                              size="small"
                            >
                              <CreateNewFolder />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                      
                      {/* Manual Mode Indicator */}
                      {isManualJobName && !editingProject && (
                        <Alert 
                          severity="info" 
                          sx={{ mb: 1 }}
                          action={
                            <IconButton
                              size="small"
                              onClick={() => {
                                setIsManualJobName(false);
                                setFormData({ ...formData, job_name: '' });
                              }}
                            >
                              <Close fontSize="small" />
                            </IconButton>
                          }
                        >
                          <Typography variant="body2">
                            Manual mode: Creating new project name
                          </Typography>
                        </Alert>
                      )}
                      
                      {/* Selected Existing Project Display */}
                      {selectedExistingProject && (
                        <Alert 
                          severity="success" 
                          sx={{ mb: 1 }}
                          action={
                            <IconButton
                              size="small"
                              onClick={() => {
                                setSelectedExistingProject(null);
                                setFormData({ 
                                  ...formData, 
                                  job_name: '',
                                  customer_id: '',
                                  job_code: ''
                                });
                                setGeneratedJobCode('');
                                setIsManualJobName(false);
                              }}
                            >
                              <Close fontSize="small" />
                            </IconButton>
                          }
                        >
                          <Typography variant="body2">
                            Using existing project: <strong>{selectedExistingProject.job_name}</strong>
                          </Typography>
                          <Typography variant="caption" display="block">
                            Code: {selectedExistingProject.pro_code?.code} | 
                            Customer: {selectedExistingProject.cust_name} | 
                            Status: {selectedExistingProject.status}
                          </Typography>
                        </Alert>
                      )}
                    </Box>
                  </Grid>
                  
                  <Grid item xs={12}>
                    <FormControl fullWidth size="small" required>
                      <InputLabel>Customer</InputLabel>
                      <Select
                        value={formData.customer_id}
                        label="Customer"
                        onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
                      >
                        {customers.map(c => (
                          <MenuItem key={c.customer_id} value={c.customer_id}>{c.cust_name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl> 
                  </Grid>

                  {/* Project Manager Field - ADDED */}
                  <Grid item xs={12}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Project Manager</InputLabel>
                      <Select
                        value={formData.p_manager_id}
                        label="Project Manager"
                        onChange={e => setFormData({ ...formData, p_manager_id: e.target.value })}
                      >
                        <MenuItem value="">No Manager Assigned</MenuItem>
                        {users.map(u => (
                          <MenuItem key={u.user_id} value={u.user_id}>{u.name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Job Code Field - Now Editable */}
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Job Code"
                      value={formData.job_code}
                      onChange={e => {
                        setFormData({ ...formData, job_code: e.target.value });
                        setIsJobCodeEditable(true);
                      }}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <Tooltip title="Toggle auto-generation">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  if (isJobCodeEditable) {
                                    setIsJobCodeEditable(false);
                                    if (formData.customer_id && formData.job_name && !selectedExistingProject) {
                                      generateJobCode(formData.customer_id, formData.job_name);
                                    }
                                  } else {
                                    setIsJobCodeEditable(true);
                                  }
                                }}
                                disabled={!!selectedExistingProject}
                              >
                                <Code color={isJobCodeEditable ? 'primary' : 'action'} />
                              </IconButton>
                            </Tooltip>
                          </InputAdornment>
                        )
                      }}
                      helperText={
                        selectedExistingProject 
                          ? "Using code from selected existing project"
                          : isJobCodeEditable 
                          ? "Custom job code (click code icon to auto-generate)" 
                          : "Auto-generated (click code icon to edit manually)"
                      }
                    />
                    
                    {/* Display current code prominently */}
                    {formData.job_code && (
                      <Box sx={{ mt: 1, p: 1, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
                        <Typography variant="body2" color="primary.main">
                          <Code fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                          Current Code: <strong>{formData.job_code}</strong>
                        </Typography>
                        {selectedExistingProject && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            From existing project: {selectedExistingProject.job_name}
                          </Typography>
                        )}
                      </Box>
                    )}
                  </Grid>

                  {/* Job Code History - Enhanced Display */}
                  {jobCodeHistory.length > 0 && !selectedExistingProject && (
                    <Grid item xs={12}>
                      <Accordion>
                        <AccordionSummary expandIcon={<ExpandMore />}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Timeline color="info" />
                            <Typography variant="subtitle2">
                              Job Code History ({jobCodeHistory.length} versions)
                            </Typography>
                          </Box>
                        </AccordionSummary>
                        <AccordionDetails>
                          <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                            {jobCodeHistory
                              .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
                              .map((codeEntry, index) => (
                              <Box
                                key={index}
                                sx={{
                                  p: 1,
                                  mb: 1,
                                  bgcolor: 'grey.50',
                                  borderRadius: 1,
                                  border: formData.job_code === codeEntry.code ? '2px solid' : '1px solid',
                                  borderColor: formData.job_code === codeEntry.code ? 'primary.main' : 'grey.200',
                                  cursor: 'pointer',
                                  '&:hover': { bgcolor: 'grey.100' }
                                }}
                                onClick={() => {
                                  setFormData({ ...formData, job_code: codeEntry.code });
                                  setIsJobCodeEditable(true);
                                }}
                              >
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <Typography variant="body2" fontWeight="medium">
                                    {codeEntry.code}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={index === 0 ? 'Latest' : `v${jobCodeHistory.length - index}`}
                                    color={index === 0 ? 'success' : 'default'}
                                  />
                                </Box>
                                <Typography variant="caption" color="text.secondary">
                                  Created: {new Date(codeEntry.created_date).toLocaleDateString()} | 
                                  Project ID: {codeEntry.project_id} | 
                                  Status: {codeEntry.status}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                            Click on any code to use it. Latest version is shown first.
                          </Typography>
                        </AccordionDetails>
                      </Accordion>
                    </Grid>
                  )}
 

                  <Grid item xs={12}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Status</InputLabel>
                      <Select
                        value={formData.status}
                        label="Status"
                        onChange={e => setFormData({ ...formData, status: e.target.value })}
                      >
                        <MenuItem value="Open">Open</MenuItem>
                        <MenuItem value="In-progress">In Progress</MenuItem>
                        <MenuItem value="Completed">Completed</MenuItem>
                        <MenuItem value="Archived">Archived</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </Grid>

              {/* RIGHT COLUMN: Employee Search + Assignment */}
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" gutterBottom>
                  Assign Employees
                </Typography>
                <Autocomplete
                  multiple
                  options={employees}
                  getOptionLabel={opt => `${opt.emp_name} — ${opt.emp_designation}`}
                  value={employees.filter(emp =>
                    formData.p_assigned_emp.some(a => a.employeeId === emp.employee_id)
                  )}
                  onChange={(e, newList) => handleEmployeeAssignment(newList)}
                  renderInput={params => (
                    <TextField
                      {...params}
                      size="small"
                      placeholder="Search employees..."
                    />
                  )}
                  sx={{ mb: 2 }}
                />

                {/* Hours Table will update as employees are added */}
                <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>Employee</TableCell>
                        <TableCell>Rate/Hour</TableCell>
                        <TableCell>Hours</TableCell>
                        <TableCell>Amount</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {formData.p_assigned_emp.map((emp, idx) => (
                        <TableRow key={emp.employeeId}>
                          <TableCell>{emp.employeeName}</TableCell>
                          <TableCell>${emp.perHourCharge}</TableCell>
                          <TableCell>
                            <TextField
                              type="number"
                              size="small"
                              value={emp.hours}
                              onChange={e => updateEmployeeHours(idx, e.target.value)}
                              inputProps={{ min: 0, step: 0.5 }}
                              sx={{ width: 80 }}
                            />
                          </TableCell>
                          <TableCell>${emp.empAmount.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>

            {/* BOTTOM ROW: Totals */}
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Total Hours" 
                  value={formData.p_total_hours}
                  InputProps={{ readOnly: true }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Total Cost"
                  value={`${formData.p_total_cost.toFixed(2)}`}
                  InputProps={{ readOnly: true }}
                />
              </Grid>
            </Grid>
          </DialogContent>

          <DialogActions>
            <Button onClick={handleCloseDialog} variant="outlined">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : null}
            >
              {editingProject ? 'Update Project' : 'Create Project'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* View Project Dialog */}
      <Dialog
        open={openViewDialog}
        onClose={handleCloseView}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">
              Project Details
            </Typography>
            <IconButton onClick={handleCloseView}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent dividers>
          {selectedProject ? (
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography><strong>Job Name:</strong> {selectedProject.job_name}</Typography>
                <Typography><strong>Job Code:</strong> {selectedProject.pro_code?.code || 'N/A'}</Typography>
                <Typography><strong>Customer:</strong> {selectedProject.cust_name}</Typography>
                <Typography><strong>Status:</strong> {selectedProject.status}</Typography>
                <Typography><strong>Created:</strong> {new Date(selectedProject.cdt).toLocaleString()}</Typography>
              </Grid>

              <Grid item xs={12} md={6}>
                <Typography><strong>Total Hours:</strong> {selectedProject.p_total_hours || 0}h</Typography>
                <Typography><strong>Total Cost:</strong> ${selectedProject.p_total_cost || 0}</Typography>
                <Typography><strong>Project Manager:</strong> {
                  users.find(u => u.user_id === selectedProject.p_manager_id)?.name || 'Not assigned'
                }</Typography>  
               <Typography>
            <strong>Assigned Employees:</strong>{' '}
            {Array.isArray(selectedProject.p_assigned_emp) && selectedProject.p_assigned_emp.length > 0
              ? selectedProject.p_assigned_emp.map((emp, index) => (
                  <span key={emp.employeeId}>
                    {emp.employeeName} ({emp.hours}h @ ${emp.perHourCharge}/h = ${emp.empAmount})
                    {index !== selectedProject.p_assigned_emp.length - 1 && ', '}
                  </span>
                ))
              : <Typography component="span" color="text.secondary">None</Typography>
            }
          </Typography> 
              </Grid>
            </Grid>
          ) : (
            <Typography>Loading…</Typography>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={handleCloseView}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the project "{deletingProject?.job_name}"?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action cannot be undone. If the project has associated timesheets, it will be archived instead.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button
            onClick={handleDelete}
            color="error"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
 
      {/* Project History Dialog */}
      <Dialog
        open={openHistoryDialog}
        onClose={() => setOpenHistoryDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">
              History: {selectedProject?.job_name}
            </Typography>
            <IconButton onClick={() => setOpenHistoryDialog(false)}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent dividers>
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Record Changes
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Field</TableCell>
                    <TableCell>Changed By</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {projectHistory.recordTracking && projectHistory.recordTracking.length > 0 ? (
                    projectHistory.recordTracking.map((tracking, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          {new Date(tracking.modifiedAt).toLocaleString()}
                        </TableCell>
                        <TableCell>{tracking.method}</TableCell>
                        <TableCell>
                          {Object.keys(tracking.changedFields || {}).join(', ') || 'N/A'}
                        </TableCell>
                        <TableCell>{tracking.userName}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        <Typography variant="body2" color="text.secondary">
                          No record changes available
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpenHistoryDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar Notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Projects;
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
//   Paper,
//   TablePagination,
//   Alert,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   IconButton,
//   Autocomplete,
//   Tooltip,
//   CircularProgress,
//   Snackbar,
//   Menu,
//   ListItemIcon,
//   ListItemText,
//   Divider,
//   Stack,
//   Badge,
//   InputAdornment,
//   List,
//   ListItem,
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
//   Work,
//   MoreVert,
//   History,
//   Assignment,
//   Schedule,
//   AttachMoney,
//   People,
//   Close,
//   Code,
// } from '@mui/icons-material';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Projects = () => {
//   const [projects, setProjects] = useState([]);
//   const [customers, setCustomers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [users, setUsers] = useState([]);
//   const [filteredProjects, setFilteredProjects] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [openDialog, setOpenDialog] = useState(false);
//   const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
//   const [openHistoryDialog, setOpenHistoryDialog] = useState(false);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [editingProject, setEditingProject] = useState(null);
//   const [deletingProject, setDeletingProject] = useState(null);
//   const [projectHistory, setProjectHistory] = useState({ codeHistory: [], recordTracking: [] });
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
//   const [anchorEl, setAnchorEl] = useState(null);
//   const [selectedProject, setSelectedProject] = useState(null);
//   const [generatedJobCode, setGeneratedJobCode] = useState('');
//   const [previousCodes, setPreviousCodes] = useState([]);
//   const [isJobCodeEditable, setIsJobCodeEditable] = useState(false);
//   const [existingProjects, setExistingProjects] = useState([]);
//   const [selectedExistingProject, setSelectedExistingProject] = useState(null);
//   const [filters, setFilters] = useState({
//     status: '',
//     customer: '',
//     showFilters: false,
//   });
//   const { user } = useAuth();
  
//   const [formData, setFormData] = useState({
//     job_name: '',
//     customer_id: '',
//     p_manager_id: '',
//     p_assigned_emp: [],
//     p_total_cost: 0,
//     p_total_hours: 0,
//     status: 'Open',
//     job_code: '', 
//   });

//   useEffect(() => {
//     fetchProjects();
//     fetchCustomers();
//     fetchEmployees();
//     fetchUsers();
//   }, []);

//   useEffect(() => {
//     let filtered = projects.filter(project =>
//       project.job_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       project.cust_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (project.pro_code?.code || '').toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     // Apply filters
//     if (filters.status) {
//       filtered = filtered.filter(project => project.status === filters.status);
//     }
//     if (filters.customer) {
//       filtered = filtered.filter(project => project.customer_id === filters.customer);
//     }

//     setFilteredProjects(filtered);
//   }, [projects, searchTerm, filters]);

//   // Fetch existing projects for job name suggestions
//   useEffect(() => {
//     if (formData.job_name && formData.job_name.length >= 2) {
//       fetchExistingProjects(formData.job_name);
//     } else {
//       setExistingProjects([]);
//       setSelectedExistingProject(null);
//     }
//   }, [formData.job_name]);

//   // Auto-generate job code when customer is selected
//   useEffect(() => {
//     if (formData.customer_id && formData.job_name && !editingProject && !isJobCodeEditable && !selectedExistingProject) {
//       generateJobCode(formData.customer_id, formData.job_name);
//     }
//   }, [formData.customer_id, formData.job_name, editingProject, isJobCodeEditable, selectedExistingProject]);

//   // Fetch previous codes when customer/job name changes
//   useEffect(() => {
//     if (formData.customer_id && formData.job_name.trim() && !selectedExistingProject) {
//       fetchPreviousCodes(formData.customer_id, formData.job_name.trim());
//     } else {
//       setPreviousCodes([]);
//     }
//   }, [formData.customer_id, formData.job_name, selectedExistingProject]);

//   const fetchProjects = async () => {
//     setLoading(true);
//     try {
//       const { data } = await axios.get(
//         'https://25770bzk-5006.inc1.devtunnels.ms/api/projects'
//       );
//       setProjects(Array.isArray(data) ? data : []);
//     } catch (err) {
//       const message = err.response?.data?.error || 'Failed to fetch projects';
//       showSnackbar(message, 'error');
//       console.error('Error fetching projects:', err);
//       setProjects([]);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchExistingProjects = async (jobNameQuery) => {
//     try {
//       const response = await axios.get(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/search-by-name?q=${encodeURIComponent(jobNameQuery)}`);
//       setExistingProjects(response.data || []);
//     } catch (error) {
//       console.error('Error fetching existing projects:', error);
//       setExistingProjects([]);
//     }
//   };

//   const generateJobCode = async (customerId, jobName) => {
//     if (!customerId || !jobName.trim()) {
//       setGeneratedJobCode('');
//       return;
//     }

//     try {
//       const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/projects/generate-code', {
//         customer_id: customerId,
//         job_name: jobName.trim()
//       });
//       setGeneratedJobCode(response.data.code);
//       setFormData(prev => ({ ...prev, job_code: response.data.code }));
//     } catch (error) {
//       console.error('Error generating job code:', error);
//       setGeneratedJobCode('Auto-generated on save');
//       setFormData(prev => ({ ...prev, job_code: '' }));
//     }
//   };

//   const fetchPreviousCodes = async (customerId, jobName) => {
//     try {
//       const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/projects/previous-codes', {
//         customer_id: customerId,
//         job_name: jobName
//       });
//       setPreviousCodes(response.data.codes || []);
//     } catch (error) {
//       console.error('Error fetching previous codes:', error);
//       setPreviousCodes([]);
//     }
//   };

//   const checkDuplicateProject = async (customerId, jobName) => {
//     try {
//       const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/projects/check-duplicate', {
//         customer_id: customerId,
//         job_name: jobName.trim()
//       });
//       return response.data.exists;
//     } catch (error) {
//       console.error('Error checking duplicate:', error);
//       return false;
//     }
//   };

//   const fetchCustomers = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/customers');
//       setCustomers(response.data);
//     } catch (error) {
//       console.error('Error fetching customers:', error);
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

//   const fetchUsers = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/users');
//       setUsers(response.data.filter(u => u.user_role === 'Principal'));
//     } catch (error) {
//       console.error('Error fetching users:', error);
//     }
//   };

//   const fetchProjectHistory = async (projectId) => {
//     try {
//       const response = await axios.get(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${projectId}/history`);
//       setProjectHistory(response.data);
//     } catch (error) {
//       showSnackbar('Failed to fetch project history', 'error');
//     }
//   };

//   const showSnackbar = (message, severity = 'success') => {
//     setSnackbar({ open: true, message, severity });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       setLoading(true);
//       setError('');

//       // Clone and clean form data
//       const cleanedFormData = { ...formData };

//       // Ensure p_manager_id is null if empty string
//       if (cleanedFormData.p_manager_id === '') {
//         cleanedFormData.p_manager_id = null;
//       }

//       // Clean whitespace from job_name
//       cleanedFormData.job_name = cleanedFormData.job_name?.trim();

//       // Use custom job code if provided, otherwise use generated
//       if (!cleanedFormData.job_code && !isJobCodeEditable) {
//         cleanedFormData.job_code = generatedJobCode;
//       }

//       // Check for duplicate project if creating new
//       if (!editingProject) {
//         const isDuplicate = await checkDuplicateProject(
//           cleanedFormData.customer_id,
//           cleanedFormData.job_name
//         );

//         if (isDuplicate) {
//           setError('A project with this name already exists for the selected customer');
//           return;
//         }
//       }

//       if (editingProject) {
//         await axios.put(
//           `https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${editingProject.project_id}`,
//           cleanedFormData
//         );
//         showSnackbar('Project updated successfully');
//       } else {
//         await axios.post(
//           'https://25770bzk-5006.inc1.devtunnels.ms/api/projects',
//           cleanedFormData
//         );
//         showSnackbar('Project created successfully');
//       }

//       setOpenDialog(false);
//       setEditingProject(null);
//       resetForm();
//       fetchProjects();
//     } catch (error) {
//       setError(error.response?.data?.error || 'Failed to save project');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = async () => {
//     if (!deletingProject) return;

//     try {
//       setLoading(true);
//       await axios.delete(`https://25770bzk-5006.inc1.devtunnels.ms/api/projects/${deletingProject.project_id}`);
//       showSnackbar('Project deleted successfully');
//       setOpenDeleteDialog(false);
//       setDeletingProject(null);
//       fetchProjects();
//     } catch (error) {
//       showSnackbar(error.response?.data?.error || 'Failed to delete project', 'error');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleEdit = (project) => {
//     setEditingProject(project);
//     setFormData({
//       job_name: project.job_name || '',
//       customer_id: project.customer_id || '',
//       p_manager_id: project.p_manager_id || '',
//       p_assigned_emp: project.p_assigned_emp || [],
//       p_total_cost: project.p_total_cost || 0,
//       p_total_hours: project.p_total_hours || 0,
//       status: project.status || 'Open',
//       job_code: project.pro_code?.code || '',
//     });
//     setGeneratedJobCode(project.pro_code?.code || '');
//     setIsJobCodeEditable(true); // Allow editing existing job code
//     setOpenDialog(true);
//     handleMenuClose();
//   };

//   const handleHistory = async (project) => {
//     setSelectedProject(project); 
//     await fetchProjectHistory(project.project_id);
//     setOpenHistoryDialog(true);
//     handleMenuClose();
//   };

//   const handleDeleteClick = (project) => {
//     setDeletingProject(project);
//     setOpenDeleteDialog(true);
//     handleMenuClose();
//   };

//   const handleExistingProjectSelect = (project) => {
//     setSelectedExistingProject(project);
//     setFormData({
//       ...formData,
//       job_name: project.job_name,
//       customer_id: project.customer_id,
//       job_code: project.pro_code?.code || ''
//     });
//     setGeneratedJobCode(project.pro_code?.code || '');
//     setIsJobCodeEditable(true);
//   };

//   const resetForm = () => {
//     setFormData({
//       job_name: '',
//       customer_id: '',
//       p_manager_id: '',
//       p_assigned_emp: [],
//       p_total_cost: 0,
//       p_total_hours: 0,
//       status: 'Open',
//       job_code: '',
//     });
//     setGeneratedJobCode('');
//     setPreviousCodes([]);
//     setIsJobCodeEditable(false);
//     setExistingProjects([]);
//     setSelectedExistingProject(null);
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingProject(null);
//     setError('');
//     resetForm();
//   };

//   const handleView = async (project) => {
//    setSelectedProject(project);
//     await fetchProjects(project.project_id);
//     setOpenViewDialog(true);
//     handleMenuClose();
//   };

//   const handleCloseView = () => {
//     setOpenViewDialog(false);
//     setSelectedProject(null);
//   };

//   const handleMenuClick = (event, project) => {
//     setAnchorEl(event.currentTarget);
//     setSelectedProject(project);
//   };

//   const handleMenuClose = () => {
//     setAnchorEl(null);
//     setSelectedProject(null);
//   };

//   const getStatusColor = (status) => {
//     switch (status) {
//       case 'Open': return 'primary';
//       case 'In-progress': return 'warning';
//       case 'Completed': return 'success';
//       default: return 'default';
//     }
//   };

//   const handleEmployeeAssignment = (selectedEmployees) => {
//     const assignedEmp = selectedEmployees.map(emp => ({
//       employeeId: emp.employee_id,
//       employeeName: emp.emp_name,
//       perHourCharge: emp.per_hours || 0,
//       hours: 0,
//       empAmount: 0,
//     }));
//     setFormData({ ...formData, p_assigned_emp: assignedEmp });
//   };

//   const updateEmployeeHours = (index, hours) => {
//     const updatedEmp = [...formData.p_assigned_emp];
//     updatedEmp[index].hours = parseFloat(hours) || 0;
//     updatedEmp[index].empAmount = updatedEmp[index].perHourCharge * updatedEmp[index].hours;
    
//     const totalCost = updatedEmp.reduce((sum, emp) => sum + emp.empAmount, 0);
//     const totalHours = updatedEmp.reduce((sum, emp) => sum + emp.hours, 0);
    
//     setFormData({ 
//       ...formData, 
//       p_assigned_emp: updatedEmp,
//       p_total_cost: totalCost,
//       p_total_hours: totalHours,
//     });
//   };

//   const exportToCSV = () => {
//     const csvData = filteredProjects.map(project => ({
//       'Job Name': project.job_name,
//       'Job Code': project.pro_code?.code || 'N/A',
//       'Customer': project.cust_name || 'N/A',
//       'Status': project.status,
//       'Total Cost': project.p_total_cost || 0,
//       'Total Hours': project.p_total_hours || 0,
//       'Assigned Employees': Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp.length : 0,
//     }));

//     const csvContent = [
//       Object.keys(csvData[0]).join(','),
//       ...csvData.map(row => Object.values(row).join(','))
//     ].join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'projects.csv';
//     a.click();
//     window.URL.revokeObjectURL(url);
//   };

//   const clearFilters = () => {
//     setFilters({ status: '', customer: '', showFilters: false });
//     setSearchTerm('');
//   };

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Admin';
//   const canDelete = user?.role === 'Admin';

//   return (
//     <Box>   
//       {/* Action Bar */}
//       <Card sx={{ mb: 3 }}>
//         <CardContent>
//           <Grid container spacing={2} alignItems="center">
//             <Grid item xs={12} md={4}>
//               <TextField
//                 fullWidth
//                 placeholder="Search projects..."
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 InputProps={{
//                   startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                 }}
//               />
//             </Grid>
//             <Grid item xs={12} md={8}>
//               <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
//                 <Button 
//                   startIcon={<FilterList />} 
//                   variant="outlined"
//                   onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}
//                 >
//                   FILTERS
//                 </Button>
//                 <Button 
//                   startIcon={<Clear />} 
//                   variant="outlined"
//                   onClick={clearFilters}
//                 >
//                   CLEAR
//                 </Button>
//                 <Button 
//                   startIcon={<FileDownload />} 
//                   variant="outlined"
//                   onClick={exportToCSV}
//                 >
//                   EXPORT CSV
//                 </Button>
//                 {canCreate && (
//                   <Button
//                     startIcon={<Add />}
//                     variant="contained"
//                     onClick={() => setOpenDialog(true)}
//                   >
//                     ADD PROJECT
//                   </Button>
//                 )}
//               </Box>
//             </Grid>
//           </Grid>

//           {/* Filters Row */}
//           {filters.showFilters && (
//             <Grid container spacing={2} sx={{ mt: 2 }}>
//               <Grid item xs={12} md={4}>
//                 <FormControl fullWidth size="small">
//                   <InputLabel>Status</InputLabel>
//                   <Select
//                     value={filters.status}
//                     onChange={(e) => setFilters({ ...filters, status: e.target.value })}
//                   >
//                     <MenuItem value="">All Statuses</MenuItem>
//                     <MenuItem value="Open">Open</MenuItem>
//                     <MenuItem value="In-progress">In Progress</MenuItem>
//                     <MenuItem value="Completed">Completed</MenuItem>
//                   </Select>
//                 </FormControl>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <FormControl fullWidth size="small">
//                   <InputLabel>Customer</InputLabel>
//                   <Select
//                     value={filters.customer}
//                     onChange={(e) => setFilters({ ...filters, customer: e.target.value })}
//                   >
//                     <MenuItem value="">All Customers</MenuItem>
//                     {customers.map((customer) => (
//                       <MenuItem key={customer.customer_id} value={customer.customer_id}>
//                         {customer.cust_name}
//                       </MenuItem>
//                     ))}
//                   </Select>
//                 </FormControl>
//               </Grid>
//             </Grid>
//           )}
//         </CardContent>
//       </Card>

//       {/* Project Stats */}
//       <Grid container spacing={2} sx={{ mb: 3 }}>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <Work color="primary" />
//                 <Box>
//                   <Typography variant="h6">{projects.length}</Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     Total Projects
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <Schedule color="warning" />
//                 <Box>
//                   <Typography variant="h6">
//                     {projects.filter(p => p.status === 'In-progress').length}
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     In Progress
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <Assignment color="success" />
//                 <Box>
//                   <Typography variant="h6">
//                     {projects.filter(p => p.status === 'Completed').length}
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     Completed
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card>
//             <CardContent>
//               <Stack direction="row" alignItems="center" spacing={2}>
//                 <AttachMoney color="info" />
//                 <Box>
//                   <Typography variant="h6">
//                     {'$' +
//                       (projects && Array.isArray(projects)
//                         ? projects
//                             .reduce(
//                               (sum, p) =>
//                                 sum + (parseFloat(p.p_total_cost) || 0),
//                               0
//                             )
//                             .toFixed(0)
//                         : '0')}
//                   </Typography>
//                   <Typography variant="body2" color="text.secondary">
//                     Total Value
//                   </Typography>
//                 </Box>
//               </Stack>
//             </CardContent>
//           </Card>
//         </Grid>
//       </Grid>

//       {/* Project Count */}
//       <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//         Showing {filteredProjects.length} of {projects.length} projects
//       </Typography>

//       {/* Projects Table */}
//       <Card>
//         <TableContainer>
//           <Table component={Paper} sx={{ maxHeight: 400, overflowY: 'auto' }}>
//             <TableHead>
//               <TableRow>
//                 <TableCell>Job name</TableCell>
//                 <TableCell>Job Code</TableCell>
//                 <TableCell>Customer</TableCell>
//                 <TableCell>Status</TableCell>
//                 <TableCell>Total Cost</TableCell>
//                 <TableCell>Total Hours</TableCell>
//                 <TableCell>Employees</TableCell>
//                 <TableCell>Actions</TableCell>
//               </TableRow>
//             </TableHead>
//             <TableBody>
//               {loading ? (
//                 <TableRow>
//                   <TableCell colSpan={8} align="center">
//                     <CircularProgress />
//                   </TableCell>
//                 </TableRow>
//               ) : filteredProjects.length === 0 ? (
//                 <TableRow>
//                   <TableCell colSpan={8} align="center">
//                     <Typography variant="body2" color="text.secondary">
//                       No projects found
//                     </Typography>
//                   </TableCell>
//                 </TableRow>
//               ) : (
//                 filteredProjects
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((project) => (
//                     <TableRow key={project.project_id} hover>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <Work color="primary" />
//                           <Box>
//                             <Typography variant="body2" fontWeight="medium">
//                               {project.job_name}
//                             </Typography>
//                             <Typography variant="caption" color="text.secondary">
//                               Created {new Date(project.cdt).toLocaleDateString()}
//                             </Typography>
//                           </Box>
//                         </Box>
//                       </TableCell>
//                       <TableCell>
//                         <Chip
//                           label={project.pro_code?.code || 'N/A'}
//                           size="small"
//                           variant="outlined"
//                         />
//                       </TableCell>
//                       <TableCell>{project.cust_name || 'N/A'}</TableCell>
//                       <TableCell>
//                         <Chip
//                           label={project.status}
//                           color={getStatusColor(project.status)}
//                           size="small"
//                         />
//                       </TableCell>
//                       <TableCell>
//                         <Typography  variant="body2" fontWeight="medium">
//                           ${project.p_total_cost}
//                         </Typography>
//                       </TableCell>
//                       <TableCell>
//                         <Typography variant="body2">
//                           {project.p_total_hours || 0}h
//                         </Typography>
//                       </TableCell>
//                       <TableCell>
//                         <Badge 
//                           badgeContent={Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp.length : 0}
//                           color="primary"
//                         >
//                           <People />
//                         </Badge>
//                       </TableCell>
//                       <TableCell>
//                         <IconButton
//                           size="small"
//                           onClick={(e) => handleMenuClick(e, project)}
//                         >
//                           <MoreVert />
//                         </IconButton>
//                       </TableCell>
//                     </TableRow>
//                   ))
//               )}
//             </TableBody>
//           </Table>
//         </TableContainer>
//         <TablePagination
//           component="div"
//           count={filteredProjects.length}
//           page={page}
//           onPageChange={(e, newPage) => setPage(newPage)}
//           rowsPerPage={rowsPerPage}
//           onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//         />
//       </Card>

//       {/* Context Menu */}
//       <Menu
//         anchorEl={anchorEl}
//         open={Boolean(anchorEl)}
//         onClose={handleMenuClose}
//       > 
//         <MenuItem onClick={() => handleView(selectedProject)}>
//           <ListItemIcon>
//             <Visibility fontSize="small" />
//           </ListItemIcon>
//           <ListItemText>View Details</ListItemText>
//         </MenuItem>

//         {canEdit && (
//           <MenuItem onClick={() => handleEdit(selectedProject)}>
//             <ListItemIcon>
//               <Edit fontSize="small" />
//             </ListItemIcon>
//             <ListItemText>Edit Project</ListItemText>
//           </MenuItem>
//         )}
//         <MenuItem onClick={() => handleHistory(selectedProject)}>
//           <ListItemIcon>
//             <History fontSize="small" />
//           </ListItemIcon>
//           <ListItemText>View History</ListItemText>
//         </MenuItem>
//         {canDelete && (
//           <>
//             <Divider />
//             <MenuItem onClick={() => handleDeleteClick(selectedProject)} sx={{ color: 'error.main' }}>
//               <ListItemIcon>
//                 <Delete fontSize="small" color="error" />
//               </ListItemIcon>
//               <ListItemText>Delete Project</ListItemText>
//             </MenuItem>
//           </>
//         )}
//       </Menu>

//       {/* Add/Edit Project Dialog */} 
//       <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>
//             <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//               {editingProject ? 'Edit Project' : 'Add New Project'}
//               <IconButton onClick={handleCloseDialog}>
//                 <Close />
//               </IconButton>
//             </Box>
//           </DialogTitle>

//           <DialogContent dividers>
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

//             <Grid container spacing={2}>
//               {/* LEFT COLUMN: Core Fields */}
//               <Grid item xs={12} md={6}>
//                 <Grid container spacing={2}>
//                   <Grid item xs={12}>
//                     <Box sx={{ position: 'relative' }}>
//                       <TextField
//                         fullWidth
//                         label="Job Name"
//                         value={formData.job_name}
//                         onChange={e => {
//                           setFormData({ ...formData, job_name: e.target.value });
//                           setSelectedExistingProject(null);
//                         }}
//                         required
//                         size="small"
//                         InputProps={{
//                           endAdornment: existingProjects.length > 0 && (
//                             <InputAdornment position="end">
//                               <Chip 
//                                 label={`${existingProjects.length} found`} 
//                                 size="small" 
//                                 color="info" 
//                                 variant="outlined" 
//                               />
//                             </InputAdornment>
//                           )
//                         }}
//                       />
                      
//                       {/* Existing Projects Dropdown */}
//                       {existingProjects.length > 0 && !selectedExistingProject && (
//                         <Paper 
//                           sx={{ 
//                             position: 'absolute', 
//                             top: '100%', 
//                             left: 0, 
//                             right: 0, 
//                             zIndex: 1300, 
//                             maxHeight: 200, 
//                             overflowY: 'auto',
//                             mt: 1
//                           }}
//                         >
//                           <Typography variant="subtitle2" sx={{ p: 1, bgcolor: 'grey.100' }}>
//                             Existing Projects:
//                           </Typography>
//                           {existingProjects.map((project) => (
//                             <Box
//                               key={project.project_id}
//                               onClick={() => handleExistingProjectSelect(project)}
//                               sx={{
//                                 p: 2,
//                                 cursor: 'pointer',
//                                 borderBottom: '1px solid',
//                                 borderColor: 'divider',
//                                 '&:hover': { bgcolor: 'action.hover' }
//                               }}
//                             >
//                               <Typography variant="body2" fontWeight="medium">
//                                 {project.job_name}
//                               </Typography>
//                               <Typography variant="caption" color="text.secondary">
//                                 Code: {project.pro_code?.code || 'N/A'} | Customer: {project.cust_name} | Status: {project.status}
//                               </Typography>
//                             </Box>
//                           ))}
//                         </Paper>
//                       )}
                      
//                       {/* Selected Existing Project Display */}
//                       {selectedExistingProject && (
//                         <Alert 
//                           severity="info" 
//                           sx={{ mt: 1 }}
//                           action={
//                             <IconButton
//                               size="small"
//                               onClick={() => {
//                                 setSelectedExistingProject(null);
//                                 setFormData({ 
//                                   ...formData, 
//                                   job_name: '',
//                                   customer_id: '',
//                                   job_code: ''
//                                 });
//                                 setGeneratedJobCode('');
//                               }}
//                             >
//                               <Close fontSize="small" />
//                             </IconButton>
//                           }
//                         >
//                           <Typography variant="body2">
//                             Using existing project: <strong>{selectedExistingProject.job_name}</strong>
//                           </Typography>
//                           <Typography variant="caption" display="block">
//                             Code: {selectedExistingProject.pro_code?.code} | Customer: {selectedExistingProject.cust_name}
//                           </Typography>
//                         </Alert>
//                       )}
//                     </Box>
//                   </Grid>
//                   <Grid item xs={12}>
//                     <FormControl fullWidth size="small" required>
//                       <InputLabel>Customer</InputLabel>
//                       <Select
//                         value={formData.customer_id}
//                         label="Customer"
//                         onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
//                       >
//                         {customers.map(c => (
//                           <MenuItem key={c.customer_id} value={c.customer_id}>{c.cust_name}</MenuItem>
//                         ))}
//                       </Select>
//                     </FormControl> 
//                   </Grid>

//                   {/* Job Code Field - Now Editable */}
//                   <Grid item xs={12}>
//                     <TextField
//                       fullWidth
//                       size="small"
//                       label="Job Code"
//                       value={formData.job_code}
//                       onChange={e => {
//                         setFormData({ ...formData, job_code: e.target.value });
//                         setIsJobCodeEditable(true);
//                       }}
//                       InputProps={{
//                         endAdornment: (
//                           <InputAdornment position="end">
//                             <Tooltip title="Toggle auto-generation">
//                               <IconButton
//                                 size="small"
//                                 onClick={() => {
//                                   if (isJobCodeEditable) {
//                                     setIsJobCodeEditable(false);
//                                     if (formData.customer_id && formData.job_name && !selectedExistingProject) {
//                                       generateJobCode(formData.customer_id, formData.job_name);
//                                     }
//                                   } else {
//                                     setIsJobCodeEditable(true);
//                                   }
//                                 }}
//                                 disabled={!!selectedExistingProject}
//                               >
//                                 <Code color={isJobCodeEditable ? 'primary' : 'action'} />
//                               </IconButton>
//                             </Tooltip>
//                           </InputAdornment>
//                         )
//                       }}
//                       helperText={
//                         selectedExistingProject 
//                           ? "Using code from selected existing project"
//                           : isJobCodeEditable 
//                           ? "Custom job code (click code icon to auto-generate)" 
//                           : "Auto-generated (click code icon to edit manually)"
//                       }
//                     />
                    
//                     {/* Display current code prominently */}
//                     {formData.job_code && (
//                       <Box sx={{ mt: 1, p: 1, bgcolor: 'primary.50', borderRadius: 1, border: '1px solid', borderColor: 'primary.200' }}>
//                         <Typography variant="body2" color="primary.main">
//                           <Code fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
//                           Current Code: <strong>{formData.job_code}</strong>
//                         </Typography>
//                         {selectedExistingProject && (
//                           <Typography variant="caption" color="text.secondary" display="block">
//                             From existing project: {selectedExistingProject.job_name}
//                           </Typography>
//                         )}
//                       </Box>
//                     )}
//                   </Grid>

//                   {/* Previous Job Codes Display - Only show when not using existing project */}
//                   {previousCodes.length > 0 && !selectedExistingProject && (
//                     <Grid item xs={12}>
//                       <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
//                         <Typography variant="subtitle2" gutterBottom>
//                           Previous Codes for this Job:
//                         </Typography>
//                         <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
//                           {previousCodes.map((code, index) => (
//                             <Chip
//                               key={index}
//                               label={code}
//                               size="small"
//                               variant="outlined"
//                               color="info"
//                               onClick={() => {
//                                 setFormData({ ...formData, job_code: code });
//                                 setIsJobCodeEditable(true);
//                               }}
//                               sx={{ cursor: 'pointer' }}
//                             />
//                           ))}
//                         </Box>
//                         <Typography variant="caption" color="text.secondary">
//                           Click on any previous code to use it
//                         </Typography>
//                       </Box>
//                     </Grid>
//                   )}

//                   <Grid item xs={12}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Status</InputLabel>
//                       <Select
//                         value={formData.status}
//                         label="Status"
//                         onChange={e => setFormData({ ...formData, status: e.target.value })}
//                       >
//                         <MenuItem value="Open">Open</MenuItem>
//                         <MenuItem value="In-progress">In Progress</MenuItem>
//                         <MenuItem value="Completed">Completed</MenuItem>
//                       </Select>
//                     </FormControl>
//                   </Grid>
//                 </Grid>
//               </Grid>

//               {/* RIGHT COLUMN: Employee Search + Assignment */}
//               <Grid item xs={12} md={6}>
//                 <Typography variant="subtitle1" gutterBottom>
//                   Assign Employees
//                 </Typography>
//                 <Autocomplete
//                   multiple
//                   options={employees}
//                   getOptionLabel={opt => `${opt.emp_name} — ${opt.emp_designation}`}
//                   value={employees.filter(emp =>
//                     formData.p_assigned_emp.some(a => a.employeeId === emp.employee_id)
//                   )}
//                   onChange={(e, newList) => handleEmployeeAssignment(newList)}
//                   renderInput={params => (
//                     <TextField
//                       {...params}
//                       size="small"
//                       placeholder="Search employees..."
//                     />
//                   )}
//                   sx={{ mb: 2 }}
//                 />

//                 {/* Hours Table will update as employees are added */}
//                 <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
//                   <Table size="small" stickyHeader>
//                     <TableHead>
//                       <TableRow>
//                         <TableCell>Employee</TableCell>
//                         <TableCell>Rate/Hour</TableCell>
//                         <TableCell>Hours</TableCell>
//                         <TableCell>Amount</TableCell>
//                       </TableRow>
//                     </TableHead>
//                     <TableBody>
//                       {formData.p_assigned_emp.map((emp, idx) => (
//                         <TableRow key={emp.employeeId}>
//                           <TableCell>{emp.employeeName}</TableCell>
//                           <TableCell>${emp.perHourCharge}</TableCell>
//                           <TableCell>
//                             <TextField
//                               type="number"
//                               size="small"
//                               value={emp.hours}
//                               onChange={e => updateEmployeeHours(idx, e.target.value)}
//                               inputProps={{ min: 0, step: 0.5 }}
//                               sx={{ width: 80 }}
//                             />
//                           </TableCell>
//                           <TableCell>${emp.empAmount}</TableCell>
//                         </TableRow>
//                       ))}
//                     </TableBody>
//                   </Table>
//                 </TableContainer>
//               </Grid>
//             </Grid>

//             {/* BOTTOM ROW: Totals */}
//             <Grid container spacing={2} sx={{ mt: 2 }}>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   label="Total Hours" 
//                   value={formData.p_total_hours}
//                   InputProps={{ readOnly: true }}
//                 />
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   label="Total Cost"
//                   value={`${formData.p_total_cost}`}
//                   InputProps={{ readOnly: true }}
//                 />
//               </Grid>
//             </Grid>
//           </DialogContent>

//           <DialogActions>
//             <Button onClick={handleCloseDialog} variant="outlined">
//               Cancel
//             </Button>
//             <Button
//               type="submit"
//               variant="contained"
//               disabled={loading}
//               startIcon={loading ? <CircularProgress size={20} /> : null}
//             >
//               {editingProject ? 'Update Project' : 'Create Project'}
//             </Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       {/* View Project Dialog */}
//       <Dialog
//         open={openViewDialog}
//         onClose={handleCloseView}
//         maxWidth="md"
//         fullWidth
//       >
//         <DialogTitle>
//           <Box display="flex" alignItems="center" justifyContent="space-between">
//             <Typography variant="h6">
//               Project Details
//             </Typography>
//             <IconButton onClick={handleCloseView}>
//               <Close />
//             </IconButton>
//           </Box>
//         </DialogTitle>

//         <DialogContent dividers>
//           {selectedProject ? (
//             <Grid container spacing={2}>
//               <Grid item xs={12} md={6}>
//                 <Typography><strong>Job Name:</strong> {selectedProject.job_name}</Typography>
//                 <Typography><strong>Job Code:</strong> {selectedProject.pro_code?.code || 'N/A'}</Typography>
//                 <Typography><strong>Customer:</strong> {selectedProject.cust_name}</Typography>
//                 <Typography><strong>Status:</strong> {selectedProject.status}</Typography>
//                 <Typography><strong>Created:</strong> {new Date(selectedProject.cdt).toLocaleString()}</Typography>
//               </Grid>

//               <Grid item xs={12} md={6}>
//                 <Typography><strong>Total Hours:</strong> {selectedProject.p_total_hours || 0}h</Typography>
//                 <Typography><strong>Total Cost:</strong> ${selectedProject.p_total_cost || 0}</Typography>
//                 <Typography><strong>Manager:</strong> {
//                   users.find(u => u.user_id === selectedProject.p_manager_id)?.name || '—'
//                 }</Typography>
//                 <Typography><strong>Assigned Employees:</strong></Typography>
//                 <List dense>
//                   {Array.isArray(selectedProject.p_assigned_emp) && selectedProject.p_assigned_emp.length > 0
//                     ? selectedProject.p_assigned_emp.map(emp => (
//                         <ListItem key={emp.employeeId}>
//                           <ListItemText
//                             primary={emp.employeeName}
//                             secondary={`${emp.hours}h @ ${emp.perHourCharge}/h = ${emp.empAmount}`}
//                           />
//                         </ListItem>
//                       ))
//                     : <Typography color="text.secondary">None</Typography>
//                   }
//                 </List>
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

//       {/* Delete Confirmation Dialog */}
//       <Dialog
//         open={openDeleteDialog}
//         onClose={() => setOpenDeleteDialog(false)}
//         maxWidth="sm"
//         fullWidth
//       >
//         <DialogTitle>Confirm Delete</DialogTitle>
//         <DialogContent>
//           <Typography>
//             Are you sure you want to delete the project "{deletingProject?.job_name}"?
//           </Typography>
//           <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
//             This action cannot be undone and will permanently remove all project data.
//           </Typography>
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
//           <Button
//             onClick={handleDelete}
//             color="error"
//             variant="contained"
//             disabled={loading}
//             startIcon={loading ? <CircularProgress size={20} /> : null}
//           >
//             Delete
//           </Button>
//         </DialogActions>
//       </Dialog>
 
//       <Dialog
//   open={openHistoryDialog}
//   onClose={() => setOpenHistoryDialog(false)}
//   maxWidth="md"
//   fullWidth
// >
//   <DialogTitle>
//     <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//       <Typography variant="h6">
//         History: {selectedProject?.job_name}
//       </Typography>
//       <IconButton onClick={() => setOpenHistoryDialog(false)}>
//         <Close />
//       </IconButton>
//     </Box>
//   </DialogTitle>

//   <DialogContent dividers>
//     <Box>
//       <Typography variant="subtitle1" gutterBottom>
//         Record Changes
//       </Typography>
//       <TableContainer component={Paper} variant="outlined">
//         <Table size="small">
//           <TableHead>
//             <TableRow>
//               <TableCell>Date</TableCell>
//               <TableCell>Action</TableCell>
//               <TableCell>Field</TableCell>
//               <TableCell>Changed By</TableCell>
//             </TableRow>
//           </TableHead>
//           <TableBody>
//             {projectHistory.recordTracking.length > 0 ? (
//               projectHistory.recordTracking.map((tracking, idx) => (
//                 <TableRow key={idx}>
//                   <TableCell>
//                     {new Date(tracking.modifiedAt).toLocaleString()}
//                   </TableCell>
//                   <TableCell>{tracking.method}</TableCell>
//                   <TableCell>
//                     {Object.keys(tracking.changedFields || {}).join(', ') || 'N/A'}
//                   </TableCell>
//                   <TableCell>{tracking.userName}</TableCell>
//                 </TableRow>
//               ))
//             ) : (
//               <TableRow>
//                 <TableCell colSpan={4} align="center">
//                   <Typography variant="body2" color="text.secondary">
//                     No record changes available
//                   </Typography>
//                 </TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </TableContainer>
//     </Box>
//   </DialogContent>

//   <DialogActions>
//     <Button onClick={() => setOpenHistoryDialog(false)}>Close</Button>
//   </DialogActions>
// </Dialog>


//       {/* Snackbar Notifications */}
//       <Snackbar
//         open={snackbar.open}
//         autoHideDuration={6000}
//         onClose={() => setSnackbar({ ...snackbar, open: false })}
//         anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
//       >
//         <Alert
//           onClose={() => setSnackbar({ ...snackbar, open: false })}
//           severity={snackbar.severity}
//           sx={{ width: '100%' }}
//         >
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };

// export default Projects; 