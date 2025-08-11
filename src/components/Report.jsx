import React, { useState, useEffect } from 'react';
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
  const { user } = useAuth();

  useEffect(() => {
    fetchEmployees();
    fetchProjects();
    generateReports();
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
      setEmployees(response.data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects');
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const generateReports = async () => {
    try {
      setLoading(true);
      setError('');

      // Generate employee reports
      const employeeParams = selectedEmployees.length > 0 
        ? { employeeIds: selectedEmployees.map(emp => emp.employee_id) }
        : {};
      
      const empResponse = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/reports/by-employee', { params: employeeParams });
      setEmployeeReports(empResponse.data);

      // Generate project reports
      const projectParams = selectedProjects.length > 0 
        ? { projectIds: selectedProjects.map(proj => proj.project_id) }
        : {};
      
      const projResponse = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/reports/by-project', { params: projectParams });
      setProjectReports(projResponse.data);

    } catch (error) {
      setError('Failed to generate reports');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async () => {
    try {
      setLoading(true);
      await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/reports/send-email', {
        reportType,
        filters: {
          selectedEmployees: selectedEmployees.map(emp => emp.employee_id),
          selectedProjects: selectedProjects.map(proj => proj.project_id),
          fromDate,
          toDate,
        },
        email: emailAddress,
      });
      alert('Report sent successfully!');
    } catch (error) {
      setError('Failed to send report email');
    } finally {
      setLoading(false);
    }
  };    

  const handleExportCSV = () => {
    const data = reportType === 'employee' ? employeeReports : projectReports;
    
    if (data.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header] || '').join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}_report.csv`;
    a.click();
  };

  const getEmployeeChartData = () => {
    return employeeReports.map(emp => ({
      name: emp.emp_name,
      totalProjects: emp.total_projects || 0,
      completedProjects: emp.completed_projects || 0,
      inProgressProjects: emp.inprogress_projects || 0,
      openProjects: emp.open_projects || 0,
    }));
  };

  const getProjectStatusData = () => {
    const statusCounts = projectReports.reduce((acc, proj) => {
      acc[proj.status] = (acc[proj.status] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status,
      value: count,
      color: status === 'Open' ? '#2196F3' : status === 'In-progress' ? '#FF9800' : '#4CAF50',
    }));
  };

  const canAccess = user?.role === 'Admin' || user?.role === 'Principal';

  if (!canAccess) {
    return (
      <Box>
        <Alert severity="warning">
          You don't have permission to access reports.
        </Alert>
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
         
        {/* Report Controls */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Report Type</InputLabel>
                  <Select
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
                    getOptionLabel={(option) => option.emp_name}
                    value={selectedEmployees}
                    onChange={(e, newValue) => setSelectedEmployees(newValue)}
                    renderInput={(params) => (
                      <TextField {...params} label="Select Employees" />
                    )}
                  />
                </Grid>
              )}
              
              {reportType === 'project' && (
                <Grid item xs={12} md={3}>
                  <Autocomplete
                    multiple
                    options={projects}
                    getOptionLabel={(option) => option.job_name}
                    value={selectedProjects}
                    onChange={(e, newValue) => setSelectedProjects(newValue)}
                    renderInput={(params) => (
                      <TextField {...params} label="Select Projects" />
                    )}
                  />
                </Grid>
              )}
              
              <Grid item xs={12} md={2}>
                <DatePicker
                  label="From Date"
                  value={fromDate}
                  onChange={(newValue) => setFromDate(newValue)}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </Grid>
              
              <Grid item xs={12} md={2}>
                <DatePicker
                  label="To Date"
                  value={toDate}
                  onChange={(newValue) => setToDate(newValue)}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </Grid>
              
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<Refresh />}
                  onClick={generateReports}
                  disabled={loading}
                  sx={{ height: '56px' }}
                >
                  Generate
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Export Actions */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email Address"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="admin@company.com"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="outlined"
                    startIcon={<Email />}
                    onClick={handleSendEmail}
                    disabled={loading || !emailAddress}
                  >
                    Send Email
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<FileDownload />}
                    onClick={handleExportCSV}
                  >
                    Export CSV
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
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
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={getProjectStatusData()}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {getProjectStatusData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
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
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsBarChart data={getEmployeeChartData()}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalProjects" fill="#2196F3" name="Total Projects" />
                    <Bar dataKey="completedProjects" fill="#4CAF50" name="Completed" />
                  </RechartsBarChart>
                </ResponsiveContainer>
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
                Employee Report
              </Typography>
              <TableContainer component={Paper} elevation={0}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Employee Name</TableCell>
                      <TableCell>Total Projects</TableCell>
                      <TableCell>Completed</TableCell>
                      <TableCell>In Progress</TableCell>
                      <TableCell>Open</TableCell>
                      <TableCell>Success Rate</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {employeeReports.map((emp, index) => (
                      <TableRow key={index}>
                        <TableCell>{emp.emp_name}</TableCell>
                        <TableCell>
                          <Chip 
                            label={emp.total_projects || 0} 
                            color="primary" 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={emp.completed_projects || 0} 
                            color="success" 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={emp.inprogress_projects || 0} 
                            color="warning" 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={emp.open_projects || 0} 
                            color="info" 
                            size="small" 
                          />
                        </TableCell>
                        <TableCell>
                          {emp.total_projects > 0 
                            ? `${Math.round((emp.completed_projects / emp.total_projects) * 100)}%`
                            : '0%'
                          }
                        </TableCell>
                      </TableRow>
                    ))}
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
                Project Report
              </Typography>
              <TableContainer component={Paper} elevation={0}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Project Name</TableCell>
                      <TableCell>Project Code</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Total Cost</TableCell>
                      <TableCell>Total Hours</TableCell>
                      <TableCell>Employees</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {projectReports.map((project, index) => (
                      <TableRow key={index}>
                        <TableCell>{project.job_name}</TableCell>
                        <TableCell>
                          <Chip 
                            label={project.project_code || 'N/A'} 
                            size="small" 
                            variant="outlined" 
                          />
                        </TableCell>
                        <TableCell>{project.cust_name}</TableCell>
                        <TableCell>
                          <Chip 
                            label={project.status} 
                            color={
                              project.status === 'Completed' ? 'success' :
                              project.status === 'In-progress' ? 'warning' : 'primary'
                            }
                            size="small" 
                          />
                        </TableCell>
                        <TableCell>${project.p_total_cost || '0.00'}</TableCell>
                        <TableCell>{project.p_total_hours || 0}h</TableCell>
                        <TableCell>
                          <Chip 
                            label={`${project.employee_count || 0} assigned`} 
                            size="small" 
                            variant="outlined" 
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}
      </Box>
    </LocalizationProvider>
  );
};

export default Reports;