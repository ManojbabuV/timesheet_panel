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
  KeyboardArrowUp,
  Clear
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
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/dashboard');
        if (!mounted) return;
        const dd = res.data || {};
        setDashboardData(dd);

        // prefer server-provided arrays if present
        if (Array.isArray(dd.projectAggregates)) {
          setProjectData(dd.projectAggregates);
        } else {
          const projRes = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/projects');
          if (!mounted) return;
          setProjectData(Array.isArray(projRes.data) ? projRes.data : []);
        }

        if (Array.isArray(dd.allocationData)) {
          setAllocationData(dd.allocationData);
        } else {
          const allocRes = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/service');
          if (!mounted) return;
          setAllocationData(Array.isArray(allocRes.data) ? allocRes.data : []);
        }

        // employees/customers
        const [empRes, custRes] = await Promise.all([
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees'),
          axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/customers')
        ]);
        if (!mounted) return;
        setEmployeeData(Array.isArray(empRes.data) ? empRes.data : []);
        const rawCust = Array.isArray(custRes.data) ? custRes.data : [];
        setCustomerData(rawCust.map(c => ({ ...c, customer_name: (c.cust_name || c.customer_name || '').trim() })));
      } catch (err) {
        console.error('Error loading dashboard', err);
        showSnackbar('Error loading dashboard data', 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDashboard();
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
        (item.cust_name && item.cust_name.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesProject = !projectFilter || String(item.project_id) === String(projectFilter);
      const matchesEmployee = !employeeFilter || String(item.employee_id) === String(employeeFilter);

      let matchesCustomer = true;
      if (customerFilter) {
        matchesCustomer = (String(item.customer_id) === String(customerFilter)) ||
                          ((item.cust_name || '').toLowerCase() === String(customerFilter).toLowerCase()) ||
                          ((item.cust_name || '').toLowerCase().includes(String(customerFilter).toLowerCase()));
      }

      return nameMatch && matchesProject && matchesEmployee && matchesCustomer;
    });
  }, [allocationData, searchTerm, projectFilter, employeeFilter, customerFilter]);

  // Compute pie data for Customer Distribution
  const customerPieData = useMemo(() => {
    const map = (filteredAllocationData || []).reduce((acc, item) => {
      const customer = (item.cust_name || item.customer_name || item.customer || 'Unknown').toString().trim() || 'Unknown';
      acc[customer] = (acc[customer] || 0) + (Number(item.utilized_hours) || 0);
      return acc;
    }, {});

    const arr = Object.entries(map).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    if (arr.length <= 8) return arr;

    const top = arr.slice(0, 7);
    const other = arr.slice(7).reduce((s, x) => s + x.value, 0);
    top.push({ name: 'Other', value: other });
    return top;
  }, [filteredAllocationData]);

  const pieColors = useMemo(() => {
    return customerPieData.map((_, i) => `hsl(${(i * 47) % 360}, 70%, 55%)`);
  }, [customerPieData]);

  // Summary statistics from filtered data for local calculations
  const totalAllocatedHours = useMemo(() => filteredAllocationData.reduce((s, it) => s + (Number(it.allocated_hours) || 0), 0), [filteredAllocationData]);
  const totalUtilizedHours = useMemo(() => filteredAllocationData.reduce((s, it) => s + (Number(it.utilized_hours) || 0), 0), [filteredAllocationData]);
  const balanceHours = totalAllocatedHours - totalUtilizedHours;

  // FIXED: Use overall dashboard statistics for main utilization percentage
  const overallAllocatedHours = dashboardData?.overview?.allocatedHours || 0;
  const overallUtilizedHours = dashboardData?.overview?.utilizedHours || 0;
  const overallBalanceHours = dashboardData?.overview?.balanceHours || 0;
  const utilizationPercentage = overallAllocatedHours > 0 ? Math.round((overallUtilizedHours / overallAllocatedHours) * 100) : 0;

  const statsCards = useMemo(() => [
    { title: 'TOTAL PROJECTS', value: dashboardData?.overview?.totalProjects ?? projectData.length, icon: <Work />, color: theme.palette.primary.main },
    { title: 'TOTAL VALUE', value: dashboardData?.overview?.totalValue ? `$${Number(dashboardData.overview.totalValue).toLocaleString()}` : `$${(projectData.reduce((sum, p) => sum + (Number(p.p_total_cost) || 0), 0)).toLocaleString()}`, icon: <AttachMoney />, color: theme.palette.success.main },
    { title: 'EMPLOYEES', value: dashboardData?.overview?.totalEmployees ?? employeeData.length, icon: <People />, color: theme.palette.grey[600] },
    { title: 'ALLOCATED HRS', value: overallAllocatedHours, icon: <Schedule />, color: theme.palette.warning.main },
    { title: 'UTILIZED HRS', value: overallUtilizedHours, icon: <TrendingUp />, color: theme.palette.info.main },
    { title: 'BALANCE HRS', value: overallBalanceHours, icon: <HourglassEmpty />, color: overallBalanceHours >= 0 ? theme.palette.success.main : theme.palette.error.main }
  ], [dashboardData, projectData, employeeData, overallAllocatedHours, overallUtilizedHours, overallBalanceHours, theme.palette]);
