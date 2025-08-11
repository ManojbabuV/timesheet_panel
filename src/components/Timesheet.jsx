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
  Collapse,
  Stack,
} from '@mui/material';
import {
  Add,
  Search,
  FilterList,
  Clear,
  FileDownload,
  Edit,
  Visibility,
  CheckCircle,
  Cancel,
  AccessTime,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const Timesheets = () => {
  const [timesheets, setTimesheets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [filteredTimesheets, setFilteredTimesheets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  // Filter panel state
  const [openFilters, setOpenFilters] = useState(false);
  const [filters, setFilters] = useState({
    project_id: '',
    emp_name: '',
    status: '',
    date: null
  });
  const [openDialog, setOpenDialog] = useState(false);
  const [editingTimesheet, setEditingTimesheet] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    project_id: '',
    t_date: new Date(),
    t_hour: 0,
    status: 'Open',
  });

  useEffect(() => {
    fetchTimesheets();
    fetchProjects();
  }, []);

  useEffect(() => {
    let filtered = timesheets.filter(timesheet =>
      (timesheet.job_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (timesheet.emp_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (timesheet.project_code || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    // Apply project filter
    if (filters.project_id) {
      filtered = filtered.filter(t => String(t.project_id) === String(filters.project_id));
    }
    // Apply employee filter
    if (filters.emp_name) {
      filtered = filtered.filter(t => (t.emp_name || '').toLowerCase() === filters.emp_name.toLowerCase());
    }
    // Apply status filter
    if (filters.status) {
      filtered = filtered.filter(t => t.status === filters.status);
    }
    // Apply date filter
    if (filters.date) {
      const filterDate = new Date(filters.date).toLocaleDateString();
      filtered = filtered.filter(t => new Date(t.t_date).toLocaleDateString() === filterDate);
    }
    setFilteredTimesheets(filtered);
  }, [timesheets, searchTerm, filters]);

  const fetchTimesheets = async () => {
    try {
      setLoading(true);
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets');
      setTimesheets(response.data);
    } catch (err) {
      setError('Failed to fetch timesheets');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };
  const [viewTimesheet, setViewTimesheet] = useState(null);

  // CSV Export Function
  const exportCSV = () => {
    if (!filteredTimesheets.length) return;
    const headers = [
      'Date',
      'Employee',
      'JOB name',
      'Hours',
      'Weekly Total',
      'Status'
    ];
    const rows = filteredTimesheets.map(t => [
      new Date(t.t_date).toLocaleDateString(),
      t.emp_name || '',
      t.job_name || '',
      t.t_hour,
      getWeeklyTotal(t.emp_name, t.t_week_start),
      t.status
    ]);
    const csvContent = [headers, ...rows]
      .map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timesheets.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // View handler
  const handleView = (timesheet) => {
    setViewTimesheet(timesheet);
  };
  const handleCloseView = () => setViewTimesheet(null);
  const fetchProjects = async () => {
    try {
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects');
      setProjects(response.data);
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');

      const submitData = {
        ...formData,
        t_date: formData.t_date.toISOString().split('T')[0],
      };

      if (editingTimesheet) {
        await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets/${editingTimesheet.timesheet_id}`, submitData);
      } else {
        await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets', submitData);
      }

      setOpenDialog(false);
      setEditingTimesheet(null);
      resetForm();
      fetchTimesheets();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save timesheet');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (timesheetId, newStatus) => {
    try {
      await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets/${timesheetId}`, { status: newStatus });
      fetchTimesheets();
    } catch (err) {
      setError('Failed to update timesheet status');
    }
  };

  const handleEdit = (timesheet) => {
    setEditingTimesheet(timesheet);
    setFormData({
      project_id: timesheet.project_id || '',
      t_date: new Date(timesheet.t_date),
      t_hour: timesheet.t_hour || 0,
      status: timesheet.status || 'Open',
    });
    setOpenDialog(true);
  };

  const resetForm = () => {
    setFormData({
      project_id: '',
      t_date: new Date(),
      t_hour: 0,
      status: 'Open',
    });
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingTimesheet(null);
    setError('');
    resetForm();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return 'default';
      case 'InProgress': return 'info';
      case 'Submitted': return 'warning';
      case 'Approved': return 'success';
      case 'Rejected': return 'error';
      default: return 'default';
    }
  };

  const getWeeklyTotal = (employeeName, weekStart) => {
    return timesheets
      .filter(t => t.emp_name === employeeName && t.t_week_start === weekStart)
      .reduce((sum, t) => sum + (parseFloat(t.t_hour) || 0), 0);
  };

  const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
  const canCreate = user?.role === 'Employee' || user?.role === 'Admin' || user?.role === 'Principal';
  const canApprove = user?.role === 'Admin' || user?.role === 'Principal';

  // Build short summary text to show inside FILTERS button
  const getFilterSummary = () => {
    const parts = [];
    if (filters.project_id) {
      const p = projects.find(pr => String(pr.project_id) === String(filters.project_id));
      if (p) parts.push(`${p.job_name} (${p.job_code || p.project_code || ''})`);
      else parts.push(filters.project_id);
    }
    if (filters.emp_name) parts.push(filters.emp_name);
    if (filters.status) parts.push(filters.status);
    if (filters.date) parts.push(new Date(filters.date).toLocaleDateString());
    return parts.join(' • ');
  };

  const filterSummary = getFilterSummary();

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ px: { xs: 1, md: 2 }, pb: 3 }}>

        {/* Action Bar */}
        <Card sx={{ mb: 1 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search timesheets..."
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
                    justifyContent: 'flex-end',
                    flexWrap: 'wrap',              // allow wrapping on small screens
                    alignItems: 'center',
                  }}
                >
                  <Button
                    startIcon={<FilterList />}
                    variant="outlined"
                    onClick={() => setOpenFilters(prev => !prev)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      textTransform: 'none',
                    }}
                  >
                    FILTERS
                    {/* inline summary text (short) */}
                    {filterSummary ? (
                      <Typography
                        component="span"
                        variant="body2"
                        sx={{
                          ml: 0.5,
                          maxWidth: { xs: 120, sm: 240 },
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          color: 'text.secondary',
                        }}
                      >
                        {filterSummary}
                      </Typography>
                    ) : null}
                  </Button>

                  <Button startIcon={<Clear />} variant="outlined" onClick={() => { setSearchTerm(''); setFilters({ project_id: '', emp_name: '', status: '', date: null }); }}>
                    CLEAR
                  </Button>

                  <Button startIcon={<FileDownload />} variant="outlined" onClick={exportCSV}>
                    EXPORT CSV
                  </Button>

                  {canCreate && (
                    <Button
                      startIcon={<Add />}
                      variant="contained"
                      onClick={() => setOpenDialog(true)}
                    >
                      ADD TIMESHEET
                    </Button>
                  )}
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Collapsible Filter Panel — single column layout for all sizes */}
        <Collapse in={openFilters}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Stack spacing={2}>
                {/* Project */}
                <FormControl fullWidth size="small">
                  <InputLabel>Project</InputLabel>
                  <Select
                    value={filters.project_id}
                    onChange={e => setFilters(f => ({ ...f, project_id: e.target.value }))}
                    label="Project"
                    renderValue={val => {
                      if (!val) return 'All Projects';
                      const p = projects.find(pr => String(pr.project_id) === String(val));
                      return p ? `${p.job_name} (${p.job_code || p.project_code || ''})` : val;
                    }}
                  >
                    <MenuItem value="">All Projects</MenuItem>
                    {projects.map(project => (
                      <MenuItem key={project.project_id} value={project.project_id}>
                        {project.job_name} {project.job_code || project.project_code ? `(${project.job_code || project.project_code})` : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {/* Employee */}
                <TextField
                  fullWidth
                  size="small"
                  label="Employee Name"
                  value={filters.emp_name}
                  onChange={e => setFilters(f => ({ ...f, emp_name: e.target.value }))}
                  placeholder="Type employee name..."
                />

                {/* Status */}
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={filters.status}
                    onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                    label="Status"
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="Open">Open</MenuItem>
                    <MenuItem value="InProgress">In Progress</MenuItem>
                    <MenuItem value="Submitted">Submitted</MenuItem>
                    <MenuItem value="Approved">Approved</MenuItem>
                    <MenuItem value="Rejected">Rejected</MenuItem>
                  </Select>
                </FormControl>

                {/* Date */}
                <DatePicker
                  label="Date"
                  value={filters.date}
                  onChange={newValue => setFilters(f => ({ ...f, date: newValue }))}
                  renderInput={params => <TextField {...params} fullWidth size="small" />}
                />

                {/* Actions */}
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', pt: 1 }}>
                  <Button onClick={() => setOpenFilters(false)}>CLOSE</Button>
                  <Button onClick={() => setFilters({ project_id: '', emp_name: '', status: '', date: null })} startIcon={<Clear />}>CLEAR</Button>
                  <Button variant="contained" onClick={() => setOpenFilters(false)}>APPLY FILTERS</Button>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Collapse>

        {/* Count */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Showing {filteredTimesheets.length} of {timesheets.length} timesheets
        </Typography>

        {/* Table with internal scroller so main page doesn't overflow */}
        <Card>
          <TableContainer
            sx={{
              // keep table container limited in height and scroll inside
              maxHeight: { xs: '50vh', sm: '60vh', md: '60vh' },
              overflow: 'auto',
            }}
          >
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Date</TableCell>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Employee</TableCell>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Job name</TableCell>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Hours</TableCell>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Weekly Total</TableCell>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Status</TableCell>
                  <TableCell sx={{ backgroundColor: 'background.paper' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredTimesheets
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((timesheet) => (
                    <TableRow key={timesheet.timesheet_id}>
                      <TableCell>{new Date(timesheet.t_date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTime color="primary" fontSize="small" />
                          <Typography variant="body2">{timesheet.emp_name || 'Unknown'}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {timesheet.job_name || 'N/A'}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">{timesheet.t_hour}h</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {getWeeklyTotal(timesheet.emp_name, timesheet.t_week_start)}h
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={timesheet.status} color={getStatusColor(timesheet.status)} size="small" />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <IconButton size="small" onClick={() => handleView(timesheet)}><Visibility fontSize="small" /></IconButton>
 
      {/* View Timesheet Dialog */} 
<Dialog
  open={Boolean(viewTimesheet)}
  onClose={handleCloseView}
  maxWidth="xs"
  fullWidth
  BackdropProps={{
    // ensure semi-transparent overlay (override any global CSS that made it solid black)
    sx: { backgroundColor: 'rgba(238, 232, 232, 0.55)' }
  }}
  PaperProps={{
    sx: {
      bgcolor: 'background.paper', // use theme background (not transparent)
      borderRadius: 1,
      px: 0,
      py: 0
    }
  }}
>
  <DialogTitle>Timesheet Details</DialogTitle>
  <DialogContent dividers>
    {viewTimesheet ? (
      <Stack spacing={2}>
        <Typography><b>Date:</b> {new Date(viewTimesheet.t_date).toLocaleDateString()}</Typography>
        <Typography><b>Employee:</b> {viewTimesheet.emp_name}</Typography>
        <Typography><b>Project:</b> {viewTimesheet.job_name}</Typography>
        <Typography><b>Hours:</b> {viewTimesheet.t_hour}</Typography>
        <Typography><b>Status:</b> {viewTimesheet.status}</Typography>
        <Typography><b>Weekly Total:</b> {getWeeklyTotal(viewTimesheet.emp_name, viewTimesheet.t_week_start)}h</Typography>
      </Stack>
    ) : (
      <Typography>Loading…</Typography>
    )}
  </DialogContent>
  <DialogActions>
    <Button onClick={handleCloseView}>Close</Button>
  </DialogActions>
</Dialog>

                          {canEdit && <IconButton size="small" onClick={() => handleEdit(timesheet)}><Edit fontSize="small" /></IconButton>}
                          {canApprove && timesheet.status === 'Submitted' && (
                            <>
                              <IconButton size="small" color="success" onClick={() => handleStatusUpdate(timesheet.timesheet_id, 'Approved')}><CheckCircle fontSize="small" /></IconButton>
                              <IconButton size="small" color="error" onClick={() => handleStatusUpdate(timesheet.timesheet_id, 'Rejected')}><Cancel fontSize="small" /></IconButton>
                            </>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={filteredTimesheets.length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
          />
        </Card>

        {/* Add/Edit Timesheet Dialog (unchanged) */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <form onSubmit={handleSubmit}>
            <DialogTitle>{editingTimesheet ? 'Edit Timesheet' : 'Add New Timesheet'}</DialogTitle>
            <DialogContent>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <FormControl fullWidth variant="outlined" sx={{ mt: 0 }}>
                    <InputLabel id="job-name-label" sx={{ background: '#fff', px: 0.5 }}>Job name</InputLabel>
                    <Select
                      labelId="job-name-label"
                      label="Job name"
                      value={formData.project_id}
                      onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                      required
                    >
                      {projects.map((project) => (
                        <MenuItem key={project.project_id} value={project.project_id}>
                          {project.job_name} - {project.cust_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <DatePicker
                    label="Date"
                    value={formData.t_date}
                    onChange={(newValue) => setFormData({ ...formData, t_date: newValue })}
                    renderInput={(params) => <TextField {...params} fullWidth required />}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Hours"
                    type="number"
                    value={formData.t_hour}
                    onChange={(e) => setFormData({ ...formData, t_hour: parseFloat(e.target.value) || 0 })}
                    inputProps={{ min: 0, max: 24, step: 0.5 }}
                    required
                  />
                </Grid>
                {(canEdit || editingTimesheet) && (
                  <Grid item xs={12}>
                    <FormControl fullWidth>
                        <InputLabel id="status-label" sx={{ background: '#fff', px: 0.5 }}>Status</InputLabel>
                       <Select labelId="status-label"  label="Status" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                        <MenuItem value="Open">Open</MenuItem>
                        <MenuItem value="InProgress">In Progress</MenuItem>
                        <MenuItem value="Submitted">Submitted</MenuItem>
                        {canApprove && (<><MenuItem value="Approved">Approved</MenuItem><MenuItem value="Rejected">Rejected</MenuItem></>)}
                      </Select>
                    </FormControl>
                  </Grid>
                )}
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Saving...' : (editingTimesheet ? 'Update' : 'Create')}</Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default Timesheets;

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
// } from '@mui/material';
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Edit,
//   Visibility,
//   CheckCircle,
//   Cancel,
//   AccessTime,
// } from '@mui/icons-material';
// import { DatePicker } from '@mui/x-date-pickers/DatePicker';
// import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
// import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Timesheets = () => {
//   const [timesheets, setTimesheets] = useState([]);
//   const [projects, setProjects] = useState([]);
//   const [filteredTimesheets, setFilteredTimesheets] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   // Filter dialog state
//   const [openFilterDialog, setOpenFilterDialog] = useState(false);
//   const [filters, setFilters] = useState({
//     project_id: '',
//     emp_name: '',
//     status: '',
//     date: null
//   });
//   const [openDialog, setOpenDialog] = useState(false);
//   const [editingTimesheet, setEditingTimesheet] = useState(null);
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const { user } = useAuth();

//   const [formData, setFormData] = useState({
//     project_id: '',
//     t_date: new Date(),
//     t_hour: 0,
//     status: 'Open',
//   });

//   useEffect(() => {
//     fetchTimesheets();
//     fetchProjects();
//   }, []);

//   useEffect(() => {
//     let filtered = timesheets.filter(timesheet =>
//       (timesheet.job_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (timesheet.emp_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (timesheet.project_code || '').toLowerCase().includes(searchTerm.toLowerCase())
//     );
//     // Apply project filter
//     if (filters.project_id) {
//       filtered = filtered.filter(t => String(t.project_id) === String(filters.project_id));
//     }
//     // Apply employee filter
//     if (filters.emp_name) {
//       filtered = filtered.filter(t => (t.emp_name || '').toLowerCase() === filters.emp_name.toLowerCase());
//     }
//     // Apply status filter
//     if (filters.status) {
//       filtered = filtered.filter(t => t.status === filters.status);
//     }
//     // Apply date filter
//     if (filters.date) {
//       const filterDate = new Date(filters.date).toLocaleDateString();
//       filtered = filtered.filter(t => new Date(t.t_date).toLocaleDateString() === filterDate);
//     }
//     setFilteredTimesheets(filtered);
//   }, [timesheets, searchTerm, filters]);

//   const fetchTimesheets = async () => {
//     try {
//       setLoading(true);
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets');
//       setTimesheets(response.data);
//     } catch (error) {
//       setError('Failed to fetch timesheets');
//       console.error('Error:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchProjects = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects');
//       setProjects(response.data);
//     } catch (error) {
//       console.error('Error fetching projects:', error);
//     }
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       setLoading(true);
//       setError('');

//       const submitData = {
//         ...formData,
//         t_date: formData.t_date.toISOString().split('T')[0],
//       };

//       if (editingTimesheet) {
//         await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets/${editingTimesheet.timesheet_id}`, submitData);
//       } else {
//         await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets', submitData);
//       }

//       setOpenDialog(false);
//       setEditingTimesheet(null);
//       resetForm();
//       fetchTimesheets();
//     } catch (error) {
//       setError(error.response?.data?.error || 'Failed to save timesheet');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleStatusUpdate = async (timesheetId, newStatus) => {
//     try {
//       await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/timesheets/${timesheetId}`, { status: newStatus });
//       fetchTimesheets();
//     } catch (error) {
//       setError('Failed to update timesheet status');
//     }
//   };

//   const handleEdit = (timesheet) => {
//     setEditingTimesheet(timesheet);
//     setFormData({
//       project_id: timesheet.project_id || '',
//       t_date: new Date(timesheet.t_date),
//       t_hour: timesheet.t_hour || 0,
//       status: timesheet.status || 'Open',
//     });
//     setOpenDialog(true);
//   };

//   const resetForm = () => {
//     setFormData({
//       project_id: '',
//       t_date: new Date(),
//       t_hour: 0,
//       status: 'Open',
//     });
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingTimesheet(null);
//     setError('');
//     resetForm();
//   };

//   const getStatusColor = (status) => {
//     switch (status) {
//       case 'Open': return 'default';
//       case 'InProgress': return 'info';
//       case 'Submitted': return 'warning';
//       case 'Approved': return 'success';
//       case 'Rejected': return 'error';
//       default: return 'default';
//     }
//   };

//   const getWeeklyTotal = (employeeName, weekStart) => {
//     return timesheets
//       .filter(t => t.emp_name === employeeName && t.t_week_start === weekStart)
//       .reduce((sum, t) => sum + (parseFloat(t.t_hour) || 0), 0);
//   };

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Employee' || user?.role === 'Admin' || user?.role === 'Principal';
//   const canApprove = user?.role === 'Admin' || user?.role === 'Principal';

//   return (
//     <LocalizationProvider dateAdapter={AdapterDateFns}>
//       <Box> 

//         {/* Action Bar */}
//         <Card sx={{ mb: 3 }}>
//           <CardContent>
//             <Grid container spacing={2} alignItems="center">
//               <Grid item xs={12} md={4}>
//                 <TextField
//                   fullWidth
//                   placeholder="Search timesheets..."
//                   value={searchTerm}
//                   onChange={(e) => setSearchTerm(e.target.value)}
//                   InputProps={{
//                     startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                   }}
//                 />
//               </Grid>
//               <Grid item xs={12} md={8}>
//                 <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
//                   <Button startIcon={<FilterList />} variant="outlined" onClick={() => setOpenFilterDialog(true)}>
//                     FILTERS
//                     {(filters.project_id || filters.emp_name || filters.status || filters.date) && (
//                       <>
//                         {filters.project_id && <Chip label={(() => {
//                           const p = projects.find(pr => String(pr.project_id) === String(filters.project_id));
//                           return p ? `${p.job_name} (${p.project_code || p.pro_code?.code || ''})` : filters.project_id;
//                         })()} size="small" sx={{ ml: 1 }} />}
//                         {filters.emp_name && <Chip label={filters.emp_name} size="small" sx={{ ml: 1 }} />}
//                         {filters.status && <Chip label={filters.status} size="small" sx={{ ml: 1 }} />}
//                         {filters.date && <Chip label={new Date(filters.date).toLocaleDateString()} size="small" sx={{ ml: 1 }} />}
//                       </>
//                     )}
//                   </Button>
//                   <Button startIcon={<Clear />} variant="outlined" onClick={() => { setSearchTerm(''); setFilters({ project_id: '', emp_name: '', status: '', date: null }); }}>
//                     CLEAR
//                   </Button>
//       {/* Filter Dialog */}
//       <Dialog open={openFilterDialog} onClose={() => setOpenFilterDialog(false)} maxWidth="xs" fullWidth>
//         <DialogTitle>Filter Timesheets</DialogTitle>
//         <DialogContent dividers>
//           <Grid container spacing={2}>
//             <Grid item xs={12}>
//               <FormControl fullWidth size="small">
//                 <InputLabel>Project</InputLabel>
//                 <Select
//                   value={filters.project_id}
//                   onChange={e => setFilters(f => ({ ...f, project_id: e.target.value }))}
//                   label="Project"
//                   renderValue={val => {
//                     if (!val) return 'All Projects';
//                     const p = projects.find(pr => String(pr.project_id) === String(val));
//                     return p ? `${p.job_name} (${p.project_code || p.pro_code?.code || ''})` : val;
//                   }}
//                 >
//                   <MenuItem value="">All Projects</MenuItem>
//                   {projects.map(project => (
//                     <MenuItem key={project.project_id} value={project.project_id}>
//                       {project.job_name} {project.project_code || project.pro_code?.code ? `(${project.project_code || project.pro_code?.code})` : ''}
//                     </MenuItem>
//                   ))}
//                 </Select>
//               </FormControl>
//             </Grid>
//             <Grid item xs={12}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Employee Name"
//                 value={filters.emp_name}
//                 onChange={e => setFilters(f => ({ ...f, emp_name: e.target.value }))}
//                 placeholder="Type employee name..."
//               />
//             </Grid>
//             <Grid item xs={12}>
//               <FormControl fullWidth size="small">
//                 <InputLabel>Status</InputLabel>
//                 <Select
//                   value={filters.status}
//                   onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
//                   label="Status"
//                 >
//                   <MenuItem value="">All Status</MenuItem>
//                   <MenuItem value="Open">Open</MenuItem>
//                   <MenuItem value="InProgress">In Progress</MenuItem>
//                   <MenuItem value="Submitted">Submitted</MenuItem>
//                   <MenuItem value="Approved">Approved</MenuItem>
//                   <MenuItem value="Rejected">Rejected</MenuItem>
//                 </Select>
//               </FormControl>
//             </Grid>
//             <Grid item xs={12}>
//               <DatePicker
//                 label="Date"
//                 value={filters.date}
//                 onChange={newValue => setFilters(f => ({ ...f, date: newValue }))}
//                 renderInput={params => <TextField {...params} fullWidth size="small" />}
//               />
//             </Grid>
//           </Grid>
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenFilterDialog(false)}>Close</Button>
//           <Button onClick={() => { setFilters({ project_id: '', emp_name: '', status: '', date: null }); setOpenFilterDialog(false); }}>Clear</Button>
//         </DialogActions>
//       </Dialog>
//                   <Button startIcon={<FileDownload />} variant="outlined">
//                     EXPORT CSV
//                   </Button>
//                   {canCreate && (
//                     <Button
//                       startIcon={<Add />}
//                       variant="contained"
//                       onClick={() => setOpenDialog(true)}
//                     >
//                       ADD TIMESHEET
//                     </Button>
//                   )}
//                 </Box>
//               </Grid>
//             </Grid>
//           </CardContent>
//         </Card>

//         {/* Timesheet Count */}
//         <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//           Showing {filteredTimesheets.length} of {timesheets.length} timesheets
//         </Typography>

//         {/* Timesheets Table */}
//         <Card>
//           <TableContainer>
//             <Table>
//               <TableHead>
//                 <TableRow>
//                   <TableCell>Date</TableCell>
//                   <TableCell>Employee</TableCell>
//                   <TableCell>JOB name</TableCell>
//                   {/* <TableCell>JOB Code</TableCell> */}
//                   <TableCell>Hours</TableCell>
//                   <TableCell>Weekly Total</TableCell>
//                   <TableCell>Status</TableCell>
//                   <TableCell>Actions</TableCell>
//                 </TableRow>
//               </TableHead>
//               <TableBody>
//                 {filteredTimesheets
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((timesheet) => (
//                     <TableRow key={timesheet.timesheet_id}>
//                       <TableCell>
//                         {new Date(timesheet.t_date).toLocaleDateString()}
//                       </TableCell>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <AccessTime color="primary" fontSize="small" />
//                           <Typography variant="body2">
//                             {timesheet.emp_name || 'Unknown'}
//                           </Typography>
//                         </Box>
//                       </TableCell>
//                       <TableCell>{timesheet.job_name || 'N/A'}</TableCell>
//                       {/* <TableCell>
//                         <Chip
//                           label={timesheet.project_code || 'N/A'}
//                           size="small"
//                           variant="outlined"
//                         />
//                       </TableCell> */}
//                       <TableCell>
//                         <Typography variant="body2" fontWeight="bold">
//                           {timesheet.t_hour}h
//                         </Typography>
//                       </TableCell>
//                       <TableCell>
//                         <Typography variant="body2" color="text.secondary">
//                           {getWeeklyTotal(timesheet.emp_name, timesheet.t_week_start)}h
//                         </Typography>
//                       </TableCell>
//                       <TableCell>
//                         <Chip
//                           label={timesheet.status}
//                           color={getStatusColor(timesheet.status)}
//                           size="small"
//                         />
//                       </TableCell>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', gap: 1 }}>
//                           <IconButton size="small">
//                             <Visibility fontSize="small" />
//                           </IconButton>
//                           {canEdit && (
//                             <IconButton size="small" onClick={() => handleEdit(timesheet)}>
//                               <Edit fontSize="small" />
//                             </IconButton>
//                           )}
//                           {canApprove && timesheet.status === 'Submitted' && (
//                             <>
//                               <IconButton
//                                 size="small"
//                                 color="success"
//                                 onClick={() => handleStatusUpdate(timesheet.timesheet_id, 'Approved')}
//                               >
//                                 <CheckCircle fontSize="small" />
//                               </IconButton>
//                               <IconButton
//                                 size="small"
//                                 color="error"
//                                 onClick={() => handleStatusUpdate(timesheet.timesheet_id, 'Rejected')}
//                               >
//                                 <Cancel fontSize="small" />
//                               </IconButton>
//                             </>
//                           )}
//                         </Box>
//                       </TableCell>
//                     </TableRow>
//                   ))}
//               </TableBody>
//             </Table>
//           </TableContainer>
//           <TablePagination
//             component="div"
//             count={filteredTimesheets.length}
//             page={page}
//             onPageChange={(e, newPage) => setPage(newPage)}
//             rowsPerPage={rowsPerPage}
//             onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//           />
//         </Card>

//         {/* Add/Edit Timesheet Dialog */}
//         <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
//           <form onSubmit={handleSubmit}>
//             <DialogTitle>
//               {editingTimesheet ? 'Edit Timesheet' : 'Add New Timesheet'}
//             </DialogTitle>
//             <DialogContent>
//               {error && (
//                 <Alert severity="error" sx={{ mb: 2 }}>
//                   {error}
//                 </Alert>
//               )}
//               <Grid container spacing={2} sx={{ mt: 1 }}>
//                 <Grid item xs={12}>
//                   <FormControl fullWidth>
//                     <InputLabel>Project</InputLabel>
//                     <Select
//                       value={formData.project_id}
//                       onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
//                       required
//                     >
//                       {projects.map((project) => (
//                         <MenuItem key={project.project_id} value={project.project_id}>
//                           {project.job_name} - {project.cust_name}
//                         </MenuItem>
//                       ))}
//                     </Select>
//                   </FormControl>
//                 </Grid>
//                 <Grid item xs={12} md={6}>
//                   <DatePicker
//                     label="Date"
//                     value={formData.t_date}
//                     onChange={(newValue) => setFormData({ ...formData, t_date: newValue })}
//                     renderInput={(params) => <TextField {...params} fullWidth required />}
//                   />
//                 </Grid>
//                 <Grid item xs={12} md={6}>
//                   <TextField
//                     fullWidth
//                     label="Hours"
//                     type="number"
//                     value={formData.t_hour}
//                     onChange={(e) => setFormData({ ...formData, t_hour: parseFloat(e.target.value) || 0 })}
//                     inputProps={{ min: 0, max: 24, step: 0.5 }}
//                     required
//                   />
//                 </Grid>
//                 {(canEdit || editingTimesheet) && (
//                   <Grid item xs={12}>
//                     <FormControl fullWidth>
//                       <InputLabel>Status</InputLabel>
//                       <Select
//                         value={formData.status}
//                         onChange={(e) => setFormData({ ...formData, status: e.target.value })}
//                       >
//                         <MenuItem value="Open">Open</MenuItem>
//                         <MenuItem value="InProgress">In Progress</MenuItem>
//                         <MenuItem value="Submitted">Submitted</MenuItem>
//                         {canApprove && (
//                           <>
//                             <MenuItem value="Approved">Approved</MenuItem>
//                             <MenuItem value="Rejected">Rejected</MenuItem>
//                           </>
//                         )}
//                       </Select>
//                     </FormControl>
//                   </Grid>
//                 )}
//               </Grid>
//             </DialogContent>
//             <DialogActions>
//               <Button onClick={handleCloseDialog}>Cancel</Button>
//               <Button type="submit" variant="contained" disabled={loading}>
//                 {loading ? 'Saving...' : (editingTimesheet ? 'Update' : 'Create')}
//               </Button>
//             </DialogActions>
//           </form>
//         </Dialog>
//       </Box>
//     </LocalizationProvider>
//   );
// };

// export default Timesheets;