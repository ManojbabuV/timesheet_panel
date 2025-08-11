 
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Container, Box, Typography, Button, TableContainer, Table, TableHead, 
  TableBody, TableRow, TableCell, Paper, Select, MenuItem, FormControl, 
  InputLabel, TextField, IconButton, Dialog, DialogTitle, 
  DialogContent, DialogActions, Grid, Snackbar, Alert, Chip, Tooltip,
  TablePagination
} from '@mui/material';

import { 
  ChevronLeft, ChevronRight, CheckCircle, Add, Send, 
  Delete, Visibility, Refresh, Save,  FilterList,
  CalendarToday
} from '@mui/icons-material';
import { 
  format, startOfWeek, endOfWeek, addDays, addWeeks, subWeeks, 
   parseISO, isValid
} from 'date-fns';
import axios from 'axios';

// Create a date utility module
const dateUtils = {
  formatDate: (date, formatStr = 'yyyy-MM-dd') => {
    if (!date || !isValid(date)) return '';
    return format(date, formatStr);
  },
  
  getWeekStart: (date) => {
    return startOfWeek(date, { weekStartsOn: 1 });  
  },
  
  getWeekEnd: (date) => {
    return endOfWeek(date, { weekStartsOn: 1 });
  },
  
  addDays: (date, days) => {
    return addDays(date, days);
  },
  
  addWeeks: (date, weeks) => {
    return addWeeks(date, weeks);
  }
};

// API configuration
const API_BASE_URL = 'https://25770bzk-5006.inc1.devtunnels.ms/api/employee-timesheet';
const API_BASE_URL1 = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

const EmployeeTimesheet = () => {
  // State management
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [timesheets, setTimesheets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [openSendDialog, setOpenSendDialog] = useState(false);
  const [reportType, setReportType] = useState('weekly');
  const [email, setEmail] = useState('');
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [projectSearch, setProjectSearch] = useState('');
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Filters
  const [filters, setFilters] = useState({
    project_id: '',
    status: ''
  });
  
  // Timesheet entries state for current week
  const [entries, setEntries] = useState([
    {
      id: Date.now(),
      employee_id: 1,  
      project_id: '',
      task_id: '',
      week_start_date: dateUtils.getWeekStart(new Date()),
      week_end_date: dateUtils.getWeekEnd(new Date()),
      monday_hours: 0,
      tuesday_hours: 0,
      wednesday_hours: 0,
      thursday_hours: 0,
      friday_hours: 0,
      saturday_hours: 0,
      sunday_hours: 0,
      status: 'draft'
    }
  ]);

  // Current user - should come from authentication context
  const currentUser = { employee_id: 1, role: 'Employee' };

  // API Helper function
  const apiCall = async (url, options = {}) => {
      const token = localStorage.getItem('token');  
    const config = {
      headers: {
        'Content-Type': 'application/json', 
        'Authorization': `Bearer ${token}`
      },
      ...options
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    const response = await fetch(`${API_BASE_URL1}${url}`);
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }
    
    return response.json();
  };

  // API Functions
  const fetchTimesheets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentUser.employee_id) params.append('userId', currentUser.employee_id);
      if (filters.project_id) params.append('project_id', filters.project_id);
      if (filters.status) params.append('status', filters.status);
      
      const data = await apiCall(`/timesheets`);
      setTimesheets(data);
    } catch (error) {
      console.error('Error fetching timesheets:', error);
      showNotification('Failed to fetch timesheets', 'error');
    } finally {
      setLoading(false);
    }
  };
 
const fetchProjects = async () => {
  try {
    // Use axios to fetch all projects and normalize for job_code and version
    const { data } = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects');
    // Normalize: add job_code and version fields for easier access
    const normalized = (Array.isArray(data) ? data : []).map(p => ({
      ...p,
      job_code: p.pro_code?.code || p.job_code || '',
      version: p.pro_code?.version || '',
    }));
    setProjects(normalized);
  } catch (error) {
    const message = error.response?.data?.error || 'Failed to fetch projects';
    showNotification(message, 'error');
    console.error('Error fetching projects:', error);
    setProjects([]);
  } finally {
    setLoading(false);
  }
};

