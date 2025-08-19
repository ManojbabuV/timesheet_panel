import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Container, Paper, Box, Typography, Grid, FormControl, InputLabel,
  Select, MenuItem, TextField, Button, TableContainer, Table, TableHead,
  TableRow, TableCell, TableBody, TablePagination, IconButton, Dialog,
  DialogTitle, DialogContent, DialogActions, Snackbar, Alert, Chip, Tooltip,
  Collapse, useMediaQuery, useTheme
} from '@mui/material';
import {
  Refresh, Visibility, FilterList, Clear, FileDownload, Search as SearchIcon
} from '@mui/icons-material';
import { format, parseISO, endOfMonth, startOfMonth } from 'date-fns';
import apiCall from '../utils/apiCall';

// Small helpers
const n1 = (v) => {
  const num = Number(v);
  return Number.isFinite(num) ? num.toFixed(1) : '0.0';
};

function getCurrentEmployeeId() {
  try {
    const raw = sessionStorage.getItem('user');
    if (raw) {
      const u = JSON.parse(raw);
      return u.employee_id || u.id || null;
    }
  } catch (e) {
    console.error('Error parsing user session:', e);
  }
  return null;
}

const getStatusStyle = (status) => {
  switch (status) {
    case 'submitted': return { backgroundColor: '#fef3c7', color: '#92400e' };
    case 'approved': return { backgroundColor: '#d1fae5', color: '#065f46' };
    case 'rejected': return { backgroundColor: '#fee2e2', color: '#b91c1c' };
    default: return { backgroundColor: '#f3f4f6', color: '#374151' };
  }
};

