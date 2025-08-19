// src/pages/Projects.jsx
import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import {
  Box, Card, CardContent, Typography, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Grid, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, TablePagination, Alert,
  MenuItem, FormControl, InputLabel, Select, IconButton, Autocomplete, CircularProgress, Snackbar, Menu,
  ListItemIcon, ListItemText, Divider, Stack, Badge, InputAdornment,
} from '@mui/material';
import {
  Add, Search, FilterList, Clear, FileDownload, Visibility, Edit, Delete, Work, MoreVert, History,
  Assignment, Schedule, AttachMoney, People, Close,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import apiCall from '../utils/apiPro';

const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money = (n) => currency.format(Number.isFinite(+n) ? +n : 0);
const sum = (arr, sel) => arr.reduce((acc, x) => acc + (parseFloat(sel(x)) || 0), 0);

const STATUS_COLORS = { Open: 'primary', 'In-progress': 'warning', Completed: 'success' };

const Projects = () => {
  const { user } = useAuth();

  // data
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projectHistory, setProjectHistory] = useState({ codeHistory: [], recordTracking: [] });

  // ui/state
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  // include project in filters from the start so filters.project is always defined
  const [filters, setFilters] = useState({ status: '', customer: '', project: '', showFilters: false });

  const [openDialog, setOpenDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openHistoryDialog, setOpenHistoryDialog] = useState(false);
  const [confirmDupOpen, setConfirmDupOpen] = useState(false);

  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const [generatedJobCode, setGeneratedJobCode] = useState('');
  const [nextCodeLoading, setNextCodeLoading] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  //history
  const [historyCodes, setHistoryCodes] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // table pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // form
  const [formData, setFormData] = useState({
    job_name: '',               // also used as Project Name
    customer_id: '',
    p_manager_id: '',
    p_assigned_emp: [],
    p_total_cost: 0,
    p_total_hours: 0,
    status: 'Open',
  });

  // validations (rate & hours must be > 0)
  const employeeErrors = useMemo(
    () =>
      formData.p_assigned_emp.map((emp) => ({
        rateInvalid: !(Number(emp.perHourCharge) > 0),
        hoursInvalid: !(Number(emp.hours) > 0),
      })),
    [formData.p_assigned_emp]
  );
  const hasInvalidEmployees = useMemo(
    () => employeeErrors.some((e) => e.rateInvalid || e.hoursInvalid),
    [employeeErrors]
  );
  const isFormValid = useMemo(() => {
    const hasBasics = Boolean(formData.job_name?.trim()) && Boolean(formData.customer_id);
    return hasBasics && !hasInvalidEmployees;
  }, [formData.job_name, formData.customer_id, hasInvalidEmployees]);

  const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
  const canCreate = user?.role === 'Admin';
  const canDelete = user?.role === 'Admin';

  // initial load
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [pData, cData, eData] = await Promise.all([
          apiCall('/projects'),
          apiCall('/customers'),
          apiCall('/employees'),
        ]);
        setProjects(Array.isArray(pData) ? pData : []);
        setCustomers(Array.isArray(cData) ? cData : []);
        setEmployees(Array.isArray(eData) ? eData : []);
      } catch (err) {
        showSnackbar(err.message || 'Failed to fetch data', 'error');
        setProjects([]); setCustomers([]); setEmployees([]);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the next code for a customer
  const fetchNextJobCode = useCallback(async (customerId) => {
    if (!customerId || editingProject) return;

    try {
      setNextCodeLoading(true);
      // Backend returns the next base code for a new job under this customer.
      // Expected response shape (example): { code: "002.007", customer_code: "002", next_job_code: "007" }
      const data = await apiCall(`/projects/next-code?customer_id=${encodeURIComponent(customerId)}`);
      setGeneratedJobCode(data?.next_job_code || '');
    } catch (e) {
      setGeneratedJobCode('');
      showSnackbar(e.message || 'Failed to fetch next job code', 'error');
    } finally {
      setNextCodeLoading(false);
    }
  }, [editingProject]);

  // filter + search (job_name doubles as project name)
  const filteredProjects = useMemo(() => {
    const term = (deferredSearch || '').trim().toLowerCase();
    let list = projects;
    if (term) {
      list = list.filter((p) =>
        (p.job_name || '').toLowerCase().includes(term) ||
        (p.cust_name || '').toLowerCase().includes(term) ||
        ((p.pro_code && p.pro_code.code) || '').toLowerCase().includes(term)
      );
    }
    if (filters.status) list = list.filter((p) => p.status === filters.status);
    if (filters.customer) list = list.filter((p) => String(p.customer_id) === String(filters.customer));
    if (filters.project) list = list.filter(project => String(project.project_id) === String(filters.project));
    return list;
  }, [projects, deferredSearch, filters]);

  // reset page when filters/search change (now includes filters.project)
  useEffect(() => {
    setPage(0);
  }, [deferredSearch, filters.status, filters.customer, filters.project]);

  // auto-generate job code when customer or name changes (only for create)
  useEffect(() => {
    if (editingProject) {
      setGeneratedJobCode(editingProject?.pro_code?.code || '');
      return;
    }
    if (!formData.customer_id) {
      setGeneratedJobCode('');
      return;
    }
    fetchNextJobCode(formData.customer_id);
  }, [formData.customer_id, editingProject, fetchNextJobCode]);

  // helpers
  const showSnackbar = (message, severity = 'success') => setSnackbar({ open: true, message, severity });

  const refreshProjects = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiCall('/projects');
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      showSnackbar(err.message || 'Failed to refresh projects', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProjectHistory = useCallback(async (customer_id, job_name) => {
    try {
      setHistoryLoading(true);
      const data = await apiCall('/projects/code-history', {
        method: 'POST',
        body: { customer_id, job_name }
      });
      setHistoryCodes(Array.isArray(data?.codes) ? data.codes : []);
    } catch (e) {
      setHistoryCodes([]);
      showSnackbar(e.message || 'Failed to fetch job code history', 'error');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // menu
  const handleMenuClick = (e, project) => { setAnchorEl(e.currentTarget); setSelectedProject(project); };
  const handleMenuClose = (clearSelection = false) => {
    setAnchorEl(null);
    if (clearSelection) setSelectedProject(null);
  };

  // form controls
  const handleEmployeeAssignment = (selected) => {
    const mapped = selected.map((emp) => ({
      employeeId: emp.employee_id,
      employeeName: emp.emp_name,
      perHourCharge: emp.per_hours || 0,
      hours: 0,
      empAmount: 0,
    }));
    setFormData((s) => ({ ...s, p_assigned_emp: mapped }));
  };

  const updateEmployeeHours = (index, hours) => {
    const value = Number.isFinite(parseFloat(hours)) ? parseFloat(hours) : 0;
    const updated = [...formData.p_assigned_emp];
    updated[index].hours = value < 0 ? 0 : value; // clamp at 0 for UX
    updated[index].empAmount = updated[index].perHourCharge * updated[index].hours;

    setFormData((s) => ({
      ...s,
      p_assigned_emp: updated,
      p_total_cost: updated.reduce((a, e) => a + (e.empAmount || 0), 0),
      p_total_hours: updated.reduce((a, e) => a + (e.hours || 0), 0),
    }));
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
    });
    setGeneratedJobCode('');
    setError('');
  };

  const openCreateDialog = () => { resetForm(); setEditingProject(null); setOpenDialog(true); };

  // CRUD handlers
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.p_assigned_emp || formData.p_assigned_emp.length === 0) {
      alert('Please assign at least one employee.');
      return;
    }
    try {
      setLoading(true);
      setError('');

      const cleaned = {
        ...formData,
        job_name: formData.job_name?.trim() || '',
      };
      if (cleaned.p_manager_id === '') cleaned.p_manager_id = null;

      if (!editingProject && duplicateInCustomer) {
        setError('Duplicate project name for this customer.');
        setLoading(false);
        return;
      }

      if (editingProject) {
        await apiCall(`/projects/${editingProject.project_id}`, { method: 'PUT', body: cleaned });
        showSnackbar('Project updated successfully');
      } else {
        await apiCall('/projects', { method: 'POST', body: cleaned });
        showSnackbar('Project created successfully');
      }

      setOpenDialog(false);
      setEditingProject(null);
      resetForm();
      await refreshProjects();
    } catch (err) {
      setError(err.message || 'Failed to save project');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProject) return;
    try {
      setLoading(true);
      await apiCall(`/projects/${deletingProject.project_id}`, { method: 'DELETE' });
      showSnackbar('Project deleted successfully');
      setOpenDeleteDialog(false);
      setDeletingProject(null);
      await refreshProjects();
    } catch (err) {
      showSnackbar(err.message || 'Failed to delete project', 'error');
    } finally {
      setLoading(false);
    }
  };

  // actions
  const handleEdit = (project) => {
    setEditingProject(project);
    setFormData({
      job_name: project.job_name || '',
      customer_id: project.customer_id || '',
      p_manager_id: project.p_manager_id || '',
      p_assigned_emp: Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp : [],
      p_total_cost: project.p_total_cost || 0,
      p_total_hours: project.p_total_hours || 0,
      status: project.status || 'Open',
    });
    setGeneratedJobCode(project.pro_code?.code || '');
    setOpenDialog(true);
    handleMenuClose();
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

  const handleHistory = async (project) => {
    setSelectedProject(project);
    await fetchProjectHistory(project.customer_id, project.job_name);
    setOpenHistoryDialog(true);
    handleMenuClose(false);
  };

  const clearFilters = () => {
    setFilters({ status: '', customer: '', project: '' });
    setSearchTerm('');
  };

  const exportToCSV = () => {
    try {
      if (!filteredProjects.length) {
        showSnackbar('Nothing to export', 'info');
        return;
      }
      const rows = filteredProjects.map((p) => ({
        'Job Name (Project Name)': p.job_name || '',
        'Job Code': p.pro_code?.code || 'N/A',
        Customer: p.cust_name || 'N/A',
        Status: p.status,
        'Total Cost': p.p_total_cost || 0,
        'Total Hours': p.p_total_hours || 0,
        'Assigned Employees': Array.isArray(p.p_assigned_emp) ? p.p_assigned_emp.length : 0,
      }));
      const headers = Object.keys(rows[0]).join(',');
      const body = rows.map((r) => Object.values(r).join(',')).join('\n');
      const blob = new Blob([`${headers}\n${body}`], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'projects.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showSnackbar('Failed to export CSV', 'error');
    }
  };

  // Is there an existing project with the same job_name for the chosen customer?
  const duplicateInCustomer = useMemo(() => {
    const name = (formData.job_name || '').trim().toLowerCase();
    const cust = String(formData.customer_id || '');
    if (!name || !cust) return null;

    const found = projects.find(
      (p) =>
        String(p.customer_id) === cust &&
        (p.job_name || '').trim().toLowerCase() === name
    );

    // If we are editing that very same record, don't treat it as a duplicate
    if (found && editingProject && found.project_id === editingProject.project_id) {
      return null;
    }
    return found || null;
  }, [projects, formData.job_name, formData.customer_id, editingProject]);

  const editFromDuplicate = () => {
    if (!duplicateInCustomer) return;
    const p = duplicateInCustomer;

    setEditingProject(p);
    setFormData({
      job_name: p.job_name || '',
      customer_id: p.customer_id || '',
      p_manager_id: p.p_manager_id || '',
      p_assigned_emp: Array.isArray(p.p_assigned_emp) ? p.p_assigned_emp : [],
      p_total_cost: p.p_total_cost || 0,
      p_total_hours: p.p_total_hours || 0,
      status: p.status || 'Open',
    });
    setGeneratedJobCode(p.pro_code?.code || '');
    showSnackbar('Opened existing project in Edit mode', 'info');
  };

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
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <Button startIcon={<FilterList />} variant="outlined" onClick={() => setFilters((f) => ({ ...f, showFilters: !f.showFilters }))}>
                  FILTERS
                </Button>
                <Button startIcon={<Clear />} variant="outlined" onClick={clearFilters}>
                  CLEAR
                </Button>
                <Button startIcon={<FileDownload />} variant="outlined" onClick={exportToCSV}>
                  EXPORT CSV
                </Button>
                {canCreate && (
                  <Button startIcon={<Add />} variant="contained" onClick={openCreateDialog}>
                    ADD PROJECT
                  </Button>
                )}
              </Box>
            </Grid>
          </Grid>

          {filters.showFilters && (
            <Grid container spacing={2} sx={{ mt: 2 }}>
              {/* <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Job name</InputLabel>
                  <Select
                    value={filters.project || ''}
                    onChange={(e) => setFilters((f) => ({ ...f, project: e.target.value }))}
                    label="Project"
                  >
                    <MenuItem value="">All Job Names</MenuItem>
                    {projects.map((project) => (
                      <MenuItem key={project.project_id} value={project.project_id}>
                        {project.job_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid> */}
              <Grid item xs={12} sm={4}>
  <FormControl fullWidth size="small">
    <InputLabel>Job Name</InputLabel>
    <Select 
    label="Job Name"
      value={filters.job_name || ''}
      onChange={(e) => setFilters((f) => ({ ...f, job_name: e.target.value }))} 
    >
      <MenuItem value="">All Job Names</MenuItem>
      {projects.map((project) => (
        <MenuItem key={project.project_id} value={project.project_id}>
          {project.job_name}
        </MenuItem>
      ))}
    </Select>
  </FormControl>
</Grid>


              <Grid item xs={12} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel id="customer-label">Customer</InputLabel>
                  <Select
                    labelId="customer-label"
                    label="Customer"
                    value={filters.customer}
                    onChange={(e) => setFilters((f) => ({ ...f, customer: e.target.value }))}
                  >
                    <MenuItem value="">All Customers</MenuItem>
                    {customers.map((c) => (
                      <MenuItem key={c.customer_id} value={c.customer_id}>
                        {c.cust_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel id="status-label">Status</InputLabel>
                  <Select
                    labelId="status-label"
                    label="Status"
                    value={filters.status}
                    onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
                  >
                    <MenuItem value="">All Statuses</MenuItem>
                    <MenuItem value="Open">Open</MenuItem>
                    <MenuItem value="In-progress">In Progress</MenuItem>
                    <MenuItem value="Completed">Completed</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card><CardContent>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Work color="primary" />
              <Box>
                <Typography variant="h6">{projects.length}</Typography>
                <Typography variant="body2" color="text.secondary">Total Jobs</Typography>
              </Box>
            </Stack>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card><CardContent>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Schedule color="warning" />
              <Box>
                <Typography variant="h6">{projects.filter((p) => p.status === 'In-progress').length}</Typography>
                <Typography variant="body2" color="text.secondary">In Progress</Typography>
              </Box>
            </Stack>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card><CardContent>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Assignment color="success" />
              <Box>
                <Typography variant="h6">{projects.filter((p) => p.status === 'Completed').length}</Typography>
                <Typography variant="body2" color="text.secondary">Completed</Typography>
              </Box>
            </Stack>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card><CardContent>
            <Stack direction="row" alignItems="center" spacing={2}>
              <AttachMoney color="info" />
              <Box>
                <Typography variant="h6">{money(sum(projects, (p) => p.p_total_cost))}</Typography>
                <Typography variant="body2" color="text.secondary">Total Value</Typography>
              </Box>
            </Stack>
          </CardContent></Card>
        </Grid>
      </Grid>

      {/* Count */}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Showing {filteredProjects.length} of {projects.length} projects
      </Typography>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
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
                <TableRow><TableCell colSpan={8} align="center"><CircularProgress /></TableCell></TableRow>
              ) : filteredProjects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Typography variant="body2" color="text.secondary">No projects found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredProjects
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((p) => (
                    <TableRow key={p.project_id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Work color="primary" />
                          <Box>
                            <Typography variant="body2" fontWeight="medium">{p.job_name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {p.cdt ? `Created ${new Date(p.cdt).toLocaleDateString()}` : ''}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell><Chip label={p.pro_code?.code || 'N/A'} size="small" variant="outlined" /></TableCell>
                      <TableCell>{p.cust_name || 'N/A'}</TableCell>
                      <TableCell><Chip label={p.status} color={STATUS_COLORS[p.status] || 'default'} size="small" /></TableCell>
                      <TableCell><Typography variant="body2" fontWeight="medium">{money(p.p_total_cost)}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{p.p_total_hours || 0}h</Typography></TableCell>
                      <TableCell>
                        <Badge badgeContent={Array.isArray(p.p_assigned_emp) ? p.p_assigned_emp.length : 0} color="primary">
                          <People />
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <IconButton size="small" onClick={(e) => handleMenuClick(e, p)} aria-label="project actions">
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
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
        />
      </Card>

      {/* Context Menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => handleMenuClose()}>
        <MenuItem onClick={() => handleView(selectedProject)}>
          <ListItemIcon><Visibility fontSize="small" /></ListItemIcon>
          <ListItemText>View Details</ListItemText>
        </MenuItem>
        {canEdit && (
          <MenuItem onClick={() => handleEdit(selectedProject)}>
            <ListItemIcon><Edit fontSize="small" /></ListItemIcon>
            <ListItemText>Edit Project</ListItemText>
          </MenuItem>
        )}
        <MenuItem onClick={() => handleHistory(selectedProject)}>
          <ListItemIcon><History fontSize="small" /></ListItemIcon>
          <ListItemText>View History</ListItemText>
        </MenuItem>
        {canDelete && (
          <>
            <Divider />
            <MenuItem
              onClick={() => { setDeletingProject(selectedProject); setOpenDeleteDialog(true); handleMenuClose(); }}
              sx={{ color: 'error.main' }}
            >
              <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon>
              <ListItemText>Delete Project</ListItemText>
            </MenuItem>
          </>
        )}
      </Menu>

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="lg" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              {editingProject ? 'Edit Project' : 'Add New Project'}
              <IconButton onClick={() => setOpenDialog(false)}><Close /></IconButton>
            </Box>
          </DialogTitle>

          <DialogContent dividers>
            {(!isFormValid && formData.p_assigned_emp.length > 0) && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Please fix errors: employee rate and hours must be greater than 0.
              </Alert>
            )}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Grid container spacing={2}>
              {/* LEFT */}
              <Grid item xs={12} md={6}>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControl fullWidth size="small" required>
                      <InputLabel id="customer-select-label">Customer</InputLabel>
                      <Select
                        labelId="customer-select-label"
                        label="Customer"
                        value={formData.customer_id}
                        onChange={(e) => setFormData((s) => ({ ...s, customer_id: e.target.value }))}
                      >
                        {customers.map((c) => (
                          <MenuItem key={c.customer_id} value={c.customer_id}>
                            {c.cust_name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Job Name at top (also Project Name) */}
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Job Name"
                      value={formData.job_name}
                      onChange={(e) => setFormData((s) => ({ ...s, job_name: e.target.value }))}
                      required
                      size="small"
                      error={Boolean(duplicateInCustomer)}
                      helperText={
                        duplicateInCustomer
                          ? 'Duplicate under this customer — choose a different name or edit existing.'
                          : 'This is used as the project name and must be unique per customer.'
                      }
                    />

                    {duplicateInCustomer && (
                      <Alert
                        severity="info"
                        sx={{ mt: 1 }}
                        action={
                          <Button onClick={editFromDuplicate} color="inherit" size="small" variant="outlined">
                            Edit existing
                          </Button>
                        }
                      >
                        A project with this name already exists for the selected customer.
                        You can edit the existing project or choose a different name.
                      </Alert>
                    )}
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Job Code"
                      value={generatedJobCode}
                      InputProps={{
                        readOnly: true,
                        endAdornment: generatedJobCode ? (
                          <InputAdornment position="end">
                            {nextCodeLoading ? (
                              <CircularProgress size={16} />
                            ) : (
                              <Chip label="From server" size="small" color="primary" variant="outlined" />
                            )}
                          </InputAdornment>
                        ) : null,
                      }}
                      helperText={
                        editingProject
                          ? 'Version suffix added by server on update'
                          : 'Calculated from selected customer (e.g., CustomerCode.NextJobCode)'
                      }
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <FormControl fullWidth size="small">
                      <InputLabel id="status-select-label">Status</InputLabel>
                      <Select
                        labelId="status-select-label"
                        label="Status"
                        value={formData.status}
                        onChange={(e) => setFormData((s) => ({ ...s, status: e.target.value }))}
                      >
                        <MenuItem value="Open">Open</MenuItem>
                        <MenuItem value="In-progress">In Progress</MenuItem>
                        <MenuItem value="Completed">Completed</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </Grid>

              {/* RIGHT */}
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" gutterBottom>Assign Employees</Typography>

                <Autocomplete
                  multiple
                  options={employees}
                  getOptionLabel={(opt) => `${opt.emp_name} — ${opt.emp_designation}`}
                  value={employees.filter((emp) =>
                    formData.p_assigned_emp.some((a) => a.employeeId === emp.employee_id)
                  )}
                  onChange={(_, list) => handleEmployeeAssignment(list)}
                  renderInput={(params) => <TextField {...params} size="small" placeholder="Search employees..." />}
                  sx={{ mb: 2 }}
                />

                <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 220 }}>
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
                      {formData.p_assigned_emp.map((emp, idx) => {
                        const errs = employeeErrors[idx] || {};
                        return (
                          <TableRow key={emp.employeeId}>
                            <TableCell>{emp.employeeName}</TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="body2">{money(emp.perHourCharge)}</Typography>
                                {errs.rateInvalid && <Chip size="small" label="Invalid" color="error" variant="outlined" />}
                              </Box>
                            </TableCell>
                            <TableCell>
                              <TextField
                                type="number"
                                size="small"
                                value={emp.hours}
                                onChange={(e) => updateEmployeeHours(idx, e.target.value)}
                                inputProps={{ min: 0, step: 0.5 }}
                                sx={{ width: 100 }}
                                error={Boolean(errs.hoursInvalid)}
                                helperText={errs.hoursInvalid ? 'Must be > 0' : ''}
                              />
                            </TableCell>
                            <TableCell>{money(emp.empAmount)}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>

            {/* Totals */}
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} md={6}>
                <TextField fullWidth size="small" label="Total Hours" value={formData.p_total_hours} InputProps={{ readOnly: true }} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth size="small" label="Total Cost" value={money(formData.p_total_cost)} InputProps={{ readOnly: true }} />
              </Grid>
            </Grid>
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setOpenDialog(false)} variant="outlined">Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={loading || !isFormValid || Boolean(duplicateInCustomer)}
              startIcon={loading ? <CircularProgress size={20} /> : null}
            >
              {editingProject ? 'Update Project' : 'Create Project'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete the project "{deletingProject?.job_name}"?</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action cannot be undone and will permanently remove all project data.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={loading} startIcon={loading ? <CircularProgress size={20} /> : null}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Details */}
      <Dialog open={openViewDialog} onClose={handleCloseView} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">
              Project Details — {selectedProject?.job_name || '-'}
            </Typography>
            <IconButton onClick={handleCloseView}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent dividers>
          <Grid container spacing={2}>
            {/* Left: Basic info */}
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">Basic Info</Typography>
                  <Box sx={{ mt: 1.5, display: 'grid', rowGap: 1 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Job Name</Typography>
                      <Typography variant="body2">{selectedProject?.job_name || '-'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Job Code</Typography>
                      <Chip label={selectedProject?.pro_code?.code || 'N/A'} size="small" variant="outlined" />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Customer</Typography>
                      <Typography variant="body2">{selectedProject?.cust_name || 'N/A'}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Status</Typography>
                      <Box sx={{ mt: 0.5 }}>
                        <Chip
                          size="small"
                          label={selectedProject?.status || '—'}
                          color={STATUS_COLORS[selectedProject?.status] || 'default'}
                        />
                      </Box>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Created</Typography>
                      <Typography variant="body2">
                        {selectedProject?.cdt ? new Date(selectedProject.cdt).toLocaleString() : '—'}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Right: Totals */}
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">Totals</Typography>
                  <Box sx={{ mt: 1.5, display: 'grid', rowGap: 1 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Total Cost</Typography>
                      <Typography variant="body2">{money(selectedProject?.p_total_cost)}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Total Hours</Typography>
                      <Typography variant="body2">{selectedProject?.p_total_hours ?? 0}h</Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Assigned Employees</Typography>
                      <Typography variant="body2">
                        {Array.isArray(selectedProject?.p_assigned_emp) ? selectedProject.p_assigned_emp.length : 0}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Employees table */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                Employees
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Employee</TableCell>
                      <TableCell>Rate/Hour</TableCell>
                      <TableCell>Hours</TableCell>
                      <TableCell>Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {Array.isArray(selectedProject?.p_assigned_emp) && selectedProject.p_assigned_emp.length > 0 ? (
                      selectedProject.p_assigned_emp.map((e, idx) => {
                        const name = e.employeeName || e.emp_name || '-';
                        const rate = e.perHourCharge ?? e.per_hours ?? 0;
                        const hours = e.hours ?? 0;
                        const amt = e.empAmount ?? (rate * hours);
                        return (
                          <TableRow key={idx}>
                            <TableCell>{name}</TableCell>
                            <TableCell>{money(rate)}</TableCell>
                            <TableCell>{hours}</TableCell>
                            <TableCell>{money(amt)}</TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          <Typography variant="body2" color="text.secondary">No employees assigned</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => { handleCloseView(); handleHistory(selectedProject); }}
            startIcon={<History />}
          >
            View History
          </Button>
          {canEdit && (
            <Button
              onClick={() => { handleCloseView(); handleEdit(selectedProject); }}
              startIcon={<Edit />}
              variant="contained"
            >
              Edit
            </Button>
          )}
          <Button onClick={handleCloseView}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* History */}
      <Dialog open={openHistoryDialog} onClose={() => setOpenHistoryDialog(false)} maxWidth="md" fullWidth>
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
          {historyLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : historyCodes.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No code history found for this job under the selected customer.
            </Typography>
          ) : (
            <>
              <Typography variant="subtitle1" gutterBottom>
                Job Code History (latest first)
              </Typography>

              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Code</TableCell>
                      <TableCell>Version</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Updated</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {historyCodes.map((row) => (
                      <TableRow key={row.project_id}>
                        <TableCell>
                          <Chip label={row.code || '-'} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>{row.version || '—'}</TableCell>
                        <TableCell>{row.status || '—'}</TableCell>
                        <TableCell>
                          {row.created_date ? new Date(row.created_date).toLocaleString() : '—'}
                        </TableCell>
                        <TableCell>
                          {row.updated_date ? new Date(row.updated_date).toLocaleString() : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpenHistoryDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={() => setSnackbar((s) => ({ ...s, open: false }))} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Projects;

// // src/pages/Projects.jsx
// import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
// import {
//   Box, Card, CardContent, Typography, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
//   Grid, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, TablePagination, Alert,
//   MenuItem, FormControl, InputLabel, Select, IconButton, Autocomplete, CircularProgress, Snackbar, Menu,
//   ListItemIcon, ListItemText, Divider, Stack, Badge, InputAdornment,
// } from '@mui/material';
// import {
//   Add, Search, FilterList, Clear, FileDownload, Visibility, Edit, Delete, Work, MoreVert, History,
//   Assignment, Schedule, AttachMoney, People, Close,
// } from '@mui/icons-material';
// import { useAuth } from '../context/AuthContext';
// import apiCall from '../utils/apiPro';

// const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
// const money = (n) => currency.format(Number.isFinite(+n) ? +n : 0);
// const sum = (arr, sel) => arr.reduce((acc, x) => acc + (parseFloat(sel(x)) || 0), 0);

// const STATUS_COLORS = { Open: 'primary', 'In-progress': 'warning', Completed: 'success' };

// const Projects = () => {
//   const { user } = useAuth();

//   // data
//   const [projects, setProjects] = useState([]);
//   const [customers, setCustomers] = useState([]);
//   const [employees, setEmployees] = useState([]);
//   const [projectHistory, setProjectHistory] = useState({ codeHistory: [], recordTracking: [] });

//   // ui/state
//   const [searchTerm, setSearchTerm] = useState('');
//   const deferredSearch = useDeferredValue(searchTerm);
//   const [filters, setFilters] = useState({ status: '', customer: '', showFilters: false });

//   const [openDialog, setOpenDialog] = useState(false);
//   const [openViewDialog, setOpenViewDialog] = useState(false);
//   const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
//   const [openHistoryDialog, setOpenHistoryDialog] = useState(false);
//   const [confirmDupOpen, setConfirmDupOpen] = useState(false);

//   const [editingProject, setEditingProject] = useState(null);
//   const [deletingProject, setDeletingProject] = useState(null);
//   const [selectedProject, setSelectedProject] = useState(null);

//   const [generatedJobCode, setGeneratedJobCode] = useState('');
//   const [nextCodeLoading, setNextCodeLoading] = useState(false);
//   const [anchorEl, setAnchorEl] = useState(null);
//   const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
//   const [error, setError] = useState('');
//   const [loading, setLoading] = useState(false);

//   //history
//   const [historyCodes, setHistoryCodes] = useState([]);
//   const [historyLoading, setHistoryLoading] = useState(false);

//   // table pagination
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);

//   // form
//   const [formData, setFormData] = useState({
//     job_name: '',               // also used as Project Name
//     customer_id: '',
//     p_manager_id: '',
//     p_assigned_emp: [],
//     p_total_cost: 0,
//     p_total_hours: 0,
//     status: 'Open',
//   });

//   // validations (rate & hours must be > 0)
//   const employeeErrors = useMemo(
//     () =>
//       formData.p_assigned_emp.map((emp) => ({
//         rateInvalid: !(Number(emp.perHourCharge) > 0),
//         hoursInvalid: !(Number(emp.hours) > 0),
//       })),
//     [formData.p_assigned_emp]
//   );
//   const hasInvalidEmployees = useMemo(
//     () => employeeErrors.some((e) => e.rateInvalid || e.hoursInvalid),
//     [employeeErrors]
//   );
//   const isFormValid = useMemo(() => {
//     const hasBasics = Boolean(formData.job_name?.trim()) && Boolean(formData.customer_id);
//     return hasBasics && !hasInvalidEmployees;
//   }, [formData.job_name, formData.customer_id, hasInvalidEmployees]);

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Admin';
//   const canDelete = user?.role === 'Admin';

//   // initial load
//   useEffect(() => {
//     (async () => {
//       try {
//         setLoading(true);
//         const [pData, cData, eData] = await Promise.all([
//           apiCall('/projects'),
//           apiCall('/customers'),
//           apiCall('/employees'),
//         ]);
//         setProjects(Array.isArray(pData) ? pData : []);
//         setCustomers(Array.isArray(cData) ? cData : []);
//         setEmployees(Array.isArray(eData) ? eData : []);
//       } catch (err) {
//         showSnackbar(err.message || 'Failed to fetch data', 'error');
//         setProjects([]); setCustomers([]); setEmployees([]);
//       } finally {
//         setLoading(false);
//       }
//     })();
//   }, []);

//   // the next code for a customer
//   const fetchNextJobCode = useCallback(async (customerId) => {
//     if (!customerId || editingProject) return;

//     try {
//       setNextCodeLoading(true);
//       // Backend returns the next base code for a new job under this customer.
//       // Expected response shape (example): { code: "002.007", customer_code: "002", next_job_code: "007" }
//       const data = await apiCall(`/projects/next-code?customer_id=${encodeURIComponent(customerId)}`);
//       setGeneratedJobCode(data?.next_job_code || '');
//     } catch (e) {
//       // If backend canâ€™t return it, show nothing (or keep last), but donâ€™t block the form.
//       setGeneratedJobCode('');
//       showSnackbar(e.message || 'Failed to fetch next job code', 'error');
//     } finally {
//       setNextCodeLoading(false);
//     }
//     }, [editingProject]);


//   // filter + search (job_name doubles as project name)
//   const filteredProjects = useMemo(() => {
//     const term = (deferredSearch || '').trim().toLowerCase();
//     let list = projects;
//     if (term) {
//       list = list.filter((p) =>
//         (p.job_name || '').toLowerCase().includes(term) ||
//         (p.cust_name || '').toLowerCase().includes(term) ||
//         (p.pro_code?.code || '').toLowerCase().includes(term)
//       );
//     }
//     if (filters.status) list = list.filter((p) => p.status === filters.status);
//     if (filters.customer) list = list.filter((p) => String(p.customer_id) === String(filters.customer));
//       if (filters.project)  list = list.filter(project => String(project.project_id) === String(filters.project));
//     return list;
//   }, [projects, deferredSearch, filters]);

//   // reset page when filters/search change
//   useEffect(() => { setPage(0); }, [deferredSearch, filters.status, filters.customer]);

//   // auto-generate job code when customer or name changes (only for create)
//   useEffect(() => {
//     if (editingProject) {
//       setGeneratedJobCode(editingProject?.pro_code?.code || '');
//       return;
//     }
//     if (!formData.customer_id) {
//       setGeneratedJobCode('');
//       return;
//     }
//     fetchNextJobCode(formData.customer_id);
//   }, [formData.customer_id, editingProject, fetchNextJobCode]);

//   // helpers
//   const showSnackbar = (message, severity = 'success') => setSnackbar({ open: true, message, severity });

//   const refreshProjects = useCallback(async () => {
//     try {
//       setLoading(true);
//       const data = await apiCall('/projects');
//       setProjects(Array.isArray(data) ? data : []);
//     } catch (err) {
//       showSnackbar(err.message || 'Failed to refresh projects', 'error');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   const fetchProjectHistory = useCallback(async (customer_id, job_name) => {
//     try {
//       setHistoryLoading(true);
//       const data = await apiCall('/projects/code-history', {
//         method: 'POST',
//         body: { customer_id, job_name }
//       });
//       setHistoryCodes(Array.isArray(data?.codes) ? data.codes : []);
//     } catch (e) {
//       setHistoryCodes([]);
//       showSnackbar(e.message || 'Failed to fetch job code history', 'error');
//     } finally {
//       setHistoryLoading(false);
//     }
//   }, []);


//   // menu
//   const handleMenuClick = (e, project) => { setAnchorEl(e.currentTarget); setSelectedProject(project); };
//   // const handleMenuClose = () => { setAnchorEl(null); setSelectedProject(null); };

//   const handleMenuClose = (clearSelection = false) => {
//     setAnchorEl(null);
//     if (clearSelection) setSelectedProject(null);
//   };


//   // form controls
//   const handleEmployeeAssignment = (selected) => {
//     const mapped = selected.map((emp) => ({
//       employeeId: emp.employee_id,
//       employeeName: emp.emp_name,
//       perHourCharge: emp.per_hours || 0,
//       hours: 0,
//       empAmount: 0,
//     }));
//     setFormData((s) => ({ ...s, p_assigned_emp: mapped }));
//   };

//   const updateEmployeeHours = (index, hours) => {
//     const value = Number.isFinite(parseFloat(hours)) ? parseFloat(hours) : 0;
//     const updated = [...formData.p_assigned_emp];
//     updated[index].hours = value < 0 ? 0 : value; // clamp at 0 for UX
//     updated[index].empAmount = updated[index].perHourCharge * updated[index].hours;

//     setFormData((s) => ({
//       ...s,
//       p_assigned_emp: updated,
//       p_total_cost: updated.reduce((a, e) => a + (e.empAmount || 0), 0),
//       p_total_hours: updated.reduce((a, e) => a + (e.hours || 0), 0),
//     }));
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
//     });
//     setGeneratedJobCode('');
//     setError('');
//   };

//   const openCreateDialog = () => { resetForm(); setEditingProject(null); setOpenDialog(true); };

//   // CRUD handlers
//   const handleSubmit = async (e) => {
    
//     e.preventDefault();
//      if (!formData.p_assigned_emp || formData.p_assigned_emp.length === 0) {
//     alert("Please assign at least one employee.");
//     return;
//   }
//     try {
//       setLoading(true);
//       setError('');

//       const cleaned = {
//         ...formData,
//         job_name: formData.job_name?.trim() || '',
//       };
//       if (cleaned.p_manager_id === '') cleaned.p_manager_id = null;

//       if (!editingProject && duplicateInCustomer) {
//         setError('Duplicate project name for this customer.');
//         setLoading(false);
//         return;
//       }

//       if (editingProject) {
//         console.log("editing proejct")
//         await apiCall(`/projects/${editingProject.project_id}`, { method: 'PUT', body: cleaned });
//         showSnackbar('Project updated successfully');
//       } else {
//         await apiCall('/projects', { method: 'POST', body: cleaned });
//         showSnackbar('Project created successfully');
//       }

//       setOpenDialog(false);
//       setEditingProject(null);
//       resetForm();
//       await refreshProjects();
//     } catch (err) {
//       setError(err.message || 'Failed to save project');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleDelete = async () => {
//     if (!deletingProject) return;
//     try {
//       setLoading(true);
//       await apiCall(`/projects/${deletingProject.project_id}`, { method: 'DELETE' });
//       showSnackbar('Project deleted successfully');
//       setOpenDeleteDialog(false);
//       setDeletingProject(null);
//       await refreshProjects();
//     } catch (err) {
//       showSnackbar(err.message || 'Failed to delete project', 'error');
//     } finally {
//       setLoading(false);
//     }
//   };

 

//   // actions
//   const handleEdit = (project) => {
//     setEditingProject(project);
//     setFormData({
//       job_name: project.job_name || '',
//       customer_id: project.customer_id || '',
//       p_manager_id: project.p_manager_id || '',
//       p_assigned_emp: Array.isArray(project.p_assigned_emp) ? project.p_assigned_emp : [],
//       p_total_cost: project.p_total_cost || 0,
//       p_total_hours: project.p_total_hours || 0,
//       status: project.status || 'Open',
//     });
//     setGeneratedJobCode(project.pro_code?.code || '');
//     setOpenDialog(true);
//     handleMenuClose();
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

//   const handleHistory = async (project) => {
//     setSelectedProject(project);
//     await fetchProjectHistory(project.customer_id, project.job_name);
//     setOpenHistoryDialog(true);
//     handleMenuClose(false);
//   };


//   const clearFilters = () => {
//     setFilters({ status: '', customer: '', project:'',showFilters: false });
//     setSearchTerm('');
//   };

//   const exportToCSV = () => {
//     try {
//       if (!filteredProjects.length) {
//         showSnackbar('Nothing to export', 'info');
//         return;
//       }
//       const rows = filteredProjects.map((p) => ({
//         'Job Name (Project Name)': p.job_name || '',
//         'Job Code': p.pro_code?.code || 'N/A',
//         Customer: p.cust_name || 'N/A',
//         Status: p.status,
//         'Total Cost': p.p_total_cost || 0,
//         'Total Hours': p.p_total_hours || 0,
//         'Assigned Employees': Array.isArray(p.p_assigned_emp) ? p.p_assigned_emp.length : 0,
//       }));
//       const headers = Object.keys(rows[0]).join(',');
//       const body = rows.map((r) => Object.values(r).join(',')).join('\n');
//       const blob = new Blob([`${headers}\n${body}`], { type: 'text/csv' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = 'projects.csv';
//       a.click();
//       URL.revokeObjectURL(url);
//     } catch {
//       showSnackbar('Failed to export CSV', 'error');
//     }
//   };

//   // Is there an existing project with the same job_name for the chosen customer?
//   const duplicateInCustomer = useMemo(() => {
//     const name = (formData.job_name || '').trim().toLowerCase();
//     const cust = String(formData.customer_id || '');
//     if (!name || !cust) return null;

//     const found = projects.find(
//       (p) =>
//         String(p.customer_id) === cust &&
//         (p.job_name || '').trim().toLowerCase() === name
//     );

//     // If we are editing that very same record, don't treat it as a duplicate
//     if (found && editingProject && found.project_id === editingProject.project_id) {
//       return null;
//     }
//     return found || null;
//   }, [projects, formData.job_name, formData.customer_id, editingProject]);

//   const editFromDuplicate = () => {
//     if (!duplicateInCustomer) return;
//     const p = duplicateInCustomer;

//     setEditingProject(p);
//     setFormData({
//       job_name: p.job_name || '',
//       customer_id: p.customer_id || '',
//       p_manager_id: p.p_manager_id || '',
//       p_assigned_emp: Array.isArray(p.p_assigned_emp) ? p.p_assigned_emp : [],
//       p_total_cost: p.p_total_cost || 0,
//       p_total_hours: p.p_total_hours || 0,
//       status: p.status || 'Open',
//     });
//     setGeneratedJobCode(p.pro_code?.code || '');
//     showSnackbar('Opened existing project in Edit mode', 'info');
//   };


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
//                   startAdornment: (
//                     <InputAdornment position="start">
//                       <Search fontSize="small" />
//                     </InputAdornment>
//                   ),
//                 }}
//               />
//             </Grid>
//             <Grid item xs={12} md={8}>
//               <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
//                 <Button startIcon={<FilterList />} variant="outlined" onClick={() => setFilters((f) => ({ ...f, showFilters: !f.showFilters }))}>
//                   FILTERS
//                 </Button>
//                 <Button startIcon={<Clear />} variant="outlined" onClick={clearFilters}>
//                   CLEAR
//                 </Button>
//                 <Button startIcon={<FileDownload />} variant="outlined" onClick={exportToCSV}>
//                   EXPORT CSV
//                 </Button>
//                 {canCreate && (
//                   <Button startIcon={<Add />} variant="contained" onClick={openCreateDialog}>
//                     ADD PROJECT
//                   </Button>
//                 )}
//               </Box>
//             </Grid>
//           </Grid>

//           {filters.showFilters && (
//             <Grid container spacing={2} sx={{ mt: 2 }}>
//               <Grid item xs={12} sm={4}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Job name</InputLabel> 
//                       <Select
//                 value={filters.project || ''}  
//                 onChange={e => setFilters(f => ({ ...f, project: e.target.value }))}
//                 label="Project"
//               >
//                 <MenuItem value="">All Job Names</MenuItem>
//                 {projects.map(project => (
//                   <MenuItem
//                     key={project.project_id}
//                     value={project.project_id}
//                   >
//                     {project.job_name}
//                   </MenuItem>
//                 ))}
//               </Select> 
//                     </FormControl>
//                   </Grid>
             
//               <Grid item xs={12} md={4}>
//                 <FormControl fullWidth size="small">
//                   <InputLabel id="customer-label">Customer</InputLabel>
//                   <Select
//                     labelId="customer-label"
//                     label="Customer"
//                     value={filters.customer}
//                     onChange={(e) => setFilters((f) => ({ ...f, customer: e.target.value }))}
//                   >
//                     <MenuItem value="">All Customers</MenuItem>
//                     {customers.map((c) => (
//                       <MenuItem key={c.customer_id} value={c.customer_id}>
//                         {c.cust_name}
//                       </MenuItem>
//                     ))}
//                   </Select>
//                 </FormControl>
//               </Grid>
//                <Grid item xs={12} md={4}>
//                 <FormControl fullWidth size="small">
//                   <InputLabel id="status-label">Status</InputLabel>
//                   <Select
//                     labelId="status-label"
//                     label="Status"
//                     value={filters.status}
//                     onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
//                   >
//                     <MenuItem value="">All Statuses</MenuItem>
//                     <MenuItem value="Open">Open</MenuItem>
//                     <MenuItem value="In-progress">In Progress</MenuItem>
//                     <MenuItem value="Completed">Completed</MenuItem>
//                   </Select>
//                 </FormControl>
//               </Grid>
//             </Grid>
//           )}
//         </CardContent>
//       </Card>

//       {/* Stats */}
//       <Grid container spacing={2} sx={{ mb: 3 }}>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card><CardContent>
//             <Stack direction="row" alignItems="center" spacing={2}>
//               <Work color="primary" />
//               <Box>
//                 <Typography variant="h6">{projects.length}</Typography>
//                 <Typography variant="body2" color="text.secondary">Total Jobs</Typography>
//               </Box>
//             </Stack>
//           </CardContent></Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card><CardContent>
//             <Stack direction="row" alignItems="center" spacing={2}>
//               <Schedule color="warning" />
//               <Box>
//                 <Typography variant="h6">{projects.filter((p) => p.status === 'In-progress').length}</Typography>
//                 <Typography variant="body2" color="text.secondary">In Progress</Typography>
//               </Box>
//             </Stack>
//           </CardContent></Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card><CardContent>
//             <Stack direction="row" alignItems="center" spacing={2}>
//               <Assignment color="success" />
//               <Box>
//                 <Typography variant="h6">{projects.filter((p) => p.status === 'Completed').length}</Typography>
//                 <Typography variant="body2" color="text.secondary">Completed</Typography>
//               </Box>
//             </Stack>
//           </CardContent></Card>
//         </Grid>
//         <Grid item xs={12} sm={6} md={3}>
//           <Card><CardContent>
//             <Stack direction="row" alignItems="center" spacing={2}>
//               <AttachMoney color="info" />
//               <Box>
//                 <Typography variant="h6">{money(sum(projects, (p) => p.p_total_cost))}</Typography>
//                 <Typography variant="body2" color="text.secondary">Total Value</Typography>
//               </Box>
//             </Stack>
//           </CardContent></Card>
//         </Grid>
//       </Grid>

//       {/* Count */}
//       <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//         Showing {filteredProjects.length} of {projects.length} projects
//       </Typography>

//       {/* Table */}
//       <Card>
//         <TableContainer>
//           <Table>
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
//                 <TableRow><TableCell colSpan={8} align="center"><CircularProgress /></TableCell></TableRow>
//               ) : filteredProjects.length === 0 ? (
//                 <TableRow>
//                   <TableCell colSpan={8} align="center">
//                     <Typography variant="body2" color="text.secondary">No projects found</Typography>
//                   </TableCell>
//                 </TableRow>
//               ) : (
//                 filteredProjects
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((p) => (
//                     <TableRow key={p.project_id} hover>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <Work color="primary" />
//                           <Box>
//                             <Typography variant="body2" fontWeight="medium">{p.job_name}</Typography>
//                             <Typography variant="caption" color="text.secondary">
//                               {p.cdt ? `Created ${new Date(p.cdt).toLocaleDateString()}` : ''}
//                             </Typography>
//                           </Box>
//                         </Box>
//                       </TableCell>
//                       <TableCell><Chip label={p.pro_code?.code || 'N/A'} size="small" variant="outlined" /></TableCell>
//                       <TableCell>{p.cust_name || 'N/A'}</TableCell>
//                       <TableCell><Chip label={p.status} color={STATUS_COLORS[p.status] || 'default'} size="small" /></TableCell>
//                       <TableCell><Typography variant="body2" fontWeight="medium">{money(p.p_total_cost)}</Typography></TableCell>
//                       <TableCell><Typography variant="body2">{p.p_total_hours || 0}h</Typography></TableCell>
//                       <TableCell>
//                         <Badge badgeContent={Array.isArray(p.p_assigned_emp) ? p.p_assigned_emp.length : 0} color="primary">
//                           <People />
//                         </Badge>
//                       </TableCell>
//                       <TableCell>
//                         <IconButton size="small" onClick={(e) => handleMenuClick(e, p)} aria-label="project actions">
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
//           onPageChange={(_, newPage) => setPage(newPage)}
//           rowsPerPage={rowsPerPage}
//           onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
//         />
//       </Card>

//       {/* Context Menu */}
//       <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
//         <MenuItem onClick={() => handleView(selectedProject)}>
//           <ListItemIcon><Visibility fontSize="small" /></ListItemIcon>
//           <ListItemText>View Details</ListItemText>
//         </MenuItem>
//         {canEdit && (
//           <MenuItem onClick={() => handleEdit(selectedProject)}>
//             <ListItemIcon><Edit fontSize="small" /></ListItemIcon>
//             <ListItemText>Edit Project</ListItemText>
//           </MenuItem>
//         )}
//         <MenuItem onClick={() => handleHistory(selectedProject)}>
//           <ListItemIcon><History fontSize="small" /></ListItemIcon>
//           <ListItemText>View History</ListItemText>
//         </MenuItem>
//         {canDelete && (
//           <>
//             <Divider />
//             <MenuItem
//               onClick={() => { setDeletingProject(selectedProject); setOpenDeleteDialog(true); handleMenuClose(); }}
//               sx={{ color: 'error.main' }}
//             >
//               <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon>
//               <ListItemText>Delete Project</ListItemText>
//             </MenuItem>
//           </>
//         )}
//       </Menu>

//       {/* Add/Edit Dialog */}
//       <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="lg" fullWidth>
//         <form onSubmit={handleSubmit}>
//           <DialogTitle>
//             <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//               {editingProject ? 'Edit Project' : 'Add New Project'}
//               <IconButton onClick={() => setOpenDialog(false)}><Close /></IconButton>
//             </Box>
//           </DialogTitle>

//           <DialogContent dividers>
//             {(!isFormValid && formData.p_assigned_emp.length > 0) && (
//               <Alert severity="warning" sx={{ mb: 2 }}>
//                 Please fix errors: employee rate and hours must be greater than 0.
//               </Alert>
//             )}
//             {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

//             <Grid container spacing={2}>
//               {/* LEFT */}
//               <Grid item xs={12} md={6}>
//                 <Grid container spacing={2}>
                  

//                   <Grid item xs={12}>
//                     <FormControl fullWidth size="small" required>
//                       <InputLabel id="customer-select-label">Customer</InputLabel>
//                       <Select
//                         labelId="customer-select-label"
//                         label="Customer"
//                         value={formData.customer_id}
//                         onChange={(e) => setFormData((s) => ({ ...s, customer_id: e.target.value }))}
//                       >
//                         {customers.map((c) => (
//                           <MenuItem key={c.customer_id} value={c.customer_id}>
//                             {c.cust_name}
//                           </MenuItem>
//                         ))}
//                       </Select>
//                     </FormControl>
//                   </Grid>

//                   {/* Job Name at top (also Project Name) */}
//                   <Grid item xs={12}>
//                     <TextField
//                       fullWidth
//                       label="Job Name"
//                       value={formData.job_name}
//                       onChange={(e) => setFormData((s) => ({ ...s, job_name: e.target.value }))}
//                       required
//                       size="small"
//                       error={Boolean(duplicateInCustomer)}
//                       helperText={
//                         duplicateInCustomer
//                           ? 'Duplicate under this customer â€” choose a different name or edit existing.'
//                           : 'This is used as the project name and must be unique per customer.'
//                       }
//                     />

//                     {duplicateInCustomer && (
//                       <Alert
//                         severity="info"
//                         sx={{ mt: 1 }}
//                         action={
//                           <Button onClick={editFromDuplicate} color="inherit" size="small" variant="outlined">
//                             Edit existing
//                           </Button>
//                         }
//                       >
//                         A project with this name already exists for the selected customer.
//                         You can edit the existing project or choose a different name.
//                       </Alert>
//                     )}

//                   </Grid>

//                   <Grid item xs={12}>
//                     <TextField
//                       fullWidth
//                       size="small"
//                       label="Job Code"
//                       value={generatedJobCode}
//                       InputProps={{
//                         readOnly: true,
//                         endAdornment: generatedJobCode ? (
//                           <InputAdornment position="end">
//                             {nextCodeLoading ? (
//                               <CircularProgress size={16} />
//                             ) : (
//                               <Chip label="From server" size="small" color="primary" variant="outlined" />
//                             )}
//                           </InputAdornment>
//                         ) : null,
//                       }}
//                         helperText={
//                           editingProject
//                             ? 'Version suffix added by server on update'
//                             : 'Calculated from selected customer (e.g., CustomerCode.NextJobCode)'
//                         }                    />
//                   </Grid>

//                   <Grid item xs={12}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel id="status-select-label">Status</InputLabel>
//                       <Select
//                         labelId="status-select-label"
//                         label="Status"
//                         value={formData.status}
//                         onChange={(e) => setFormData((s) => ({ ...s, status: e.target.value }))}
//                       >
//                         <MenuItem value="Open">Open</MenuItem>
//                         <MenuItem value="In-progress">In Progress</MenuItem>
//                         <MenuItem value="Completed">Completed</MenuItem>
//                       </Select>
//                     </FormControl>
//                   </Grid>
//                 </Grid>
//               </Grid>

//               {/* RIGHT */}
//               <Grid item xs={12} md={6}>
//                 <Typography variant="subtitle1" gutterBottom>Assign Employees</Typography>

//                 <Autocomplete
//                   multiple
//                   options={employees}
//                   getOptionLabel={(opt) => `${opt.emp_name} â€” ${opt.emp_designation}`}
//                   value={employees.filter((emp) =>
//                     formData.p_assigned_emp.some((a) => a.employeeId === emp.employee_id)
//                   )}
//                   required
//                   onChange={(_, list) => handleEmployeeAssignment(list)}
//                   renderInput={(params) => <TextField {...params} size="small" placeholder="Search employees..." />}
//                   sx={{ mb: 2 }}
//                 />

//                 <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 220 }}>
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
//                       {formData.p_assigned_emp.map((emp, idx) => {
//                         const errs = employeeErrors[idx] || {};
//                         return (
//                           <TableRow key={emp.employeeId}>
//                             <TableCell>{emp.employeeName}</TableCell>
//                             <TableCell>
//                               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                                 <Typography variant="body2">{money(emp.perHourCharge)}</Typography>
//                                 {errs.rateInvalid && <Chip size="small" label="Invalid" color="error" variant="outlined" />}
//                               </Box>
//                             </TableCell>
//                             <TableCell>
//                               <TextField
//                                 type="number"
//                                 size="small"
//                                 value={emp.hours}
//                                 onChange={(e) => updateEmployeeHours(idx, e.target.value)}
//                                 inputProps={{ min: 0, step: 0.5 }}
//                                 sx={{ width: 100 }}
//                                 error={Boolean(errs.hoursInvalid)}
//                                 helperText={errs.hoursInvalid ? 'Must be > 0' : ''}
//                               />
//                             </TableCell>
//                             <TableCell>{money(emp.empAmount)}</TableCell>
//                           </TableRow>
//                         );
//                       })}
//                     </TableBody>
//                   </Table>
//                 </TableContainer>
//               </Grid>
//             </Grid>

//             {/* Totals */}
//             <Grid container spacing={2} sx={{ mt: 2 }}>
//               <Grid item xs={12} md={6}>
//                 <TextField fullWidth size="small" label="Total Hours" value={formData.p_total_hours} InputProps={{ readOnly: true }} />
//               </Grid>
//               <Grid item xs={12} md={6}>
//                 <TextField fullWidth size="small" label="Total Cost" value={money(formData.p_total_cost)} InputProps={{ readOnly: true }} />
//               </Grid>
//             </Grid>
//           </DialogContent>

//           <DialogActions>
//             <Button onClick={() => setOpenDialog(false)} variant="outlined">Cancel</Button>
//             <Button
//               type="submit"
//               variant="contained"
//               disabled={loading || !isFormValid || Boolean(duplicateInCustomer)}
//               startIcon={loading ? <CircularProgress size={20} /> : null}
//             >
//               {editingProject ? 'Update Project' : 'Create Project'}
//             </Button>
//           </DialogActions>
//         </form>
//       </Dialog>

//       {/* Delete Confirmation */}
//       <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)} maxWidth="sm" fullWidth>
//         <DialogTitle>Confirm Delete</DialogTitle>
//         <DialogContent>
//           <Typography>Are you sure you want to delete the project "{deletingProject?.job_name}"?</Typography>
//           <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
//             This action cannot be undone and will permanently remove all project data.
//           </Typography>
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
//           <Button onClick={handleDelete} color="error" variant="contained" disabled={loading} startIcon={loading ? <CircularProgress size={20} /> : null}>
//             Delete
//           </Button>
//         </DialogActions>
//       </Dialog>

//       {/* View Details */}
//       <Dialog
//         open={openViewDialog}
//         onClose={handleCloseView}
//         maxWidth="md"
//         fullWidth
//       >
//         <DialogTitle>
//           <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//             <Typography variant="h6">
//               Project Details â€” {selectedProject?.job_name || '-'}
//             </Typography>
//             <IconButton onClick={handleCloseView}>
//               <Close />
//             </IconButton>
//           </Box>
//         </DialogTitle>

//         <DialogContent dividers>
//           <Grid container spacing={2}>
//             {/* Left: Basic info */}
//             <Grid item xs={12} md={6}>
//               <Card variant="outlined">
//                 <CardContent>
//                   <Typography variant="subtitle2" color="text.secondary">Basic Info</Typography>
//                   <Box sx={{ mt: 1.5, display: 'grid', rowGap: 1 }}>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Job Name</Typography>
//                       <Typography variant="body2">{selectedProject?.job_name || '-'}</Typography>
//                     </Box>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Job Code</Typography>
//                       <Chip label={selectedProject?.pro_code?.code || 'N/A'} size="small" variant="outlined" />
//                     </Box>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Customer</Typography>
//                       <Typography variant="body2">{selectedProject?.cust_name || 'N/A'}</Typography>
//                     </Box>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Status</Typography>
//                       <Box sx={{ mt: 0.5 }}>
//                         <Chip
//                           size="small"
//                           label={selectedProject?.status || 'â€”'}
//                           color={STATUS_COLORS[selectedProject?.status] || 'default'}
//                         />
//                       </Box>
//                     </Box>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Created</Typography>
//                       <Typography variant="body2">
//                         {selectedProject?.cdt ? new Date(selectedProject.cdt).toLocaleString() : 'â€”'}
//                       </Typography>
//                     </Box>
//                   </Box>
//                 </CardContent>
//               </Card>
//             </Grid>

//             {/* Right: Totals */}
//             <Grid item xs={12} md={6}>
//               <Card variant="outlined">
//                 <CardContent>
//                   <Typography variant="subtitle2" color="text.secondary">Totals</Typography>
//                   <Box sx={{ mt: 1.5, display: 'grid', rowGap: 1 }}>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Total Cost</Typography>
//                       <Typography variant="body2">{money(selectedProject?.p_total_cost)}</Typography>
//                     </Box>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Total Hours</Typography>
//                       <Typography variant="body2">{selectedProject?.p_total_hours ?? 0}h</Typography>
//                     </Box>
//                     <Box>
//                       <Typography variant="caption" color="text.secondary">Assigned Employees</Typography>
//                       <Typography variant="body2">
//                         {Array.isArray(selectedProject?.p_assigned_emp) ? selectedProject.p_assigned_emp.length : 0}
//                       </Typography>
//                     </Box>
//                   </Box>
//                 </CardContent>
//               </Card>
//             </Grid>

//             {/* Employees table */}
//             <Grid item xs={12}>
//               <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
//                 Employees
//               </Typography>
//               <TableContainer component={Paper} variant="outlined">
//                 <Table size="small">
//                   <TableHead>
//                     <TableRow>
//                       <TableCell>Employee</TableCell>
//                       <TableCell>Rate/Hour</TableCell>
//                       <TableCell>Hours</TableCell>
//                       <TableCell>Amount</TableCell>
//                     </TableRow>
//                   </TableHead>
//                   <TableBody>
//                     {Array.isArray(selectedProject?.p_assigned_emp) && selectedProject.p_assigned_emp.length > 0 ? (
//                       selectedProject.p_assigned_emp.map((e, idx) => {
//                         const name = e.employeeName || e.emp_name || '-';
//                         const rate = e.perHourCharge ?? e.per_hours ?? 0;
//                         const hours = e.hours ?? 0;
//                         const amt = e.empAmount ?? (rate * hours);
//                         return (
//                           <TableRow key={idx}>
//                             <TableCell>{name}</TableCell>
//                             <TableCell>{money(rate)}</TableCell>
//                             <TableCell>{hours}</TableCell>
//                             <TableCell>{money(amt)}</TableCell>
//                           </TableRow>
//                         );
//                       })
//                     ) : (
//                       <TableRow>
//                         <TableCell colSpan={4} align="center">
//                           <Typography variant="body2" color="text.secondary">No employees assigned</Typography>
//                         </TableCell>
//                       </TableRow>
//                     )}
//                   </TableBody>
//                 </Table>
//               </TableContainer>
//             </Grid>
//           </Grid>
//         </DialogContent>

//         <DialogActions>
//           <Button
//             onClick={() => { handleCloseView(); handleHistory(selectedProject); }}
//             startIcon={<History />}
//           >
//             View History
//           </Button>
//           {canEdit && (
//             <Button
//               onClick={() => { handleCloseView(); handleEdit(selectedProject); }}
//               startIcon={<Edit />}
//               variant="contained"
//             >
//               Edit
//             </Button>
//           )}
//           <Button onClick={handleCloseView}>Close</Button>
//         </DialogActions>
//       </Dialog>



//       {/* History */}
//       <Dialog
//         open={openHistoryDialog}
//         onClose={() => setOpenHistoryDialog(false)}
//         maxWidth="md"
//         fullWidth
//       >
//         <DialogTitle>
//           <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//             <Typography variant="h6">
//               History: {selectedProject?.job_name}
//             </Typography>
//             <IconButton onClick={() => setOpenHistoryDialog(false)}>
//               <Close />
//             </IconButton>
//           </Box>
//         </DialogTitle>

//         <DialogContent dividers>
//           {historyLoading ? (
//             <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
//               <CircularProgress />
//             </Box>
//           ) : historyCodes.length === 0 ? (
//             <Typography variant="body2" color="text.secondary">
//               No code history found for this job under the selected customer.
//             </Typography>
//           ) : (
//             <>
//               <Typography variant="subtitle1" gutterBottom>
//                 Job Code History (latest first)
//               </Typography>

//               <TableContainer component={Paper} variant="outlined">
//                 <Table size="small">
//                   <TableHead>
//                     <TableRow>
//                       <TableCell>Code</TableCell>
//                       <TableCell>Version</TableCell>
//                       <TableCell>Status</TableCell>
//                       <TableCell>Created</TableCell>
//                       <TableCell>Updated</TableCell>
//                     </TableRow>
//                   </TableHead>
//                   <TableBody>
//                     {historyCodes.map((row) => (
//                       <TableRow key={row.project_id}>
//                         <TableCell>
//                           <Chip label={row.code || '-'} size="small" variant="outlined" />
//                         </TableCell>
//                         <TableCell>{row.version || 'â€”'}</TableCell>
//                         <TableCell>{row.status || 'â€”'}</TableCell>
//                         <TableCell>
//                           {row.created_date ? new Date(row.created_date).toLocaleString() : 'â€”'}
//                         </TableCell>
//                         <TableCell>
//                           {row.updated_date ? new Date(row.updated_date).toLocaleString() : 'â€”'}
//                         </TableCell>
//                       </TableRow>
//                     ))}
//                   </TableBody>
//                 </Table>
//               </TableContainer>
//             </>
//           )}
//         </DialogContent>

//         <DialogActions>
//           <Button onClick={() => setOpenHistoryDialog(false)}>Close</Button>
//         </DialogActions>
//       </Dialog>

//       {/* Snackbar */}
//       <Snackbar
//         open={snackbar.open}
//         autoHideDuration={6000}
//         onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
//         anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
//       >
//         <Alert onClose={() => setSnackbar((s) => ({ ...s, open: false }))} severity={snackbar.severity} sx={{ width: '100%' }}>
//           {snackbar.message}
//         </Alert>
//       </Snackbar>
//     </Box>
//   );
// };

// export default Projects;