const fetchTasks = async () => {
  try {
    const { data } = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/tasks');
    setTasks(data);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    showNotification('Failed to fetch tasks', 'error');
  }
};


  const saveTimesheet = async (entry) => {
    try {
      const timesheetData = {
        employee_id: entry.employee_id,
        project_id: entry.project_id,
        task_id: entry.task_id,
        week_start_date: dateUtils.formatDate(entry.week_start_date),
        week_end_date: dateUtils.formatDate(entry.week_end_date),
        monday_hours: entry.monday_hours || 0,
        tuesday_hours: entry.tuesday_hours || 0,
        wednesday_hours: entry.wednesday_hours || 0,
        thursday_hours: entry.thursday_hours || 0,
        friday_hours: entry.friday_hours || 0,
        saturday_hours: entry.saturday_hours || 0,
        sunday_hours: entry.sunday_hours || 0
      };

      const result = await apiCall(`/timesheets`, {
        method: 'POST',
        body: timesheetData
      });

      return { success: true, data: result };
    } catch (error) {
      console.error('Error saving timesheet:', error);
      showNotification('Failed to save timesheet', 'error');
      throw error;
    }
  };

  const submitTimesheet = async (timesheetId) => {
    try {
      await apiCall(`/timesheets/submit/${timesheetId}`, {
        method: 'POST'
      });
      showNotification('Timesheet submitted successfully!', 'success');
      fetchTimesheets();
    } catch (error) {
      console.error('Error submitting timesheet:', error);
      showNotification('Failed to submit timesheet', 'error');
    }
  };

  const deleteTimesheet = async (timesheetId) => {
    try {
      await apiCall(`/timesheets/${timesheetId}`, {
        method: 'DELETE'
      });
      showNotification('Timesheet deleted successfully!', 'success');
      fetchTimesheets();
    } catch (error) {
      console.error('Error deleting timesheet:', error);
      showNotification('Failed to delete timesheet', 'error');
    }
  };

  const bulkSubmitWeek = async () => {
    try {
      const result = await apiCall(`${API_BASE_URL1}/timesheets/bulk-submit`, {
        method: 'POST',
        body: {
          employee_id: currentUser.employee_id,
          week_start_date: dateUtils.formatDate(dateUtils.getWeekStart(currentWeek))
        }
      });
      showNotification(result.message, 'success');
      fetchTimesheets();
    } catch (error) {
      console.error('Error bulk submitting:', error);
      showNotification('Failed to submit week', 'error');
    }
  };

  const sendReport = async (reportData) => {
    try {
      let endpoint = '';
      let payload = {};

      if (reportData.type === 'project') {
        endpoint = '/timesheets/send-project-report';
        payload = {
          project_id: reportData.project_id,
          start_date: reportData.start_date,
          end_date: reportData.end_date,
          recipient_email: reportData.email,
          report_type: reportData.report_type || 'Project'
        };
      } else {
        endpoint = '/timesheets/send-auto-report';
        payload = {
          reportType: reportData.type  
        };
      }

      const result = await apiCall(endpoint, {
        method: 'POST',
        body: payload
      });

      showNotification(result.message, 'success');
    } catch (error) {
      console.error('Error sending report:', error);
      showNotification('Failed to send report', 'error');
    }
  };

  const fetchAnalytics = async (params = {}) => {
    try {
      const searchParams = new URLSearchParams();
      Object.keys(params).forEach(key => {
        if (params[key]) searchParams.append(key, params[key]);
      });

      const data = await apiCall(`/timesheets/analytics?${searchParams.toString()}`);
      return data;
    } catch (error) {
      console.error('Error fetching analytics:', error);
      showNotification('Failed to fetch analytics', 'error');
      return [];
    }
  };

  const fetchTimesheetSummary = async (employeeId, startDate, endDate) => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const data = await apiCall(`/timesheets/summary/${employeeId}?${params.toString()}`);
      return data;
    } catch (error) {
      console.error('Error fetching summary:', error);
      showNotification('Failed to fetch summary', 'error');
      return null;
    }
  };

  // Initialize data
  useEffect(() => {
    fetchProjects();
    fetchTasks();
    fetchTimesheets();
  }, []);

  // Refetch timesheets when filters change
  useEffect(() => {
    fetchTimesheets();
  }, [filters]);

  // Update entries when week changes
  useEffect(() => {
    setEntries(prev => prev.map(entry => ({
      ...entry,
      week_start_date: dateUtils.getWeekStart(currentWeek),
      week_end_date: dateUtils.getWeekEnd(currentWeek)
    })));
  }, [currentWeek]);

  // Calculate current week days
  const currentWeekDays = useMemo(() => {
    const weekStart = dateUtils.getWeekStart(currentWeek);
    return Array.from({ length: 7 }).map((_, i) => dateUtils.addDays(weekStart, i));
  }, [currentWeek]);

  // Filter projects based on search
  const filteredProjects = useMemo(() => {
    if (!projectSearch) return projects;
    return projects.filter(project => 
      project.job_name.toLowerCase().includes(projectSearch.toLowerCase()) ||
      (project.job_code && project.job_code.toLowerCase().includes(projectSearch.toLowerCase()))
    );
  }, [projects, projectSearch]);

  // Show notification
  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  // Handle entry changes