const Timesheet = () => {
  const employeeId = getCurrentEmployeeId();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // State initialization with current date
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [filters, setFilters] = useState({ project_id: '', status: '' });
  const [historyRows, setHistoryRows] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [viewDialog, setViewDialog] = useState({ open: false, row: null });
  const [showFilters, setShowFilters] = useState(!isMobile);

  const years = useMemo(() => Array.from({ length: 11 }, (_, i) => currentDate.getFullYear() - 5 + i), []);
  const months = useMemo(() => ([
    { value: 0, label: 'January' }, { value: 1, label: 'February' },
    { value: 2, label: 'March' }, { value: 3, label: 'April' },
    { value: 4, label: 'May' }, { value: 5, label: 'June' },
    { value: 6, label: 'July' }, { value: 7, label: 'August' },
    { value: 8, label: 'September' }, { value: 9, label: 'October' },
    { value: 10, label: 'November' }, { value: 11, label: 'December' },
  ]), []);

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  const fetchProjects = useCallback(async () => {
    if (!employeeId) return;
    try {
      const data = await apiCall(`/user/${employeeId}/projects`);
      setProjects(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to load projects', e);
      showNotification('Failed to load projects', 'error');
    }
  }, [employeeId]);

  const loadHistory = useCallback(async (opts = {}) => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const year = typeof opts.year === 'number' ? opts.year : selectedYear;
      const month = typeof opts.month === 'number' ? opts.month : selectedMonth;
      const localFilters = opts.filters ?? filters;
      const localSearch = opts.search ?? searchTerm;

      const start = format(startOfMonth(new Date(year, month, 1)), 'yyyy-MM-dd');
      const end = format(endOfMonth(new Date(year, month, 1)), 'yyyy-MM-dd');

      const params = new URLSearchParams();
      params.append('start_date', start);
      params.append('end_date', end);
      if (localFilters.project_id) params.append('project_id', localFilters.project_id);
      if (localFilters.status) params.append('status', localFilters.status);
      if (localSearch) params.append('q', localSearch);

      const data = await apiCall(`/user/${employeeId}/timesheets?${params.toString()}`);
      const normalized = (Array.isArray(data) ? data : []).map(r => ({
        ...r,
        total_hours: Number(r.total_hours ?? 0),
        job_code: r.job_code || r.project_job_code || r.project_code || '',
        week_start_date: r.week_start_date || null,
      }));

      setHistoryRows(normalized);
      setPage(0);
    } catch (e) {
      console.error('Failed to load history', e);
      showNotification('Failed to load timesheet history', 'error');
    } finally {
      setLoading(false);
    }
  }, [employeeId, filters, selectedMonth, selectedYear, searchTerm]);

  const handleRefresh = useCallback(() => {
    loadHistory();
    showNotification('Data refreshed', 'info');
  }, [loadHistory]);

  useEffect(() => {
    if (!employeeId) return;
    fetchProjects();
    loadHistory();
  }, [employeeId, fetchProjects, loadHistory]);

  useEffect(() => {
    setShowFilters(!isMobile);
  }, [isMobile]);

  const filteredHistory = useMemo(() => historyRows, [historyRows]); // Server-side filtering
  const paginated = filteredHistory.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const openViewTimesheet = (row) => setViewDialog({ open: true, row });
  const closeViewTimesheet = () => setViewDialog({ open: false, row: null });

  const clearFilters = useCallback(() => {
    const now = new Date();
    setSelectedYear(now.getFullYear());
    setSelectedMonth(now.getMonth());
    setFilters({ project_id: '', status: '' });
    setSearchTerm('');
    setPage(0);
    setRowsPerPage(10);
    loadHistory({ year: now.getFullYear(), month: now.getMonth(), filters: { project_id: '', status: '' }, search: '' });
    showNotification('Filters cleared', 'info');
  }, [loadHistory]);

  const exportCSV = () => {
    const rows = filteredHistory;
    if (!rows.length) return showNotification('No data to export', 'warning');

    const headers = ['Project Name', 'Job Code', 'Task', 'Week Start', 'Total Hours', 'Status', 'Submitted At'];
    const csv = [headers.join(',')].concat(rows.map(r => {
      const ws = r.week_start_date ? format(parseISO(String(r.week_start_date)), 'yyyy-MM-dd') : '';
      const submitted = r.submitted_at ? format(parseISO(String(r.submitted_at)), 'yyyy-MM-dd') : '';
      const cols = [r.job_name || '', r.job_code || '', r.task_name || '', ws, String(Number(r.total_hours || 0)), r.status || '', submitted];
      return cols.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',');
    })).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet_history_${currentDate.toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification('CSV exported', 'success');
  };

  if (!employeeId) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>Historical Timesheets</Typography>
          <Typography color="text.secondary">
            No employee selected. Make sure your session stores <code>employee_id</code> in sessionStorage under the "user" key.
          </Typography>
        </Paper>
      </Container>
    );
  }

  const LEFT_PROJECT_WIDTH = 220;
  const LEFT_CODE_WIDTH = 220;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={7}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by project / employee / task..."
              value={searchTerm}
              data-testid="timesheet-search"
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadHistory({ search: e.target.value }); }}
              InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} /> }}
            />
          </Grid>

          <Grid item xs={12} md={5}>
            <Box display="flex" justifyContent="flex-end" gap={1} alignItems="center">
             
              <Button
                variant="outlined"
                startIcon={<FilterList />}
                onClick={() => setShowFilters(s => !s)}
                data-testid="timesheet-filters-button"
              >
                FILTERS
              </Button>
              <Button
                startIcon={<Clear />}
                variant="outlined"
                onClick={clearFilters}
                data-testid="timesheet-clear-button"
              >
                CLEAR
              </Button>
              <Button
                startIcon={<FileDownload />}
                variant="contained"
                onClick={exportCSV}
                data-testid="timesheet-export-button"
              >
                EXPORT CSV
              </Button>
            </Box>
          </Grid>

          <Grid item xs={12}>
            <Collapse in={showFilters}>
              <Grid container spacing={2} alignItems="center" sx={{ mt: 2 }}>
                {/* Project select */}
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth size="small" variant="outlined">
                    <InputLabel shrink sx={{ backgroundColor: 'white', px: 1 }}>Job name</InputLabel>
                    <Select
                      value={filters.project_id ?? ''}
                      onChange={(e) => setFilters(f => ({ ...f, project_id: e.target.value }))}
                      displayEmpty
                      data-testid="timesheet-project-select"
                    >
                      <MenuItem value="">All Jobs</MenuItem>
                      {projects.map(p => (
                        <MenuItem key={p.project_id} value={String(p.project_id)}>
                          {p.job_name}{p.job_code ? ` (${p.job_code})` : ''}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                {/* Status */}
                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small" variant="outlined">
                    <InputLabel shrink sx={{ backgroundColor: 'white', px: 1 }}>Status</InputLabel>
                    <Select
                      value={filters.status ?? ''}
                      onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                      displayEmpty
                      data-testid="timesheet-status-select"
                    >
                      <MenuItem value="">All Status</MenuItem>
                      <MenuItem value="draft">Draft</MenuItem>
                      <MenuItem value="submitted">Submitted</MenuItem>
                      <MenuItem value="approved">Approved</MenuItem>
                      <MenuItem value="rejected">Rejected</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                {/* Year */}
                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small" variant="outlined">
                    <InputLabel id="year-label">Year</InputLabel>
                    <Select
                      labelId="year-label"
                      id="year"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                    >
                      {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>

                {/* Month */}
                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small" variant="outlined">
                    <InputLabel id="month-label">Month</InputLabel>
                    <Select
                      labelId="month-label"
                      id="month"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    >
                      {months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                 <Button
                variant="outlined"
                startIcon={<Refresh />}
                onClick={handleRefresh}
                data-testid="timesheet-refresh-button"
              >
                REFRESH
              </Button>
              </Grid>
            </Collapse>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{
            maxHeight: '65vh',
            overflow: 'auto',
            whiteSpace: 'nowrap',
            '& .MuiTableCell-stickyHeader': { backgroundColor: theme.palette.background.paper },
          }}
          data-testid="timesheet-table-container"
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    minWidth: LEFT_PROJECT_WIDTH,
                    position: 'sticky',
                    left: 0,
                    backgroundColor: theme.palette.background.paper,
                    zIndex: 3,
                  }}
                >
                  Project Name
                </TableCell>
                <TableCell
                  sx={{
                    minWidth: LEFT_CODE_WIDTH,
                    position: 'sticky',
                    left: LEFT_PROJECT_WIDTH,
                    backgroundColor: theme.palette.background.paper,
                    zIndex: 3,
                  }}
                >
                  Job Code
                </TableCell>
                <TableCell sx={{ minWidth: 150 }}>Task</TableCell>
                <TableCell sx={{ minWidth: 130 }}>Week Start</TableCell>
                <TableCell sx={{ minWidth: 110 }}>Total Hours</TableCell>
                <TableCell sx={{ minWidth: 100 }}>Status</TableCell>
                <TableCell sx={{ minWidth: 130 }}>Submitted</TableCell>
                <TableCell align="center" sx={{ minWidth: 140 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Typography>Loading...</Typography>
                  </TableCell>
                </TableRow>
              ) : paginated.length > 0 ? paginated.map(r => (
                <TableRow key={r.timesheet_id || `${r.week_start_date}-${r.job_name}`} hover>
                  <TableCell sx={{ position: 'sticky', left: 0, backgroundColor: theme.palette.background.paper, zIndex: 2 }}>
                    <Typography fontWeight="medium">{r.job_name || '-'}</Typography>
                  </TableCell>
                  <TableCell sx={{ position: 'sticky', left: LEFT_PROJECT_WIDTH, backgroundColor: theme.palette.background.paper, zIndex: 2 }}>
                    <Typography variant="body2" color="text.secondary">{r.job_code || '-'}</Typography>
                  </TableCell>
                  <TableCell sx={{ minWidth: 150 }}>{r.task_name || '-'}</TableCell>
                  <TableCell sx={{ minWidth: 130 }}>{r.week_start_date ? format(parseISO(r.week_start_date), 'MMM dd, yyyy') : '-'}</TableCell>
                  <TableCell sx={{ minWidth: 110 }}>{n1(r.total_hours)}</TableCell>
                  <TableCell sx={{ minWidth: 100 }}>
                    <Chip label={(r.status || 'draft').replace(/^\w/, c => c.toUpperCase())} sx={getStatusStyle(r.status)} size="small" />
                  </TableCell>
                  <TableCell sx={{ minWidth: 130 }}>{r.submitted_at ? format(parseISO(r.submitted_at), 'MMM dd, yyyy') : '-'}</TableCell>
                  <TableCell align="center" sx={{ minWidth: 140 }}>
                    <Tooltip title="View details">
                      <IconButton color="primary" onClick={() => openViewTimesheet(r)} size="small">
                        <Visibility />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No timesheets found for the selected filters</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredHistory.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
        />
      </Paper>

      {/* View Dialog */}
      <Dialog open={viewDialog.open} onClose={closeViewTimesheet} maxWidth="sm" fullWidth>
        <DialogTitle>Timesheet Details</DialogTitle>
        <DialogContent dividers>
          {viewDialog.row && (() => {
            const d = viewDialog.row;
            const safeISO = (v) => (typeof v === 'string' ? v : (v?.toISOString?.() || ''));
            const ws = d.week_start_date ? parseISO(safeISO(d.week_start_date)) : null;
            const we = d.week_end_date ? parseISO(safeISO(d.week_end_date)) : null;
            const hours = [
              ['Mon', d.monday_hours], ['Tue', d.tuesday_hours], ['Wed', d.wednesday_hours],
              ['Thu', d.thursday_hours], ['Fri', d.friday_hours], ['Sat', d.saturday_hours],
              ['Sun', d.sunday_hours],
            ];
            return (
              <Box display="grid" gap={2}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="subtitle1" fontWeight={600}>{d.job_name || '-'}</Typography>
                    <Typography variant="body2" color="text.secondary">{d.job_code || '-'}</Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}><strong>Task:</strong> {d.task_name || '-'}</Typography>
                  </Box>
                  <Chip size="small" label={(d.status || 'draft').replace(/^\w/, c => c.toUpperCase())} sx={getStatusStyle(d.status)} />
                </Box>
                <Typography variant="body2">
                  <strong>Period:</strong>{' '}
                  {ws ? format(ws, 'MMM dd, yyyy') : '-'} – {we ? format(we, 'MMM dd, yyyy') : '-'}
                </Typography>
                <Paper variant="outlined">
                  <Table size="small" aria-label="hours-breakdown">
                    <TableHead>
                      <TableRow>
                        {hours.map(([label]) => <TableCell key={label} align="center">{label}</TableCell>)}
                        <TableCell align="center"><strong>Total</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        {hours.map(([label, val]) => <TableCell key={label} align="center">{n1(val)}</TableCell>)}
                        <TableCell align="center"><strong>{n1(d.total_hours)}</strong></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </Paper>
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeViewTimesheet}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={5000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity={notification.severity} onClose={() => setNotification({ ...notification, open: false })}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Timesheet;


// // src/components/EmployeeTimesheetHistory.jsx
// import React, { useState, useEffect } from 'react';
// import {
//   Container, Paper, Box, Typography, Grid, FormControl, InputLabel,
//   Select, MenuItem, TextField, Button, TableContainer, Table, TableHead,
//   TableRow, TableCell, TableBody, TablePagination, IconButton, Dialog,
//   DialogTitle, DialogContent, DialogActions, Snackbar, Alert, Chip, Tooltip,
//   Collapse, useMediaQuery, useTheme
// } from '@mui/material';
// import { Refresh, Visibility, FilterList, Clear, FileDownload } from '@mui/icons-material';
// import { format, parseISO, endOfMonth } from 'date-fns';
// import apiCall from '../utils/apiCall';
// import SearchIcon from '@mui/icons-material/Search';
// // small helpers
// const n1 = (v) => {
//   const num = Number(v);
//   return Number.isFinite(num) ? num.toFixed(1) : '0.0';
// };

// function getCurrentEmployeeId() {
//   try {
//     const raw = sessionStorage.getItem('user');
//     if (raw) {
//       const u = JSON.parse(raw);
//       return u.employee_id || u.id || null;
//     }
//   } catch {}
//   return null;
// }

// const getStatusStyle = (status) => {
//   switch (status) {
//     case 'submitted': return { backgroundColor: '#fef3c7', color: '#92400e' };
//     case 'approved': return { backgroundColor: '#d1fae5', color: '#065f46' };
//     case 'rejected': return { backgroundColor: '#fee2e2', color: '#b91c1c' };
//     default: return { backgroundColor: '#f3f4f6', color: '#374151' };
//   }
// };

// const Timesheet = () => {
//   const employeeId = getCurrentEmployeeId();
//   const theme = useTheme();
//   const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

//   const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
//   const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
//   const [filters, setFilters] = useState({ project_id: '', status: '' });
//   const [historyRows, setHistoryRows] = useState([]);
//   const [projects, setProjects] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
//   const [searchTerm,setSearchTerm]= useState('');
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [viewDialog, setViewDialog] = useState({ open: false, row: null });

//   // UI state: show/hide filters (useful for mobile)
//   const [showFilters, setShowFilters] = useState(!isMobile);

//   const years = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);
//   const months = [
//     { value: 0, label: 'January' }, { value: 1, label: 'February' },
//     { value: 2, label: 'March' }, { value: 3, label: 'April' },
//     { value: 4, label: 'May' }, { value: 5, label: 'June' },
//     { value: 6, label: 'July' }, { value: 7, label: 'August' },
//     { value: 8, label: 'September' }, { value: 9, label: 'October' },
//     { value: 10, label: 'November' }, { value: 11, label: 'December' },
//   ];

//   const showNotification = (message, severity = 'success') => {
//     setNotification({ open: true, message, severity });
//   };

//   // Fetch projects for dropdown
//   const fetchProjects = async () => {
//     if (!employeeId) return;
//     try {
//       const data = await apiCall(`/user/${employeeId}/projects`);
//       setProjects(Array.isArray(data) ? data : []);
//     } catch (e) {
//       console.error('Failed to load projects', e);
//     }
//   };

//   const loadHistory = async (opts = {}) => {
//     if (!employeeId) return;
//     setLoading(true);
//     try {
//       const year = typeof opts.year === 'number' ? opts.year : selectedYear;
//       const month = typeof opts.month === 'number' ? opts.month : selectedMonth;
//       const localFilters = opts.filters ?? filters;

//       const start = format(new Date(year, month, 1), 'yyyy-MM-dd');
//       const end = format(endOfMonth(new Date(year, month, 1)), 'yyyy-MM-dd');

//       const params = new URLSearchParams();
//       params.append('start_date', start);
//       params.append('end_date', end);
//       if (localFilters.project_id) params.append('project_id', localFilters.project_id);
//       if (localFilters.status) params.append('status', localFilters.status);

//       const data = await apiCall(`/user/${employeeId}/timesheets?${params.toString()}`);
//       const normalized = (Array.isArray(data) ? data : []).map(r => ({
//         ...r,
//         total_hours: Number(r.total_hours ?? 0),
//         job_code: r.job_code || r.project_job_code || r.project_code || '',
//         week_start_date: r.week_start_date || null,
//       }));

//       setHistoryRows(normalized);
//     } catch (e) {
//       console.error(e);
//       showNotification('Failed to load history', 'error');
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     if (!employeeId) return;
//     fetchProjects();
//     loadHistory();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [employeeId]);

//   useEffect(() => {
//     // toggle default visibility on breakpoint change
//     setShowFilters(!isMobile);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [isMobile]);

//   useEffect(() => {
//     // reload when filters or date change only when user clicks Search (we'll call loadHistory from Search)
//     // keep this effect to reset pagination when those states change programmatically
//     setPage(0);
//   }, [selectedYear, selectedMonth, filters]);

//   const filteredHistory = historyRows;
//   const paginated = filteredHistory.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

//   const openViewTimesheet = (row) => setViewDialog({ open: true, row });
//   const closeViewTimesheet = () => setViewDialog({ open: false, row: null });

//   const clearFilters = () => {
//     const now = new Date();
//     const defaultYear = now.getFullYear();
//     const defaultMonth = now.getMonth();
//     const defaultFilters = { project_id: '', status: '' };

//     setSelectedYear(defaultYear);
//     setSelectedMonth(defaultMonth);
//     setFilters(defaultFilters);
//     setPage(0);
//     setRowsPerPage(10);

//     loadHistory({ year: defaultYear, month: defaultMonth, filters: defaultFilters });
//   };

//   const exportCSV = () => {
//     const rows = filteredHistory;
//     if (!rows.length) return showNotification('No data to export', 'warning');

//     const headers = ['Project Name', 'Job Code', 'Task', 'Week Start', 'Total Hours', 'Status', 'Submitted At'];
//     const csv = [headers.join(',')].concat(rows.map(r => {
//       const ws = r.week_start_date ? format(parseISO(String(r.week_start_date)), 'yyyy-MM-dd') : '';
//       const submitted = r.submitted_at ? format(parseISO(String(r.submitted_at)), 'yyyy-MM-dd') : '';
//       const cols = [r.job_name || '', r.job_code || '', r.task_name || '', ws, String(Number(r.total_hours || 0)), r.status || '', submitted];
//       return cols.map(c => `\"${String(c).replace(/\"/g, '\"\"')}\"`).join(',');
//     })).join('\n');

//     const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `timesheet_history_${new Date().toISOString().slice(0,10)}.csv`;
//     document.body.appendChild(a);
//     a.click();
//     document.body.removeChild(a);
//     URL.revokeObjectURL(url);
//   };

//   if (!employeeId) {
//     return (
//       <Container maxWidth="md" sx={{ py: 6 }}>
//         <Paper sx={{ p: 4 }}>
//           <Typography variant="h5" gutterBottom>Historical Timesheets</Typography>
//           <Typography color="text.secondary">
//             No employee selected. Make sure your session stores <code>employee_id</code> in sessionStorage under the "user" key.
//           </Typography>
//         </Paper>
//       </Container>
//     );
//   }

//   return (
//     <Container maxWidth="xl" sx={{ py: 4 }}>
//     {/* ===== Header / Search / Actions (replace existing top Paper) ===== */}
// <Paper sx={{ p: 2, mb: 3 }}>
//   <Grid container spacing={2} alignItems="center">
//     {/* Search input (left) */}
//     <Grid item xs={12} md={7}>
//       <TextField
//         fullWidth
//         size="small"
//         placeholder="Search..."
//         value={searchTerm}                      // keep your searchTerm state
//         onChange={(e) => setSearchTerm(e.target.value)}
//         onKeyDown={(e) => { if (e.key === 'Enter') loadHistory(); }}
//         InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} /> }}
//       />
//     </Grid>

//     {/* Action buttons (right) */}
//     <Grid item xs={12} md={5}>
//       <Box display="flex" justifyContent="flex-end" gap={1} alignItems="center">
//         <Button variant="outlined" startIcon={<FilterList />} onClick={() => setShowFilters(s => !s)}>
//           FILTERS
//         </Button>
 

//         <Button  startIcon={<Clear />} variant="outlined" onClick={clearFilters}>
//           CLEAR
//         </Button>

//         <Button startIcon={<FileDownload />} variant="contained" onClick={exportCSV}>
//           EXPORT CSV
//         </Button>

//         {/* (optional) Add user or other action — keep or remove) */}
//         {/* <Button variant="contained" color="primary" startIcon={<Add />}>ADD USER</Button> */}
//       </Box>
//     </Grid>

//     {/* Collapsible filter row (Project, Status, Year/Month, Search button) */}
//     <Grid item xs={12}>
//   {/* <Collapse in={showFilters}> 
// <Grid item xs={12} sm={6} md={3}>
 
//   <TextField
//     select
//     fullWidth
//     label="Job name"
//     size="small" 
//     value={filters.project_id ?? ''}
//     onChange={(e) => setFilters(f => ({ ...f, project_id: e.target.value }))}
//     SelectProps={{ displayEmpty: true }}
//   >
//     <MenuItem value="">
//       <em>All Job name</em>
//     </MenuItem>
//     {projects.map(p => (
//       <MenuItem key={p.project_id} value={String(p.project_id)}>
//         {p.job_name}{p.job_code ? ` (${p.job_code})` : ''}
//       </MenuItem>
//     ))}
//   </TextField>
// </Grid>
 
// <Grid item xs={12} sm={6} md={2}> 
//   <TextField
//     select
//     fullWidth
//     size="small"
//     label="Status"
//     value={filters.status ?? ''}
//     onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
//     SelectProps={{ displayEmpty: true }}
//   >
//     <MenuItem value="">
//       <em>All Status</em>
//     </MenuItem>
//     <MenuItem value="draft">Draft</MenuItem>
//     <MenuItem value="submitted">Submitted</MenuItem>
//     <MenuItem value="approved">Approved</MenuItem>
//     <MenuItem value="rejected">Rejected</MenuItem>
//   </TextField>
// </Grid>
 
//     <Grid item xs={12} sm={6} md={2}>
//       <FormControl fullWidth size="small" variant="outlined">
//         <InputLabel id="year-label">Year</InputLabel>
//         <Select
//           labelId="year-label"
//           id="year"
//           value={selectedYear}
//           label="Year"
//           onChange={(e) => setSelectedYear(Number(e.target.value))}
//         >
//           {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
//         </Select>
//       </FormControl>
//     </Grid>
 
//     <Grid item xs={12} sm={6} md={2}>
//       <FormControl fullWidth size="small" variant="outlined">
//         <InputLabel id="month-label">Month</InputLabel>
//         <Select
//           labelId="month-label"
//           id="month"
//           value={selectedMonth}
//           label="Month"
//           onChange={(e) => setSelectedMonth(Number(e.target.value))}
//         >
//           {months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
//         </Select>
//       </FormControl>
//     </Grid>
//   </Grid>
// </Collapse> */}

// <Collapse in={showFilters}>   
//   <Grid container spacing={2} alignItems="center">     
//     {/* Job / Project */}
//     <Grid item xs={12} sm={6} md={3}>
//       <FormControl fullWidth size="small" variant="outlined">
//         <InputLabel shrink sx={{ backgroundColor: 'white', px: 1 }}>
//           Job name
//         </InputLabel>
//         <Select
//           value={filters.project_id ?? ''}
//           onChange={(e) => setFilters(f => ({ ...f, project_id: e.target.value }))}
//           displayEmpty
//           notched
//           renderValue={(selected) => {
//             if (!selected) {
//               return "All Jobs";
//             }
//             const project = projects.find(p => String(p.project_id) === selected);
//             return project ? `${project.job_name}${project.job_code ? ` (${project.job_code})` : ''}` : selected;
//           }}
//         >
//           <MenuItem value="">All Jobs</MenuItem>
//           {projects.map(p => (
//             <MenuItem key={p.project_id} value={String(p.project_id)}>
//               {p.job_name}{p.job_code ? ` (${p.job_code})` : ''}
//             </MenuItem>
//           ))}
//         </Select>
//       </FormControl>
//     </Grid>

//     {/* Status */}
//     <Grid item xs={12} sm={6} md={2}>
//       <FormControl fullWidth size="small" variant="outlined">
//         <InputLabel shrink sx={{ backgroundColor: 'white', px: 1 }}>
//           Status
//         </InputLabel>
//         <Select
//           value={filters.status ?? ''}
//           onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
//           displayEmpty
//           notched
//           renderValue={(selected) => {
//             if (!selected) {
//               return "All Status";
//             }
//             return selected.charAt(0).toUpperCase() + selected.slice(1);
//           }}
//         >
//           <MenuItem value="">All Status</MenuItem>
//           <MenuItem value="draft">Draft</MenuItem>
//           <MenuItem value="submitted">Submitted</MenuItem>
//           <MenuItem value="approved">Approved</MenuItem>
//           <MenuItem value="rejected">Rejected</MenuItem>
//         </Select>
//       </FormControl>
//     </Grid>
     
//     {/* Year */}
//     <Grid item xs={12} sm={6} md={2}>
//       <FormControl fullWidth size="small" variant="outlined">
//         <InputLabel id="year-label">Year</InputLabel>
//         <Select
//           labelId="year-label"
//           id="year"
//           value={selectedYear}
//           label="Year"
//           onChange={(e) => setSelectedYear(Number(e.target.value))}
//         >
//           {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
//         </Select>
//       </FormControl>
//     </Grid>
     
//     {/* Month */}
//     <Grid item xs={12} sm={6} md={2}>
//       <FormControl fullWidth size="small" variant="outlined">
//         <InputLabel id="month-label">Month</InputLabel>
//         <Select
//           labelId="month-label"
//           id="month"
//           value={selectedMonth}
//           label="Month"
//           onChange={(e) => setSelectedMonth(Number(e.target.value))}
//         >
//           {months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
//         </Select>
//       </FormControl>
//     </Grid>
//   </Grid> 
// </Collapse>
//     </Grid>
//   </Grid>
// </Paper>

//       <Paper sx={{ p: 3 }}>
//         <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: '65vh', overflow: 'auto' }}>
//           <Table stickyHeader>
//             <TableHead>
//               <TableRow>
//                 <TableCell sx={{ minWidth: 220, position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 3 }}>Project Name</TableCell>
//                 <TableCell sx={{ minWidth: 140, position: 'sticky', left: 220, backgroundColor: '#fff', zIndex: 3 }}>Job Code</TableCell>
//                 <TableCell sx={{ minWidth: 150 }}>Task</TableCell>
//                 <TableCell sx={{ minWidth: 130 }}>Week Start</TableCell>
//                 <TableCell sx={{ minWidth: 110 }}>Total Hours</TableCell>
//                 <TableCell sx={{ minWidth: 100 }}>Status</TableCell>
//                 <TableCell sx={{ minWidth: 130 }}>Submitted</TableCell>
//                 <TableCell align="center" sx={{ minWidth: 140 }}>Actions</TableCell>
//               </TableRow>
//             </TableHead>

//             <TableBody>
//               {paginated.length > 0 ? paginated.map(r => (
//                 <TableRow key={r.timesheet_id || `${r.week_start_date}-${r.job_name}`} hover>
//                   <TableCell sx={{ position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 2 }}>
//                     <Typography fontWeight="medium">{r.job_name || '-'}</Typography>
//                   </TableCell>

//                   <TableCell sx={{ position: 'sticky', left: 220, backgroundColor: '#fff', zIndex: 2 }}>
//                     <Typography variant="body2" color="text.secondary">{r.job_code || '-'}</Typography>
//                   </TableCell>

//                   <TableCell>{r.task_name || '-'}</TableCell>
//                   <TableCell>{r.week_start_date ? format(parseISO(r.week_start_date), 'MMM dd, yyyy') : '-'}</TableCell>
//                   <TableCell>{n1(r.total_hours)}</TableCell>
//                   <TableCell>
//                     <Chip label={(r.status || 'draft').replace(/^\w/, c => c.toUpperCase())} sx={getStatusStyle(r.status)} size="small" />
//                   </TableCell>
//                   <TableCell>{r.submitted_at ? format(parseISO(r.submitted_at), 'MMM dd, yyyy') : '-'}</TableCell>
//                   <TableCell align="center">
//                     <Tooltip title="View details">
//                       <IconButton color="primary" onClick={() => openViewTimesheet(r)}>
//                         <Visibility />
//                       </IconButton>
//                     </Tooltip>
//                   </TableCell>
//                 </TableRow>
//               )) : (
//                 <TableRow>
//                   <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
//                     <Typography color="text.secondary">No timesheets found for the selected filters</Typography>
//                   </TableCell>
//                 </TableRow>
//               )}
//             </TableBody>
//           </Table>
//         </TableContainer>

//         <TablePagination
//           rowsPerPageOptions={[5, 10, 25]}
//           component="div"
//           count={filteredHistory.length}
//           rowsPerPage={rowsPerPage}
//           page={page}
//           onPageChange={(_, p) => setPage(p)}
//           onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
//         />
//       </Paper>

//       {/* View Dialog */}
//       <Dialog open={viewDialog.open} onClose={closeViewTimesheet} maxWidth="sm" fullWidth>
//         <DialogTitle>Timesheet Details</DialogTitle>
//         <DialogContent dividers>
//           {viewDialog.row && (() => {
//             const d = viewDialog.row;
//             const safeISO = (v) => (typeof v === 'string' ? v : (v?.toISOString?.() || ''));
//             const ws = d.week_start_date ? parseISO(safeISO(d.week_start_date)) : null;
//             const we = d.week_end_date ? parseISO(safeISO(d.week_end_date)) : null;
//             const hours = [
//               ['Mon', d.monday_hours], ['Tue', d.tuesday_hours], ['Wed', d.wednesday_hours],
//               ['Thu', d.thursday_hours], ['Fri', d.friday_hours], ['Sat', d.saturday_hours],
//               ['Sun', d.sunday_hours],
//             ];
//             return (
//               <Box display="grid" gap={2}>
//                 <Box display="flex" justifyContent="space-between" alignItems="center">
//                   <Box>
//                     <Typography variant="subtitle1" fontWeight={600}>{d.job_name || '-'}</Typography>
//                     <Typography variant="body2" color="text.secondary">{d.job_code || '-'}</Typography>
//                     <Typography variant="body2" sx={{ mt: 0.5 }}><strong>Task:</strong> {d.task_name || '-'}</Typography>
//                   </Box>
//                   <Chip size="small" label={(d.status || 'draft').replace(/^\w/, (c) => c.toUpperCase())} sx={getStatusStyle(d.status)} />
//                 </Box>

//                 <Typography variant="body2">
//                   <strong>Period:</strong>{' '}
//                   {ws ? format(ws, 'MMM dd, yyyy') : '-'} – {we ? format(we, 'MMM dd, yyyy') : '-'}
//                 </Typography>

//                 <Paper variant="outlined">
//                   <Table size="small" aria-label="hours-breakdown">
//                     <TableHead>
//                       <TableRow>
//                         {hours.map(([label]) => <TableCell key={label} align="center">{label}</TableCell>)}
//                         <TableCell align="center"><strong>Total</strong></TableCell>
//                       </TableRow>
//                     </TableHead>
//                     <TableBody>
//                       <TableRow>
//                         {hours.map(([label, val]) => <TableCell key={label} align="center">{n1(val)}</TableCell>)}
//                         <TableCell align="center"><strong>{n1(d.total_hours)}</strong></TableCell>
//                       </TableRow>
//                     </TableBody>
//                   </Table>
//                 </Paper>
//               </Box>
//             );
//           })()}
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={closeViewTimesheet}>Close</Button>
//         </DialogActions>
//       </Dialog>

//       {/* Snackbar */}
//       <Snackbar
//         open={notification.open}
//         autoHideDuration={5000}
//         onClose={() => setNotification({ ...notification, open: false })}
//         anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
//       >
//         <Alert severity={notification.severity} onClose={() => setNotification({ ...notification, open: false })}>
//           {notification.message}
//         </Alert>
//       </Snackbar>
//     </Container>
//   );
// };

// export default Timesheet;