// near where projectFilter/employeeFilter/customerFilter state is declared
const handleClearFilters = () => {
  setProjectFilter('');
  setEmployeeFilter('');
  setCustomerFilter('');
  // optional: if you have paging/search state, reset that as well:
  // setPage(0);
  // setSearchTerm('');
};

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
// color helper for utilization percent chips
const getUtilColor = (util) => {
  if (util <= 80) return theme.palette.success.main;   // green
  if (util <= 100) return theme.palette.warning.main;  // yellow
  return theme.palette.error.main;                     // red (beyond 100%)
};

  const topAllocations = useMemo(() => {
    return [...filteredAllocationData]
      .sort((a, b) => (Number(b.utilized_hours) || 0) - (Number(a.utilized_hours) || 0))
      .slice(0, 5);
  }, [filteredAllocationData]);

  const customerMap = useMemo(() => {
    const m = new Map();
    customerData.forEach(c => {
      const name = (c.customer_name || c.cust_name || '').toString();
      const code = (c.cust_code || '').toString();
      m.set(String(c.customer_id), { name, code });
    });
    return m;
  }, [customerData]);
 const getStatus = (val) => {
    if (val <= 80) return { key: 'success', label: 'Needs Attention', color: theme.palette.success.main };
    if (val <= 100) return { key: 'warning', label: 'Needs Attention', color: theme.palette.warning.main };
    return { key: 'error', label: 'Needs Attention', color: theme.palette.error.main };
  };

  const status = getStatus(utilizationPercentage);
  const progressValue = Math.min(Math.max(utilizationPercentage, 0), 100); // clamp 0..100 for the CircularProgress arc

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

      {/* Filters Row */}
      <Card sx={{ mb: 2, borderRadius: 2, boxShadow: 1 }}>
        <CardContent sx={{ px: 1 }}>
          <Grid container spacing={1} alignItems="center" sx={{ pb: 1 }}>
            
            {/* Projects Filter */}
            <Grid item xs={12} sm="auto" sx={{ flex: '0 0 220px', minWidth: 140 }}>
              <TextField 
                fullWidth 
                size="small" 
                select 
                label="Job name" 
                value={projectFilter} 
                onChange={e => setProjectFilter(e.target.value)}
                InputLabelProps={{ shrink: true }}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (selected) => {
                    if (!selected || selected === '') return 'All Jobs';
                    const project = projectData.find(p => String(p.project_id) === String(selected));
                    return project ? project.job_name : selected;
                  }
                }}
              >
                <MenuItem value="">All Jobs</MenuItem>
                {projectData.map(p => (
                  <MenuItem key={p.project_id} value={p.project_id}>{p.job_name}</MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Employees Filter */}
            <Grid item xs={12} sm="auto" sx={{ flex: '0 0 200px', minWidth: 140 }}>
              <TextField
                fullWidth
                size="small"
                select
                label="Employees"
                value={employeeFilter}
                onChange={e => setEmployeeFilter(e.target.value)}
                InputLabelProps={{ shrink: true }}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (selected) => {
                    if (!selected || selected === '') return 'All Employees';
                    const employee = employeeData.find(emp => String(emp.employee_id) === String(selected));
                    return employee ? employee.emp_name : selected;
                  }
                }}
              >
                <MenuItem value="">All Employees</MenuItem>
                {employeeData.map(emp => (
                  <MenuItem key={emp.employee_id} value={emp.employee_id}>
                    {emp.emp_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Customers Filter */}
            <Grid item xs={12} sm="auto" sx={{ flex: '0 0 200px', minWidth: 140 }}>
              <TextField
                fullWidth
                size="small"
                select
                label="Customers"
                value={customerFilter}
                onChange={e => setCustomerFilter(e.target.value)}
                InputLabelProps={{ shrink: true }}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (selected) => {
                    if (!selected || selected === '') return 'All Customers';
                    const customer = customerData.find(c => String(c.customer_id) === String(selected));
                    if (customer) {
                      const name = customer.customer_name || customer.cust_name || customer.cust_code || 'Unknown';
                      const code = customer.cust_code;
                      return code ? `${name} (${code})` : name;
                    }
                    return selected;
                  }
                }}
              >
                <MenuItem value="">All Customers</MenuItem>
                {customerData.map(c => (
                  <MenuItem key={c.customer_id} value={c.customer_id}>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', width: '100%' }}>
                      <Typography noWrap sx={{ flex: 1 }}>
                        {c.customer_name || c.cust_name || c.cust_code || 'Unknown'}
                      </Typography>
                      {c.cust_code && (
                        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                          ({c.cust_code})
                        </Typography>
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </TextField>
             
            </Grid>
  <Grid item xs={12} sm="auto" sx={{ ml: 'auto', display: 'flex', alignItems: 'center', maxWidth:140}}>
    <Button
      onClick={handleClearFilters}
      variant="outlined"
      size="small"
      startIcon={<Clear />}
      disabled={!projectFilter && !employeeFilter && !customerFilter} // optional: disabled when no active filters
    >
      Clear
    </Button>
  </Grid>
            {/* spacer */}
            <Box sx={{ flex: '1 1 auto' }} />

            {/* FIXED: Utilization Section - Now uses overall dashboard statistics */}
            {/* <Grid item xs={12} sm="auto" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="body2" sx={{ mr: 1 }}>Utilization</Typography>

              <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                {utilizationPercentage > 0 ? (
                  <CircularProgress 
                    variant="determinate" 
                    value={Math.min(utilizationPercentage, 100)} 
                    size={40} 
                    thickness={4}
                    sx={{ 
                      color: utilizationPercentage >= 80 ? theme.palette.success.main : 
                             utilizationPercentage >= 60 ? theme.palette.warning.main : 
                             theme.palette.error.main 
                    }} 
                  />
                ) : (
                  <Box sx={{ width: 40, height: 40, borderRadius: '50%', border: `4px solid ${theme.palette.grey[300]}` }} />
                )}

                <Box sx={{ top: 0, left: 0, bottom: 0, right: 0, position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography variant="caption">{`${utilizationPercentage}%`}</Typography>
                </Box>
              </Box>

              <Chip 
                label={utilizationPercentage >= 80 ? 'Excellent' : utilizationPercentage >= 60 ? 'Good' : 'Needs Attention'} 
                size="small"
                color={utilizationPercentage >= 80 ? 'success' : utilizationPercentage >= 60 ? 'warning' : 'error'} 
              />
            </Grid> */}
             <Grid item xs={12} sm="auto" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography variant="body2" sx={{ mr: 1 }}>Utilization</Typography>

      <Box sx={{ position: 'relative', display: 'inline-flex' }}>
        {/* Circular arc uses clamped value so svg stays correct; color is applied via sx */}
        <CircularProgress
          variant="determinate"
          value={progressValue}
          size={40}
          thickness={4}
          sx={{
            color: status.color,
          }}
        />

        {/* center label shows the real percent (may be >100) */}
        <Box
          sx={{
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography variant="caption">{`${utilizationPercentage}%`}</Typography>
        </Box>
      </Box>

      <Chip
        label={status.label}
        size="small"
        sx={{
          // use the computed color for chip border/text background (better visual)
          border: `1px solid ${status.color}`,
          color: status.color,
          backgroundColor: (theme) => theme.palette.action.hover,
        }}
      />
    </Grid>

            {/* Records Count */}
            <Grid item xs={12} sm="auto" sx={{ minWidth: 160 }}>
              <Typography variant="body2" color="text.secondary">
                Showing {filteredAllocationData.length} of {allocationData.length} records
              </Typography>
            </Grid>

            {/* Send Report Button */}
            <Grid item xs={12} sm="auto">
              <Button 
                variant="contained" 
                startIcon={sendingReport ? <CircularProgress size={18} color="inherit" /> : <Send />} 
                onClick={handleSendReport} 
                disabled={sendingReport}
                sx={{ 
                  height: 40, 
                  whiteSpace: 'nowrap', 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                  '&:hover': { background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)' } 
                }}
              >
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
                <Typography variant="h6" gutterBottom>Jobs Status</Typography>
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
                    <BarChart data={filteredAllocationData.slice(0, 8).map(it => ({ 
                      name: it.employee_name?.split(' ')[0] || 'Unknown', 
                      utilization: it.allocated_hours ? Math.round((Number(it.utilized_hours) || 0) / (Number(it.allocated_hours) || 1) * 100) : 0 
                    }))}>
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
            <Typography variant="h6" sx={{ mb: 2 }}>Resource Allocation Summary</Typography>

            <TableContainer component={Paper} elevation={0} sx={{ maxHeight: 600, overflowY: 'auto', overflowX: 'auto' }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Job name</strong></TableCell>
                    <TableCell><strong>Employee</strong></TableCell>
                    <TableCell><strong>Customer</strong></TableCell>
                    <TableCell align="right"><strong>Total Hours</strong></TableCell>
                    <TableCell align="right"><strong>Allocated</strong></TableCell>
                    <TableCell align="right"><strong>Utilized</strong></TableCell>
                    <TableCell align="right"><strong>Balance</strong></TableCell>
                    <TableCell align="right"><strong>Util %</strong></TableCell>
                  </TableRow>
                </TableHead>
                {/* <TableBody>
                  {filteredAllocationData.map((row, i) => {
                    // Find the corresponding project data to get p_total_hours and allocated_hours
                    const projectInfo = (dashboardData?.projectAggregates || projectData).find(
                      p => String(p.project_id) === String(row.project_id)
                    );
                    
                    const totalHours = Number(projectInfo?.p_total_hours) || 0;
                    const allocated = Number(projectInfo?.allocated_hours) || Number(row.allocated_hours) || 0;
                    const utilized = Number(row.utilized_hours) || 0;
                    const balance = allocated - utilized;
                    const util = allocated ? Math.round((utilized / allocated) * 100) : 0;

                    return (
                      <TableRow key={`row-${i}`}>
                        <TableCell>{row.project_name || 'N/A'}</TableCell>
                        <TableCell>{row.employee_name || 'N/A'}</TableCell>
                        <TableCell>{row.cust_name || 'N/A'}</TableCell>
                        <TableCell align="right">{totalHours}</TableCell>
                        <TableCell align="right">{allocated}</TableCell>
                        <TableCell align="right">{utilized}</TableCell>
                        <TableCell align="right" sx={{ color: balance >= 0 ? theme.palette.success.main : theme.palette.error.main }}>
                          {balance}
                        </TableCell>
                        <TableCell align="right">
                          <Chip 
                            label={`${util}%`} 
                            size="small" 
                            variant="outlined" 
                            color={util >= 80 ? 'success' : util >= 50 ? 'primary' : 'warning'} 
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody> */}
                <TableBody>
  {filteredAllocationData.map((row, i) => {
    const projectInfo = (dashboardData?.projectAggregates || projectData).find(
      p => String(p.project_id) === String(row.project_id)
    );

    const totalHours = Number(projectInfo?.p_total_hours) || 0;
    const allocated = Number(projectInfo?.allocated_hours) || Number(row.allocated_hours) || 0;
    const utilized = Number(row.utilized_hours) || 0;
    const balance = allocated - utilized;

    // Calculate utilization percent (allow >100)
    const utilPercent = allocated ? Math.round((utilized / allocated) * 100) : 0;
    const utilColor = getUtilColor(utilPercent);

    return (
      <TableRow key={`row-${i}`}>
        <TableCell>{row.project_name || 'N/A'}</TableCell>
        <TableCell>{row.employee_name || 'N/A'}</TableCell>
        <TableCell>{row.cust_name || 'N/A'}</TableCell>
        <TableCell align="right">{totalHours}</TableCell>
        <TableCell align="right">{allocated}</TableCell>
        <TableCell align="right">{utilized}</TableCell>
        <TableCell
          align="right"
          sx={{ color: balance >= 0 ? theme.palette.success.main : theme.palette.error.main }}
        >
          {balance}
        </TableCell>

        <TableCell align="right">
          <Chip
            label={`${utilPercent}%`}
            size="small"
            variant="outlined"
            sx={{
              borderRadius: 16,
              border: `1.5px solid ${utilColor}`,
              color: utilColor,
              fontWeight: 700,
              px: 1.2,
              py: 0.3,
              minWidth: 52,
              textAlign: 'center',
              // optional subtle background
              backgroundColor: (theme.palette.mode === 'light') ? 'transparent' : 'rgba(255,255,255,0.02)'
            }}
          />
        </TableCell>
      </TableRow>
    );
  })}
</TableBody>

              </Table>
            </TableContainer>

            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
              Showing {filteredAllocationData.length} allocation records
            </Typography>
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
                  {(!customerPieData || customerPieData.length === 0) ? (
                    <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography color="text.secondary">No allocation data</Typography>
                    </Box>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={customerPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          labelLine={false}
                          label={({ percent, index }) => {
                            const p = typeof percent === 'number' ? `${(percent * 100).toFixed(1)}%` : '';
                            return `${customerPieData[index].name}: ${p}`;
                          }}
                        >
                          {customerPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={pieColors[index]} />
                          ))}
                        </Pie>

                        <Tooltip
                          formatter={(value, name) => {
                            return [`${value} hours`, name];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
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