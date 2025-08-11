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
  Avatar,
  IconButton,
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
  Autocomplete,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  Divider,
} from '@mui/material'; 
import {
  Add,
  Search,
  FilterList,
  Clear,
  FileDownload,
  Visibility,
  Edit,
  Delete,
} from '@mui/icons-material'; 
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState(0);

  // Enhanced form data with all fields
  const [formData, setFormData] = useState({
    // Existing fields
    emp_name: '',
    emp_pemail: '',
    emp_cemail: '',
    emp_dob: null,
    emp_address: '',
    emp_designation: '',
    emp_exp: 0,
    emp_bgp: '',
    per_hours: 0,
    emp_category: '',
    emp_pmob: '',
    emp_cmob: '',

    // New fields
    employeeId: '',
    name: '',
    dateOfBirth: null,
    bloodGroup: '',
    gender: '',
    maritalStatus: '',
    parentName: '',
    primaryPhone: '',
    primaryEmail: '',
    altPhone: '',
    altEmail: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    designation: '',
    department: '',
    skills: [],
    joinDate: null,
    salary: '',
    bankAccount: '',
    ifscCode: '',
    unique_identification_number: '',
    ssn_no: '',
    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: ''
  });

  // Predefined options
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say'];
  const maritalStatusOptions = ['Single', 'Married', 'Divorced', 'Widowed'];
  const emergencyRelations = ['Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Other'];
  const skillsOptions = [
   'Engineer1','Engineer2','Engineer3','Engineer4','Engineer5',
   'Engineer6','Engineer7','Engineer8','Engineer9','Engineer10',
  ];

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    const filtered = employees.filter(emp =>
      (emp.emp_name || emp.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.emp_designation || emp.designation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.emp_cemail || emp.primaryEmail || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredEmployees(filtered);
  }, [employees, searchTerm]);

  const normalizeEmployee = (emp) => ({
  employee_id: emp.employee_id,
  emp_name: emp.emp_name || emp.name || '',
  emp_pemail: emp.emp_pemail || emp.primaryemail || '',
  emp_cemail: emp.emp_cemail || emp.altemail || '',
  emp_dob: emp.emp_dob || emp.dateofbirth || null,
  emp_address: emp.emp_address || emp.address || '',
  emp_designation: emp.emp_designation || emp.designation || '',
  emp_exp: emp.emp_exp || 0,
  emp_bgp: emp.emp_bgp || emp.bloodgroup || '',
  per_hours: emp.per_hours || 0,
  emp_category: emp.emp_category || emp.department || '',
  emp_pmob: emp.emp_pmob || emp.primaryphone || '',
  emp_cmob: emp.emp_cmob || emp.altphone || '',
  // Add all other fields you use in your UI...
  // For tracking
  emp_rec_tracking: emp.emp_rec_tracking || [],
  // Add camelCase fields for form compatibility
  employeeId: emp.employeeid || '',
  name: emp.name || emp.emp_name || '',
  dateOfBirth: emp.dateofbirth || emp.emp_dob || null,
  bloodGroup: emp.bloodgroup || emp.emp_bgp || '',
  gender: emp.gender || '',
  maritalStatus: emp.maritalstatus || '',
  parentName: emp.parentname || '',
  primaryPhone: emp.primaryphone || emp.emp_pmob || '',
  primaryEmail: emp.primaryemail || emp.emp_pemail || '',
  altPhone: emp.altphone || emp.emp_cmob || '',
  altEmail: emp.altemail || emp.emp_cemail || '',
  address: emp.address || emp.emp_address || '',
  city: emp.city || '',
  state: emp.state || '',
  country: emp.country || '',
  postalCode: emp.postalcode || '',
  designation: emp.designation || emp.emp_designation || '',
  department: emp.department || emp.emp_category || '',
  skills: Array.isArray(emp.skills) ? emp.skills : (emp.skills ? JSON.parse(emp.skills) : []),
  joinDate: emp.joindate || null,
  salary: emp.salary || '',
  bankAccount: emp.bankaccount || '',
  ifscCode: emp.ifsccode || '',
  unique_identification_number: emp.unique_identification_number || '',
  ssn_no: emp.ssn_no || '',
  emergencyName: emp.emergencyname || '',
  emergencyRelation: emp.emergencyrelation || '',
  emergencyPhone: emp.emergencyphone || ''
});

