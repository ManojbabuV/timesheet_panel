// src/components/EmployeeTimesheet.jsx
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
  Delete, Visibility, Refresh, Save, FilterList, CalendarToday
} from '@mui/icons-material';
import {
  format, startOfWeek, endOfWeek, addDays as dfAddDays, addWeeks as dfAddWeeks,
  parseISO, isValid, endOfMonth
} from 'date-fns';
import apiPro from '../utils/apiPro';

// ------------------------------
// Utils
// ------------------------------
const n1 = (v) => {
  const num = Number(v);
  return Number.isFinite(num) ? num.toFixed(1) : '0.0';
};

const dateUtils = {
  formatDate: (date, fmt = 'yyyy-MM-dd') => {
    if (!date || !isValid(date)) return '';
    return format(date, fmt);
  },
  getWeekStart: (date) => startOfWeek(date, { weekStartsOn: 1 }),
  getWeekEnd: (date) => endOfWeek(date, { weekStartsOn: 1 }),
  addDays: (date, days) => dfAddDays(date, days),
  addWeeks: (date, weeks) => dfAddWeeks(date, weeks),
};

function getCurrentEmployeeId() {
  try {
    const raw = sessionStorage.getItem('user');
    if (raw) {
      const u = JSON.parse(raw);
      return u.employee_id || u.id || null;
    }
  } catch {}
  return null;
}

