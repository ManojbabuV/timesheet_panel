 import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  MenuItem,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Snackbar,
  Tabs,
  Tab,
  Collapse,
  IconButton,
  useTheme
} from '@mui/material';
import {
  Work,
  AttachMoney,
  People,
  Schedule,
  TrendingUp,
  HourglassEmpty,
  Send,
  CheckCircle,
  Error,
  KeyboardArrowDown,
  KeyboardArrowUp
} from '@mui/icons-material';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import axios from 'axios';

export default function Dashboard() {
  const theme = useTheme();
  const [dashboardData, setDashboardData] = useState(null);
  const [projectData, setProjectData] = useState([]);
  const [employeeData, setEmployeeData] = useState([]);
  const [customerData, setCustomerData] = useState([]);
  const [allocationData, setAllocationData] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [sendingReport, setSendingReport] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [activeTab, setActiveTab] = useState(0);
  const [tableExpanded, setTableExpanded] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadAll = async () => {
      setLoading(true);
      try {
        const [dashRes, projRes, empRes, custRes, allocRes] = await Promise.all([
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/dashboard'),
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects'),
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees'),
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/customers'),
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/service')
        ]);

        if (!mounted) return;
        setDashboardData(dashRes.data || {});
        setProjectData(projRes.data || []);
        setEmployeeData(empRes.data || []);
        setCustomerData(custRes.data || []);
        setAllocationData(allocRes.data || []);
      } catch (err) {
        console.error('Error loading dashboard data', err);
        showSnackbar('Error loading dashboard data', 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadAll();
    return () => { mounted = false; };
  }, []);

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };
  const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

  // Use memo to avoid recalculations on every render
  const filteredAllocationData = useMemo(() => {
    return allocationData.filter(item => {
      const nameMatch = !searchTerm ||
        (item.project_name && item.project_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.employee_name && item.employee_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.customer_name && item.customer_name.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesProject = !projectFilter || String(item.project_id) === String(projectFilter);
      const matchesEmployee = !employeeFilter || String(item.employee_id) === String(employeeFilter);
      // Compare by customer id (safer) but fall back to name if id is not present
      const matchesCustomer = !customerFilter ||
        String(item.customer_id || item.customer_id === 0 ? item.customer_id : item.customer_id) === String(customerFilter) ||
        String(item.customer_name || '').toLowerCase() === String(customerFilter).toLowerCase();

      return nameMatch && matchesProject && matchesEmployee && matchesCustomer;
    });
  }, [allocationData, searchTerm, projectFilter, employeeFilter, customerFilter]);

  // Summary statistics
  const totalAllocatedHours = useMemo(() => filteredAllocationData.reduce((s, it) => s + (Number(it.allocated_hours) || 0), 0), [filteredAllocationData]);
  const totalUtilizedHours = useMemo(() => filteredAllocationData.reduce((s, it) => s + (Number(it.utilized_hours) || 0), 0), [filteredAllocationData]);
  const balanceHours = totalAllocatedHours - totalUtilizedHours;
  const utilizationPercentage = totalAllocatedHours > 0 ? Math.round((totalUtilizedHours / totalAllocatedHours) * 100) : 0;

  const statsCards = useMemo(() => [
    { title: 'TOTAL PROJECTS', value: dashboardData?.overview?.totalProjects ?? projectData.length, icon: <Work />, color: theme.palette.primary.main },
    { title: 'TOTAL VALUE', value: `$${(projectData.reduce((sum, p) => sum + (Number(p.project_value) || 0), 0)).toLocaleString()}`, icon: <AttachMoney />, color: theme.palette.success.main },
    { title: 'EMPLOYEES', value: dashboardData?.overview?.totalEmployees ?? employeeData.length, icon: <People />, color: theme.palette.grey[600] },
    { title: 'ALLOCATED HRS', value: totalAllocatedHours.toLocaleString(), icon: <Schedule />, color: theme.palette.warning.main },
    { title: 'UTILIZED HRS', value: totalUtilizedHours.toLocaleString(), icon: <TrendingUp />, color: theme.palette.info.main },
    { title: 'BALANCE HRS', value: balanceHours.toLocaleString(), icon: <HourglassEmpty />, color: balanceHours >= 0 ? theme.palette.success.main : theme.palette.error.main }
  ], [dashboardData, projectData, employeeData, totalAllocatedHours, totalUtilizedHours, balanceHours, theme.palette]);

  // Project status data (filtered)
  const projectStatusData = useMemo(() => {
    const base = [
      { name: 'Open', value: dashboardData?.byStatus?.projects?.open || 0, color: theme.palette.primary.main },
      { name: 'In Progress', value: dashboardData?.byStatus?.projects?.inProgress || 0, color: theme.palette.warning.main },
      { name: 'Completed', value: dashboardData?.byStatus?.projects?.done || 0, color: theme.palette.success.main },
    ];

    if (!projectFilter && !employeeFilter && !customerFilter) return base;

    const filteredProjectIds = [...new Set(filteredAllocationData.map(i => i.project_id))];
    const filteredProjects = projectData.filter(p => filteredProjectIds.includes(p.project_id));
    const statusCounts = { open: 0, inProgress: 0, done: 0 };

    filteredProjects.forEach(project => {
      const st = (project.status || '').toLowerCase();
      if (st.includes('open')) statusCounts.open++; 
      else if (st.includes('progress')) statusCounts.inProgress++;
      else if (st.includes('complete') || st.includes('done')) statusCounts.done++;
    });

    return [
      { name: 'Open', value: statusCounts.open, color: theme.palette.primary.main },
      { name: 'In Progress', value: statusCounts.inProgress, color: theme.palette.warning.main },
      { name: 'Completed', value: statusCounts.done, color: theme.palette.success.main },
    ];
  }, [dashboardData, projectData, filteredAllocationData, projectFilter, employeeFilter, customerFilter, theme.palette]);

  const topAllocations = useMemo(() => {
    return [...filteredAllocationData]
      .sort((a, b) => (Number(b.allocated_hours) || 0) - (Number(a.allocated_hours) || 0))
      .slice(0, 5);
  }, [filteredAllocationData]);

  const handleSendReport = async () => {
    setSendingReport(true);
    try {
      await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/reports/send-email', {
        reportType: 'dashboard',
        filters: { projectFilter, employeeFilter, customerFilter },
        email: ''
      });
      showSnackbar('Dashboard report sent successfully as PDF attachment!', 'success');
    } catch (err) {
      console.error('Error sending report', err);
      showSnackbar('Failed to send report. Please try again.', 'error');
    } finally {
      setSendingReport(false);
    }
  };

  if (loading || !dashboardData) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
        <CircularProgress size={48} />
        <Typography variant="h6" sx={{ ml: 2 }}>Loading Dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Stats Cards */}
      <Grid container spacing={1} sx={{ mb: 2 }}>
        {statsCards.map((card, idx) => (
          <Grid item xs={12} sm={6} md={4} lg={2} key={idx}>
            <Card sx={{ height: '100%', boxShadow: 1, borderRadius: 2 }}>
              <CardContent sx={{ p: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Avatar sx={{ bgcolor: card.color, width: 36, height: 36, mr: 1, color: theme.palette.getContrastText(card.color) }}>
                    {card.icon}
                  </Avatar>
                  <Box>
                    <Typography variant="caption" color="text.secondary">{card.title}</Typography>
                    <Typography variant="body1" fontWeight="bold">{card.value}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filters Row - responsive: wraps on small screens */}
      <Card sx={{ mb: 2, borderRadius: 2, boxShadow: 1 }}>
        <CardContent sx={{ px: 1 }}>
          <Grid container spacing={1} alignItems="center" sx={{ pb: 1 }}>
            <Grid item xs={12} sm="auto" sx={{ flex: '0 0 220px', minWidth: 140 }}>
              <TextField fullWidth size="small" select label="Project" value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
                <MenuItem value="">All Projects</MenuItem>
                {projectData.map(p => (
                  <MenuItem key={p.project_id} value={p.project_id}>{p.job_name}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm="auto" sx={{ flex: '0 0 200px', minWidth: 140 }}>
              <TextField fullWidth size="small" select label="Employee" value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)}>
                <MenuItem value="">All Employees</MenuItem>
                {employeeData.map(emp => (
                  <MenuItem key={emp.employee_id} value={emp.employee_id}>{emp.emp_name}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm="auto" sx={{ flex: '0 0 200px', minWidth: 140 }}>
              <TextField fullWidth size="small" select label="Customer" value={customerFilter} onChange={e => setCustomerFilter(e.target.value)}>
                <MenuItem value="">All Customers</MenuItem>
                {customerData.map(c => (
                  <MenuItem key={c.customer_id} value={c.customer_id}>{c.customer_name}</MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* spacer */}
            <Box sx={{ flex: '1 1 auto' }} />

            <Grid item xs={12} sm="auto" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" sx={{ mr: 1 }}>Utilization</Typography>

              <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                {utilizationPercentage > 0 ? (
                  <CircularProgress variant="determinate" value={utilizationPercentage} size={40} thickness={4}
                    sx={{ color: utilizationPercentage >= 80 ? theme.palette.success.main : utilizationPercentage >= 60 ? theme.palette.warning.main : theme.palette.error.main }} />
                ) : (
                  <Box sx={{ width: 40, height: 40, borderRadius: '50%', border: `4px solid ${theme.palette.grey[300]}` }} />
                )}

                <Box sx={{ top: 0, left: 0, bottom: 0, right: 0, position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography variant="caption">{`${utilizationPercentage}%`}</Typography>
                </Box>
              </Box>

              <Chip label={utilizationPercentage >= 80 ? 'Excellent' : utilizationPercentage >= 60 ? 'Good' : 'Needs Attention'} size="small"
                color={utilizationPercentage >= 80 ? 'success' : utilizationPercentage >= 60 ? 'warning' : 'error'} />
            </Grid>

            <Grid item xs={12} sm="auto" sx={{ minWidth: 160 }}>
              <Typography variant="body2" color="text.secondary">Showing {filteredAllocationData.length} of {allocationData.length} records</Typography>
            </Grid>

            <Grid item xs={12} sm="auto">
              <Button variant="contained" startIcon={sendingReport ? <CircularProgress size={18} color="inherit" /> : <Send />} onClick={handleSendReport} disabled={sendingReport}
                sx={{ height: 40, whiteSpace: 'nowrap', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', '&:hover': { background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)' } }}>
                {sendingReport ? 'SENDING' : 'SEND REPORT'}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} sx={{ mb: 2 }}>
        <Tab label="Overview" />
        <Tab label="Allocations" />
        <Tab label="Analytics" />
      </Tabs>

      {activeTab === 0 && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', borderRadius: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Project Status</Typography>
                <Box sx={{ height: 250 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={projectStatusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                        {projectStatusData.map((entry, i) => <Cell key={`c-${i}`} fill={entry.color} />)}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} projects`, 'Count']} />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%', borderRadius: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Employee Utilization Distribution</Typography>
                <Box sx={{ height: 250 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filteredAllocationData.slice(0, 8).map(it => ({ name: it.employee_name?.split(' ')[0] || 'Unknown', utilization: it.allocated_hours ? Math.round((Number(it.utilized_hours) || 0) / (Number(it.allocated_hours) || 1) * 100) : 0 }))}>
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => [`${value}%`, 'Utilization']} />
                      <Bar dataKey="utilization">
                        {filteredAllocationData.slice(0, 8).map((item, index) => {
                          const util = item.allocated_hours ? Math.round((Number(item.utilized_hours) || 0) / (Number(item.allocated_hours) || 1) * 100) : 0;
                          const color = util >= 80 ? theme.palette.success.main : util >= 60 ? theme.palette.warning.main : theme.palette.error.main;
                          return <Cell key={`bcell-${index}`} fill={color} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {activeTab === 1 && (
        <Card sx={{ borderRadius: 2 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6">Resource Allocation Summary</Typography>
              <IconButton onClick={() => setTableExpanded(s => !s)} size="small">{tableExpanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}</IconButton>
            </Box>

            <TableContainer component={Paper} elevation={0} sx={{ mb: 1 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Project</strong></TableCell>
                    <TableCell><strong>Employee</strong></TableCell>
                    <TableCell align="right"><strong>Allocated</strong></TableCell>
                    <TableCell align="right"><strong>Utilized</strong></TableCell>
                    <TableCell align="right"><strong>Util %</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {topAllocations.map((row, i) => {
                    const allocated = Number(row.allocated_hours) || 0;
                    const utilized = Number(row.utilized_hours) || 0;
                    const util = allocated ? Math.round((utilized / allocated) * 100) : 0;
                    return (
                      <TableRow key={`top-${i}`}>
                        <TableCell>{row.project_name?.split(' ')[0] || 'N/A'}</TableCell>
                        <TableCell>{row.employee_name?.split(' ')[0] || 'N/A'}</TableCell>
                        <TableCell align="right">{allocated}</TableCell>
                        <TableCell align="right">{utilized}</TableCell>
                        <TableCell align="right"><Chip label={`${util}%`} size="small" variant="outlined" color={util >= 80 ? 'success' : util >= 50 ? 'primary' : 'warning'} /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography variant="caption" color="text.secondary">Showing top {topAllocations.length} allocations. {filteredAllocationData.length > topAllocations.length && `Expand to see all ${filteredAllocationData.length}`}</Typography>

            <Collapse in={tableExpanded} timeout="auto" unmountOnExit>
              <TableContainer component={Paper} elevation={0} sx={{ mt: 2, maxHeight: 300, overflowY: 'auto', overflowX: 'auto' }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Project</strong></TableCell>
                      <TableCell><strong>Employee</strong></TableCell>
                      <TableCell><strong>Customer</strong></TableCell>
                      <TableCell align="right"><strong>Allocated</strong></TableCell>
                      <TableCell align="right"><strong>Utilized</strong></TableCell>
                      <TableCell align="right"><strong>Balance</strong></TableCell>
                      <TableCell align="right"><strong>Util %</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredAllocationData.map((row, i) => {
                      const allocated = Number(row.allocated_hours) || 0;
                      const utilized = Number(row.utilized_hours) || 0;
                      const balance = allocated - utilized;
                      const util = allocated ? Math.round((utilized / allocated) * 100) : 0;

                      return (
                        <TableRow key={`row-${i}`}>
                          <TableCell>{row.project_name || 'N/A'}</TableCell>
                          <TableCell>{row.employee_name || 'N/A'}</TableCell>
                          <TableCell>{row.customer_name || 'N/A'}</TableCell>
                          <TableCell align="right">{allocated}</TableCell>
                          <TableCell align="right">{utilized}</TableCell>
                          <TableCell align="right" sx={{ color: balance >= 0 ? theme.palette.success.main : theme.palette.error.main }}>{balance}</TableCell>
                          <TableCell align="right"><Chip label={`${util}%`} size="small" variant="outlined" color={util >= 80 ? 'success' : util >= 50 ? 'primary' : 'warning'} /></TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Collapse>
          </CardContent>
        </Card>
      )}

      {activeTab === 2 && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Allocation vs Utilization Analytics</Typography>
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filteredAllocationData.slice(0, 10)}>
                      <XAxis dataKey="project_name" hide />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="allocated_hours" name="Allocated Hours" fill={theme.palette.primary.main} />
                      <Bar dataKey="utilized_hours" name="Utilized Hours" fill={theme.palette.success.main} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Customer Distribution</Typography>
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={Object.entries(filteredAllocationData.reduce((acc, item) => { const customer = item.customer_name || 'Unknown'; acc[customer] = (acc[customer] || 0) + (Number(item.allocated_hours) || 0); return acc; }, {})).map(([name, hours]) => ({ name, value: hours })).slice(0, 8)} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}>
                        {Object.entries(filteredAllocationData.reduce((acc, item) => { const customer = item.customer_name || 'Unknown'; acc[customer] = (acc[customer] || 0) + (Number(item.allocated_hours) || 0); return acc; }, {})).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 60%)`} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} hours`, 'Allocated']} />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled" icon={snackbar.severity === 'success' ? <CheckCircle /> : <Error />}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Grid,
//   Card,
//   CardContent,
//   Typography,
//   Avatar,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   Paper,
//   TextField,
//   MenuItem,
//   Button,
//   Chip,
//   Alert,
//   CircularProgress,
//   Snackbar,
//   Tabs,
//   Tab,
//   Collapse,
//   IconButton,
//   useTheme
// } from '@mui/material';
// import {
//   Work,
//   AttachMoney,
//   People,
//   Schedule,
//   TrendingUp,
//   HourglassEmpty,
//   Search,
//   Send,
//   PictureAsPdf,
//   CheckCircle,
//   Error,
//   KeyboardArrowDown,
//   KeyboardArrowUp
// } from '@mui/icons-material';
// import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
// import axios from 'axios';

// const Dashboard = () => {
//   const [dashboardData, setDashboardData] = useState(null);
//   const [projectData, setProjectData] = useState([]);
//   const [employeeData, setEmployeeData] = useState([]);
//   const [allocationData, setAllocationData] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [projectFilter, setProjectFilter] = useState('');
//   // const [employeeFilter, setEmployeeFilter] = useState('');
//   const [customerFilter, setCustomerFilter] = useState('');
//   const [loading, setLoading] = useState(true);
//   const [sendingReport, setSendingReport] = useState(false);
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
//   const [activeTab, setActiveTab] = useState(0);
//   const [tableExpanded, setTableExpanded] = useState(false);
//   const theme = useTheme();
// const [employeeFilter, setEmployeeFilter] = useState('');
// const [displayData, setDisplayData] = useState([]);
// const [allData, setAllData] = useState([]);
//   useEffect(() => {
//     fetchDashboardData();
//     fetchProjectData();
//     fetchEmployeeData();
//     fetchAllocationData();
//   }, []);
// useEffect(() => {
//   let filtered = allData;

//   if (employeeFilter) {
//     filtered = filtered.filter(item => item.emp_id === employeeFilter);
//   }

//   setDisplayData(filtered);
// }, [employeeFilter, allData]);
//   const fetchDashboardData = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/dashboard');
//       setDashboardData(response.data);
//     } catch (error) {
//       console.error('Error fetching dashboard data:', error);
//       showSnackbar('Error fetching dashboard data', 'error');
//     }
//   };

//   const fetchProjectData = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects');
//       setProjectData(response.data);
//     } catch (error) {
//       console.error('Error fetching project data:', error);
//     }
//   };

//   const fetchEmployeeData = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
//       setEmployeeData(response.data);
//     } catch (error) {
//       console.error('Error fetching employee data:', error);
//     }
//   };

//   const fetchAllocationData = async () => {
//     try {
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/service');
//       setAllocationData(response.data);
//     } catch (error) {
//       console.error('Error fetching allocation data:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // const handleSendReport = async () => {
//   //   setSendingReport(true);
//   //   try {
//   //     const response = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/reports/send-email', {
//   //       reportType: 'dashboard',
//   //       filters: { projectFilter, employeeFilter, customerFilter },
//   //       email: '',
//   //     });
      
//   //     showSnackbar('Dashboard report sent successfully as PDF attachment!', 'success');
//   //   } catch (error) {
//   //     console.error('Error sending report:', error);
//   //     showSnackbar('Failed to send report. Please try again.', 'error');
//   //   } finally {
//   //     setSendingReport(false);
//   //   }
//   // };

//   const handleSendReport = async () => {
//   setSendingReport(true);
//   try {
//     const response = await axios.post(
//       'https://25770bzk-5006.inc1.devtunnels.ms/api/reports/send-email',             
//       {
//         reportType: 'dashboard',
//         filters: { projectFilter, employeeFilter, customerFilter },
//         email: '',                           
//       }
//     );
//     showSnackbar('Dashboard report sent successfully as PDF attachment!', 'success');
//   } catch (error) {
//     console.error('Error sending report:', error);
//     showSnackbar('Failed to send report. Please try again.', 'error');
//   } finally {
//     setSendingReport(false);
//   }
// };

//   const showSnackbar = (message, severity = 'success') => {
//     setSnackbar({ open: true, message, severity });
//   };

//   const handleCloseSnackbar = () => {
//     setSnackbar({ ...snackbar, open: false });
//   };

//   const handleTabChange = (event, newValue) => {
//     setActiveTab(newValue);
//   };

//   const toggleTableExpand = () => {
//     setTableExpanded(!tableExpanded);
//   };

//   if (loading || !dashboardData) {
//     return (
//       <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
//         <CircularProgress size={60} />
//         <Typography variant="h6" sx={{ ml: 2 }}>Loading Dashboard...</Typography>
//       </Box>
//     );
//   }

//   // Calculate real-time statistics
//   const totalAllocatedHours = allocationData.reduce((sum, item) => sum + (item.allocated_hours || 0), 0);
//   const totalUtilizedHours = allocationData.reduce((sum, item) => sum + (item.utilized_hours || 0), 0);
//   const balanceHours = totalAllocatedHours - totalUtilizedHours;
//   const utilizationPercentage = totalAllocatedHours > 0 ? Math.round((totalUtilizedHours / totalAllocatedHours) * 100) : 0;

//   const statsCards = [
//     {
//       title: 'TOTAL PROJECTS',
//       value: dashboardData.overview?.totalProjects || projectData.length,
//       icon: <Work />,
//       color: theme.palette.primary.main,
//     },
//     {
//       title: 'TOTAL VALUE',
//       value: `$${(projectData.reduce((sum, p) => sum + (p.project_value || 0), 0)).toLocaleString()}`,
//       icon: <AttachMoney />,
//       color: theme.palette.success.main,
//     },
//     {
//       title: 'EMPLOYEES',
//       value: dashboardData.overview?.totalEmployees || employeeData.length,
//       icon: <People />,
//       color: theme.palette.grey[600],
//     },
//     {
//       title: 'ALLOCATED HRS',
//       value: totalAllocatedHours.toLocaleString(),
//       icon: <Schedule />,
//       color: theme.palette.warning.main,
//     },
//     {
//       title: 'UTILIZED HRS',
//       value: totalUtilizedHours.toLocaleString(),
//       icon: <TrendingUp />,
//       color: theme.palette.info.main,
//     },
//     {
//       title: 'BALANCE HRS',
//       value: balanceHours.toLocaleString(),
//       icon: <HourglassEmpty />,
//       color: balanceHours >= 0 ? theme.palette.success.main : theme.palette.error.main,
//     },
//   ];

//   const projectStatusData = [
//     { name: 'Open', value: dashboardData.byStatus?.projects?.open || 0, color: theme.palette.primary.main },
//     { name: 'In Progress', value: dashboardData.byStatus?.projects?.inProgress || 0, color: theme.palette.warning.main },
//     { name: 'Completed', value: dashboardData.byStatus?.projects?.done || 0, color: theme.palette.success.main },
//   ];

//   const timesheetStatusData = [
//     { name: 'Submitted', value: dashboardData.byStatus?.timesheets?.submitted || 0, color: theme.palette.primary.main },
//     { name: 'Approved', value: dashboardData.byStatus?.timesheets?.approved || 0, color: theme.palette.success.main },
//     { name: 'Rejected', value: dashboardData.byStatus?.timesheets?.rejected || 0, color: theme.palette.error.main },
//   ];

//   // Filter allocation data based on search and filters
//   const filteredAllocationData = allocationData.filter(item => {
//     const matchesSearch = !searchTerm || 
//       item.project_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       item.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       item.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());

//     const matchesProject = !projectFilter || item.project_id === projectFilter;
//     // Fix: compare as string for employee_id
//     const matchesEmployee = !employeeFilter || String(item.employee_id) === String(employeeFilter);
//     const matchesCustomer = !customerFilter || item.customer_id === customerFilter;

//     return matchesSearch && matchesProject && matchesEmployee && matchesCustomer;
//   });

//   // Summary for top allocations
//   const topAllocations = filteredAllocationData
//     .sort((a, b) => (b.allocated_hours || 0) - (a.allocated_hours || 0))
//     .slice(0, 5);

//   return (
//     <Box>
//    <Box sx={{ display: 'flex', mb: 1 }}> 
//       </Box>  

//       {/* Stats Cards - Compact Layout */}
//       <Grid container spacing={1} sx={{ mb: 2 }}>
//         {statsCards.map((card, index) => (
//           <Grid item xs={6} sm={4} md={2} key={index}>
//             <Card sx={{ height: '100%', boxShadow: 1, borderRadius: 2 }}>
//               <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
//                 <Box sx={{ display: 'flex', alignItems: 'center' }}>
//                   <Avatar sx={{ 
//                     bgcolor: card.color, 
//                     width: 36, 
//                     height: 36,
//                     mr: 1,
//                     color: theme.palette.getContrastText(card.color)
//                   }}>
//                     {card.icon}
//                   </Avatar>
//                   <Box>
//                     <Typography variant="caption" color="text.secondary">
//                       {card.title}
//                     </Typography>
//                     <Typography variant="body1" fontWeight="bold">
//                       {card.value}
//                     </Typography>
//                   </Box>
//                 </Box>
//               </CardContent>
//             </Card>
//           </Grid>
//         ))}
//       </Grid> 
// <Card sx={{ mb: 2, borderRadius: 2, boxShadow: 1 }}>
//   <CardContent>
//     {/* Filters + Utilization in one row */}
//     <Grid container spacing={1} alignItems="center">
//       {/* Search */}
//       {/* <Grid item xs={12} md={3}>
//         <TextField
//           fullWidth
//           size="small"
//           placeholder="Search..."
//           value={searchTerm}
//           onChange={e => setSearchTerm(e.target.value)}
//           InputProps={{
//             startAdornment: <Search fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
//           }}
//         />
//       </Grid> */}

//       {/* Project filter */}
//       <Grid item xs={12} md={2}>
//         <TextField
//           fullWidth
//           size="small"
//           select
//           label="Project"
//           value={projectFilter}
//           onChange={e => setProjectFilter(e.target.value)}
//         >
//           <MenuItem value="">All Projects</MenuItem>
//           {projectData.map(p => (
//             <MenuItem key={p.project_id} value={p.project_id}>
//               {p.job_name}
//             </MenuItem>
//           ))}
//         </TextField>
//       </Grid>

//       {/* Employee filter */}
//       <Grid item xs={12} md={2}> 
//         <TextField
//   fullWidth
//   size="small"
//   select
//   label="Employee"
//   value={employeeFilter}
//   onChange={e => setEmployeeFilter(e.target.value)}
// >
//   <MenuItem value="">All Employees</MenuItem>
//   {employeeData.map(e => (
// <MenuItem key={e.employee_id} value={String(e.employee_id)}>
//   {e.emp_name}
// </MenuItem>

//   ))}
// </TextField>

//       </Grid>

//       {/* Utilization circle */}
//       <Grid item xs={12} md={3}>
//         <Box sx={{ display: 'flex', alignItems: 'center' }}> 
//             <Typography variant="body2" sx={{ mr: 2 }}>
//       Utilization
//     </Typography>
//     <Box sx={{ position: 'relative', display: 'inline-flex' }}>
//       {utilizationPercentage > 0 ? (
//         <CircularProgress
//           variant="determinate"
//           value={utilizationPercentage}
//           size={40}
//           thickness={4}
//           sx={{
//             color:
//               utilizationPercentage >= 80
//                 ? theme.palette.success.main
//                 : utilizationPercentage >= 60
//                 ? theme.palette.warning.main
//                 : theme.palette.error.main,
//           }}
//         />
//       ) : ( 
//         <Box
//           sx={{
//             width: 40,
//             height: 40,
//             borderRadius: '50%',
//             border: `4px solid ${theme.palette.grey[300]}`,
//           }}
//         />
//       )}
//       <Box
//         sx={{
//           top: 0,
//           left: 0,
//           bottom: 0,
//           right: 0,
//           position: 'absolute',
//           display: 'flex',
//           alignItems: 'center',
//           justifyContent: 'center',
//         }}
//       >
//         <Typography variant="caption">
//           {`${utilizationPercentage}%`}
//         </Typography>
//       </Box>
//     </Box>
//           <Chip
//             label={
//               utilizationPercentage >= 80
//                 ? 'Excellent'
//                 : utilizationPercentage >= 60
//                 ? 'Good'
//                 : 'Needs Attention'
//             }
//             size="small"
//             color={
//               utilizationPercentage >= 80
//                 ? 'success'
//                 : utilizationPercentage >= 60
//                 ? 'warning'
//                 : 'error'
//             }
//             sx={{ ml: 1 }}
//           />
//         </Box>
//       </Grid>

//       {/* Send report */}
//       <Grid item xs={12} md={2}>
//         <Button
//           fullWidth
//           variant="contained"
//           startIcon={sendingReport ? <CircularProgress size={20} color="inherit" /> : <Send />}
//           onClick={handleSendReport}
//           disabled={sendingReport}
//           sx={{
//             height: '40px',
//             background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
//             '&:hover': {
//               background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
//             },
//           }}
//         >
//           {sendingReport ? 'SENDING' : 'REPORT'}
//         </Button>
//       </Grid>
//     </Grid>

   
//   </CardContent>
// </Card>

//       {/* Tabs for Content Sections */}
//       <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 2 }}>
//         <Tab label="Overview" />
//         <Tab label="Allocations" />
//         <Tab label="Analytics" />
//       </Tabs>

//       {/* Tab Content */}
//       {activeTab === 0 && (
//         <Grid container spacing={2}>
//           {/* Project Status */}
//           <Grid item xs={12} md={6}>
//             <Card sx={{ height: '100%', borderRadius: 2, boxShadow: 1 }}>
//               <CardContent>
//                 <Typography variant="h6" gutterBottom>
//                   Project Status
//                 </Typography>
//                 <Box sx={{ height: 250 }}>
//                   <ResponsiveContainer width="100%" height="100%">
//                     <PieChart>
//                       <Pie
//                         data={projectStatusData}
//                         cx="50%"
//                         cy="50%"
//                         outerRadius={80}
//                         fill="#8884d8"
//                         dataKey="value"
//                         label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
//                       >
//                         {projectStatusData.map((entry, index) => (
//                           <Cell key={`cell-${index}`} fill={entry.color} />
//                         ))}
//                       </Pie>
//                       <Tooltip formatter={(value) => [`${value} projects`, 'Count']} />
//                     </PieChart>
//                   </ResponsiveContainer>
//                 </Box>
//               </CardContent>
//             </Card>
//           </Grid>

//           {/* Timesheet Status */}
//           <Grid item xs={12} md={6}>
//             <Card sx={{ height: '100%', borderRadius: 2, boxShadow: 1 }}>
//               <CardContent>
//                 <Typography variant="h6" gutterBottom>
//                   Timesheet Status
//                 </Typography>
//                 <Box sx={{ height: 250 }}>
//                   <ResponsiveContainer width="100%" height="100%">
//                     <BarChart data={timesheetStatusData}>
//                       <XAxis dataKey="name" />
//                       <YAxis />
//                       <Tooltip />
//                       <Bar dataKey="value" fill="#2196F3">
//                         {timesheetStatusData.map((entry, index) => (
//                           <Cell key={`cell-${index}`} fill={entry.color} />
//                         ))}
//                       </Bar>
//                     </BarChart>
//                   </ResponsiveContainer>
//                 </Box>
//               </CardContent>
//             </Card>
//           </Grid>
//         </Grid>
//       )}

//       {activeTab === 1 && (
//         <Card sx={{ borderRadius: 2, boxShadow: 1 }}>
//           <CardContent>
//             <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
//               <Typography variant="h6">
//                 Resource Allocation Summary
//               </Typography>
//               <IconButton onClick={toggleTableExpand} size="small">
//                 {tableExpanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
//               </IconButton>
//             </Box>
            
//             {/* Summary Table - Always Visible */}
//             <TableContainer component={Paper} elevation={0} sx={{ mb: 1 }}>
//               <Table size="small">
//                 <TableHead>
//                   <TableRow>
//                     <TableCell><strong>Project</strong></TableCell>
//                     <TableCell><strong>Employee</strong></TableCell>
//                     <TableCell align="right"><strong>Allocated</strong></TableCell>
//                     <TableCell align="right"><strong>Utilized</strong></TableCell>
//                     <TableCell align="right"><strong>Util %</strong></TableCell>
//                   </TableRow>
//                 </TableHead>
//                 <TableBody>
//                   {topAllocations.map((row, index) => {
//                     const utilization = row.allocated_hours > 0 ? 
//                       Math.round((row.utilized_hours / row.allocated_hours) * 100) : 0;
                    
//                     return (
//                       <TableRow key={index}>
//                         <TableCell>{row.project_name?.split(' ')[0] || 'N/A'}</TableCell>
//                         <TableCell>{row.employee_name?.split(' ')[0] || 'N/A'}</TableCell>
//                         <TableCell align="right">{row.allocated_hours || 0}</TableCell>
//                         <TableCell align="right">{row.utilized_hours || 0}</TableCell>
//                         <TableCell align="right">
//                           <Chip 
//                             label={`${utilization}%`}
//                             size="small"
//                             variant="outlined"
//                             color={
//                               utilization >= 90 ? 'error' :
//                               utilization >= 80 ? 'success' :
//                               utilization >= 50 ? 'primary' : 'warning'
//                             }
//                           />
//                         </TableCell>
//                       </TableRow>
//                     );
//                   })}
//                 </TableBody>
//               </Table>
//             </TableContainer>
            
//             <Typography variant="caption" color="text.secondary">
//               Showing top {topAllocations.length} allocations. {filteredAllocationData.length > 5 && 
//                 `Expand to see all ${filteredAllocationData.length}`}
//             </Typography>

//             {/* Detailed Table - Collapsible */}
//             {/* <Collapse in={tableExpanded} timeout="auto" unmountOnExit>
//               <TableContainer component={Paper} elevation={0} sx={{ mt: 2 }}>
//                 <Table size="small">
//                   <TableHead>
//                     <TableRow>
//                       <TableCell><strong>Project</strong></TableCell>
//                       <TableCell><strong>Employee</strong></TableCell>
//                       <TableCell><strong>Customer</strong></TableCell>
//                       <TableCell align="right"><strong>Allocated</strong></TableCell>
//                       <TableCell align="right"><strong>Utilized</strong></TableCell>
//                       <TableCell align="right"><strong>Balance</strong></TableCell>
//                       <TableCell align="right"><strong>Util %</strong></TableCell>
//                     </TableRow>
//                   </TableHead>
//                   <TableBody>
//                     {filteredAllocationData.map((row, index) => {
//                       const utilization = row.allocated_hours > 0 ? 
//                         Math.round((row.utilized_hours / row.allocated_hours) * 100) : 0;
//                       const balance = (row.allocated_hours || 0) - (row.utilized_hours || 0);
                      
//                       return (
//                         <TableRow key={index}>
//                           <TableCell>{row.project_name || 'N/A'}</TableCell>
//                           <TableCell>{row.employee_name || 'N/A'}</TableCell>
//                           <TableCell>{row.customer_name || 'N/A'}</TableCell>
//                           <TableCell align="right">{row.allocated_hours || 0}</TableCell>
//                           <TableCell align="right">{row.utilized_hours || 0}</TableCell>
//                           <TableCell align="right" sx={{ color: balance >= 0 ? theme.palette.success.main : theme.palette.error.main }}>
//                             {balance}
//                           </TableCell>
//                           <TableCell align="right">
//                             <Chip 
//                               label={`${utilization}%`}
//                               size="small"
//                               variant="outlined"
//                               color={
//                                 utilization >= 90 ? 'error' :
//                                 utilization >= 80 ? 'success' :
//                                 utilization >= 50 ? 'primary' : 'warning'
//                               }
//                             />
//                           </TableCell>
//                         </TableRow>
//                       );
//                     })}
//                   </TableBody>
//                 </Table>
//               </TableContainer>
//             </Collapse> */}
//             <Collapse in={tableExpanded} timeout="auto" unmountOnExit>
//   <TableContainer
//     component={Paper}
//     elevation={0}
//     sx={{
//       mt: 2,
//       maxHeight: 300,        // limit height
//       overflowY: 'auto',     // vertical scroll
//       // optional horizontal scroll if needed:
//       overflowX: 'auto',
//     }}
//   >
//     <Table size="small" stickyHeader>
//       <TableHead>
//         <TableRow>
//           <TableCell><strong>Project</strong></TableCell>
//           <TableCell><strong>Employee</strong></TableCell>
//           <TableCell><strong>Customer</strong></TableCell>
//           <TableCell align="right"><strong>Allocated</strong></TableCell>
//           <TableCell align="right"><strong>Utilized</strong></TableCell>
//           <TableCell align="right"><strong>Balance</strong></TableCell>
//           <TableCell align="right"><strong>Util %</strong></TableCell>
//         </TableRow>
//       </TableHead>
//       <TableBody>
//         {filteredAllocationData.map((row, index) => {
//           const utilization =
//             row.allocated_hours > 0
//               ? Math.round((row.utilized_hours / row.allocated_hours) * 100)
//               : 0;
//           const balance = (row.allocated_hours || 0) - (row.utilized_hours || 0);

//           return (
//             <TableRow key={index}>
//               <TableCell>{row.project_name || 'N/A'}</TableCell>
//               <TableCell>{row.employee_name || 'N/A'}</TableCell>
//               <TableCell>{row.customer_name || 'N/A'}</TableCell>
//               <TableCell align="right">{row.allocated_hours || 0}</TableCell>
//               <TableCell align="right">{row.utilized_hours || 0}</TableCell>
//               <TableCell
//                 align="right"
//                 sx={{
//                   color:
//                     balance >= 0
//                       ? theme.palette.success.main
//                       : theme.palette.error.main,
//                 }}
//               >
//                 {balance}
//               </TableCell>
//               <TableCell align="right">
//                 <Chip
//                   label={`${utilization}%`}
//                   size="small"
//                   variant="outlined"
//                   color={
//                     utilization >= 90
//                       ? 'error'
//                       : utilization >= 80
//                       ? 'success'
//                       : utilization >= 50
//                       ? 'primary'
//                       : 'warning'
//                   }
//                 />
//               </TableCell>
//             </TableRow>
//           );
//         })}
//       </TableBody>
//     </Table>
//   </TableContainer>
// </Collapse>

//           </CardContent>
//         </Card>
//       )}

//       {activeTab === 2 && (
//         <Card sx={{ borderRadius: 2, boxShadow: 1 }}>
//           <CardContent>
//             <Typography variant="h6" gutterBottom>
//               Utilization Analytics
//             </Typography>
//             <Box sx={{ height: 300 }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <BarChart data={filteredAllocationData.slice(0, 10)}>
//                   <XAxis dataKey="project_name" hide />
//                   <YAxis />
//                   <Tooltip />
//                   <Legend />
//                   <Bar dataKey="allocated_hours" name="Allocated Hours" fill={theme.palette.primary.main} />
//                   <Bar dataKey="utilized_hours" name="Utilized Hours" fill={theme.palette.success.main} />
//                 </BarChart>
//               </ResponsiveContainer>
//             </Box>
//           </CardContent>
//         </Card>
//       )}

//       {/* Success/Error Snackbar */}
//       <Snackbar
//         open={snackbar.open}
//         autoHideDuration={6000}
//         onClose={handleCloseSnackbar}
//         anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
//       >
//         <Alert 
//           onClose={handleCloseSnackbar} 
//           severity={snackbar.severity}
//           variant="filled"
//           icon={snackbar.severity === 'success' ? <CheckCircle /> : <Error />}
//         >
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };

// export default Dashboard;  