const fetchEmployees = async () => {
  try {
    setLoading(true);
    const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
    // Normalize all employees
    const normalized = response.data.map(normalizeEmployee);
    setEmployees(normalized);
  } catch (error) {
    setError('Failed to fetch employees');
    console.error('Error:', error);
  } finally {
    setLoading(false);
  }
};
  // const fetchEmployees = async () => {
  //   try {
  //     setLoading(true);
  //     const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
  //     setEmployees(response.data);
  //   } catch (error) {
  //     setError('Failed to fetch employees');
  //     console.error('Error:', error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };
  const handleDelete = async (employeeId, fetchEmployees) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${employeeId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = response.success ? response.data : null;
      if (!data) {
        alert('Employee deleted successfully');
      }
      if (fetchEmployees) fetchEmployees();
    } catch (error) {
      console.error('Delete error:', error);
      alert(
        error?.response?.data?.error || 'Failed to delete employee'
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      // Prepare submit data with proper date formatting
      const submitData = {
        ...formData,
        emp_dob: formData.emp_dob ? formData.emp_dob.toISOString().split('T')[0] : null,
        dateOfBirth: formData.dateOfBirth ? formData.dateOfBirth.toISOString().split('T')[0] : null,
        joinDate: formData.joinDate ? formData.joinDate.toISOString().split('T')[0] : null,
        skills: Array.isArray(formData.skills) ? formData.skills : [],
      };

      if (editingEmployee) {
        await axios.put(`https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${editingEmployee.employee_id}`, submitData);
      } else {
        await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/employees', submitData);
      }

      setOpenDialog(false);
      setEditingEmployee(null);
      resetForm();
      fetchEmployees();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to save employee');
    } finally {
      setLoading(false);
    }
  };
 


  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setFormData({
      // Existing fields
      emp_name: employee.emp_name || '',
      emp_pemail: employee.emp_pemail || '',
      emp_cemail: employee.emp_cemail || '',
      emp_dob: employee.emp_dob ? new Date(employee.emp_dob) : null,
      emp_address: employee.emp_address || '',
      emp_designation: employee.emp_designation || '',
      emp_exp: employee.emp_exp || 0,
      emp_bgp: employee.emp_bgp || '',
      per_hours: employee.per_hours || 0,
      emp_category: employee.emp_category || '',
      emp_pmob: employee.emp_pmob || '',
      emp_cmob: employee.emp_cmob || '',

      // New fields
      employeeId: employee.employeeId || '',
      name: employee.name || '',
      dateOfBirth: employee.dateOfBirth ? new Date(employee.dateOfBirth) : null,
      bloodGroup: employee.bloodGroup || '',
      gender: employee.gender || '',
      maritalStatus: employee.maritalStatus || '',
      parentName: employee.parentName || '',
      primaryPhone: employee.primaryPhone || '',
      primaryEmail: employee.primaryEmail || '',
      altPhone: employee.altPhone || '',
      altEmail: employee.altEmail || '',
      address: employee.address || '',
      city: employee.city || '',
      state: employee.state || '',
      country: employee.country || '',
      postalCode: employee.postalCode || '',
      designation: employee.designation || '',
      department: employee.department || '',
      skills: employee.skills || [],
      joinDate: employee.joinDate ? new Date(employee.joinDate) : null,
      salary: employee.salary || '',
      bankAccount: employee.bankAccount || '',
      ifscCode: employee.ifscCode || '',
      unique_identification_number: employee.unique_identification_number || '',
      ssn_no: employee.ssn_no || '',
      emergencyName: employee.emergencyName || '',
      emergencyRelation: employee.emergencyRelation || '',
      emergencyPhone: employee.emergencyPhone || ''
    });
    setOpenDialog(true);
  };
  const [viewingEmployee, setViewingEmployee] = useState(null);

  const [openViewDialog, setOpenViewDialog] = useState(false);
  const handleView = (employee) => { 
    setViewingEmployee(employee);
    setOpenViewDialog(true);
  };
  const renderEmployeeDetails = () => {
    if (!viewingEmployee) return null;

    const emp = viewingEmployee;
    const formatDate = (dateStr) => {
      if (!dateStr) return 'N/A';
      const date = new Date(dateStr);
      return date.toLocaleDateString();
    };

    return (
      <Box>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={2}>
            <Avatar sx={{
              width: 100,
              height: 100,
              bgcolor: 'primary.main',
              fontSize: 40
            }}>
              {(emp.emp_name || emp.name || 'U').charAt(0)}
            </Avatar>
          </Grid>
          <Grid item xs={12} md={10}>
            <Typography variant="h5" gutterBottom>
              {emp.emp_name || emp.name}
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Employee ID:</strong> {emp.employeeid || emp.employeeId || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Designation:</strong> {emp.emp_designation || emp.designation || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Department:</strong> {emp.emp_category || emp.department || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Email:</strong> {emp.emp_cemail || emp.primaryEmail || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Phone:</strong> {emp.emp_pmob || emp.primaryPhone || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Status:</strong> <Chip label="Active" color="success" size="small" />
                </Typography>
              </Grid>
            </Grid>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Grid container spacing={3}>
          {/* Personal Information */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>Personal Information</Typography>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Date of Birth"
                  secondary={formatDate(emp.emp_dob || emp.dateOfBirth) || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Blood Group"
                  secondary={emp.emp_bgp || emp.bloodGroup || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Gender"
                  secondary={emp.gender || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Marital Status"
                  secondary={emp.maritalStatus || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Parent/Guardian"
                  secondary={emp.parentName || 'N/A'}
                />
              </ListItem>
            </List>
          </Grid>

          {/* Contact Information */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>Contact Information</Typography>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Address"
                  secondary={emp.emp_address || emp.address || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="City"
                  secondary={emp.city || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="State"
                  secondary={emp.state || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Country"
                  secondary={emp.country || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Postal Code"
                  secondary={emp.postalCode || 'N/A'}
                />
              </ListItem>
            </List>
          </Grid>

          {/* Professional Information */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>Professional Information</Typography>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Experience"
                  secondary={`${emp.emp_exp || 0} years`}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Join Date"
                  secondary={formatDate(emp.joinDate) || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Salary"
                  secondary={emp.salary ? `$${parseFloat(emp.salary).toLocaleString()}` : 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Per Hour Charge"
                  secondary={emp.per_hours ? `$${emp.per_hours}/hr` : 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Skills"
                  secondary={
                    Array.isArray(emp.skills) && emp.skills.length > 0
                      ? emp.skills.join(', ')
                      : 'N/A'
                  }
                />
              </ListItem>
            </List>
          </Grid>

          {/* Additional Information */}
          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>Additional Information</Typography>
            <List dense>
              <ListItem>
                <ListItemText
                  primary="Bank Account"
                  secondary={emp.bankAccount || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="IFSC Code"
                  secondary={emp.ifscCode || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="ID Number"
                  secondary={emp.unique_identification_number || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="SSN"
                  secondary={emp.ssn_no || 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Emergency Contact"

                  secondary={
                    emp.emergencyName
                      ? `${emp.emergencyName} (${emp.emergencyRelation}) - ${emp.emergencyPhone}`
                      : 'N/A'
                  }
                />
              </ListItem>
            </List>
          </Grid>
        </Grid>
      </Box>
    );
  };
  const resetForm = () => {
    setFormData({
      // Existing fields
      emp_name: '',
      emp_pemail: '',
      emp_cemail: '',
      emp_dob: null,
      emp_address: '',
      emp_designation: '',
      emp_exp: 0,
      emp_bgp: '',
      per_hours: 0,
      emp_category: '',
      emp_pmob: '',
      emp_cmob: '',

      // New fields
      employeeId: '',
      name: '',
      dateOfBirth: null,
      bloodGroup: '',
      gender: '',
      maritalStatus: '',
      parentName: '',
      primaryPhone: '',
      primaryEmail: '',
      altPhone: '',
      altEmail: '',
      address: '',
      city: '',
      state: '',
      country: '',
      postalCode: '',
      designation: '',
      department: '',
      skills: [],
      joinDate: null,
      salary: '',
      bankAccount: '',
      ifscCode: '',
      unique_identification_number: '',
      ssn_no: '',
      emergencyName: '',
      emergencyRelation: '',
      emergencyPhone: ''
    });
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingEmployee(null);
    setError('');
    setActiveTab(0); // Reset to first tab
    resetForm();
  };

  const handleExportCSV = () => {
    const csvContent = [
      ['Name', 'ID', 'Designation', 'Department', 'Email', 'Experience', 'Phone', 'Skills'],
      ...filteredEmployees.map(emp => [
        emp.emp_name || emp.name || '',
        emp.employee_id || emp.employeeId || '',
        emp.emp_designation || emp.designation || '',
        emp.emp_category || emp.department || '',
        emp.emp_cemail || emp.primaryEmail || '',
        `${emp.emp_exp || 0} years`,
        emp.emp_pmob || emp.primaryPhone || '',
        Array.isArray(emp.skills) ? emp.skills.join('; ') : ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employees.csv';
    a.click();
  };

  const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
  const canCreate = user?.role === 'Admin';

  // Tab content renderer
  const renderTabContent = () => {
    switch (activeTab) {
      case 0: // Personal Information
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Full Name"
                value={formData.emp_name || formData.name}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_name: e.target.value,
                  name: e.target.value
                })}
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Employee ID"
                value={formData.employeeId}
                onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <DatePicker
                label="Date of Birth"
                value={formData.emp_dob || formData.dateOfBirth}
                onChange={(newValue) => setFormData({
                  ...formData,
                  emp_dob: newValue,
                  dateOfBirth: newValue
                })}
                renderInput={(params) => <TextField {...params} fullWidth />}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Blood Group</InputLabel>
                <Select
                  value={formData.emp_bgp || formData.bloodGroup}
                  onChange={(e) => setFormData({
                    ...formData,
                    emp_bgp: e.target.value,
                    bloodGroup: e.target.value
                  })}
                  label="Blood Group"
                >
                  {bloodGroups.map(group => (
                    <MenuItem key={group} value={group}>{group}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Gender</InputLabel>
                <Select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  label="Gender"
                >
                  {genderOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Marital Status</InputLabel>
                <Select
                  value={formData.maritalStatus}
                  onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                  label="Marital Status"
                >
                  {maritalStatusOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Parent/Guardian Name"
                value={formData.parentName}
                onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Primary Phone"
                value={formData.emp_pmob || formData.primaryPhone}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_pmob: e.target.value,
                  primaryPhone: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Alternative Phone"
                value={formData.emp_cmob || formData.altPhone}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_cmob: e.target.value,
                  altPhone: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Alternative Email"
                type="email"
                value={formData.emp_pemail || formData.primaryEmail}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_pemail: e.target.value,
                  primaryEmail: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Primary Email"
                type="email"
                value={formData.emp_cemail || formData.altEmail}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_cemail: e.target.value,
                  altEmail: e.target.value
                })}
                required
              />
            </Grid>
          </Grid>
        );

      case 1: // Contact Information
        return (
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Address"
                multiline
                rows={2}
                value={formData.emp_address || formData.address}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_address: e.target.value,
                  address: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="City"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="State"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Postal Code"
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
              />
            </Grid>
          </Grid>
        );

      case 2: // Professional Information
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Designation"
                value={formData.emp_designation || formData.designation}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_designation: e.target.value,
                  designation: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Department"
                value={formData.emp_category || formData.department}
                onChange={(e) => setFormData({
                  ...formData,
                  emp_category: e.target.value,
                  department: e.target.value
                })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <DatePicker
                label="Join Date"
                value={formData.joinDate}
                onChange={(newValue) => setFormData({ ...formData, joinDate: newValue })}
                renderInput={(params) => <TextField {...params} fullWidth />}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Experience (Years)"
                type="number"
                value={formData.emp_exp}
                onChange={(e) => setFormData({ ...formData, emp_exp: parseInt(e.target.value) || 0 })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Salary"
                type="number"
                value={formData.salary}
                onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Per Hour Charge"
                type="number"
                value={formData.per_hours}
                onChange={(e) => setFormData({ ...formData, per_hours: parseFloat(e.target.value) || 0 })}
              />
            </Grid>
            <Grid item xs={12}>
              <Autocomplete
                multiple
                options={skillsOptions}
                value={formData.skills}
                onChange={(event, newValue) => setFormData({ ...formData, skills: newValue })}
                renderInput={(params) => (
                  <TextField {...params} label="Categories" placeholder="Select Categories" />
                )}
                freeSolo
              />
            </Grid>
          </Grid>
        );

      case 3: // Financial Information
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Bank Account Number"
                value={formData.bankAccount}
                onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="IFSC Code"
                value={formData.ifscCode}
                onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Unique ID Number (Aadhar/PAN)"
                value={formData.unique_identification_number}
                onChange={(e) => setFormData({ ...formData, unique_identification_number: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="SSN Number"
                value={formData.ssn_no}
                onChange={(e) => setFormData({ ...formData, ssn_no: e.target.value })}
              />
            </Grid>
          </Grid>
        );

      case 4: // Emergency Contact
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Emergency Contact Phone"
                type="tel"
                value={formData.emergencyPhone}
                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setFormData({ ...formData, emergencyPhone: val });
                }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Relationship</InputLabel>
                <Select
                  value={formData.emergencyRelation}
                  onChange={(e) => setFormData({ ...formData, emergencyRelation: e.target.value })}
                  label="Relationship"
                >
                  {emergencyRelations.map(relation => (
                    <MenuItem key={relation} value={relation}>{relation}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Emergency Contact Phone"
                value={formData.emergencyPhone}
                onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
              />
            </Grid>
          </Grid>
        );

      default:
        return null;
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* View Employee Dialog */}
        <Dialog
          open={openViewDialog}
          onClose={() => setOpenViewDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">Employee Details</Typography>
              <IconButton onClick={() => setOpenViewDialog(false)}>
                <Delete style={{ visibility: 'hidden' }} /> {/* Just to keep spacing, can use Close icon if imported */}
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent dividers>
            {renderEmployeeDetails()}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Action Bar */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
                  }}
                />
              </Grid>
              <Grid item xs={12} md={8}>
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                  <Button startIcon={<FilterList />} variant="outlined">
                    FILTERS
                  </Button>
                  <Button startIcon={<Clear />} variant="outlined">
                    CLEAR
                  </Button>
                  <Button startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
                    EXPORT CSV
                  </Button>
                  {canCreate && (
                    <Button startIcon={<Add />} variant="contained" onClick={() => setOpenDialog(true)}>
                      ADD EMPLOYEE
                    </Button>
                  )}
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Employee Count */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Showing {filteredEmployees.length} of {employees.length} employees
        </Typography>

        {/* Employee Table */}
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Employee</TableCell>
                  <TableCell>Employee ID</TableCell>
                  <TableCell>Designation</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell>Experience</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredEmployees
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((employee) => (
                    <TableRow key={employee.employee_id}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {(employee.emp_name || employee.name || 'U').charAt(0)}
                          </Avatar>
                          <Typography variant="body2">
                            {employee.emp_name || employee.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={employee.employee_id?.substring(0, 8) || employee.employeeId || 'N/A'}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{employee.emp_designation || employee.designation}</TableCell>
                      <TableCell>{employee.emp_category || employee.department}</TableCell>
                      <TableCell>{employee.emp_cemail || employee.primaryEmail}</TableCell>
                      <TableCell>{employee.emp_pmob || employee.primaryPhone}</TableCell>
                      <TableCell>{employee.emp_exp || 0} years</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                         <IconButton onClick={() => handleView(employee)} size="small">
                          <Visibility fontSize="small" />
                        </IconButton>
                          {canEdit && (
                            <IconButton size="small" onClick={() => handleEdit(employee)}>
                              <Edit fontSize="small" />
                            </IconButton>
                          )}
                          {canCreate && (
                             <IconButton onClick={() => handleDelete(employee.employee_id, fetchEmployees)} size="small" color="error">
                              <Delete fontSize="small" />
                            </IconButton>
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
            count={filteredEmployees.length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
          />
        </Card>

        {/* Enhanced Add/Edit Employee Dialog */}
        <Dialog
          open={openDialog}
          onClose={handleCloseDialog}
          maxWidth="lg"
          fullWidth
        >
          <DialogTitle>
            {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
          </DialogTitle>

          <form onSubmit={handleSubmit}>
            <DialogContent>
              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              )}

              {/* Tabs */}
              <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
                  <Tab label="PERSONAL" />
                  <Tab label="CONTACT" />
                  <Tab label="PROFESSIONAL" />
                  <Tab label="FINANCIAL" />
                  <Tab label="EMERGENCY CONTACT" />
                </Tabs>
              </Box>

              {/* Tab Content */}
              {renderTabContent()}
            </DialogContent>

            <DialogActions>
              <Button onClick={handleCloseDialog}>Cancel</Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
              >
                {loading ? 'Saving...' : (editingEmployee ? 'Update' : 'Create')}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default Employees;

 