// ------------------------------
// Component
// ------------------------------
const EmployeeTimesheet = () => {
  const employeeId = getCurrentEmployeeId();

  // UI state
  const [weekStart, setWeekStart] = useState(dateUtils.getWeekStart(new Date()));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [openSendDialog, setOpenSendDialog] = useState(false);
  const [reportType, setReportType] = useState('weekly');
  const [email, setEmail] = useState('');
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [viewDialog, setViewDialog] = useState({ open: false, row: null });


  // Submit-confirm dialog state
  const [confirmSubmit, setConfirmSubmit] = useState({
    open: false,
    mode: null,           // 'week' | 'single'
    timesheetId: null,    // set when mode === 'single'
  });

  // Data
  const [projects, setProjects] = useState([]);
  const [tasksByProject, setTasksByProject] = useState({});
  const [taskLoading, setTaskLoading] = useState({});
  const [entries, setEntries] = useState([]); // current week grid
  const [historyRows, setHistoryRows] = useState([]); // bottom table

  // Filters (history)
  const [filters, setFilters] = useState({ project_id: '', status: '' });
  const [projectSearch, setProjectSearch] = useState('');

  // Pagination (history)
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Derived
  const currentWeekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => dateUtils.addDays(weekStart, i)),
    [weekStart]
  );
  
  // View Timesheet dialog box
  const openViewTimesheet = (row) => setViewDialog({ open: true, row });
  const closeViewTimesheet = () => setViewDialog({ open: false, row: null });


  const weekKey = useMemo(() => dateUtils.formatDate(weekStart), [weekStart]);

  const years = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);
  const months = [
    { value: 0, label: 'January' }, { value: 1, label: 'February' },
    { value: 2, label: 'March' }, { value: 3, label: 'April' },
    { value: 4, label: 'May' }, { value: 5, label: 'June' },
    { value: 6, label: 'July' }, { value: 7, label: 'August' },
    { value: 8, label: 'September' }, { value: 9, label: 'October' },
    { value: 10, label: 'November' }, { value: 11, label: 'December' },
  ];

  // builds the exact payload your backend expects for a single row
  const buildTimesheetPayload = (entry, employeeId, weekStart) => ({
    timesheet_id: entry.timesheet_id || undefined,
    user_id: employeeId,
    employee_id: employeeId,
    project_id: entry.project_id || null,
    task_id: entry.task_id || null,
    week_start_date: dateUtils.formatDate(weekStart),
    week_end_date:   dateUtils.formatDate(dateUtils.getWeekEnd(weekStart)),
    monday_hours: Number(entry.monday_hours || 0),
    tuesday_hours: Number(entry.tuesday_hours || 0),
    wednesday_hours: Number(entry.wednesday_hours || 0),
    thursday_hours: Number(entry.thursday_hours || 0),
    friday_hours: Number(entry.friday_hours || 0),
    saturday_hours: Number(entry.saturday_hours || 0),
    sunday_hours: Number(entry.sunday_hours || 0),
    created_by: employeeId,
  });

  // ------------------------------
  // Notifications
  // ------------------------------
  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  // ------------------------------
  // Fetch reference data
  // ------------------------------
  const fetchProjects = async () => {
    if (!employeeId) return;
    try {
      const data = await apiPro(`/employee-timesheet/user/${employeeId}/projects`);
      const normalized = (Array.isArray(data) ? data : []).map(p => ({
        ...p,
        job_code: p.project_code || p.code || p.job_code || '',
        version: p.version || '',
      }));
      setProjects(normalized);
    } catch (e) {
      console.error(e);
      showNotification('Failed to load projects', 'error');
    }
  };

  const fetchTasksForProject = async (projectId) => {
    if (!projectId) return [];
    if (tasksByProject[projectId]) return tasksByProject[projectId];

    setTaskLoading((p) => ({ ...p, [projectId]: true }));
    try {
      const data = await apiPro(`/employee-timesheet/projects/${projectId}/tasks`);
      const list = Array.isArray(data) ? data : [];
      setTasksByProject((p) => ({ ...p, [projectId]: list }));
      return list;
    } catch (e) {
      console.error(e);
      showNotification('Failed to load project tasks', 'error');
      return [];
    } finally {
      setTaskLoading((p) => {
        const { [projectId]: _, ...rest } = p;
        return rest;
      });
    }
  };

  // ------------------------------
  // Current week data
  // ------------------------------
  const loadWeek = async () => {
    if (!employeeId) return;
    setLoading(true);
    setEntries([]); 
    try {
      const start = dateUtils.formatDate(weekStart);

      const params = new URLSearchParams();
      params.append('user_id', employeeId);
      params.append('week_start_date', start);

      const data = await apiPro(`/employee-timesheet/timesheets/week?${params.toString()}`);

      const rows = (Array.isArray(data) ? data : []).map(r => ({
        id: r.timesheet_id || `${r.employee_id}-${r.project_id}-${r.week_start_date}`,
        timesheet_id: r.timesheet_id || null,
        employee_id: r.employee_id,
        project_id: r.project_id ?? '',
        task_id: r.task_id ?? '',
        week_start_date: r.week_start_date ? parseISO(r.week_start_date) : weekStart,
        week_end_date:   r.week_end_date   ? parseISO(r.week_end_date)   : dateUtils.getWeekEnd(weekStart),
        monday_hours: Number(r.monday_hours ?? 0),
        tuesday_hours: Number(r.tuesday_hours ?? 0),
        wednesday_hours: Number(r.wednesday_hours ?? 0),
        thursday_hours: Number(r.thursday_hours ?? 0),
        friday_hours: Number(r.friday_hours ?? 0),
        saturday_hours: Number(r.saturday_hours ?? 0),
        sunday_hours: Number(r.sunday_hours ?? 0),
        status: r.status || 'draft',
        job_name: r.job_name || '',
        job_code: r.project_job_code || r.job_code || '',
      }));

      if (rows.length > 0) {
        setEntries(rows);
      } else {
        setEntries([{
          id: Date.now(),
          timesheet_id: null,
          employee_id: employeeId,
          project_id: '',
          task_id: '',
          week_start_date: weekStart,
          week_end_date:   dateUtils.getWeekEnd(weekStart),
          monday_hours: 0, tuesday_hours: 0, wednesday_hours: 0, thursday_hours: 0,
          friday_hours: 0, saturday_hours: 0, sunday_hours: 0,
          status: 'draft',
          job_name: '',
          job_code: '',
        }]);
      }
    } catch (e) {
      console.error(e);
      showNotification('Failed to load week data', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------
  // History (bottom table)
  // ------------------------------
  const loadHistory = async () => {
    if (!employeeId) return;
    try {
      const start = dateUtils.formatDate(new Date(selectedYear, selectedMonth, 1));
      const end = dateUtils.formatDate(endOfMonth(new Date(selectedYear, selectedMonth, 1)));

      const params = new URLSearchParams();
      params.append('start_date', start);
      params.append('end_date', end);
      if (filters.project_id) params.append('project_id', filters.project_id);
      if (filters.status) params.append('status', filters.status);

      const data = await apiPro(`/employee-timesheet/user/${employeeId}/timesheets?${params.toString()}`);

      const normalized = (Array.isArray(data) ? data : []).map(r => ({
        ...r,
        total_hours: Number(r.total_hours ?? 0),
        job_code: r.job_code || r.project_job_code || r.project_code || '',
      }));

      const rows = normalized.filter(ts => {
        if (!projectSearch) return true;
        const s = projectSearch.toLowerCase();
        const name = (ts.job_name || '').toLowerCase();
        const code = (ts.job_code || '').toLowerCase();
        return name.includes(s) || code.includes(s);
      });

      setHistoryRows(rows);
    } catch (e) {
      console.error(e);
      showNotification('Failed to load history', 'error');
    }
  };

  // ------------------------------
  // Save/Submit/Delete
  // ------------------------------
  const isRowEditable = (row) => (row.status || 'draft') === 'draft';

  const saveTimesheet = async (entry) => {
    if (!isRowEditable(entry)) {
      showNotification('Locked: Only Draft rows can be edited.', 'warning');
      return entry;
    }
    const payload = buildTimesheetPayload(entry, employeeId, weekStart);
    const saved = await apiPro('/employee-timesheet/timesheets', { method: 'POST', body: payload });
    if (saved?.timesheet_id) {
      setEntries(prev =>
        prev.map(e => (e.id === entry.id ? { ...e, timesheet_id: saved.timesheet_id } : e))
      );
    }
    return saved;
  };

  const isRowValid = (e) => {
    const hasProject = !!e.project_id;
    const hasTask = !!e.task_id;
    const hasHours = [
      e.monday_hours, e.tuesday_hours, e.wednesday_hours, e.thursday_hours,
      e.friday_hours, e.saturday_hours, e.sunday_hours
    ].some(h => Number(h || 0) > 0);
    return hasProject && hasTask && hasHours;
  };

  const handleSaveAll = async () => {
    setSubmitting(true);
    try {
      const valid = entries.filter(isRowValid).filter(isRowEditable);
      if (valid.length === 0) {
        showNotification('Add at least one Draft row with Project, Task, and >0 hours', 'warning');
        return;
      }
      await Promise.all(valid.map(saveTimesheet));
      await loadWeek();
      await loadHistory();
      showNotification('Timesheets saved', 'success');
    } catch (e) {
      console.error(e);
      showNotification('Save failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // the actual submit work (no dialog here)
  const doSubmitWeek = async () => {
    if (!employeeId) return;
    setSubmitting(true);
    try {
      const valid = entries.filter(isRowValid).filter(isRowEditable);
      if (valid.length === 0) {
        showNotification('Nothing to submit: add Draft rows with Project, Task and hours', 'warning');
        return;
      }
      // upsert all Draft rows first
      await Promise.all(valid.map(saveTimesheet));
      // flip status to submitted for this week
      await apiPro('/employee-timesheet/timesheets/bulk-submit', {
        method: 'POST',
        body: {
          user_id: employeeId,
          week_start_date: dateUtils.formatDate(weekStart),
        },
      });
      await loadWeek();
      await loadHistory();
      showNotification('Week submitted', 'success');
    } catch (e) {
      console.error(e);
      showNotification('Submit failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const submitSingleTimesheet = async (timesheet_id) => {
    try {
      await apiPro(`/employee-timesheet/timesheets/submit/${timesheet_id}`, { method: 'POST', body: { user_id: employeeId }});
      await loadWeek();
      await loadHistory();
      showNotification('Timesheet submitted', 'success');
    } catch (e) {
      showNotification('Submit failed', 'error');
    }
  };

  const deleteTimesheet = async (timesheet_id) => {
    try {
      await apiPro(`/employee-timesheet/timesheets/${timesheet_id}`, { method: 'DELETE' });
      await loadWeek();
      await loadHistory();
      showNotification('Timesheet deleted', 'success');
    } catch (e) {
      console.error(e);
      showNotification('Delete failed', 'error');
    }
  };

  // ------------------------------
  // Handlers (grid)
  // ------------------------------
  const handleProjectChange = (id, project_id) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, project_id, task_id: '' } : e));
    if (project_id) fetchTasksForProject(project_id);
  };
  const handleTaskChange = (id, task_id) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, task_id } : e));
  };
  const handleHoursChange = (id, field, val) => {
    const num = Number(val);
    setEntries(prev => prev.map(e => e.id === id ? { ...e, [field]: Number.isFinite(num) ? num : 0 } : e));
  };
  const addNewRow = () => {
    setEntries(prev => ([
      ...prev,
      {
        id: Date.now(),
        timesheet_id: null,
        employee_id: employeeId,
        project_id: '',
        task_id: '',
        week_start_date: weekStart,
        week_end_date:   dateUtils.getWeekEnd(weekStart),
        monday_hours: 0, tuesday_hours: 0, wednesday_hours: 0, thursday_hours: 0,
        friday_hours: 0, saturday_hours: 0, sunday_hours: 0,
        status: 'draft',
        job_name: '',
        job_code: '',
      }
    ]));
  };
  const removeRow = (id) => {
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  // ------------------------------
  // Totals
  // ------------------------------
  const entryTotal = (e) =>
    Number(e.monday_hours || 0) + Number(e.tuesday_hours || 0) + Number(e.wednesday_hours || 0) +
    Number(e.thursday_hours || 0) + Number(e.friday_hours || 0) + Number(e.saturday_hours || 0) +
    Number(e.sunday_hours || 0);

  const dayTotal = (field) => entries.reduce((s, e) => s + Number(e[field] || 0), 0);
  const weekTotal = () => entries.reduce((s, e) => s + entryTotal(e), 0);

  const getStatusStyle = (status) => {
    switch (status) {
      case 'submitted': return { backgroundColor: '#fef3c7', color: '#92400e' };
      case 'approved': return { backgroundColor: '#d1fae5', color: '#065f46' };
      case 'rejected': return { backgroundColor: '#fee2e2', color: '#b91c1c' };
      default: return { backgroundColor: '#f3f4f6', color: '#374151' };
    }
  };

  // ------------------------------
  // Effects
  // ------------------------------
  useEffect(() => {
    if (!employeeId) return;
    fetchProjects();
    loadWeek();
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return;
    loadWeek();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekKey, employeeId]);

  useEffect(() => {
    const ids = [...new Set(entries.map(e => e.project_id).filter(Boolean))];
    ids.forEach(pid => {
      if (!tasksByProject[pid]) fetchTasksForProject(pid);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  useEffect(() => {
    if (!employeeId) return;
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId, selectedYear, selectedMonth, filters, projectSearch]);

  useEffect(() => {
    setPage(0);
  }, [selectedYear, selectedMonth, projectSearch, filters]);

  // ------------------------------
  // Render
  // ------------------------------
  if (!employeeId) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>Employee Timesheet</Typography>
          <Typography color="text.secondary">
            No employee selected. Make sure your session stores <code>employee_id</code> in sessionStorage under the "user" key.
          </Typography>
        </Paper>
      </Container>
    );
  }

  const hasSomethingToSubmit = entries.some(isRowValid);

  const filteredHistory = historyRows;
  const paginated = filteredHistory.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="h4" gutterBottom>Employee Timesheet</Typography>
            <Typography variant="body1" color="text.secondary">Log and track your weekly work hours</Typography>
          </Box>
          <Button variant="contained" color="primary" startIcon={<Send />} onClick={() => setOpenSendDialog(true)}>
            Send Report
          </Button>
        </Box>
      </Paper>

      <Paper>
        {/* Week Navigation */}
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={1}>
            <IconButton onClick={() => setWeekStart(prev => dateUtils.addWeeks(prev, -1))}><ChevronLeft /></IconButton>
            <Typography variant="h6">
              Week: {format(currentWeekDays[0], 'MMM dd')} - {format(currentWeekDays[6], 'MMM dd, yyyy')}
            </Typography>
            <IconButton onClick={() => setWeekStart(prev => dateUtils.addWeeks(prev, 1))}><ChevronRight /></IconButton>
          </Box>

          <Button variant="outlined" onClick={() => setWeekStart(dateUtils.getWeekStart(new Date()))} startIcon={<CalendarToday />}>
            Current Week
          </Button>
        </Box>
      </Paper>

      {/* Current Week Grid */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h5">Weekly Time Log</Typography>
          <Box display="flex" gap={1}>
            <Button variant="outlined" color="primary" startIcon={<Add />} onClick={addNewRow}>Add Row</Button>
            <Tooltip
              title="Saves a draft only â€” does not submit."
              arrow
              placement="top"
              enterDelay={400}
              enterNextDelay={200}
            >
              <span>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={submitting ? <Refresh /> : <Save />}
                  onClick={handleSaveAll}
                  disabled={submitting}
                  aria-label="Save draft timesheets"
                >
                  Save Timesheet
                </Button>
              </span>
            </Tooltip>

          </Box>
        </Box>

        <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: '70vh', overflow: 'auto' }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 220, position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 3 }}>Job Name</TableCell>
                <TableCell sx={{ minWidth: 140, position: 'sticky', left: 220, backgroundColor: '#fff', zIndex: 3 }}>Job Code</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Task</TableCell>
                <TableCell align="center" sx={{ minWidth: 110 }}>Status</TableCell>
                {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => (
                  <TableCell key={d} align="center" sx={{ minWidth: 80 }}>{d}</TableCell>
                ))}
                <TableCell align="center" sx={{ minWidth: 90 }}>Total</TableCell>
                <TableCell align="center" sx={{ minWidth: 70 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map(entry => {
                const proj = projects.find(p => String(p.project_id) === String(entry.project_id));
                const editable = isRowEditable(entry);
                return (
                  <TableRow key={entry.id} hover>
                    {/* Project */}
                    <TableCell sx={{ position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 2 }}>
                      <FormControl fullWidth size="small">
                        <Select
                          value={entry.project_id === null ? '' : String(entry.project_id)}
                          onChange={(e) => handleProjectChange(entry.id, e.target.value)}
                          displayEmpty
                          disabled={!editable}
                        >
                          <MenuItem value="">Select Job name</MenuItem>
                          {projects.map(p => (
                            <MenuItem key={p.project_id} value={String(p.project_id)}>
                              {p.job_name} {p.job_code ? `(${p.job_code})` : ''} {p.version ? `[${p.version}]` : ''}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>

                    {/* Code */}
                    <TableCell sx={{ position: 'sticky', left: 220, backgroundColor: '#fff', zIndex: 2 }}>
                      <Typography variant="body2" color="text.secondary">
                        {proj?.job_code || '-'} {proj?.version ? `[${proj.version}]` : ''}
                      </Typography>
                    </TableCell>

                    {/* Task */}
                    <TableCell>
                      <FormControl fullWidth size="small" disabled={!entry.project_id || !editable}>
                        <Select
                          value={entry.task_id || ''}
                          onOpen={() => entry.project_id && fetchTasksForProject(entry.project_id)}
                          onChange={(e) => handleTaskChange(entry.id, e.target.value)}
                          displayEmpty
                          disabled={!entry.project_id || !editable}
                        >
                          <MenuItem value="" disabled={!entry.project_id}>
                            {entry.project_id
                              ? (taskLoading[entry.project_id] ? 'Loading tasksâ€¦' : 'Select Task')
                              : 'Select Project first'}
                          </MenuItem>
                          {(tasksByProject[entry.project_id] || []).map(t => (
                            <MenuItem key={t.task_id} value={String(t.task_id)}>
                              {t.task_name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>

                    {/* Status chip */}
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={(entry.status || 'draft').replace(/^\w/, c => c.toUpperCase())}
                        sx={getStatusStyle(entry.status)}
                      />
                    </TableCell>

                    {/* Hours */}
                    {[
                      'monday_hours','tuesday_hours','wednesday_hours','thursday_hours',
                      'friday_hours','saturday_hours','sunday_hours'
                    ].map(field => (
                      <TableCell key={field} align="center">
                        <TextField
                          type="number"
                          value={entry[field] ?? 0}
                          onChange={(e) => handleHoursChange(entry.id, field, e.target.value)}
                          size="small"
                          sx={{ width: 72 }}
                          inputProps={{ min: 0, max: 24, step: 0.5 }}
                          disabled={!editable}
                        />
                      </TableCell>
                    ))}

                    {/* Row total */}
                    <TableCell align="center" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                      {n1(entryTotal(entry))}
                    </TableCell>

                    {/* Actions */}
                    <TableCell align="center">
                      <IconButton color="error" onClick={() => removeRow(entry.id)} disabled={!editable}>
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}

              {/* Totals Row */}
              <TableRow sx={{ backgroundColor: '#f9fafb', fontWeight: 'bold' }}>
                {/* Cover Job Name + Job Code + Task + Status */}
                <TableCell colSpan={4} sx={{ position: 'sticky', left: 0, backgroundColor: '#f9fafb', zIndex: 2 }}>
                  Daily Totals
                </TableCell>
                {['monday_hours','tuesday_hours','wednesday_hours','thursday_hours',
                  'friday_hours','saturday_hours','sunday_hours'].map(field => (
                  <TableCell key={field} align="center" sx={{ color: 'primary.main' }}>
                    {n1(dayTotal(field))}
                  </TableCell>
                ))}
                <TableCell align="center" sx={{ color: 'primary.main', fontSize: '1.05rem' }}>
                  {n1(weekTotal())}
                </TableCell>
                <TableCell /> {/* Actions placeholder */}
              </TableRow>

            </TableBody>
          </Table>
        </TableContainer>

        <Box display="flex" justifyContent="flex-end" mt={3}>
          
          <Tooltip
            title="Submits this week for approval. After submission, entries become read-only."
            arrow
            placement="top"
            enterDelay={400}
            enterNextDelay={200}
          >
            <span>
              <Button
                variant="contained"
                color="success"
                startIcon={submitting ? <Refresh /> : <CheckCircle />}
                onClick={() => setConfirmSubmit({ open: true, mode: 'week', timesheetId: null })}
                disabled={submitting || !hasSomethingToSubmit}
                sx={{ px: 4, py: 1.5 }}
              >
                Submit Timesheet ({n1(weekTotal())}h)
              </Button>
            </span>
          </Tooltip>
        </Box>
      </Paper>

      {/* History */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>Historical Timesheets</Typography>

        {/* History Filters (moved here, aligned with this table) */}
          <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth>
                <InputLabel>Year</InputLabel>
                <Select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} label="Year">
                  {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth>
                <InputLabel>Month</InputLabel>
                <Select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} label="Month">
                  {months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
 
           <Grid item xs={12} sm={6} md={3}>
               <FormControl fullWidth size="small" variant="outlined">
                 <InputLabel shrink sx={{ backgroundColor: 'white', px: 1 }}>
                   Job name
                 </InputLabel>
                 <Select
                   value={filters.project_id ?? ''}
                   onChange={(e) => setFilters(f => ({ ...f, project_id: e.target.value }))}
                   displayEmpty
                   notched
                   renderValue={(selected) => {
                     if (!selected) {
                       return "All Jobs";
                     }
                     const project = projects.find(p => String(p.project_id) === selected);
                     return project ? `${project.job_name}${project.job_code ? ` (${project.job_code})` : ''}` : selected;
                   }}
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

            <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small" variant="outlined">
                  <InputLabel shrink sx={{ backgroundColor: 'white', px: 1 }}>
                    Status
                  </InputLabel>
                  <Select
                    value={filters.status ?? ''}
                    onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                    displayEmpty
                    notched
                    renderValue={(selected) => {
                      if (!selected) {
                        return "All Status";
                      }
                      return selected.charAt(0).toUpperCase() + selected.slice(1);
                    }}
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="draft">Draft</MenuItem>
                    <MenuItem value="submitted">Submitted</MenuItem>
                    <MenuItem value="approved">Approved</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

            <Grid item xs={12} md={1.5}>
              <Button variant="outlined" onClick={loadHistory} disabled={loading} startIcon={<Refresh />} fullWidth>
                Refresh
              </Button>
            </Grid>
          </Grid>
        <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: '70vh', overflow: 'auto' }}>
          <Table key={weekKey} stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 220, position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 3 }}>Job Name</TableCell>
                <TableCell sx={{ minWidth: 140, position: 'sticky', left: 220, backgroundColor: '#fff', zIndex: 3 }}>Job Code</TableCell>
                <TableCell sx={{ minWidth: 150 }}>Task</TableCell>
                <TableCell sx={{ minWidth: 130 }}>Week Start</TableCell>
                <TableCell sx={{ minWidth: 110 }}>Total Hours</TableCell>
                <TableCell sx={{ minWidth: 100 }}>Status</TableCell>
                <TableCell sx={{ minWidth: 130 }}>Submitted</TableCell>
                <TableCell align="center" sx={{ minWidth: 140 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginated.length > 0 ? paginated.map(r => (
                <TableRow key={r.timesheet_id} hover>
                  <TableCell sx={{ position: 'sticky', left: 0, backgroundColor: '#fff', zIndex: 2 }}>
                    <Typography fontWeight="medium">{r.job_name || '-'}</Typography>
                  </TableCell>
                  <TableCell sx={{ position: 'sticky', left: 220, backgroundColor: '#fff', zIndex: 2 }}>
                    <Typography variant="body2" color="text.secondary">{r.job_code || '-'}</Typography>
                  </TableCell>
                  <TableCell>{r.task_name || '-'}</TableCell>
                  <TableCell>{r.week_start_date && format(parseISO(r.week_start_date), 'MMM dd, yyyy')}</TableCell>
                  <TableCell>{n1(r.total_hours)}</TableCell>
                  <TableCell>
                    <Chip label={(r.status || 'draft').replace(/^\w/, c => c.toUpperCase())} sx={getStatusStyle(r.status)} size="small" />
                  </TableCell>
                  <TableCell>{r.submitted_at ? format(parseISO(r.submitted_at), 'MMM dd, yyyy') : '-'}</TableCell>
                  <TableCell align="center">
                    <Box display="flex" justifyContent="center" gap={1}>
                      <Tooltip title="View details">
                        <IconButton color="primary" onClick={() => openViewTimesheet(r)}>
                          <Visibility />
                        </IconButton>
                      </Tooltip>

                      {r.status === 'draft' && (
                        <Tooltip title="Submit timesheet">
                          <IconButton
                            color="success"
                            onClick={() =>
                              setConfirmSubmit({ open: true, mode: 'single', timesheetId: r.timesheet_id })
                            }
                          >
                            <Send />
                          </IconButton>
                        </Tooltip>
                      )}

                      {r.status === 'draft' && (
                        <Tooltip title="Delete timesheet">
                          <IconButton color="error" onClick={() => deleteTimesheet(r.timesheet_id)}>
                            <Delete />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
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

      {/* View Timesheet dialog */}      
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
                    <Typography variant="body2" color="text.secondary">
                      {d.job_code || '-'}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      <strong>Task:</strong> {d.task_name || '-'}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={(d.status || 'draft').replace(/^\w/, (c) => c.toUpperCase())}
                    sx={getStatusStyle(d.status)}
                  />
                </Box>

                <Typography variant="body2">
                  <strong>Period:</strong>{' '}
                  {ws ? format(ws, 'MMM dd, yyyy') : '-'} â€“ {we ? format(we, 'MMM dd, yyyy') : '-'}
                </Typography>

                <Paper variant="outlined">
                  <Table size="small" aria-label="hours-breakdown">
                    <TableHead>
                      <TableRow>
                        {hours.map(([label]) => (
                          <TableCell key={label} align="center">{label}</TableCell>
                        ))}
                        <TableCell align="center"><strong>Total</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        {hours.map(([label, val]) => (
                          <TableCell key={label} align="center">{n1(val)}</TableCell>
                        ))}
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
          {viewDialog.row?.week_start_date && (
            <Button
              variant="outlined"
              onClick={() => {
                const ws = parseISO(
                  typeof viewDialog.row.week_start_date === 'string'
                    ? viewDialog.row.week_start_date
                    : viewDialog.row.week_start_date.toISOString()
                );
                setWeekStart(dateUtils.getWeekStart(ws));
                closeViewTimesheet();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Open in Week
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Report dialog (simple shell) */}
      <Dialog open={openSendDialog} onClose={() => setOpenSendDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Send Timesheet Report</DialogTitle>
        <DialogContent>
          <Box sx={{ py: 2 }}>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Report Type</InputLabel>
              <Select value={reportType} onChange={(e) => setReportType(e.target.value)} label="Report Type">
                <MenuItem value="weekly">Weekly Report</MenuItem>
                <MenuItem value="monthly">Monthly Report</MenuItem>
              </Select>
            </FormControl>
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
            onClick={async () => {
              if (!email) return showNotification('Enter an email', 'warning');
              try {
                await apiPro('http://localhost:5006/send-project-report', {
                  method: 'POST',
                  body: {
                    user_id: employeeId,
                    start_date: weekStart,
                    end_date: dateUtils.getWeekEnd(weekStart),
                    recipient_email: email,
                    report_type: 'Project',
                  }
                });
                showNotification('Report sent', 'success');
                setOpenSendDialog(false);
                setEmail('');
              } catch (e) {
                console.error(e);
                showNotification('Failed to send report', 'error');
              }
            }}
            disabled={!email}
          >
            Send Report
          </Button>
        </DialogActions>
      </Dialog>

      {/* Submit confirmation dialog */}
      <Dialog
        open={confirmSubmit.open}
        onClose={() => setConfirmSubmit({ open: false, mode: null, timesheetId: null })}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Submit Timesheet?</DialogTitle>
        <DialogContent>
          <Typography>
            You cannot edit it once you submitted.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmSubmit({ open: false, mode: null, timesheetId: null })}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="success"
            onClick={async () => {
              const { mode, timesheetId } = confirmSubmit;
              setConfirmSubmit({ open: false, mode: null, timesheetId: null });
              if (mode === 'week') {
                await doSubmitWeek();
              } else if (mode === 'single' && timesheetId) {
                console.log("single mode")
                await submitSingleTimesheet(timesheetId);
              }else{
                console.log("No condition matches")
              }
            }}
          >
            Confirm Submit
          </Button>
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

export default EmployeeTimesheet;