//   const handleProjectChange = (id, project_id) => {
//     setEntries(entries.map(entry => 
//       entry.id === id ? { ...entry, project_id: parseInt(project_id) } : entry
//     ));
//   };
const handleProjectChange = (id, project_id) => {
  setEntries(entries.map(entry => 
    entry.id === id ? { ...entry, project_id: project_id } : entry
  ));
};

  const handleTaskChange = (id, task_id) => {
    setEntries(entries.map(entry => 
      entry.id === id ? { ...entry, task_id: parseInt(task_id) } : entry
    ));
  };

  const handleHoursChange = (entryId, dayField, hours) => {
    setEntries(entries.map(entry => {
      if (entry.id === entryId) {
        return { ...entry, [dayField]: parseFloat(hours) || 0 };
      }
      return entry;
    }));
  };

  // Add new entry row
  const addNewEntry = () => {
    const newEntry = {
      id: Date.now(),
      employee_id: currentUser.employee_id,
      project_id: '',
      task_id: '',
      week_start_date: dateUtils.getWeekStart(currentWeek),
      week_end_date: dateUtils.getWeekEnd(currentWeek),
      monday_hours: 0,
      tuesday_hours: 0,
      wednesday_hours: 0,
      thursday_hours: 0,
      friday_hours: 0,
      saturday_hours: 0,
      sunday_hours: 0,
      status: 'draft'
    };
    setEntries([...entries, newEntry]);
  };

  // Remove entry
  const removeEntry = (id) => {
    setEntries(entries.filter(entry => entry.id !== id));
  };

  // Save all entries
  const handleSaveAll = async () => {
    setSubmitting(true);
    try {
      const validEntries = entries.filter(entry => entry.project_id && entry.task_id);
      
      if (validEntries.length === 0) {
        showNotification('Please select project and task for at least one entry', 'warning');
        return;
      }

      const savePromises = validEntries.map(entry => saveTimesheet(entry));
      await Promise.all(savePromises);
      
      showNotification('All timesheets saved successfully!', 'success');
      fetchTimesheets();
    } catch (error) {
      console.error('Error saving timesheets:', error);
    } finally {
      setSubmitting(false);
    }
  };

  // Submit week
  const handleSubmitWeek = async () => {
    setSubmitting(true);
    try {
      await bulkSubmitWeek();
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate totals
  const calculateEntryTotal = (entry) => {
    return (entry.monday_hours || 0) + (entry.tuesday_hours || 0) + 
           (entry.wednesday_hours || 0) + (entry.thursday_hours || 0) + 
           (entry.friday_hours || 0) + (entry.saturday_hours || 0) + 
           (entry.sunday_hours || 0);
  };

  const calculateDayTotal = (dayField) => {
    return entries.reduce((sum, entry) => sum + (entry[dayField] || 0), 0);
  };

  const calculateWeekTotal = () => {
    return entries.reduce((total, entry) => total + calculateEntryTotal(entry), 0);
  };

  // Get status styling
  const getStatusStyle = (status) => {
    switch (status) {
      case 'draft': return { backgroundColor: '#f3f4f6', color: '#374151' };
      case 'submitted': return { backgroundColor: '#fef3c7', color: '#92400e' };
      case 'approved': return { backgroundColor: '#d1fae5', color: '#065f46' };
      case 'rejected': return { backgroundColor: '#fee2e2', color: '#b91c1c' };
      default: return { backgroundColor: '#f3f4f6', color: '#374151' };
    }
  };

  // Navigation handlers
  const prevWeek = () => setCurrentWeek(subWeeks(currentWeek, 1));
  const nextWeek = () => setCurrentWeek(dateUtils.addWeeks(currentWeek, 1));
  const goToCurrentWeek = () => setCurrentWeek(new Date());

  // Generate years and months
  const years = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);
  const months = [
    { value: 0, label: 'January' },
    { value: 1, label: 'February' },
    { value: 2, label: 'March' },
    { value: 3, label: 'April' },
    { value: 4, label: 'May' },
    { value: 5, label: 'June' },
    { value: 6, label: 'July' },
    { value: 7, label: 'August' },
    { value: 8, label: 'September' },
    { value: 9, label: 'October' },
    { value: 10, label: 'November' },
    { value: 11, label: 'December' }
  ];

  // Filter and paginate timesheets - also filter by project search
  const filteredTimesheets = timesheets.filter(timesheet => {
    if (filters.project_id && timesheet.project_id !== parseInt(filters.project_id)) return false;
    if (filters.status && timesheet.status !== filters.status) return false;
    
    // Add project search filter
    if (projectSearch) {
      const searchLower = projectSearch.toLowerCase();
      const jobNameMatch = timesheet.job_name && timesheet.job_name.toLowerCase().includes(searchLower);
      const jobCodeMatch = timesheet.job_code && timesheet.job_code.toLowerCase().includes(searchLower);
      if (!jobNameMatch && !jobCodeMatch) return false;
    }
    
    return true;
  });

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedTimesheets = filteredTimesheets.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  // Handle send report
  const handleSendReport = async () => {
    if (!email) {
      showNotification('Please enter recipient email', 'warning');
      return;
    }

    const reportData = {
      type: reportType,
      email: email
    };

    if (reportType === 'project' && filters.project_id) {
      reportData.project_id = filters.project_id;
      reportData.start_date = dateUtils.formatDate(dateUtils.getWeekStart(currentWeek));
      reportData.end_date = dateUtils.formatDate(dateUtils.getWeekEnd(currentWeek));
    }

    await sendReport(reportData);
    setOpenSendDialog(false);
    setEmail('');
  }; 

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h4" gutterBottom>
              Employee Timesheet
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Log and track your weekly work hours
            </Typography>
          </Box>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Send />}
            onClick={() => setOpenSendDialog(true)}
          >
            Send Report
          </Button>
        </Box>
      </Paper>

      {/* Filters and Controls */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="center" mb={3}>
          <Grid item>
            <Box display="flex" alignItems="center">
              <FilterList color="action" sx={{ mr: 1 }} />
              <Typography variant="subtitle1">Filters:</Typography>
            </Box>
          </Grid>
          
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Year</InputLabel>
              <Select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                label="Year"
              >
                {years.map(year => (
                  <MenuItem key={year} value={year}>{year}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Month</InputLabel>
              <Select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                label="Month"
              >
                {months.map(month => (
                  <MenuItem key={month.value} value={month.value}>
                    {month.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          {/* Project Search Field */}
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              label="Search Projects"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              placeholder="Search by project name or code..."
              variant="outlined"
            />
          </Grid>
          
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                label="Status"
              >
                <MenuItem value="">All Status</MenuItem>
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="submitted">Submitted</MenuItem>
                <MenuItem value="approved">Approved</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={1}>
            <Button
              variant="outlined"
              onClick={fetchTimesheets}
              disabled={loading}
              startIcon={<Refresh />}
              fullWidth
            >
              Refresh
            </Button>
          </Grid>
        </Grid>

        {/* Week Navigation */}
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={1}>
            <IconButton onClick={prevWeek}>
              <ChevronLeft />
            </IconButton>
            
            <Typography variant="h6">
              Week: {format(currentWeekDays[0], 'MMM dd')} - {format(currentWeekDays[6], 'MMM dd, yyyy')}
            </Typography>
            
            <IconButton onClick={nextWeek}>
              <ChevronRight />
            </IconButton>
          </Box>
          
          <Button 
            variant="outlined"
            onClick={goToCurrentWeek}
            startIcon={<CalendarToday />}
          >
            Current Week
          </Button>
        </Box>
      </Paper>
 
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h5">Current Week Entry</Typography>
          <Box display="flex" gap={1}>
            <Button
              variant="outlined"
              color="primary"
              startIcon={<Add />}
              onClick={addNewEntry}
            >
              Add Row
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={submitting ? <Refresh /> : <Save />}
              onClick={handleSaveAll}
              disabled={submitting}
            >
              Save All
            </Button>
          </Box>
        </Box>

        <TableContainer 
          component={Paper} 
          variant="outlined"
          sx={{ 
            maxHeight: '70vh',
            overflowX: 'auto',
            overflowY: 'auto'
          }}
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 200, position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 3 }}>Job Name</TableCell>
                <TableCell sx={{ minWidth: 120, position: 'sticky', left: 200, backgroundColor: '#fff', zIndex: 3 }}>Job Code</TableCell>
                <TableCell sx={{ minWidth: 150 }}>Task</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Mon</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Tue</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Wed</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Thu</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Fri</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Sat</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Sun</TableCell>
                <TableCell align="center" sx={{ minWidth: 80 }}>Total</TableCell>
                <TableCell align="center" sx={{ minWidth: 60 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((entry) => {
                const selectedProject = projects.find(p => p.project_id === entry.project_id);
                return (
                  <TableRow key={entry.id} hover>
                    <TableCell sx={{ position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 2 }}>
                      <FormControl fullWidth size="small">
                        <Select
                          value={entry.project_id === null ? '' : String(entry.project_id)}
                          onChange={(e) => handleProjectChange(entry.id, e.target.value)}
                          displayEmpty
                        >
                          <MenuItem value="">Select Project</MenuItem>
                          {/* Always show all projects, including defaults */}
                          {projects.map((project) => (
                            <MenuItem key={project.project_id} value={String(project.project_id)}>
                              {project.job_name} {project.job_code ? `(${project.job_code})` : ''} {project.version ? `[${project.version}]` : ''}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                      <TableCell sx={{ position: 'sticky', left: 200, backgroundColor: '#fff', zIndex: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                          {(() => {
                            const selectedProject = projects.find(p => String(p.project_id) === String(entry.project_id));
                            return selectedProject?.job_code || '-';
                          })()} {(() => {
                            const selectedProject = projects.find(p => String(p.project_id) === String(entry.project_id));
                            return selectedProject?.version ? `[${selectedProject.version}]` : '';
                          })()}
                        </Typography>
                      </TableCell>
                    <TableCell>
                      <FormControl fullWidth size="small">
                        <Select
                          value={entry.task_id}
                          onChange={(e) => handleTaskChange(entry.id, e.target.value)}
                          displayEmpty
                        >
                          <MenuItem value="">Select Task</MenuItem>
                          {tasks.map((task) => (
                            <MenuItem key={task.task_id} value={task.task_id}>
                              {task.task_name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                    {['monday_hours', 'tuesday_hours', 'wednesday_hours', 'thursday_hours', 
                      'friday_hours', 'saturday_hours', 'sunday_hours'].map((dayField) => (
                      <TableCell key={dayField} align="center">
                        <TextField
                          type="number"
                          value={entry[dayField] || ''}
                          onChange={(e) => handleHoursChange(entry.id, dayField, e.target.value)}
                          size="small"
                          sx={{ width: 70 }}
                          inputProps={{ 
                            min: 0,
                            max: 24,
                            step: 0.5
                          }}
                        />
                      </TableCell>
                    ))}
                    <TableCell align="center" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                      {calculateEntryTotal(entry).toFixed(1)}
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        onClick={() => removeEntry(entry.id)}
                        color="error"
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              
              {/* Totals Row */}
              <TableRow sx={{ backgroundColor: '#f9fafb', fontWeight: 'bold' }}>
                <TableCell colSpan={3} sx={{ position: 'sticky', left: 0, backgroundColor: '#f9fafb', zIndex: 2 }}>Daily Totals</TableCell>
                {['monday_hours', 'tuesday_hours', 'wednesday_hours', 'thursday_hours', 
                  'friday_hours', 'saturday_hours', 'sunday_hours'].map((dayField) => (
                  <TableCell key={dayField} align="center" sx={{ color: 'primary.main' }}>
                    {calculateDayTotal(dayField).toFixed(1)}
                  </TableCell>
                ))}
                <TableCell align="center" sx={{ color: 'primary.main', fontSize: '1.1rem' }}>
                    {calculateWeekTotal().toFixed(1)}
                </TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>

        <Box display="flex" justifyContent="flex-end" mt={3}>
          <Button
            variant="contained"
            color="success"
            startIcon={submitting ? <Refresh /> : <CheckCircle />}
            onClick={handleSubmitWeek}
            disabled={submitting || calculateWeekTotal() === 0}
            sx={{ px: 4, py: 1.5 }}
          >
            Submit Week ({calculateWeekTotal().toFixed(1)}h)
          </Button>
        </Box>
      </Paper>

      {/* Historical Timesheets */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          Historical Timesheets
        </Typography>
        
        {loading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <Refresh sx={{ 
              fontSize: 40, 
              animation: 'spin 2s linear infinite',
              '@keyframes spin': {
                '0%': { transform: 'rotate(0deg)' },
                '100%': { transform: 'rotate(360deg)' },
              },
              color: 'primary.main' 
            }} />
          </Box>
        ) : (
          <>
            <TableContainer 
              component={Paper} 
              variant="outlined"
              sx={{ 
                maxHeight: '70vh',
                overflowX: 'auto',
                overflowY: 'auto'
              }}
            >
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ minWidth: 200, position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 3 }}>Project Name</TableCell>
                    <TableCell sx={{ minWidth: 120, position: 'sticky', left: 200, backgroundColor: '#fff', zIndex: 3 }}>Job Code</TableCell>
                    <TableCell sx={{ minWidth: 150 }}>Task</TableCell>
                    <TableCell sx={{ minWidth: 120 }}>Week Start</TableCell>
                    <TableCell sx={{ minWidth: 100 }}>Total Hours</TableCell>
                    <TableCell sx={{ minWidth: 100 }}>Status</TableCell>
                    <TableCell sx={{ minWidth: 120 }}>Submitted</TableCell>
                    <TableCell align="center" sx={{ minWidth: 120 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>    
                <TableBody>
                  {paginatedTimesheets.length > 0 ? paginatedTimesheets.map((timesheet) => (
                    <TableRow key={timesheet.timesheet_id} hover>
                      <TableCell sx={{ position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 2 }}>
                        <Box>
                          <Typography fontWeight="medium">{timesheet.job_name}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ position: 'sticky', left: 200, backgroundColor: '#fff', zIndex: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                          {timesheet.job_code || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>{timesheet.task_name}</TableCell>
                      <TableCell>
                        {timesheet.week_start_date && format(parseISO(timesheet.week_start_date), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>{timesheet.total_hours?.toFixed(1) || '0.0'}</TableCell>
                      <TableCell>
                        <Chip 
                          label={timesheet.status?.charAt(0).toUpperCase() + timesheet.status?.slice(1) || 'Draft'}
                          sx={getStatusStyle(timesheet.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {timesheet.submitted_at && format(parseISO(timesheet.submitted_at), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell align="center">
                        <Box display="flex" justifyContent="center" gap={1}>
                          <Tooltip title="View Details">
                            <IconButton
                              onClick={() => console.log('View timesheet:', timesheet.timesheet_id)}
                              color="primary"
                            >
                              <Visibility />
                            </IconButton>
                          </Tooltip>
                          {timesheet.status === 'draft' && (
                            <Tooltip title="Submit Timesheet">
                              <IconButton
                                onClick={() => submitTimesheet(timesheet.timesheet_id)}
                                color="success"
                              >
                                <Send />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Delete Timesheet">
                            <IconButton
                              onClick={() => deleteTimesheet(timesheet.timesheet_id)}
                              color="error"
                              disabled={timesheet.status === 'approved'}
                            >
                              <Delete />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">
                          No timesheets found for the selected filters
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={filteredTimesheets.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </>
        )}
      </Paper>

      {/* Send Report Dialog */}
      <Dialog open={openSendDialog} onClose={() => setOpenSendDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Send Timesheet Report</DialogTitle>
        <DialogContent>
          <Box sx={{ py: 2 }}>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Report Type</InputLabel>
              <Select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                label="Report Type"
              >
                <MenuItem value="weekly">Weekly Report</MenuItem>
                <MenuItem value="monthly">Monthly Report</MenuItem>
                <MenuItem value="project">Project Report</MenuItem>
              </Select>
            </FormControl>
            
            {reportType === 'project' && (
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Select Project</InputLabel>
                <Select
                  value={filters.project_id}
                  onChange={(e) => setFilters({...filters, project_id: e.target.value})}
                  label="Select Project"
                >
                  {projects.map(project => (
                    <MenuItem key={project.project_id} value={project.project_id}>
                      {project.job_name} {project.job_code ? `(${project.job_code})` : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            
            <TextField
              fullWidth
              label="Recipient Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              required
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenSendDialog(false)}>Cancel</Button>
          <Button 
            variant="contained"
            onClick={handleSendReport}
            disabled={!email}
          >
            Send Report
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification */}
      <Snackbar
        open={notification.open}
        autoHideDuration={5000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          severity={notification.severity} 
          onClose={() => setNotification({ ...notification, open: false })}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};
 export default EmployeeTimesheet;