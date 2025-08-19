// Reports.jsx (Fixed)
import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  TextField,
  Autocomplete,
  CircularProgress,
} from '@mui/material';
import {
  Assessment,
  Email,
  FileDownload,
  Refresh,
  PieChart,
  BarChart,
} from '@mui/icons-material';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const Reports = () => {
  const [reportType, setReportType] = useState('employee');
  const [employeeReports, setEmployeeReports] = useState([]);
  const [projectReports, setProjectReports] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState('');
  const { user } = useAuth();

  // Base API URL
  const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api';

  // Helper: normalize many common API shapes into an array
  const normalizeArray = (payload) => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    // Common API wrappers
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.rows)) return payload.rows;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.results)) return payload.results;
    // If it's an object representing a single record, wrap it
    if (typeof payload === 'object') return [payload];
    return [];
  };

  useEffect(() => {
    const initializeData = async () => {
      await Promise.all([
        fetchEmployees(),
        fetchProjects()
      ]);
      await generateReports();
    };
    initializeData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await axios.get(`${API_BASE}/employees`, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
        }
      });
      const employeeData = normalizeArray(response.data);
      setEmployees(employeeData);
      console.log('Employees fetched:', employeeData);
    } catch (err) {
      console.error('Error fetching employees:', err);
      if (err.code === 'ECONNABORTED') {
        setError('Connection timeout - please check your network connection.');
      } else if (err.response?.status === 404) {
        setError('Employees endpoint not found. Please contact support.');
      } else {
        setError('Failed to fetch employees. Please try again.');
      }
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API_BASE}/projects`, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
        }
      });
      const projectData = normalizeArray(response.data);
      setProjects(projectData);
      console.log('Projects fetched:', projectData);
    } catch (err) {
      console.error('Error fetching projects:', err);
      if (err.code === 'ECONNABORTED') {
        setError('Connection timeout - please check your network connection.');
      } else if (err.response?.status === 404) {
        setError('Projects endpoint not found. Please contact support.');
      } else {
        setError('Failed to fetch projects. Please try again.');
      }
    }
  };

  const generateReports = async () => {
    try {
      setLoading(true);
      setError('');

      // Prepare params including optional date range
      const dateParams = {};
      if (fromDate) {
        dateParams.fromDate = fromDate.toISOString().split('T')[0];
      }
      if (toDate) {
        dateParams.toDate = toDate.toISOString().split('T')[0];
      }

      // Employee report parameters
      const employeeParams = { ...dateParams };
      if (selectedEmployees.length > 0) {
        const employeeIds = selectedEmployees.map(emp => 
          emp.employee_id || emp.employeeId || emp.emp_id || emp.id
        ).filter(Boolean);
        if (employeeIds.length > 0) {
          employeeParams.employeeIds = employeeIds.join(',');
        }
      }

      // Project report parameters
      const projectParams = { ...dateParams };
      if (selectedProjects.length > 0) {
        const projectIds = selectedProjects.map(proj => 
          proj.project_id || proj.projectId || proj.job_id || proj.id
        ).filter(Boolean);
        if (projectIds.length > 0) {
          projectParams.projectIds = projectIds.join(',');
        }
      }

      // Fetch reports with better error handling
      try {
        const empResponse = await axios.get(`${API_BASE}/reports/by-employee`, { 
          params: employeeParams,
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
          }
        });
        const empData = normalizeArray(empResponse.data);
        setEmployeeReports(empData);
        console.log('Employee reports:', empData);
      } catch (empErr) {
        console.error('Employee reports error:', empErr);
        setEmployeeReports([]);
      }

      try {
        const projResponse = await axios.get(`${API_BASE}/reports/by-project`, { 
          params: projectParams,
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
          }
        });
        const projData = normalizeArray(projResponse.data);
        setProjectReports(projData);
        console.log('Project reports:', projData);
      } catch (projErr) {
        console.error('Project reports error:', projErr);
        setProjectReports([]);
      }

    } catch (err) {
      setError('Failed to generate reports. Please try again.');
      console.error('Error generating reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailAddress || !emailAddress.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setEmailLoading(true);
      setError('');
      setEmailSuccess('');

      // Prepare filters object matching backend expectations
      const filters = {
        selectedEmployees: selectedEmployees.map(emp => 
          emp?.employee_id ?? emp?.employeeId ?? emp?.emp_id ?? emp?.id
        ).filter(Boolean),
        selectedProjects: selectedProjects.map(proj => 
          proj?.project_id ?? proj?.projectId ?? proj?.job_id ?? proj?.id
        ).filter(Boolean),
        fromDate: fromDate ? fromDate.toISOString().split('T')[0] : null,
        toDate: toDate ? toDate.toISOString().split('T')[0] : null,
      };

      const payload = {
        reportType,
        email: emailAddress,
        filters
      };

      console.log('Sending email with payload:', payload);

      await axios.post(`${API_BASE}/reports/send-email1`, payload, {
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json',
        }
      });

      setEmailSuccess('Report PDF sent successfully to ' + emailAddress);
      setEmailAddress('');
    } catch (err) {
      console.error('Send email error:', err);
      if (err.response?.data?.message) {
        setError(`Failed to send email: ${err.response.data.message}`);
      } else {
        setError('Failed to send email. Please try again.');
      }
    } finally {
      setEmailLoading(false);
    }
  };

  const handleExportCSV = () => {
    const data = reportType === 'employee' ? employeeReports : projectReports;
    const arr = Array.isArray(data) ? data : [];
    
    if (arr.length === 0) {
      setError('No data to export');
      return;
    }

    try {
      const headers = Object.keys(arr[0]);
      const csvContent = [
        headers.join(','),
        ...arr.map(row => headers.map(header => {
          const v = row[header];
          // Escape quotes and commas in values
          if (typeof v === 'string') {
            return `"${v.replace(/"/g, '""')}"`;
          }
          return v ?? '';
        }).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      setEmailSuccess('CSV exported successfully!');
    } catch (err) {
      console.error('Export error:', err);
      setError('Failed to export CSV');
    }
  };

  const handleDownloadPDF = async () => {
    try {
      setLoading(true);
      setError('');

      // Prepare params for PDF download
      const baseParams = {
        format: 'pdf',
      };

      // Add date range if specified
      if (fromDate) {
        baseParams.fromDate = fromDate.toISOString().split('T')[0];
      }
      if (toDate) {
        baseParams.toDate = toDate.toISOString().split('T')[0];
      }

      let endpoint = '';
      let params = { ...baseParams };

      if (reportType === 'employee') {
        endpoint = `${API_BASE}/reports/by-employee`;
        if (selectedEmployees.length > 0) {
          const employeeIds = selectedEmployees.map(emp => 
            emp.employee_id || emp.employeeId || emp.emp_id || emp.id
          ).filter(Boolean);
          if (employeeIds.length > 0) {
            params.employeeIds = employeeIds.join(',');
          }
        }
      } else {
        endpoint = `${API_BASE}/reports/by-project`;
        if (selectedProjects.length > 0) {
          const projectIds = selectedProjects.map(proj => 
            proj.project_id || proj.projectId || proj.job_id || proj.id
          ).filter(Boolean);
          if (projectIds.length > 0) {
            params.projectIds = projectIds.join(',');
          }
        }
      }

      const response = await axios.get(endpoint, { 
        params,
        responseType: 'blob',
        timeout: 30000,
        headers: {
          'Accept': 'application/pdf',
        }
      });

      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      setEmailSuccess('PDF downloaded successfully!');
    } catch (err) {
      console.error('PDF download error:', err);
      setError('Failed to download PDF');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    generateReports();
  };

  const handleClearFilters = () => {
    setSelectedEmployees([]);
    setSelectedProjects([]);
    setFromDate(null);
    setToDate(null);
    setError('');
    setEmailSuccess('');
  };
  const employeeChartData = useMemo(() => {
    const arr = Array.isArray(employeeReports) ? employeeReports : [];
    return arr.map(emp => ({
      name: (emp.emp_name || emp.name || 'Unknown').substring(0, 15), // Truncate long names
      totalProjects: Number(emp.total_projects || emp.totalProjects || 0),
      completedProjects: Number(emp.completed_projects || emp.completedProjects || 0),
      inProgressProjects: Number(emp.inprogress_projects || emp.inProgressProjects || 0),
      openProjects: Number(emp.open_projects || emp.openProjects || 0),
    }));
  }, [employeeReports]);

  const projectStatusData = useMemo(() => {
    const arr = Array.isArray(projectReports) ? projectReports : [];
    const statusCounts = arr.reduce((acc, proj) => {
      const st = proj.status || 'Unknown';
      acc[st] = (acc[st] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status,
      value: count,
      color: status === 'Open' ? '#2196F3' : 
             status === 'In-progress' ? '#FF9800' : 
             status === 'Completed' ? '#4CAF50' : '#9E9E9E',
    }));
  }, [projectReports]);

  const canAccess = user?.role === 'Admin' || user?.role === 'Principal';

  if (!canAccess) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">
          You don't have permission to access reports. Contact your administrator.
        </Alert>
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ p: 3 }}>
        {/* Page Header */}
        <Typography variant="h4" gutterBottom>
          <Assessment sx={{ mr: 1, verticalAlign: 'middle' }} />
          Reports Dashboard
        </Typography>

        {/* Report Controls */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Report Filters
            </Typography>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel id="report-type-label">Report Type</InputLabel>
                  <Select
                    labelId="report-type-label"
                    label="Report Type"
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                  >
                    <MenuItem value="employee">By Employee</MenuItem>
                    <MenuItem value="project">By Project</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {reportType === 'employee' && (
                <Grid item xs={12} md={3}>
                  <Autocomplete
                    multiple
                    options={employees}
                    getOptionLabel={(option) => option.emp_name || option.name || 'Unknown Employee'}
                    value={selectedEmployees}
                    onChange={(e, newValue) => setSelectedEmployees(newValue)}
                    renderInput={(params) => (
                      <TextField {...params} label="Select Employees" />
                    )}
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => (
                        <Chip
                          variant="outlined"
                          label={option.emp_name || option.name || 'Unknown'}
                          {...getTagProps({ index })}
                          key={index}
                        />
                      ))
                    }
                  />
                </Grid>
              )}

              {reportType === 'project' && (
                <Grid item xs={12} md={3}>
                  <Autocomplete
                    multiple
                    options={projects}
                    getOptionLabel={(option) => option.job_name || option.name || 'Unknown Project'}
                    value={selectedProjects}
                    onChange={(e, newValue) => setSelectedProjects(newValue)}
                    renderInput={(params) => (
                      <TextField {...params} label="Select Projects" />
                    )}
                    renderTags={(value, getTagProps) =>
                      value.map((option, index) => (
                        <Chip
                          variant="outlined"
                          label={option.job_name || option.name || 'Unknown'}
                          {...getTagProps({ index })}
                          key={index}
                        />
                      ))
                    }
                  />
                </Grid>
              )}

              <Grid item xs={12} md={2}>
                <DatePicker
                  label="From Date"
                  value={fromDate}
                  onChange={(newValue) => setFromDate(newValue)}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: false,
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12} md={2}>
                <DatePicker
                  label="To Date"
                  value={toDate}
                  onChange={(newValue) => setToDate(newValue)}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      error: false,
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12} md={2}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={16} /> : <Refresh />}
                    onClick={handleRefresh}
                    disabled={loading}
                  >
                    {loading ? 'Loading...' : 'Generate'}
                  </Button>
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={handleClearFilters}
                    size="small"
                  >
                    Clear Filters
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Export Actions */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Export Options
            </Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email Address"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="admin@company.com"
                  type="email"
                  helperText="Enter email address to send report"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    variant="outlined"
                    startIcon={emailLoading ? <CircularProgress size={16} /> : <Email />}
                    onClick={handleSendEmail}
                    disabled={loading || !emailAddress || emailLoading}
                  >
                    {emailLoading ? 'Sending...' : 'Send Email'}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<FileDownload />}
                    onClick={handleExportCSV}
                    disabled={loading}
                  >
                    Export CSV
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<FileDownload />}
                    onClick={handleDownloadPDF}
                    disabled={loading}
                  >
                    Download PDF
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Status Messages */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {emailSuccess && (
          <Alert severity="success" sx={{ mb: 3 }} onClose={() => setEmailSuccess('')}>
            {emailSuccess}
          </Alert>
        )}

        {/* Charts */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <PieChart sx={{ mr: 1 }} />
                  Project Status Distribution
                </Typography>
                {projectStatusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={projectStatusData}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {projectStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="textSecondary">No project data available</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <BarChart sx={{ mr: 1 }} />
                  Employee Project Overview
                </Typography>
                {employeeChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsBarChart data={employeeChartData}>
                      <XAxis 
                        dataKey="name" 
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="totalProjects" fill="#2196F3" name="Total Projects" />
                      <Bar dataKey="completedProjects" fill="#4CAF50" name="Completed" />
                      <Bar dataKey="inProgressProjects" fill="#FF9800" name="In Progress" />
                      <Bar dataKey="openProjects" fill="#FF5722" name="Open" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="textSecondary">No employee data available</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Report Tables */}
        {reportType === 'employee' && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <Assessment sx={{ mr: 1 }} />
                Employee Report ({employeeReports.length} records)
              </Typography>
              <TableContainer component={Paper} elevation={0} sx={{ maxHeight: 600 }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Employee Name</strong></TableCell>
                      <TableCell align="center"><strong>Total Projects</strong></TableCell>
                      <TableCell align="center"><strong>Completed</strong></TableCell>
                      <TableCell align="center"><strong>In Progress</strong></TableCell>
                      <TableCell align="center"><strong>Open</strong></TableCell>
                      <TableCell align="center"><strong>Success Rate</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(Array.isArray(employeeReports) ? employeeReports : []).map((emp, index) => {
                      const total = Number(emp.total_projects || emp.totalProjects || 0);
                      const completed = Number(emp.completed_projects || emp.completedProjects || 0);
                      const inprogress = Number(emp.inprogress_projects || emp.inProgressProjects || 0);
                      const open = Number(emp.open_projects || emp.openProjects || 0);
                      const successRate = total > 0 ? `${Math.round((completed / total) * 100)}%` : '0%';
                      
                      return (
                        <TableRow key={emp.employee_id || emp.emp_id || index} hover>
                          <TableCell>{emp.emp_name || emp.name || 'Unknown Employee'}</TableCell>
                          <TableCell align="center">
                            <Chip label={total} color="primary" size="small" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={completed} color="success" size="small" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={inprogress} color="warning" size="small" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={open} color="info" size="small" />
                          </TableCell>
                          <TableCell align="center">
                            <Typography 
                              variant="body2" 
                              color={completed / total >= 0.8 ? 'success.main' : completed / total >= 0.5 ? 'warning.main' : 'error.main'}
                              fontWeight="bold"
                            >
                              {successRate}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {employeeReports.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          <Typography color="textSecondary">
                            {loading ? 'Loading reports...' : 'No employee reports available'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}

        {reportType === 'project' && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <Assessment sx={{ mr: 1 }} />
                Project Report ({projectReports.length} records)
              </Typography>
              <TableContainer component={Paper} elevation={0} sx={{ maxHeight: 600 }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Project Name</strong></TableCell>
                      <TableCell><strong>Project Code</strong></TableCell>
                      <TableCell><strong>Customer</strong></TableCell>
                      <TableCell align="center"><strong>Status</strong></TableCell>
                      <TableCell align="right"><strong>Total Cost</strong></TableCell>
                      <TableCell align="center"><strong>Total Hours</strong></TableCell>
                      <TableCell align="center"><strong>Employees</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(Array.isArray(projectReports) ? projectReports : []).map((project, index) => (
                      <TableRow key={project.project_id || project.job_id || index} hover>
                        <TableCell>{project.job_name || project.name || 'N/A'}</TableCell>
                        <TableCell>
                          <Chip
                            label={project.project_code || project.code || 'N/A'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>{project.cust_name || project.customer || 'N/A'}</TableCell>
                        <TableCell align="center">
                          <Chip
                            label={project.status || 'Unknown'}
                            color={
                              project.status === 'Completed' ? 'success' :
                                project.status === 'In-progress' ? 'warning' : 'primary'
                            }
                            size="small"
                          />
                        </TableCell>
                        <TableCell align="right">
                          ${Number(project.p_total_cost || project.totalCost || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell align="center">
                          {Number(project.p_total_hours || project.totalHours || 0).toLocaleString()}h
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={`${project.employee_count || project.employeeCount || 0} assigned`}
                            size="small"
                            variant="outlined"
                            color="default"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                    {projectReports.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} align="center">
                          <Typography color="textSecondary">
                            {loading ? 'Loading reports...' : 'No project reports available'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}

        {/* Summary Stats */}
        <Grid container spacing={3} sx={{ mt: 2 }}>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Employees
                </Typography>
                <Typography variant="h4">
                  {employees.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Projects
                </Typography>
                <Typography variant="h4">
                  {projects.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Active Reports
                </Typography>
                <Typography variant="h4">
                  {reportType === 'employee' ? employeeReports.length : projectReports.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Completion Rate
                </Typography>
                <Typography variant="h4">
                  {projectStatusData.length > 0 ? 
                    `${Math.round((projectStatusData.find(p => p.name === 'Completed')?.value || 0) / 
                    projectStatusData.reduce((sum, p) => sum + p.value, 0) * 100)}%` : '0%'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </LocalizationProvider>
  );
};

export default Reports;