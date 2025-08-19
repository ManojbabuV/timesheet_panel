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
//   Avatar,
//   IconButton,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   Paper,
//   TablePagination,
//   Alert,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   Autocomplete,
//   Tabs,
//   Tab,
//   List,
//   ListItem,
//   ListItemText,
//   Divider,
//   FormHelperText,
//   Stepper,
//   Step,
//   StepLabel,
//   Collapse,
// } from '@mui/material'; 
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   Edit,
//   Delete,
//   NavigateNext,
//   NavigateBefore,
// } from '@mui/icons-material'; 
// import { DatePicker } from '@mui/x-date-pickers/DatePicker';
// import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
// import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Employees = () => {
//   const [employees, setEmployees] = useState([]);
//   const [filteredEmployees, setFilteredEmployees] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [openDialog, setOpenDialog] = useState(false);
//   const [editingEmployee, setEditingEmployee] = useState(null);
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const { user } = useAuth();
//   const [activeTab, setActiveTab] = useState(0);
//   const [fieldErrors, setFieldErrors] = useState({});
//   const [mobileNumbers, setMobileNumbers] = useState([]);
//   const [showFilters, setShowFilters] = useState(false);
  
//   // Enhanced filters state with all necessary fields
//   const [filters, setFilters] = useState({
//     designation: '',
//     department: '',
//     gender: '',
//     bloodGroup: '',
//     maritalStatus: '',
//     country: '',
//     state: '',
//     city: '',
//     skills: '',
//     emp_name: '',
//     emp_experience: ''
//   });

//   // Derived options for filters from employee data
//   const designationOptions = Array.from(new Set(
//     employees.map(e => e.emp_designation || e.designation || '').filter(Boolean)
//   )).sort();

//   const departmentOptions = Array.from(new Set(
//     employees.map(e => e.emp_category || e.department || '').filter(Boolean)
//   )).sort();

//   const bloodGroupOptions = Array.from(new Set(
//     employees.map(e => e.emp_bgp || e.bloodGroup || '').filter(Boolean)
//   )).sort();

//   const maritalStatusOptions = Array.from(new Set(
//     employees.map(e => e.maritalStatus || '').filter(Boolean)
//   )).sort();

//   const countryOptions = Array.from(new Set(
//     employees.map(e => e.country || '').filter(Boolean)
//   )).sort();

//   const stateOptions = Array.from(new Set(
//     employees.map(e => e.state || '').filter(Boolean)
//   )).sort();

//   const cityOptions = Array.from(new Set(
//     employees.map(e => e.city || '').filter(Boolean)
//   )).sort();

//   const skillsOptions = Array.from(new Set(
//     employees.flatMap(e => Array.isArray(e.skills) ? e.skills : 
//       (typeof e.skills === 'string' ? e.skills.split(',').map(s => s.trim()) : []))
//       .filter(Boolean)
//   )).sort();

//   // Enhanced form data with validation
//   const [formData, setFormData] = useState({
//     // Personal Information (Tab 0) - Required
//     emp_name: '',
//     employeeId: '',
//     emp_dob: null,
//     emp_bgp: '',
//     gender: '',
//     maritalStatus: '',
//     parentName: '',
    
//     // Contact Information (Tab 1) - Required
//     emp_pmob: '',
//     emp_cemail: '',
//     emp_pemail: '',
//     emp_cmob: '',
//     emp_address: '',
//     city: '',
//     state: '',
//     country: '',
//     postalCode: '',

//     // Professional Information (Tab 2) - Required
//     emp_designation: '',
//     emp_category: '',
//     joinDate: null,
//     emp_exp: 0,
//     salary: '',
//     per_hours: 0,
//     skills: [],

//     // Financial Information (Tab 3) - Optional
//     bankAccount: '',
//     ifscCode: '',
//     unique_identification_number: '',
//     ssn_no: '',

//     // Emergency Contact (Tab 4) - Required
//     emergencyName: '',
//     emergencyRelation: '',
//     emergencyPhone: ''
//   });

//   // Tab configuration with required fields
//   const tabConfig = [
//     {
//       label: 'Personal Info',
//       required: ['emp_name', 'employeeId', 'emp_dob', 'emp_bgp', 'gender', 'parentName']
//     },
//     {
//       label: 'Contact Info', 
//       required: ['emp_pmob', 'emp_cemail', 'emp_address', 'city', 'state', 'country']
//     },
//     {
//       label: 'Professional Info',
//       required: ['emp_designation', 'emp_category', 'joinDate', 'emp_exp', 'salary']
//     },
//     {
//       label: 'Financial Info',
//       required: [] // Optional tab
//     },
//     {
//       label: 'Emergency Contact',
//       required: ['emergencyName', 'emergencyRelation', 'emergencyPhone']
//     }
//   ];

//   // Clear all filters function
//   const clearAllFilters = () => {
//     setSearchTerm('');
//     setFilters({
//       designation: '',
//       department: '',
//       gender: '',
//       bloodGroup: '',
//       maritalStatus: '',
//       country: '',
//       state: '',
//       city: '',
//       skills: '',
//       emp_name: '',
//       emp_experience: ''
//     });
//     setPage(0);
//   };

//   // Mobile number limits by professional designation
//   const mobileNumberLimits = {
//     'Software Engineer': 2,
//     'Senior Software Engineer': 3,
//     'Team Lead': 4,
//     'Project Manager': 5,
//     'HR Manager': 3,
//     'Admin': 2,
//     'CEO': 10,
//     'Default': 2
//   };

//   // Validation functions
//   const validateEmail = (email) => {
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     return emailRegex.test(email);
//   };

//   const validatePhoneNumber = (phone) => {
//     const phoneRegex = /^[0-9]{10,15}$/;
//     return phoneRegex.test(phone);
//   };

//   const validateCurrentTab = () => {
//     const currentTabConfig = tabConfig[activeTab];
//     const errors = {};
//     let isValid = true;

//     currentTabConfig.required.forEach(field => {
//       const value = formData[field];
//       if (!value || value === '' || (Array.isArray(value) && value.length === 0)) {
//         errors[field] = 'This field is required';
//         isValid = false;
//       }
//     });

//     // Additional validations
//     if (activeTab === 0) { // Personal Info
//       if (formData.emp_name && formData.emp_name.length < 2) {
//         errors.emp_name = 'Name must be at least 2 characters';
//         isValid = false;
//       }
//     }

//     if (activeTab === 1) { // Contact Info
//       if (formData.emp_cemail && !validateEmail(formData.emp_cemail)) {
//         errors.emp_cemail = 'Please enter a valid email';
//         isValid = false;
//       }
//       if (formData.emp_pemail && !validateEmail(formData.emp_pemail)) {
//         errors.emp_pemail = 'Please enter a valid email';
//         isValid = false;
//       }
//       if (formData.emp_pmob && !validatePhoneNumber(formData.emp_pmob)) {
//         errors.emp_pmob = 'Please enter a valid phone number (10-15 digits)';
//         isValid = false;
//       }
//       if (formData.emp_cmob && !validatePhoneNumber(formData.emp_cmob)) {
//         errors.emp_cmob = 'Please enter a valid phone number (10-15 digits)';
//         isValid = false;
//       }

//       // Check mobile number limit
//       const designation = formData.emp_designation || 'Default';
//       const limit = mobileNumberLimits[designation] || mobileNumberLimits['Default'];
//       const currentMobileCount = [formData.emp_pmob, formData.emp_cmob].filter(phone => phone).length;
      
//       if (currentMobileCount > limit) {
//         errors.mobileLimit = `Maximum ${limit} mobile numbers allowed for ${designation}`;
//         isValid = false;
//       }
//     }

//     if (activeTab === 4) { // Emergency Contact
//       if (formData.emergencyPhone && !validatePhoneNumber(formData.emergencyPhone)) {
//         errors.emergencyPhone = 'Please enter a valid phone number (10-15 digits)';
//         isValid = false;
//       }
//     }

//     setFieldErrors(errors);
//     return isValid;
//   };

//   const handleNextTab = () => {
//     if (validateCurrentTab()) {
//       if (activeTab < tabConfig.length - 1) {
//         setActiveTab(activeTab + 1);
//       }
//     }
//   };

//   const handlePrevTab = () => {
//     if (activeTab > 0) {
//       setActiveTab(activeTab - 1);
//     }
//   };

//   const isTabCompleted = (tabIndex) => {
//     const currentTabConfig = tabConfig[tabIndex];
//     return currentTabConfig.required.every(field => {
//       const value = formData[field];
//       return value && value !== '' && (!Array.isArray(value) || value.length > 0);
//     });
//   };

//   // Predefined options
//   const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
//   const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say'];
//   const maritalStatusSelectOptions = ['Single', 'Married', 'Divorced', 'Widowed'];
//   const emergencyRelations = ['Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Other'];
//   const skillsSelectOptions = [
//    'Engineer1','Engineer2','Engineer3','Engineer4','Engineer5',
//    'Engineer6','Engineer7','Engineer8','Engineer9','Engineer10',
//   ];
//   const designationSelectOptions = [
//     'Software Engineer', 'Senior Software Engineer', 'Team Lead', 
//     'Project Manager', 'HR Manager', 'Admin', 'CEO'
//   ];

//   useEffect(() => {
//     fetchEmployees();
//   }, []);

//   // Enhanced filter effect with proper string handling and null checks
//   useEffect(() => {
//     let filtered = employees;

//     // Search term filter (global search)
//     if (searchTerm.trim()) {
//       const searchLower = searchTerm.toLowerCase();
//       filtered = filtered.filter(emp => {
//         const searchFields = [
//           emp.emp_name || emp.name || '',
//           emp.emp_designation || emp.designation || '',
//           emp.emp_category || emp.department || '',
//           emp.gender || '',
//           String(emp.emp_exp || 0),
//           emp.emp_cemail || emp.primaryEmail || '',
//           emp.emp_pmob || emp.primaryPhone || '',
//           emp.employeeId || emp.employee_id || '',
//           emp.city || '',
//           emp.state || '',
//           emp.country || ''
//         ];
        
//         return searchFields.some(field => 
//           String(field).toLowerCase().includes(searchLower)
//         );
//       });
//     }

//     // Name filter (substring search)
//     if (filters.emp_name.trim()) {
//       const nameFilter = filters.emp_name.toLowerCase();
//       filtered = filtered.filter(emp => 
//         String(emp.emp_name || emp.name || '').toLowerCase().includes(nameFilter)
//       );
//     }

//     // Designation filter (exact match)
//     if (filters.designation) {
//       filtered = filtered.filter(emp => 
//         (emp.emp_designation || emp.designation || '') === filters.designation
//       );
//     }

//     // Department filter (exact match)
//     if (filters.department) {
//       filtered = filtered.filter(emp => 
//         (emp.emp_category || emp.department || '') === filters.department
//       );
//     }

//     // Gender filter (exact match)
//     if (filters.gender) {
//       filtered = filtered.filter(emp => 
//         (emp.gender || '') === filters.gender
//       );
//     }

//     // Blood Group filter (exact match)
//     if (filters.bloodGroup) {
//       filtered = filtered.filter(emp => 
//         (emp.emp_bgp || emp.bloodGroup || '') === filters.bloodGroup
//       );
//     }

//     // Marital Status filter (exact match)
//     if (filters.maritalStatus) {
//       filtered = filtered.filter(emp => 
//         (emp.maritalStatus || '') === filters.maritalStatus
//       );
//     }

//     // Country filter (exact match)
//     if (filters.country) {
//       filtered = filtered.filter(emp => 
//         (emp.country || '') === filters.country
//       );
//     }

//     // State filter (exact match)
//     if (filters.state) {
//       filtered = filtered.filter(emp => 
//         (emp.state || '') === filters.state
//       );
//     }

//     // City filter (exact match)
//     if (filters.city) {
//       filtered = filtered.filter(emp => 
//         (emp.city || '') === filters.city
//       );
//     }

//     // Skills filter (contains)
// // Skills filter (supports filters.skills as array OR string)
// if (filters.skills && (Array.isArray(filters.skills) ? filters.skills.length > 0 : String(filters.skills).trim() !== '')) {
//   filtered = filtered.filter(emp => {
//     const empSkills = Array.isArray(emp.skills)
//       ? emp.skills
//       : (typeof emp.skills === 'string' ? emp.skills.split(',').map(s => s.trim()) : []);

//     if (Array.isArray(filters.skills)) {
//       // if the filter is an array, match if any selected skill exists in empSkills
//       return filters.skills.some(filterSkill => {
//         if (!filterSkill) return false;
//         const fs = String(filterSkill).toLowerCase();
//         return empSkills.some(es => String(es).toLowerCase().includes(fs));
//       });
//     } else {
//       // if filter is string, use substring match
//       const fs = String(filters.skills).toLowerCase();
//       return empSkills.some(es => String(es).toLowerCase().includes(fs));
//     }
//   });
// }


//     // Experience filter (range-based)
//     if (filters.emp_experience) {
//       filtered = filtered.filter(emp => {
//         const experience = Number(emp.emp_exp || 0);
//         switch (filters.emp_experience) {
//           case '0-1':
//             return experience >= 0 && experience <= 1;
//           case '1-3':
//             return experience > 1 && experience <= 3;
//           case '3-5':
//             return experience > 3 && experience <= 5;
//           case '5+':
//             return experience > 5;
//           default:
//             return true;
//         }
//       });
//     }

//     setFilteredEmployees(filtered);
//     setPage(0); // Reset to first page when filters change
//   }, [employees, searchTerm, filters]);

//   const normalizeEmployee = (emp) => ({
//     employee_id: emp.employee_id,
//     emp_name: emp.emp_name || emp.name || '',
//     emp_pemail: emp.emp_pemail || emp.primaryemail || '',
//     emp_cemail: emp.emp_cemail || emp.altemail || '',
//     emp_dob: emp.emp_dob || emp.dateofbirth || null,
//     emp_address: emp.emp_address || emp.address || '',
//     emp_designation: emp.emp_designation || emp.designation || '',
//     emp_exp: emp.emp_exp || 0,
//     emp_bgp: emp.emp_bgp || emp.bloodgroup || '',
//     per_hours: emp.per_hours || 0,
//     emp_category: emp.emp_category || emp.department || '',
//     emp_pmob: emp.emp_pmob || emp.primaryphone || '',
//     emp_cmob: emp.emp_cmob || emp.altphone || '',
//     // Add other fields...
//     employeeId: emp.employeeid || '',
//     name: emp.name || emp.emp_name || '',
//     dateOfBirth: emp.dateofbirth || emp.emp_dob || null,
//     bloodGroup: emp.bloodgroup || emp.emp_bgp || '',
//     gender: emp.gender || '',
//     maritalStatus: emp.maritalstatus || '',
//     parentName: emp.parentname || '',
//     primaryPhone: emp.primaryphone || emp.emp_pmob || '',
//     primaryEmail: emp.primaryemail || emp.emp_pemail || '',
//     altPhone: emp.altphone || emp.emp_cmob || '',
//     altEmail: emp.altemail || emp.emp_cemail || '',
//     address: emp.address || emp.emp_address || '',
//     city: emp.city || '',
//     state: emp.state || '',
//     country: emp.country || '',
//     postalCode: emp.postalcode || '',
//     designation: emp.designation || emp.emp_designation || '',
//     department: emp.department || emp.emp_category || '',
//     skills: Array.isArray(emp.skills) ? emp.skills : (emp.skills ? JSON.parse(emp.skills) : []),
//     joinDate: emp.joindate || null,
//     salary: emp.salary || '',
//     bankAccount: emp.bankaccount || '',
//     ifscCode: emp.ifsccode || '',
//     unique_identification_number: emp.unique_identification_number || '',
//     ssn_no: emp.ssn_no || '',
//     emergencyName: emp.emergencyname || '',
//     emergencyRelation: emp.emergencyrelation || '',
//     emergencyPhone: emp.emergencyphone || ''
//   });

//   const fetchEmployees = async () => {
//     try {
//       setLoading(true);
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
//       const normalized = response.data.map(normalizeEmployee);
//       setEmployees(normalized);
//     } catch (error) {
//       setError('Failed to fetch employees');
//       console.error('Error:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const getAuthToken = () => sessionStorage.getItem('token') || localStorage.getItem('token') || null;
//   const getCurrentUser = () => {
//     try {
//       const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
//       return raw ? JSON.parse(raw) : null;
//     } catch { return null; }
//   };

//   const handleDelete = async (employeeId, fetchEmployees) => {
//     if (!window.confirm('Are you sure you want to delete this employee?')) return;

//     try {
//       const token = getAuthToken();
//       if (!token) {
//         alert('Not authenticated. Please login again.');
//         return;
//       }

//       const user = getCurrentUser();
//       if (user && user.role && user.role.toLowerCase() !== 'admin') {
//         alert('You do not have permission to delete employees.');
//         return;
//       }

//       const response = await axios.delete(
//         `https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${employeeId}`,
//         {
//           headers: {
//             Accept: 'application/json',
//             Authorization: `Bearer ${token}`
//           }
//         }
//       );

//       if (response?.data?.success || response.status === 200) {
//         alert(response.data.message || 'Employee deleted successfully');
//         if (typeof fetchEmployees === 'function') fetchEmployees();
//       } else {
//         alert(response.data?.message || 'Employee deletion returned unexpected response');
//       }
//     } catch (error) {
//       console.error('Delete error:', error);
//       const msg = error?.response?.data?.error || error?.message || 'Failed to delete employee';
//       alert(msg);
//     }
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
    
//     // Validate all tabs before submission
//     let allTabsValid = true;
//     for (let i = 0; i < tabConfig.length; i++) {
//       const currentTab = activeTab;
//       setActiveTab(i);
//       if (!validateCurrentTab()) {
//         allTabsValid = false;
//         break;
//       }
//     }
//     setActiveTab(activeTab);

//     if (!allTabsValid) {
//       setError('Please fill all required fields correctly');
//       return;
//     }

//     try {
//       setLoading(true);
//       setError('');

//       const toISO = (d) => {
//         if (!d) return null;
//         const dt = d instanceof Date ? d : new Date(d);
//         if (isNaN(dt)) return null;
//         return dt.toISOString();
//       };

//       const salaryStr = (formData.salary !== undefined && formData.salary !== null && formData.salary !== '')
//         ? (typeof formData.salary === 'number' ? formData.salary.toFixed(2) : Number(String(formData.salary).replace(/[^0-9.\-]/g, '')).toFixed(2))
//         : null;

//       const submitData = {
//         emp_name: formData.emp_name || '',
//         emp_pemail: formData.emp_pemail || '',
//         emp_cemail: formData.emp_cemail || '',
//         emp_dob: toISO(formData.emp_dob),
//         emp_address: formData.emp_address || '',
//         emp_designation: formData.emp_designation || '',
//         emp_exp: Number(formData.emp_exp) || 0,
//         emp_bgp: formData.emp_bgp || '',
//         per_hours: Number(formData.per_hours) || 0,
//         emp_category: formData.emp_category || '',
//         emp_pmob: formData.emp_pmob || '',
//         emp_cmob: formData.emp_cmob || '',
//         joindate: toISO(formData.joinDate),
//         salary: salaryStr,
//         bankaccount: formData.bankAccount || '',
//         ifsccode: formData.ifscCode || '',
//         unique_identification_number: formData.unique_identification_number || '',
//         ssn_no: formData.ssn_no || '',
//         emergencyname: formData.emergencyName || '',
//         emergencyrelation: formData.emergencyRelation || '',
//         emergencyphone: formData.emergencyPhone || '',
//         employeeId: formData.employeeId || '',
//         gender: formData.gender || '',
//         maritalStatus: formData.maritalStatus || '',
//         parentName: formData.parentName || '',
//         city: formData.city || '',
//         state: formData.state || '',
//         country: formData.country || '',
//         postalCode: formData.postalCode || '',
//         skills: Array.isArray(formData.skills) ? formData.skills : []
//       };

//       const token = sessionStorage.getItem('token');
//       const headers = { 'Content-Type': 'application/json' };
//       if (token) headers.Authorization = `Bearer ${token}`;

//       if (editingEmployee) {
//         const url = `https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${editingEmployee.employee_id}`;
//         const resp = await axios.put(url, submitData, { headers });
//         alert('Employee updated successfully');
//       } else {
//         const resp = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/employees', submitData, { headers });
//         alert('Employee created successfully');
//       }

//       setOpenDialog(false);
//       setEditingEmployee(null);
//       resetForm();
//       await fetchEmployees();
//     } catch (err) {
//       console.error('Submit error:', err, err?.response?.data);
//       const errorMsg = err.response?.data?.error || err.message || 'Failed to save employee';
//       setError(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleInputChange = (field, value) => {
//     setFormData(prev => ({
//       ...prev,
//       [field]: value
//     }));
    
//     // Clear field error when user starts typing
//     if (fieldErrors[field]) {
//       setFieldErrors(prev => ({
//         ...prev,
//         [field]: undefined
//       }));
//     }
//   };

//   const handleEdit = (employee) => {
//     setEditingEmployee(employee);
//     setFormData({
//       emp_name: employee.emp_name || '',
//       emp_pemail: employee.emp_pemail || '',
//       emp_cemail: employee.emp_cemail || '',
//       emp_dob: employee.emp_dob ? new Date(employee.emp_dob) : null,
//       emp_address: employee.emp_address || '',
//       emp_designation: employee.emp_designation || '',
//       emp_exp: employee.emp_exp || 0,
//       emp_bgp: employee.emp_bgp || '',
//       per_hours: employee.per_hours || 0,
//       emp_category: employee.emp_category || '',
//       emp_pmob: employee.emp_pmob || '',
//       emp_cmob: employee.emp_cmob || '',
//       employeeId: employee.employeeId || '',
//       gender: employee.gender || '',
//       maritalStatus: employee.maritalStatus || '',
//       parentName: employee.parentName || '',
//       city: employee.city || '',
//       state: employee.state || '',
//       country: employee.country || '',
//       postalCode: employee.postalCode || '',
//       joinDate: employee.joinDate ? new Date(employee.joinDate) : null,
//       salary: employee.salary || '',
//       bankAccount: employee.bankAccount || '',
//       ifscCode: employee.ifscCode || '',
//       unique_identification_number: employee.unique_identification_number || '',
//       ssn_no: employee.ssn_no || '',
//       emergencyName: employee.emergencyName || '',
//       emergencyRelation: employee.emergencyRelation || '',
//       emergencyPhone: employee.emergencyPhone || '',
//       skills: employee.skills || []
//     });
//     setOpenDialog(true);
//   };

//   const [viewingEmployee, setViewingEmployee] = useState(null);
//   const [openViewDialog, setOpenViewDialog] = useState(false);

//   const handleView = (employee) => { 
//     setViewingEmployee(employee);
//     setOpenViewDialog(true);
//   };

//   const renderEmployeeDetails = () => {
//     if (!viewingEmployee) return null;

//     const emp = viewingEmployee;
//     const formatDate = (dateStr) => {
//       if (!dateStr) return 'N/A';
//       const date = new Date(dateStr);
//       return date.toLocaleDateString();
//     };

//     return (
//       <Box>
//         <Grid container spacing={2} sx={{ mb: 3 }}>
//           <Grid item xs={12} md={2}>
//             <Avatar sx={{
//               width: 100,
//               height: 100,
//               bgcolor: 'primary.main',
//               fontSize: 40
//             }}>
//               {(emp.emp_name || emp.name || 'U').charAt(0)}
//             </Avatar>
//           </Grid>
//           <Grid item xs={12} md={10}>
//             <Typography variant="h5" gutterBottom>
//               {emp.emp_name || emp.name}
//             </Typography>
//             <Grid container spacing={2}>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Employee ID:</strong> {emp.employeeid || emp.employeeId || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Designation:</strong> {emp.emp_designation || emp.designation || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Department:</strong> {emp.emp_category || emp.department || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Email:</strong> {emp.emp_cemail || emp.primaryEmail || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Phone:</strong> {emp.emp_pmob || emp.primaryPhone || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Status:</strong> <Chip label="Active" color="success" size="small" />
//                 </Typography>
//               </Grid>
//             </Grid>
//           </Grid>
//         </Grid>

//         <Divider sx={{ my: 2 }} />

//         <Grid container spacing={3}>
//           {/* Personal Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Personal Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Date of Birth"
//                   secondary={formatDate(emp.emp_dob || emp.dateOfBirth) || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Blood Group"
//                   secondary={emp.emp_bgp || emp.bloodGroup || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Gender"
//                   secondary={emp.gender || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Marital Status"
//                   secondary={emp.maritalStatus || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Parent/Guardian"
//                   secondary={emp.parentName || 'N/A'}
//                 />
//               </ListItem>
//             </List>
//           </Grid>

//           {/* Contact Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Contact Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Address"
//                   secondary={emp.emp_address || emp.address || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="City"
//                   secondary={emp.city || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="State"
//                   secondary={emp.state || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Country"
//                   secondary={emp.country || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Postal Code"
//                   secondary={emp.postalCode || 'N/A'}
//                 />
//               </ListItem>
//             </List>
//           </Grid>

//           {/* Professional Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Professional Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Experience"
//                   secondary={`${emp.emp_exp || 0} years`}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Join Date"
//                   secondary={formatDate(emp.joinDate) || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Salary"
//                   secondary={emp.salary ? `${parseFloat(emp.salary).toLocaleString()}` : 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Per Hour Charge"
//                   secondary={emp.per_hours ? `${emp.per_hours}/hr` : 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Skills"
//                   secondary={
//                     Array.isArray(emp.skills) && emp.skills.length > 0
//                       ? emp.skills.join(', ')
//                       : 'N/A'
//                   }
//                 />
//               </ListItem>
//             </List>
//           </Grid>

//           {/* Additional Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Additional Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Bank Account"
//                   secondary={emp.bankAccount || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="IFSC Code"
//                   secondary={emp.ifscCode || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="ID Number"
//                   secondary={emp.unique_identification_number || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="SSN"
//                   secondary={emp.ssn_no || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Emergency Contact"
//                   secondary={
//                     emp.emergencyName
//                       ? `${emp.emergencyName} (${emp.emergencyRelation}) - ${emp.emergencyPhone}`
//                       : 'N/A'
//                   }
//                 />
//               </ListItem>
//             </List>
//           </Grid>
//         </Grid>
//       </Box>
//     );
//   };

//   const resetForm = () => {
//     setFormData({
//       emp_name: '',
//       employeeId: '',
//       emp_dob: null,
//       emp_bgp: '',
//       gender: '',
//       maritalStatus: '',
//       parentName: '',
//       emp_pmob: '',
//       emp_cemail: '',
//       emp_pemail: '',
//       emp_cmob: '',
//       emp_address: '',
//       city: '',
//       state: '',
//       country: '',
//       postalCode: '',
//       emp_designation: '',
//       emp_category: '',
//       joinDate: null,
//       emp_exp: 0,
//       salary: '',
//       per_hours: 0,
//       skills: [],
//       bankAccount: '',
//       ifscCode: '',
//       unique_identification_number: '',
//       ssn_no: '',
//       emergencyName: '',
//       emergencyRelation: '',
//       emergencyPhone: ''
//     });
//     setFieldErrors({});
//     setActiveTab(0);
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingEmployee(null);
//     setError('');
//     resetForm();
//   };

//   const handleExportCSV = () => {
//     const csvContent = [
//       ['Name', 'ID', 'Designation', 'Department', 'Email', 'Experience', 'Phone', 'Skills'],
//       ...filteredEmployees.map(emp => [
//         emp.emp_name || emp.name || '',
//         emp.employee_id || emp.employeeId || '',
//         emp.emp_designation || emp.designation || '',
//         emp.emp_category || emp.department || '',
//         emp.emp_cemail || emp.primaryEmail || '',
//         `${emp.emp_exp || 0} years`,
//         emp.emp_pmob || emp.primaryPhone || '',
//         Array.isArray(emp.skills) ? emp.skills.join('; ') : ''
//       ])
//     ].map(row => row.join(',')).join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'employees.csv';
//     a.click();
//   };

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Admin';

//   // Tab content renderer with improved layout
//   const renderTabContent = () => {
//     const currentDesignation = formData.emp_designation || 'Default';
//     const mobileLimit = mobileNumberLimits[currentDesignation] || mobileNumberLimits['Default'];

//     switch (activeTab) {
//       case 0: // Personal Information
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Full Name *"
//                 value={formData.emp_name}
//                 onChange={(e) => {
//                   const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, '');
//                   handleInputChange('emp_name', onlyLetters);
//                 }}
//                 error={!!fieldErrors.emp_name}
//                 helperText={fieldErrors.emp_name}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Employee ID *"
//                 value={formData.employeeId}
//                 onChange={(e) => handleInputChange('employeeId', e.target.value)}
//                 error={!!fieldErrors.employeeId}
//                 helperText={fieldErrors.employeeId}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <DatePicker
//                 label="Date of Birth *"
//                 value={formData.emp_dob}
//                 onChange={(newValue) => handleInputChange('emp_dob', newValue)}
//                 renderInput={(params) => (
//                   <TextField 
//                     {...params} 
//                     fullWidth 
//                     size="small"
//                     error={!!fieldErrors.emp_dob}
//                     helperText={fieldErrors.emp_dob}
//                     required
//                   />
//                 )}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.emp_bgp} required>
//                 <InputLabel>Blood Group *</InputLabel>
//                 <Select
//                   value={formData.emp_bgp}
//                   onChange={(e) => handleInputChange('emp_bgp', e.target.value)}
//                   label="Blood Group *"
//                 >
//                   {bloodGroups.map(group => (
//                     <MenuItem key={group} value={group}>{group}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.emp_bgp && <FormHelperText>{fieldErrors.emp_bgp}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.gender} required>
//                 <InputLabel>Gender *</InputLabel>
//                 <Select
//                   value={formData.gender}
//                   onChange={(e) => handleInputChange('gender', e.target.value)}
//                   label="Gender *"
//                 >
//                   {genderOptions.map(option => (
//                     <MenuItem key={option} value={option}>{option}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.gender && <FormHelperText>{fieldErrors.gender}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small">
//                 <InputLabel>Marital Status</InputLabel>
//                 <Select
//                   value={formData.maritalStatus}
//                   onChange={(e) => handleInputChange('maritalStatus', e.target.value)}
//                   label="Marital Status"
//                 >
//                   {maritalStatusSelectOptions.map(option => (
//                     <MenuItem key={option} value={option}>{option}</MenuItem>
//                   ))}
//                 </Select>
//               </FormControl>
//             </Grid>
//             <Grid item xs={12}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Parent/Guardian Name *"
//                 value={formData.parentName}
//                 onChange={(e) => {
//                   const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, '');
//                   handleInputChange('parentName', onlyLetters);
//                 }}
//                 error={!!fieldErrors.parentName}
//                 helperText={fieldErrors.parentName}
//                 required
//               />
//             </Grid>
//           </Grid>
//         );

//       case 1: // Contact Information
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12}>
//               <Alert severity="info" sx={{ mb: 2 }}>
//                 Mobile Number Limit: {mobileLimit} numbers allowed for {currentDesignation}
//               </Alert>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Primary Phone *"
//                 value={formData.emp_pmob}
//                 inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
//                 onChange={(e) => {
//                   const numericValue = e.target.value.replace(/[^0-9]/g, '');
//                   handleInputChange('emp_pmob', numericValue);
//                 }}
//                 error={!!fieldErrors.emp_pmob}
//                 helperText={fieldErrors.emp_pmob}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Alternative Phone"
//                 value={formData.emp_cmob}
//                 inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
//                 onChange={(e) => {
//                   const numericValue = e.target.value.replace(/[^0-9]/g, '');
//                   handleInputChange('emp_cmob', numericValue);
//                 }}
//                 error={!!fieldErrors.emp_cmob}
//                 helperText={fieldErrors.emp_cmob}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Primary Email *"
//                 type="email"
//                 value={formData.emp_cemail}
//                 onChange={(e) => handleInputChange('emp_cemail', e.target.value)}
//                 error={!!fieldErrors.emp_cemail}
//                 helperText={fieldErrors.emp_cemail}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Alternative Email"
//                 type="email"
//                 value={formData.emp_pemail}
//                 onChange={(e) => handleInputChange('emp_pemail', e.target.value)}
//                 error={!!fieldErrors.emp_pemail}
//                 helperText={fieldErrors.emp_pemail}
//               />
//             </Grid>
//             <Grid item xs={12}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Address *"
//                 multiline
//                 rows={2}
//                 value={formData.emp_address}
//                 onChange={(e) => handleInputChange('emp_address', e.target.value)}
//                 error={!!fieldErrors.emp_address}
//                 helperText={fieldErrors.emp_address}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="City *"
//                 value={formData.city}
//                 onChange={(e) => handleInputChange('city', e.target.value)}
//                 error={!!fieldErrors.city}
//                 helperText={fieldErrors.city}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="State *"
//                 value={formData.state}
//                 onChange={(e) => handleInputChange('state', e.target.value)}
//                 error={!!fieldErrors.state}
//                 helperText={fieldErrors.state}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Country *"
//                 value={formData.country}
//                 onChange={(e) => handleInputChange('country', e.target.value)}
//                 error={!!fieldErrors.country}
//                 helperText={fieldErrors.country}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Postal Code"
//                 value={formData.postalCode}
//                 onChange={(e) => handleInputChange('postalCode', e.target.value)}
//               />
//             </Grid>
//             {fieldErrors.mobileLimit && (
//               <Grid item xs={12}>
//                 <Alert severity="error">
//                   {fieldErrors.mobileLimit}
//                 </Alert>
//               </Grid>
//             )}
//           </Grid>
//         );

//       case 2: // Professional Information
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.emp_designation} required>
//                 <InputLabel>Designation *</InputLabel>
//                 <Select
//                   value={formData.emp_designation}
//                   onChange={(e) => handleInputChange('emp_designation', e.target.value)}
//                   label="Designation *"
//                 >
//                   {designationSelectOptions.map(option => (
//                     <MenuItem key={option} value={option}>{option}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.emp_designation && <FormHelperText>{fieldErrors.emp_designation}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Department *"
//                 value={formData.emp_category}
//                 onChange={(e) => handleInputChange('emp_category', e.target.value)}
//                 error={!!fieldErrors.emp_category}
//                 helperText={fieldErrors.emp_category}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <DatePicker
//                 label="Join Date *"
//                 value={formData.joinDate}
//                 onChange={(newValue) => handleInputChange('joinDate', newValue)}
//                 renderInput={(params) => (
//                   <TextField 
//                     {...params} 
//                     fullWidth 
//                     size="small"
//                     error={!!fieldErrors.joinDate}
//                     helperText={fieldErrors.joinDate}
//                     required
//                   />
//                 )}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Experience (Years) *"
//                 type="number"
//                 value={formData.emp_exp}
//                 onChange={(e) => handleInputChange('emp_exp', parseInt(e.target.value) || 0)}
//                 error={!!fieldErrors.emp_exp}
//                 helperText={fieldErrors.emp_exp}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Salary *"
//                 type="number"
//                 value={formData.salary}
//                 onChange={(e) => handleInputChange('salary', e.target.value)}
//                 error={!!fieldErrors.salary}
//                 helperText={fieldErrors.salary}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Per Hour Charge"
//                 type="number"
//                 value={formData.per_hours}
//                 onChange={(e) => handleInputChange('per_hours', parseFloat(e.target.value) || 0)}
//               />
//             </Grid>
//             <Grid item xs={12}>
//               <Autocomplete
//                 multiple
//                 options={skillsSelectOptions}
//                 value={formData.skills}
//                 onChange={(event, newValue) => handleInputChange('skills', newValue)}
//                 renderInput={(params) => (
//                   <TextField {...params} label="Skills" placeholder="Select Skills" size="small" />
//                 )}
//                 freeSolo
//               />
//             </Grid>
//           </Grid>
//         );

//       case 3: // Financial Information (Optional)
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12}>
//               <Alert severity="info">
//                 Financial information is optional and can be filled later.
//               </Alert>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Bank Account Number"
//                 value={formData.bankAccount}
//                 onChange={(e) => handleInputChange('bankAccount', e.target.value)}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="IFSC Code"
//                 value={formData.ifscCode}
//                 onChange={(e) => handleInputChange('ifscCode', e.target.value)}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Unique ID Number (Aadhar/PAN)"
//                 value={formData.unique_identification_number}
//                 onChange={(e) => handleInputChange('unique_identification_number', e.target.value)}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="SSN Number"
//                 value={formData.ssn_no}
//                 onChange={(e) => handleInputChange('ssn_no', e.target.value)}
//               />
//             </Grid>
//           </Grid>
//         );

//       case 4: // Emergency Contact
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12} sm={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Emergency Contact Name *"
//                 value={formData.emergencyName}
//                 onChange={(e) => {
//                   const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, '');
//                   handleInputChange('emergencyName', onlyLetters);
//                 }}
//                 error={!!fieldErrors.emergencyName}
//                 helperText={fieldErrors.emergencyName}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={4}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.emergencyRelation} required>
//                 <InputLabel>Relationship *</InputLabel>
//                 <Select
//                   value={formData.emergencyRelation}
//                   onChange={(e) => handleInputChange('emergencyRelation', e.target.value)}
//                   label="Relationship *"
//                 >
//                   {emergencyRelations.map(relation => (
//                     <MenuItem key={relation} value={relation}>{relation}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.emergencyRelation && <FormHelperText>{fieldErrors.emergencyRelation}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Emergency Contact Phone *"
//                 value={formData.emergencyPhone}
//                 inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
//                 onChange={(e) => {
//                   const val = e.target.value.replace(/[^0-9]/g, '');
//                   handleInputChange('emergencyPhone', val);
//                 }}
//                 error={!!fieldErrors.emergencyPhone}
//                 helperText={fieldErrors.emergencyPhone}
//                 required
//               />
//             </Grid>
//           </Grid>
//         );

//       default:
//         return null;
//     }
//   };

//   return (
//     <LocalizationProvider dateAdapter={AdapterDateFns}>
//       <Box>
//         {/* View Employee Dialog */}
//         <Dialog
//           open={openViewDialog}
//           onClose={() => setOpenViewDialog(false)}
//           maxWidth="md"
//           fullWidth
//         >
//           <DialogTitle>
//             <Box display="flex" alignItems="center" justifyContent="space-between">
//               <Typography variant="h6">Employee Details</Typography>
//               <IconButton onClick={() => setOpenViewDialog(false)}>
//                 <Clear />
//               </IconButton>
//             </Box>
//           </DialogTitle>
//           <DialogContent dividers>
//             {renderEmployeeDetails()}
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
//           </DialogActions>
//         </Dialog>

//         {/* Enhanced Action Bar with Improved Filters */}
//         <Card sx={{ mb: 2 }}>
//           <CardContent sx={{ py: 2 }}>
//             <Grid container spacing={2} alignItems="center">
//               <Grid item xs={12} md={4}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   placeholder="Search employees..."
//                   value={searchTerm}
//                   onChange={(e) => setSearchTerm(e.target.value)}
//                   InputProps={{
//                     startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                   }}
//                 />
//               </Grid>

//               <Grid item xs={12} md={8}>
//                 <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
//                   <Button 
//                     size="small" 
//                     startIcon={<FilterList />} 
//                     variant={showFilters ? "contained" : "outlined"}
//                     onClick={() => setShowFilters(prev => !prev)}
//                   >
//                     FILTERS {Object.values(filters).filter(v => v !== '').length > 0 && `(${Object.values(filters).filter(v => v !== '').length})`}
//                   </Button>
//                   <Button 
//                     size="small" 
//                     startIcon={<Clear />} 
//                     variant="outlined" 
//                     onClick={clearAllFilters}
//                     disabled={searchTerm === '' && Object.values(filters).every(v => v === '')}
//                   >
//                     CLEAR
//                   </Button>
//                   <Button size="small" startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
//                     EXPORT CSV
//                   </Button>
//                   {canCreate && (
//                     <Button size="small" startIcon={<Add />} variant="contained" onClick={() => setOpenDialog(true)}>
//                       ADD EMPLOYEE
//                     </Button>
//                   )}
//                 </Box>
//               </Grid>
//             </Grid>

//             {/* Enhanced Collapsible Filters Panel */}
//           {/* ---------- Collapsible Filters Panel (replace existing Collapse block) ---------- */}
// <Collapse in={showFilters}>
//   <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
//     <Typography variant="h6" gutterBottom>
//       Advanced Filters
//     </Typography>

//     {/* derive name & skills options from employees */}
//     {/* (these could be derived earlier; kept inline here for clarity) */}
//     {(() => {
//       /* eslint-disable no-unused-expressions */
//       // keep as no-op. The actual derived lists are below where used.
//     })()}

//     <Grid container spacing={2} alignItems="center">
//       {/* Row 1: Basic Filters */}
//       <Grid item xs={12} md={3}>
//         {/* Employee Name dropdown-like (Autocomplete so user can type or pick) */}
//         <Autocomplete
//           freeSolo
//           options={Array.from(new Set(employees.map(e => e.emp_name || e.name).filter(Boolean))).sort()}
//           value={filters.emp_name || ''}
//           onChange={(e, newVal) => setFilters(prev => ({ ...prev, emp_name: newVal || '' }))}
//           onInputChange={(e, newInput) => {
//             // Support typing -> still stored in filters.emp_name (acts like search within names)
//             setFilters(prev => ({ ...prev, emp_name: newInput || '' }));
//           }}
//           renderInput={(params) => (
//             <TextField
//               {...params}
//               label="Employee Name"
//               size="small"
//               fullWidth
//               placeholder="All Employees"
//             />
//           )}
//         />
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Designation</InputLabel>
//           <Select
//             value={filters.designation}
//             label="Designation"
//             onChange={(e) => setFilters(prev => ({ ...prev, designation: e.target.value }))}
//           >
//             <MenuItem value="">All Designations</MenuItem>
//             {designationOptions.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Department</InputLabel>
//           <Select
//             value={filters.department}
//             label="Department"
//             onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
//           >
//             <MenuItem value="">All Departments</MenuItem>
//             {departmentOptions.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Experience</InputLabel>
//           <Select
//             value={filters.emp_experience}
//             label="Experience"
//             onChange={(e) => setFilters(prev => ({ ...prev, emp_experience: e.target.value }))}
//           >
//             <MenuItem value="">All Experience</MenuItem>
//             <MenuItem value="0-1">0 - 1 years</MenuItem>
//             <MenuItem value="1-3">1 - 3 years</MenuItem>
//             <MenuItem value="3-5">3 - 5 years</MenuItem>
//             <MenuItem value="5+">5+ years</MenuItem>
//           </Select>
//         </FormControl>
//       </Grid>

//       {/* Row 2: Personal Filters */}
//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Gender</InputLabel>
//           <Select
//             value={filters.gender}
//             label="Gender"
//             onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
//           >
//             <MenuItem value="">All Genders</MenuItem>
//             {genderOptions.map(g => <MenuItem key={g} value={g}>{g}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Blood Group</InputLabel>
//           <Select
//             value={filters.bloodGroup}
//             label="Blood Group"
//             onChange={(e) => setFilters(prev => ({ ...prev, bloodGroup: e.target.value }))}
//           >
//             <MenuItem value="">All Blood Groups</MenuItem>
//             {bloodGroupOptions.map(bg => <MenuItem key={bg} value={bg}>{bg}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Marital Status</InputLabel>
//           <Select
//             value={filters.maritalStatus}
//             label="Marital Status"
//             onChange={(e) => setFilters(prev => ({ ...prev, maritalStatus: e.target.value }))}
//           >
//             <MenuItem value="">All Status</MenuItem>
//             {maritalStatusOptions.map(ms => <MenuItem key={ms} value={ms}>{ms}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         {/* Skills multi-select autocomplete */}
//         <Autocomplete
//           multiple
//           freeSolo
//           options={Array.from(new Set(
//             employees.flatMap(e => Array.isArray(e.skills) ? e.skills : (typeof e.skills === 'string' ? e.skills.split(',').map(s => s.trim()) : []))
//           )).filter(Boolean).sort()}
//           value={Array.isArray(filters.skills) ? filters.skills : (filters.skills ? [filters.skills] : [])}
//           onChange={(e, newVal) => setFilters(prev => ({ ...prev, skills: newVal }))}
//           renderInput={(params) => (
//             <TextField
//               {...params}
//               label="Skills"
//               size="small"
//               placeholder="All Skills"
//               fullWidth
//             />
//           )}
//         />
//       </Grid>

//       {/* Row 3: Location Filters */}
//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>Country</InputLabel>
//           <Select
//             value={filters.country}
//             label="Country"
//             onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value }))}
//           >
//             <MenuItem value="">All Countries</MenuItem>
//             {countryOptions.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>State</InputLabel>
//           <Select
//             value={filters.state}
//             label="State"
//             onChange={(e) => setFilters(prev => ({ ...prev, state: e.target.value }))}
//           >
//             <MenuItem value="">All States</MenuItem>
//             {stateOptions.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>

//       <Grid item xs={12} md={3}>
//         <FormControl fullWidth size="small">
//           <InputLabel>City</InputLabel>
//           <Select
//             value={filters.city}
//             label="City"
//             onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
//           >
//             <MenuItem value="">All Cities</MenuItem>
//             {cityOptions.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
//           </Select>
//         </FormControl>
//       </Grid>
 
//     </Grid>
//   </Card>
// </Collapse>

//           </CardContent>
//         </Card>

//         {/* Employee Count */}
//         <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//           Showing {filteredEmployees.length} of {employees.length} employees
//         </Typography>

//         {/* Employee Table */}
//         <Card>
//           <TableContainer component={Paper}>
//             <Table size="small">
//               <TableHead>
//                 <TableRow>
//                   <TableCell>Employee</TableCell>
//                   <TableCell>Employee ID</TableCell>
//                   <TableCell>Designation</TableCell>
//                   <TableCell>Department</TableCell>
//                   <TableCell>Email</TableCell>
//                   <TableCell>Phone</TableCell>
//                   <TableCell>Experience</TableCell>
//                   <TableCell align="center">Actions</TableCell>
//                 </TableRow>
//               </TableHead>
//               <TableBody>
//                 {filteredEmployees
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((employee) => (
//                     <TableRow key={employee.employee_id || employee.employeeId}>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
//                             {(employee.emp_name || employee.name || 'U').charAt(0)}
//                           </Avatar>
//                           <Typography variant="body2">
//                             {employee.emp_name || employee.name || '—'}
//                           </Typography>
//                         </Box>
//                       </TableCell>
//                       <TableCell>
//                         <Chip
//                           label={(employee.employee_id || employee.employeeId || 'N/A').toString().substring(0, 12)}
//                           size="small"
//                           variant="outlined"
//                         />
//                       </TableCell>
//                       <TableCell>{employee.emp_designation || employee.designation || '—'}</TableCell>
//                       <TableCell>{employee.emp_category || employee.department || '—'}</TableCell>
//                       <TableCell>{employee.emp_cemail || employee.primaryEmail || '—'}</TableCell>
//                       <TableCell>{employee.emp_pmob || employee.primaryPhone || '—'}</TableCell>
//                       <TableCell>{employee.emp_exp || 0} years</TableCell>
//                       <TableCell align="center">
//                         <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
//                           <IconButton onClick={() => handleView(employee)} size="small" title="View">
//                             <Visibility fontSize="small" />
//                           </IconButton>
//                           {canEdit && (
//                             <IconButton onClick={() => handleEdit(employee)} size="small" title="Edit">
//                               <Edit fontSize="small" />
//                             </IconButton>
//                           )}
//                           {canCreate && (
//                             <IconButton onClick={() => handleDelete(employee.employee_id || employee.employeeId, fetchEmployees)} size="small" color="error" title="Delete">
//                               <Delete fontSize="small" />
//                             </IconButton>
//                           )}
//                         </Box>
//                       </TableCell>
//                     </TableRow>
//                   ))}
//                 {filteredEmployees.length === 0 && (
//                   <TableRow>
//                     <TableCell colSpan={8} align="center">
//                       No employees match the current filters.
//                     </TableCell>
//                   </TableRow>
//                 )}
//               </TableBody>
//             </Table>
//           </TableContainer>

//           <TablePagination
//             component="div"
//             count={filteredEmployees.length}
//             page={page}
//             onPageChange={(e, newPage) => setPage(newPage)}
//             rowsPerPage={rowsPerPage}
//             onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
//             rowsPerPageOptions={[5, 10, 25, 50]}
//             size="small"
//           />
//         </Card>

//         {/* Add / Edit Employee Dialog */}
//         <Dialog
//           open={openDialog}
//           onClose={handleCloseDialog}
//           maxWidth="lg"
//           fullWidth
//         >
//           <DialogTitle>
//             <Box display="flex" alignItems="center" justifyContent="space-between">
//               <Typography variant="h6">{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</Typography>
//               <IconButton onClick={handleCloseDialog} size="small">
//                 <Clear />
//               </IconButton>
//             </Box>
//           </DialogTitle>

//           <form onSubmit={handleSubmit}>
//             <DialogContent dividers>
//               {error && (
//                 <Alert severity="error" sx={{ mb: 2 }}>
//                   {error}
//                 </Alert>
//               )}

//               <Stepper activeStep={activeTab} alternativeLabel sx={{ mb: 3 }}>
//                 {tabConfig.map((tab, idx) => (
//                   <Step key={tab.label} completed={isTabCompleted(idx)}>
//                     <StepLabel>{tab.label}</StepLabel>
//                   </Step>
//                 ))}
//               </Stepper>

//               <Box sx={{ minHeight: 320 }}>
//                 {renderTabContent()}
//               </Box>
//             </DialogContent>

//             <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
//               <Box>
//                 <Button onClick={handlePrevTab} startIcon={<NavigateBefore />} disabled={activeTab === 0}>
//                   Previous
//                 </Button>
//               </Box>

//               <Box sx={{ display: 'flex', gap: 1 }}>
//                 <Button onClick={handleCloseDialog}>Cancel</Button>

//                 {activeTab < tabConfig.length - 1 ? (
//                   <Button onClick={handleNextTab} variant="contained" endIcon={<NavigateNext />}>
//                     Next
//                   </Button>
//                 ) : (
//                   <Button type="submit" variant="contained" disabled={loading}>
//                     {loading ? 'Saving...' : (editingEmployee ? 'Update Employee' : 'Create Employee')}
//                   </Button>
//                 )}
//               </Box>
//             </DialogActions>
//           </form>
//         </Dialog>

//         {/* View Employee Dialog (re-used) */}
//         <Dialog
//           open={openViewDialog}
//           onClose={() => setOpenViewDialog(false)}
//           maxWidth="md"
//           fullWidth
//         >
//           <DialogTitle>
//             <Box display="flex" alignItems="center" justifyContent="space-between">
//               <Typography variant="h6">Employee Details</Typography>
//               <IconButton onClick={() => setOpenViewDialog(false)} size="small">
//                 <Clear />
//               </IconButton>
//             </Box>
//           </DialogTitle>
//           <DialogContent dividers>
//             {renderEmployeeDetails()}
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
//           </DialogActions>
//         </Dialog>
//       </Box>
//     </LocalizationProvider>
//   );
// };

// export default Employees;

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
  FormHelperText,
  Stepper,
  Step,
  StepLabel,
  Collapse,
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
  NavigateNext,
  NavigateBefore,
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
  const [fieldErrors, setFieldErrors] = useState({});
  const [mobileNumbers, setMobileNumbers] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  
  // Enhanced filters state with all necessary fields
  const [filters, setFilters] = useState({
    designation: '',
    department: '',
    gender: '',
    bloodGroup: '',
    maritalStatus: '',
    country: '',
    state: '',
    city: '',
    skills: [],
    emp_name: '',
    emp_experience: ''
  });

  // Derived options for filters from employee data
  const designationOptions = Array.from(new Set(
    employees.map(e => e.emp_designation || e.designation || '').filter(Boolean)
  )).sort();

  const departmentOptions = Array.from(new Set(
    employees.map(e => e.emp_category || e.department || '').filter(Boolean)
  )).sort();

  const bloodGroupOptions = Array.from(new Set(
    employees.map(e => e.emp_bgp || e.bloodGroup || '').filter(Boolean)
  )).sort();

  const maritalStatusOptions = Array.from(new Set(
    employees.map(e => e.maritalStatus || '').filter(Boolean)
  )).sort();

  const countryOptions = Array.from(new Set(
    employees.map(e => e.country || '').filter(Boolean)
  )).sort();

  const stateOptions = Array.from(new Set(
    employees.map(e => e.state || '').filter(Boolean)
  )).sort();

  const cityOptions = Array.from(new Set(
    employees.map(e => e.city || '').filter(Boolean)
  )).sort();

  const skillsOptions = Array.from(new Set(
    employees.flatMap(e => Array.isArray(e.skills) ? e.skills : 
      (typeof e.skills === 'string' ? e.skills.split(',').map(s => s.trim()) : []))
      .filter(Boolean)
  )).sort();

  // Enhanced form data with validation
  const [formData, setFormData] = useState({
    // Personal Information (Tab 0) - Required
    emp_name: '',
    employeeId: '',
    emp_dob: null,
    emp_bgp: '',
    gender: '',
    maritalStatus: '',
    parentName: '',
    
    // Contact Information (Tab 1) - Required
    emp_pmob: '',
    emp_cemail: '',
    emp_pemail: '',
    emp_cmob: '',
    emp_address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',

    // Professional Information (Tab 2) - Required
    emp_designation: '',
    emp_category: '',
    joinDate: null,
    emp_exp: 0,
    salary: '',
    per_hours: 0,
    skills: [],

    // Financial Information (Tab 3) - Optional
    bankAccount: '',
    ifscCode: '',
    unique_identification_number: '',
    ssn_no: '',

    // Emergency Contact (Tab 4) - Required
    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: ''
  });

  // Tab configuration with required fields
  const tabConfig = [
    {
      label: 'Personal Info',
      required: ['emp_name', 'employeeId', 'emp_dob', 'emp_bgp', 'gender', 'parentName']
    },
    {
      label: 'Contact Info', 
      required: ['emp_pmob', 'emp_cemail', 'emp_address', 'city', 'state', 'country']
    },
    {
      label: 'Professional Info',
      required: ['emp_designation', 'emp_category', 'joinDate', 'emp_exp', 'salary']
    },
    {
      label: 'Financial Info',
      required: [] // Optional tab
    },
    {
      label: 'Emergency Contact',
      required: ['emergencyName', 'emergencyRelation', 'emergencyPhone']
    }
  ];

  // Clear all filters function - FIXED
  const clearAllFilters = () => {
    setSearchTerm('');
    setFilters({
      designation: '',
      department: '',
      gender: '',
      bloodGroup: '',
      maritalStatus: '',
      country: '',
      state: '',
      city: '',
      skills: [], // Changed from '' to []
      emp_name: '',
      emp_experience: ''
    });
    setPage(0);
    // Force re-render filtered employees
    setFilteredEmployees(employees);
  };

  // Mobile number limits by professional designation
  const mobileNumberLimits = {
    'Software Engineer': 2,
    'Senior Software Engineer': 3,
    'Team Lead': 4,
    'Project Manager': 5,
    'HR Manager': 3,
    'Admin': 2,
    'CEO': 10,
    'Default': 2
  };

  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhoneNumber = (phone) => {
    const phoneRegex = /^[0-9]{10,15}$/;
    return phoneRegex.test(phone);
  };

  // FIXED: Input validation to allow only letters and spaces for names
  const validateName = (value) => {
    return value.replace(/[^a-zA-Z\s]/g, '');
  };

  // FIXED: Input validation for alternative email to allow only numbers
  const validateNumericInput = (value) => {
    return value.replace(/[^0-9]/g, '');
  };

  const validateCurrentTab = () => {
    const currentTabConfig = tabConfig[activeTab];
    const errors = {};
    let isValid = true;

    currentTabConfig.required.forEach(field => {
      const value = formData[field];
      if (!value || value === '' || (Array.isArray(value) && value.length === 0)) {
        errors[field] = 'This field is required';
        isValid = false;
      }
    });

    // Additional validations
    if (activeTab === 0) { // Personal Info
      if (formData.emp_name && formData.emp_name.length < 2) {
        errors.emp_name = 'Name must be at least 2 characters';
        isValid = false;
      }
    }

    if (activeTab === 1) { // Contact Info
      // FIXED: Primary email validation (emp_cemail should be primary)
      if (formData.emp_cemail && !validateEmail(formData.emp_cemail)) {
        errors.emp_cemail = 'Please enter a valid email';
        isValid = false;
      }
      if (formData.emp_pemail && !validateEmail(formData.emp_pemail)) {
        errors.emp_pemail = 'Please enter a valid email';
        isValid = false;
      }
      if (formData.emp_pmob && !validatePhoneNumber(formData.emp_pmob)) {
        errors.emp_pmob = 'Please enter a valid phone number (10-15 digits)';
        isValid = false;
      }
      if (formData.emp_cmob && !validatePhoneNumber(formData.emp_cmob)) {
        errors.emp_cmob = 'Please enter a valid phone number (10-15 digits)';
        isValid = false;
      }

      // Check mobile number limit
      const designation = formData.emp_designation || 'Default';
      const limit = mobileNumberLimits[designation] || mobileNumberLimits['Default'];
      const currentMobileCount = [formData.emp_pmob, formData.emp_cmob].filter(phone => phone).length;
      
      if (currentMobileCount > limit) {
        errors.mobileLimit = `Maximum ${limit} mobile numbers allowed for ${designation}`;
        isValid = false;
      }
    }

    if (activeTab === 4) { // Emergency Contact
      if (formData.emergencyPhone && !validatePhoneNumber(formData.emergencyPhone)) {
        errors.emergencyPhone = 'Please enter a valid phone number (10-15 digits)';
        isValid = false;
      }
    }

    setFieldErrors(errors);
    return isValid;
  };

  const handleNextTab = () => {
    if (validateCurrentTab()) {
      if (activeTab < tabConfig.length - 1) {
        setActiveTab(activeTab + 1);
      }
    }
  };

  const handlePrevTab = () => {
    if (activeTab > 0) {
      setActiveTab(activeTab - 1);
    }
  };

  const isTabCompleted = (tabIndex) => {
    const currentTabConfig = tabConfig[tabIndex];
    return currentTabConfig.required.every(field => {
      const value = formData[field];
      return value && value !== '' && (!Array.isArray(value) || value.length > 0);
    });
  };

  // Predefined options
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say'];
  const maritalStatusSelectOptions = ['Single', 'Married', 'Divorced', 'Widowed'];
  const emergencyRelations = ['Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Other'];
  
  // FIXED: Changed skills to categories as per requirement
  const categoryOptions = [
    'Engineer1', 'Engineer2', 'Engineer3', 'Engineer4', 'Engineer5', 
    'Engineer6', 'Engineer7', 'Engineer8', 'Engineer9', 'Engineer10'
  ];
  
  // FIXED: Added dropdown options for designation and department
  const designationSelectOptions = [
    'Software Engineer', 'Senior Software Engineer', 'Team Lead', 
    'Project Manager', 'HR Manager', 'Admin', 'CEO', 'Data Analyst',
    'UI/UX Designer', 'DevOps Engineer', 'Quality Assurance'
  ];

  const departmentSelectOptions = [
    'Engineering', 'Human Resources', 'Finance', 'Operations', 
    'Marketing', 'Sales', 'IT', 'Administration'
  ];

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Enhanced filter effect with proper string handling and null checks - FIXED
  useEffect(() => {
    let filtered = employees;

    // Search term filter (global search)
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(emp => {
        const searchFields = [
          emp.emp_name || emp.name || '',
          emp.emp_designation || emp.designation || '',
          emp.emp_category || emp.department || '',
          emp.gender || '',
          String(emp.emp_exp || 0),
          emp.emp_cemail || emp.primaryEmail || '',
          emp.emp_pmob || emp.primaryPhone || '',
          emp.employeeId || emp.employee_id || '',
          emp.city || '',
          emp.state || '',
          emp.country || ''
        ];
        
        return searchFields.some(field => 
          String(field).toLowerCase().includes(searchLower)
        );
      });
    }

    // Name filter (substring search)
    if (filters.emp_name && filters.emp_name.trim()) {
      const nameFilter = filters.emp_name.toLowerCase();
      filtered = filtered.filter(emp => 
        String(emp.emp_name || emp.name || '').toLowerCase().includes(nameFilter)
      );
    }

    // Designation filter (exact match)
    if (filters.designation) {
      filtered = filtered.filter(emp => 
        (emp.emp_designation || emp.designation || '') === filters.designation
      );
    }

    // Department filter (exact match)
    if (filters.department) {
      filtered = filtered.filter(emp => 
        (emp.emp_category || emp.department || '') === filters.department
      );
    }

    // Gender filter (exact match)
    if (filters.gender) {
      filtered = filtered.filter(emp => 
        (emp.gender || '') === filters.gender
      );
    }

    // Blood Group filter (exact match)
    if (filters.bloodGroup) {
      filtered = filtered.filter(emp => 
        (emp.emp_bgp || emp.bloodGroup || '') === filters.bloodGroup
      );
    }

    // Marital Status filter (exact match)
    if (filters.maritalStatus) {
      filtered = filtered.filter(emp => 
        (emp.maritalStatus || '') === filters.maritalStatus
      );
    }

    // Country filter (exact match)
    if (filters.country) {
      filtered = filtered.filter(emp => 
        (emp.country || '') === filters.country
      );
    }

    // State filter (exact match)
    if (filters.state) {
      filtered = filtered.filter(emp => 
        (emp.state || '') === filters.state
      );
    }

    // City filter (exact match)
    if (filters.city) {
      filtered = filtered.filter(emp => 
        (emp.city || '') === filters.city
      );
    }

    // FIXED: Skills filter (supports filters.skills as array)
    if (filters.skills && Array.isArray(filters.skills) && filters.skills.length > 0) {
      filtered = filtered.filter(emp => {
        const empSkills = Array.isArray(emp.skills)
          ? emp.skills
          : (typeof emp.skills === 'string' ? emp.skills.split(',').map(s => s.trim()) : []);

        return filters.skills.some(filterSkill => {
          if (!filterSkill) return false;
          const fs = String(filterSkill).toLowerCase();
          return empSkills.some(es => String(es).toLowerCase().includes(fs));
        });
      });
    }

    // Experience filter (range-based)
    if (filters.emp_experience) {
      filtered = filtered.filter(emp => {
        const experience = Number(emp.emp_exp || 0);
        switch (filters.emp_experience) {
          case '0-1':
            return experience >= 0 && experience <= 1;
          case '1-3':
            return experience > 1 && experience <= 3;
          case '3-5':
            return experience > 3 && experience <= 5;
          case '5+':
            return experience > 5;
          default:
            return true;
        }
      });
    }

    setFilteredEmployees(filtered);
    setPage(0); // Reset to first page when filters change
  }, [employees, searchTerm, filters]);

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
    employeeId: emp.employeeid || '',
    name: emp.name || emp.emp_name || '',
    dateOfBirth: emp.dateofbirth || emp.emp_dob || null,
    bloodGroup: emp.bloodgroup || emp.emp_bgp || '',
    gender: emp.gender || '',
    maritalStatus: emp.maritalstatus || '',
    parentName: emp.parentname || '',
    primaryPhone: emp.primaryphone || emp.emp_pmob || '',
    primaryEmail: emp.primaryemail || emp.emp_cemail || '', // FIXED: Primary email priority
    altPhone: emp.altphone || emp.emp_cmob || '',
    altEmail: emp.altemail || emp.emp_pemail || '', // Alternative email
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
      setError(''); // Clear previous errors
      const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
      const normalized = response.data.map(normalizeEmployee);
      setEmployees(normalized);
    } catch (error) {
      setError('Failed to fetch employees. Please try again.');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAuthToken = () => sessionStorage.getItem('token') || localStorage.getItem('token') || null;
  const getCurrentUser = () => {
    try {
      const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };

  // FIXED: Delete function with proper error handling
  const handleDelete = async (employeeId) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;

    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        setError('Not authenticated. Please login again.');
        return;
      }

      const currentUser = getCurrentUser();
      if (currentUser && currentUser.role && currentUser.role.toLowerCase() !== 'admin') {
        setError('You do not have permission to delete employees.');
        return;
      }

      const response = await axios.delete(
        `https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${employeeId}`,
        {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response?.data?.success || response.status === 200) {
        alert('Employee deleted successfully');
        await fetchEmployees(); // Refresh the list
      } else {
        setError('Failed to delete employee');
      }
    } catch (error) {
      console.error('Delete error:', error);
      const msg = error?.response?.data?.error || error?.message || 'Failed to delete employee';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // FIXED: Submit validation - check all required fields before allowing submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if all required tabs are completed
    const incompleteTab = tabConfig.findIndex((tab, index) => {
      return tab.required.some(field => {
        const value = formData[field];
        return !value || value === '' || (Array.isArray(value) && value.length === 0);
      });
    });

    if (incompleteTab !== -1) {
      setActiveTab(incompleteTab);
      setError(`Please complete all required fields in ${tabConfig[incompleteTab].label}`);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const toISO = (d) => {
        if (!d) return null;
        const dt = d instanceof Date ? d : new Date(d);
        if (isNaN(dt)) return null;
        return dt.toISOString();
      };

      const salaryStr = (formData.salary !== undefined && formData.salary !== null && formData.salary !== '')
        ? (typeof formData.salary === 'number' ? formData.salary.toFixed(2) : Number(String(formData.salary).replace(/[^0-9.\-]/g, '')).toFixed(2))
        : null;

      const submitData = {
        emp_name: formData.emp_name || '',
        emp_cemail: formData.emp_cemail || '', // FIXED: Primary email
        emp_pemail: formData.emp_pemail || '', // Alternative email
        emp_dob: toISO(formData.emp_dob),
        emp_address: formData.emp_address || '',
        emp_designation: formData.emp_designation || '',
        emp_exp: Number(formData.emp_exp) || 0,
        emp_bgp: formData.emp_bgp || '',
        per_hours: Number(formData.per_hours) || 0,
        emp_category: formData.emp_category || '',
        emp_pmob: formData.emp_pmob || '',
        emp_cmob: formData.emp_cmob || '',
        joindate: toISO(formData.joinDate),
        salary: salaryStr,
        bankaccount: formData.bankAccount || '',
        ifsccode: formData.ifscCode || '',
        unique_identification_number: formData.unique_identification_number || '',
        ssn_no: formData.ssn_no || '',
        emergencyname: formData.emergencyName || '',
        emergencyrelation: formData.emergencyRelation || '',
        emergencyphone: formData.emergencyPhone || '',
        employeeId: formData.employeeId || '',
        gender: formData.gender || '',
        maritalStatus: formData.maritalStatus || '',
        parentName: formData.parentName || '',
        city: formData.city || '',
        state: formData.state || '',
        country: formData.country || '',
        postalCode: formData.postalCode || '',
        skills: Array.isArray(formData.skills) ? formData.skills : []
      };

      const token = sessionStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      if (editingEmployee) {
        const url = `https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${editingEmployee.employee_id}`;
        await axios.put(url, submitData, { headers });
        alert('Employee updated successfully');
      } else {
        await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/employees', submitData, { headers });
        alert('Employee created successfully');
      }

      setOpenDialog(false);
      setEditingEmployee(null);
      resetForm();
      await fetchEmployees();
    } catch (err) {
      console.error('Submit error:', err, err?.response?.data);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to save employee';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear field error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setFormData({
      emp_name: employee.emp_name || '',
      emp_cemail: employee.emp_cemail || '', // Primary email
      emp_pemail: employee.emp_pemail || '', // Alternative email
      emp_dob: employee.emp_dob ? new Date(employee.emp_dob) : null,
      emp_address: employee.emp_address || '',
      emp_designation: employee.emp_designation || '',
      emp_exp: employee.emp_exp || 0,
      emp_bgp: employee.emp_bgp || '',
      per_hours: employee.per_hours || 0,
      emp_category: employee.emp_category || '',
      emp_pmob: employee.emp_pmob || '',
      emp_cmob: employee.emp_cmob || '',
      employeeId: employee.employeeId || '',
      gender: employee.gender || '',
      maritalStatus: employee.maritalStatus || '',
      parentName: employee.parentName || '',
      city: employee.city || '',
      state: employee.state || '',
      country: employee.country || '',
      postalCode: employee.postalCode || '',
      joinDate: employee.joinDate ? new Date(employee.joinDate) : null,
      salary: employee.salary || '',
      bankAccount: employee.bankAccount || '',
      ifscCode: employee.ifscCode || '',
      unique_identification_number: employee.unique_identification_number || '',
      ssn_no: employee.ssn_no || '',
      emergencyName: employee.emergencyName || '',
      emergencyRelation: employee.emergencyRelation || '',
      emergencyPhone: employee.emergencyPhone || '',
      skills: employee.skills || []
    });
    setActiveTab(0); // Start from first tab
    setOpenDialog(true);
  };

  // FIXED: View function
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
                  <strong>Employee ID:</strong> {emp.employeeId || emp.employee_id || 'N/A'}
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
                  <strong>Primary Email:</strong> {emp.emp_cemail || emp.primaryEmail || 'N/A'}
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Primary Phone:</strong> {emp.emp_pmob || emp.primaryPhone || 'N/A'}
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
              <ListItem>
                <ListItemText
                  primary="Alternative Email"
                  secondary={emp.emp_pemail || emp.altEmail || 'N/A'}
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
                  secondary={emp.salary ? `${parseFloat(emp.salary).toLocaleString()}` : 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Per Hour Charge"
                  secondary={emp.per_hours ? `${emp.per_hours}/hr` : 'N/A'}
                />
              </ListItem>
              <ListItem>
                <ListItemText
                  primary="Category"
                  secondary={emp.emp_category || emp.department || 'N/A'}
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
      emp_name: '',
      employeeId: '',
      emp_dob: null,
      emp_bgp: '',
      gender: '',
      maritalStatus: '',
      parentName: '',
      emp_pmob: '',
      emp_cemail: '',
      emp_pemail: '',
      emp_cmob: '',
      emp_address: '',
      city: '',
      state: '',
      country: '',
      postalCode: '',
      emp_designation: '',
      emp_category: '',
      joinDate: null,
      emp_exp: 0,
      salary: '',
      per_hours: 0,
      skills: [],
      bankAccount: '',
      ifscCode: '',
      unique_identification_number: '',
      ssn_no: '',
      emergencyName: '',
      emergencyRelation: '',
      emergencyPhone: ''
    });
    setFieldErrors({});
    setActiveTab(0);
    setError('');
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingEmployee(null);
    resetForm();
  };

  const handleExportCSV = () => {
    const csvContent = [
      ['Name', 'ID', 'Designation', 'Department', 'Primary Email', 'Alternative Email', 'Experience', 'Primary Phone', 'Category'],
      ...filteredEmployees.map(emp => [
        emp.emp_name || emp.name || '',
        emp.employee_id || emp.employeeId || '',
        emp.emp_designation || emp.designation || '',
        emp.emp_category || emp.department || '',
        emp.emp_cemail || emp.primaryEmail || '',
        emp.emp_pemail || emp.altEmail || '',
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

  // FIXED: Tab content renderer with improved layout and proper field handling
  const renderTabContent = () => {
    const currentDesignation = formData.emp_designation || 'Default';
    const mobileLimit = mobileNumberLimits[currentDesignation] || mobileNumberLimits['Default'];

    switch (activeTab) {
      case 0: // Personal Information
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Full Name *"
                value={formData.emp_name}
                onChange={(e) => {
                  const onlyLetters = validateName(e.target.value);
                  handleInputChange('emp_name', onlyLetters);
                }}
                error={!!fieldErrors.emp_name}
                helperText={fieldErrors.emp_name || "Only letters and spaces allowed"}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Employee ID *"
                value={formData.employeeId}
                onChange={(e) => handleInputChange('employeeId', e.target.value)}
                error={!!fieldErrors.employeeId}
                helperText={fieldErrors.employeeId}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <DatePicker
                label="Date of Birth *"
                value={formData.emp_dob}
                onChange={(newValue) => handleInputChange('emp_dob', newValue)}
                renderInput={(params) => (
                  <TextField 
                    {...params} 
                    fullWidth 
                    size="small"
                    error={!!fieldErrors.emp_dob}
                    helperText={fieldErrors.emp_dob}
                    required
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small" error={!!fieldErrors.emp_bgp} required>
                <InputLabel>Blood Group *</InputLabel>
                <Select
                  value={formData.emp_bgp}
                  onChange={(e) => handleInputChange('emp_bgp', e.target.value)}
                  label="Blood Group *"
                >
                  {bloodGroups.map(group => (
                    <MenuItem key={group} value={group}>{group}</MenuItem>
                  ))}
                </Select>
                {fieldErrors.emp_bgp && <FormHelperText>{fieldErrors.emp_bgp}</FormHelperText>}
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small" error={!!fieldErrors.gender} required>
                <InputLabel>Gender *</InputLabel>
                <Select
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  label="Gender *"
                >
                  {genderOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </Select>
                {fieldErrors.gender && <FormHelperText>{fieldErrors.gender}</FormHelperText>}
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Marital Status</InputLabel>
                <Select
                  value={formData.maritalStatus}
                  onChange={(e) => handleInputChange('maritalStatus', e.target.value)}
                  label="Marital Status"
                >
                  {maritalStatusSelectOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Parent/Guardian Name *"
                value={formData.parentName}
                onChange={(e) => {
                  const onlyLetters = validateName(e.target.value);
                  handleInputChange('parentName', onlyLetters);
                }}
                error={!!fieldErrors.parentName}
                helperText={fieldErrors.parentName || "Only letters and spaces allowed"}
                required
              />
            </Grid>
          </Grid>
        );

      case 1: // Contact Information
        return (
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Alert severity="info" sx={{ mb: 2 }}>
                Mobile Number Limit: {mobileLimit} numbers allowed for {currentDesignation}
              </Alert>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Primary Phone *"
                value={formData.emp_pmob}
                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
                onChange={(e) => {
                  const numericValue = validateNumericInput(e.target.value);
                  handleInputChange('emp_pmob', numericValue);
                }}
                error={!!fieldErrors.emp_pmob}
                helperText={fieldErrors.emp_pmob || "Only numbers allowed"}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Alternative Phone"
                value={formData.emp_cmob}
                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
                onChange={(e) => {
                  const numericValue = validateNumericInput(e.target.value);
                  handleInputChange('emp_cmob', numericValue);
                }}
                error={!!fieldErrors.emp_cmob}
                helperText={fieldErrors.emp_cmob || "Only numbers allowed"}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Primary Email *"
                type="email"
                value={formData.emp_cemail}
                onChange={(e) => handleInputChange('emp_cemail', e.target.value)}
                error={!!fieldErrors.emp_cemail}
                helperText={fieldErrors.emp_cemail}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Alternative Email"
                type="email"
                value={formData.emp_pemail}
                onChange={(e) => handleInputChange('emp_pemail', e.target.value)}
                error={!!fieldErrors.emp_pemail}
                helperText={fieldErrors.emp_pemail}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Address *"
                multiline
                rows={2}
                value={formData.emp_address}
                onChange={(e) => handleInputChange('emp_address', e.target.value)}
                error={!!fieldErrors.emp_address}
                helperText={fieldErrors.emp_address}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="City *"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                error={!!fieldErrors.city}
                helperText={fieldErrors.city}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="State *"
                value={formData.state}
                onChange={(e) => handleInputChange('state', e.target.value)}
                error={!!fieldErrors.state}
                helperText={fieldErrors.state}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Country *"
                value={formData.country}
                onChange={(e) => handleInputChange('country', e.target.value)}
                error={!!fieldErrors.country}
                helperText={fieldErrors.country}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Postal Code"
                value={formData.postalCode}
                onChange={(e) => handleInputChange('postalCode', e.target.value)}
              />
            </Grid>
            {fieldErrors.mobileLimit && (
              <Grid item xs={12}>
                <Alert severity="error">
                  {fieldErrors.mobileLimit}
                </Alert>
              </Grid>
            )}
          </Grid>
        );

      case 2: // Professional Information - FIXED
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small" error={!!fieldErrors.emp_designation} required>
                <InputLabel>Designation *</InputLabel>
                <Select
                  value={formData.emp_designation}
                  onChange={(e) => handleInputChange('emp_designation', e.target.value)}
                  label="Designation *"
                >
                  {designationSelectOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </Select>
                {fieldErrors.emp_designation && <FormHelperText>{fieldErrors.emp_designation}</FormHelperText>}
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small" error={!!fieldErrors.emp_category} required>
                <InputLabel>Department *</InputLabel>
                <Select
                  value={formData.emp_category}
                  onChange={(e) => handleInputChange('emp_category', e.target.value)}
                  label="Department *"
                >
                  {departmentSelectOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </Select>
                {fieldErrors.emp_category && <FormHelperText>{fieldErrors.emp_category}</FormHelperText>}
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <DatePicker
                label="Join Date *"
                value={formData.joinDate}
                onChange={(newValue) => handleInputChange('joinDate', newValue)}
                renderInput={(params) => (
                  <TextField 
                    {...params} 
                    fullWidth 
                    size="small"
                    error={!!fieldErrors.joinDate}
                    helperText={fieldErrors.joinDate}
                    required
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Experience (Years) *"
                type="number"
                value={formData.emp_exp}
                onChange={(e) => handleInputChange('emp_exp', parseInt(e.target.value) || 0)}
                error={!!fieldErrors.emp_exp}
                helperText={fieldErrors.emp_exp}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Salary *"
                type="number"
                value={formData.salary}
                onChange={(e) => handleInputChange('salary', e.target.value)}
                error={!!fieldErrors.salary}
                helperText={fieldErrors.salary}
                InputProps={{
                  startAdornment: <Typography variant="body2" sx={{ mr: 1 }}>$</Typography>
                }}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Per Hour Charge"
                type="number"
                value={formData.per_hours}
                onChange={(e) => handleInputChange('per_hours', parseFloat(e.target.value) || 0)}
                InputProps={{
                  startAdornment: <Typography variant="body2" sx={{ mr: 1 }}>$</Typography>
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <Autocomplete
                multiple
                options={categoryOptions}
                value={formData.skills}
                onChange={(event, newValue) => handleInputChange('skills', newValue)}
                renderInput={(params) => (
                  <TextField {...params} label="Category" placeholder="Select Categories" size="small" />
                )}
                freeSolo
              />
            </Grid>
          </Grid>
        );

      case 3: // Financial Information (Optional) - FIXED to not show tick mark
        return (
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Alert severity="info">
                Financial information is optional and can be filled later.
              </Alert>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Bank Account Number"
                value={formData.bankAccount}
                onChange={(e) => handleInputChange('bankAccount', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="IFSC Code"
                value={formData.ifscCode}
                onChange={(e) => handleInputChange('ifscCode', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Unique ID Number (Aadhar/PAN)"
                value={formData.unique_identification_number}
                onChange={(e) => handleInputChange('unique_identification_number', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="SSN Number"
                value={formData.ssn_no}
                onChange={(e) => handleInputChange('ssn_no', e.target.value)}
              />
            </Grid>
          </Grid>
        );

      case 4: // Emergency Contact - FIXED duplication issue
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                label="Emergency Contact Name *"
                value={formData.emergencyName}
                onChange={(e) => {
                  const onlyLetters = validateName(e.target.value);
                  handleInputChange('emergencyName', onlyLetters);
                }}
                error={!!fieldErrors.emergencyName}
                helperText={fieldErrors.emergencyName || "Only letters and spaces allowed"}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small" error={!!fieldErrors.emergencyRelation} required>
                <InputLabel>Relationship *</InputLabel>
                <Select
                  value={formData.emergencyRelation}
                  onChange={(e) => handleInputChange('emergencyRelation', e.target.value)}
                  label="Relationship *"
                >
                  {emergencyRelations.map(relation => (
                    <MenuItem key={relation} value={relation}>{relation}</MenuItem>
                  ))}
                </Select>
                {fieldErrors.emergencyRelation && <FormHelperText>{fieldErrors.emergencyRelation}</FormHelperText>}
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                label="Emergency Contact Phone *"
                value={formData.emergencyPhone}
                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
                onChange={(e) => {
                  const val = validateNumericInput(e.target.value);
                  handleInputChange('emergencyPhone', val);
                }}
                error={!!fieldErrors.emergencyPhone}
                helperText={fieldErrors.emergencyPhone || "Only numbers allowed"}
                required
              />
            </Grid>
          </Grid>
        );

      default:
        return null;
    }
  };

  // FIXED: Modified isTabCompleted to not show tick for financial info unless filled
  const isTabCompletedFixed = (tabIndex) => {
    const currentTabConfig = tabConfig[tabIndex];
    
    // For financial info tab (index 3), only show completed if at least one field is filled
    if (tabIndex === 3) {
      return formData.bankAccount || formData.ifscCode || 
             formData.unique_identification_number || formData.ssn_no;
    }
    
    return currentTabConfig.required.every(field => {
      const value = formData[field];
      return value && value !== '' && (!Array.isArray(value) || value.length > 0);
    });
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* FIXED: Enhanced Action Bar with Working Filters */}
        <Card sx={{ mb: 2 }}>
          <CardContent sx={{ py: 2 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
                  }}
                />
              </Grid>

              <Grid item xs={12} md={8}>
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <Button 
                    size="small" 
                    startIcon={<FilterList />} 
                    variant={showFilters ? "contained" : "outlined"}
                    onClick={() => setShowFilters(prev => !prev)}
                  >
                    FILTERS {(() => {
                      const activeFilters = Object.entries(filters).filter(([key, value]) => {
                        if (Array.isArray(value)) return value.length > 0;
                        return value !== '';
                      }).length;
                      return activeFilters > 0 ? `(${activeFilters})` : '';
                    })()}
                  </Button>
                  <Button 
                    size="small" 
                    startIcon={<Clear />} 
                    variant="outlined" 
                    onClick={clearAllFilters}
                    disabled={searchTerm === '' && Object.entries(filters).every(([key, value]) => {
                      if (Array.isArray(value)) return value.length === 0;
                      return value === '';
                    })}
                  >
                    CLEAR
                  </Button>
                  <Button size="small" startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
                    EXPORT CSV
                  </Button>
                  {canCreate && (
                    <Button size="small" startIcon={<Add />} variant="contained" onClick={() => {
                      resetForm();
                      setOpenDialog(true);
                    }}>
                      ADD EMPLOYEE
                    </Button>
                  )}
                </Box>
              </Grid>
            </Grid>

            {/* FIXED: Collapsible Filters Panel */}
            <Collapse in={showFilters}>
              <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Advanced Filters
                </Typography>

                <Grid container spacing={2} alignItems="center">
                  {/* Row 1: Basic Filters */}
                  <Grid item xs={12} md={3}>
                    <Autocomplete
                      freeSolo
                      options={Array.from(new Set(employees.map(e => e.emp_name || e.name).filter(Boolean))).sort()}
                      value={filters.emp_name || ''}
                      onChange={(e, newVal) => setFilters(prev => ({ ...prev, emp_name: newVal || '' }))}
                      onInputChange={(e, newInput) => {
                        setFilters(prev => ({ ...prev, emp_name: newInput || '' }));
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Employee Name"
                          size="small"
                          fullWidth
                          placeholder="All Employees"
                        />
                      )}
                    />
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Designation</InputLabel>
                      <Select
                        value={filters.designation}
                        label="Designation"
                        onChange={(e) => setFilters(prev => ({ ...prev, designation: e.target.value }))}
                      >
                        <MenuItem value="">All Designations</MenuItem>
                        {designationOptions.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Department</InputLabel>
                      <Select
                        value={filters.department}
                        label="Department"
                        onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
                      >
                        <MenuItem value="">All Departments</MenuItem>
                        {departmentOptions.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Experience</InputLabel>
                      <Select
                        value={filters.emp_experience}
                        label="Experience"
                        onChange={(e) => setFilters(prev => ({ ...prev, emp_experience: e.target.value }))}
                      >
                        <MenuItem value="">All Experience</MenuItem>
                        <MenuItem value="0-1">0 - 1 years</MenuItem>
                        <MenuItem value="1-3">1 - 3 years</MenuItem>
                        <MenuItem value="3-5">3 - 5 years</MenuItem>
                        <MenuItem value="5+">5+ years</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  {/* Row 2: Personal Filters */}
                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Gender</InputLabel>
                      <Select
                        value={filters.gender}
                        label="Gender"
                        onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
                      >
                        <MenuItem value="">All Genders</MenuItem>
                        {genderOptions.map(g => <MenuItem key={g} value={g}>{g}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Blood Group</InputLabel>
                      <Select
                        value={filters.bloodGroup}
                        label="Blood Group"
                        onChange={(e) => setFilters(prev => ({ ...prev, bloodGroup: e.target.value }))}
                      >
                        <MenuItem value="">All Blood Groups</MenuItem>
                        {bloodGroupOptions.map(bg => <MenuItem key={bg} value={bg}>{bg}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Marital Status</InputLabel>
                      <Select
                        value={filters.maritalStatus}
                        label="Marital Status"
                        onChange={(e) => setFilters(prev => ({ ...prev, maritalStatus: e.target.value }))}
                      >
                        <MenuItem value="">All Status</MenuItem>
                        {maritalStatusOptions.map(ms => <MenuItem key={ms} value={ms}>{ms}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <Autocomplete
                      multiple
                      freeSolo
                      options={categoryOptions}
                      value={Array.isArray(filters.skills) ? filters.skills : []}
                      onChange={(e, newVal) => setFilters(prev => ({ ...prev, skills: newVal }))}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Category"
                          size="small"
                          placeholder="All Categories"
                          fullWidth
                        />
                      )}
                    />
                  </Grid>

                  {/* Row 3: Location Filters */}
                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Country</InputLabel>
                      <Select
                        value={filters.country}
                        label="Country"
                        onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value }))}
                      >
                        <MenuItem value="">All Countries</MenuItem>
                        {countryOptions.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>State</InputLabel>
                      <Select
                        value={filters.state}
                        label="State"
                        onChange={(e) => setFilters(prev => ({ ...prev, state: e.target.value }))}
                      >
                        <MenuItem value="">All States</MenuItem>
                        {stateOptions.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>City</InputLabel>
                      <Select
                        value={filters.city}
                        label="City"
                        onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
                      >
                        <MenuItem value="">All Cities</MenuItem>
                        {cityOptions.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </Card>
            </Collapse>
          </CardContent>
        </Card>

        {/* Employee Count */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Showing {filteredEmployees.length} of {employees.length} employees
        </Typography>

        {/* FIXED: Employee Table with corrected headers */}
        <Card>
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Employee Name</TableCell>
                  <TableCell>Employee ID</TableCell>
                  <TableCell>Designation</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Primary Email</TableCell>
                  <TableCell>Primary Phone</TableCell>
                  <TableCell>Experience (Years)</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      Loading employees...
                    </TableCell>
                  </TableRow>
                ) : filteredEmployees
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((employee) => (
                    <TableRow key={employee.employee_id || employee.employeeId}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                            {(employee.emp_name || employee.name || 'U').charAt(0)}
                          </Avatar>
                          <Typography variant="body2">
                            {employee.emp_name || employee.name || '—'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={(employee.employee_id || employee.employeeId || 'N/A').toString().substring(0, 12)}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{employee.emp_designation || employee.designation || '—'}</TableCell>
                      <TableCell>{employee.emp_category || employee.department || '—'}</TableCell>
                      <TableCell>{employee.emp_cemail || employee.primaryEmail || '—'}</TableCell>
                      <TableCell>{employee.emp_pmob || employee.primaryPhone || '—'}</TableCell>
                      <TableCell>{employee.emp_exp || 0}</TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                          <IconButton 
                            onClick={() => handleView(employee)} 
                            size="small" 
                            title="View"
                            sx={{ color: 'primary.main' }}
                          >
                            <Visibility fontSize="small" />
                          </IconButton>
                          {canEdit && (
                            <IconButton 
                              onClick={() => handleEdit(employee)} 
                              size="small" 
                              title="Edit"
                              sx={{ color: 'warning.main' }}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          )}
                          {canCreate && (
                            <IconButton 
                              onClick={() => handleDelete(employee.employee_id || employee.employeeId)} 
                              size="small" 
                              color="error" 
                              title="Delete"
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                {!loading && filteredEmployees.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      No employees match the current filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={filteredEmployees.length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[5, 10, 25, 50]}
            size="small"
          />
        </Card>

        {/* FIXED: Add / Edit Employee Dialog with proper navigation */}
        <Dialog
          open={openDialog}
          onClose={handleCloseDialog}
          maxWidth="lg"
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</Typography>
              <IconButton onClick={handleCloseDialog} size="small">
                <Clear />
              </IconButton>
            </Box>
          </DialogTitle>

          <form onSubmit={handleSubmit}>
            <DialogContent dividers>
              {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              <Stepper activeStep={activeTab} alternativeLabel sx={{ mb: 3 }}>
                {tabConfig.map((tab, idx) => (
                  <Step key={tab.label} completed={isTabCompletedFixed(idx)}>
                    <StepLabel 
                      onClick={() => setActiveTab(idx)}
                      sx={{ cursor: 'pointer' }}
                    >
                      {tab.label}
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>

              <Box sx={{ minHeight: 320 }}>
                {renderTabContent()}
              </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
              <Box>
                <Button onClick={handlePrevTab} startIcon={<NavigateBefore />} disabled={activeTab === 0}>
                  Previous
                </Button>
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button onClick={handleCloseDialog}>Cancel</Button>

                {activeTab < tabConfig.length - 1 ? (
                  <Button onClick={handleNextTab} variant="contained" endIcon={<NavigateNext />}>
                    Next
                  </Button>
                ) : (
                  <Button type="submit" variant="contained" disabled={loading}>
                    {loading ? 'Saving...' : (editingEmployee ? 'Update Employee' : 'Create Employee')}
                  </Button>
                )}
              </Box>
            </DialogActions>
          </form>
        </Dialog>

        {/* FIXED: View Employee Dialog */}
        <Dialog
          open={openViewDialog}
          onClose={() => {
            setOpenViewDialog(false);
            setViewingEmployee(null);
          }}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Typography variant="h6">Employee Details</Typography>
              <IconButton onClick={() => {
                setOpenViewDialog(false);
                setViewingEmployee(null);
              }} size="small">
                <Clear />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent dividers>
            {renderEmployeeDetails()}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => {
              setOpenViewDialog(false);
              setViewingEmployee(null);
            }}>
              Close
            </Button>
            {canEdit && viewingEmployee && (
              <Button 
                variant="contained" 
                startIcon={<Edit />}
                onClick={() => {
                  setOpenViewDialog(false);
                  handleEdit(viewingEmployee);
                }}
              >
                Edit Employee
              </Button>
            )}
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default Employees;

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
//   Avatar,
//   IconButton,
//   Table,
//   TableBody,
//   TableCell,
//   TableContainer,
//   TableHead,
//   TableRow,
//   Paper,
//   TablePagination,
//   Alert,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   Autocomplete,
//   Tabs,
//   Tab,
//   List,
//   ListItem,
//   ListItemText,
//   Divider,
//   FormHelperText,
//   Stepper,
//   Step,
//   StepLabel,
//   Collapse,
// } from '@mui/material'; 
// import {
//   Add,
//   Search,
//   FilterList,
//   Clear,
//   FileDownload,
//   Visibility,
//   Edit,
//   Delete,
//   NavigateNext,
//   NavigateBefore,
// } from '@mui/icons-material'; 
// import { DatePicker } from '@mui/x-date-pickers/DatePicker';
// import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
// import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
// import axios from 'axios';
// import { useAuth } from '../context/AuthContext';

// const Employees = () => {
//   const [employees, setEmployees] = useState([]);
//   const [filteredEmployees, setFilteredEmployees] = useState([]);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [openDialog, setOpenDialog] = useState(false);
//   const [editingEmployee, setEditingEmployee] = useState(null);
//   const [page, setPage] = useState(0);
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const { user } = useAuth();
//   const [activeTab, setActiveTab] = useState(0);
//   const [fieldErrors, setFieldErrors] = useState({});
//   const [mobileNumbers, setMobileNumbers] = useState([]);
// const designationOptionsDerived = Array.from(new Set(employees.map(e => (e.emp_designation || e.designation || '')).filter(Boolean)));
//   const departmentOptionsDerived = Array.from(new Set(employees.map(e => (e.emp_category || e.department || '')).filter(Boolean)));

//   // Enhanced form data with validation
//   const [formData, setFormData] = useState({
//     // Personal Information (Tab 0) - Required
//     emp_name: '',
//     employeeId: '',
//     emp_dob: null,
//     emp_bgp: '',
//     gender: '',
//     maritalStatus: '',
//     parentName: '',
    
//     // Contact Information (Tab 1) - Required
//     emp_pmob: '',
//     emp_cemail: '',
//     emp_pemail: '',
//     emp_cmob: '',
//     emp_address: '',
//     city: '',
//     state: '',
//     country: '',
//     postalCode: '',

//     // Professional Information (Tab 2) - Required
//     emp_designation: '',
//     emp_category: '',
//     joinDate: null,
//     emp_exp: 0,
//     salary: '',
//     per_hours: 0,
//     skills: [],

//     // Financial Information (Tab 3) - Optional
//     bankAccount: '',
//     ifscCode: '',
//     unique_identification_number: '',
//     ssn_no: '',

//     // Emergency Contact (Tab 4) - Required
//     emergencyName: '',
//     emergencyRelation: '',
//     emergencyPhone: ''
//   });

//   // Tab configuration with required fields
//   const tabConfig = [
//     {
//       label: 'Personal Info',
//       required: ['emp_name', 'employeeId', 'emp_dob', 'emp_bgp', 'gender', 'parentName']
//     },
//     {
//       label: 'Contact Info', 
//       required: ['emp_pmob', 'emp_cemail', 'emp_address', 'city', 'state', 'country']
//     },
//     {
//       label: 'Professional Info',
//       required: ['emp_designation', 'emp_category', 'joinDate', 'emp_exp', 'salary']
//     },
//     {
//       label: 'Financial Info',
//       required: [] // Optional tab
//     },
//     {
//       label: 'Emergency Contact',
//       required: ['emergencyName', 'emergencyRelation', 'emergencyPhone']
//     }
//   ];
// const [showFilters, setShowFilters] = useState(false);
//    const [filters, setFilters] = useState({
//     designation: '',
//     department: '',
//     gender: '',  
//     emp_name:'',
//     emp_experience:''
//   });

//     const clearAllFilters = () => {
//     setSearchTerm('');
//     setFilters({
//       designation: '',
//       department: '',
//       gender: '',
//       bloodGroup: '',
//       maritalStatus: '',
//       country: '',
//       state: '',
//       city: '',
//       skills: ''
//     });
//   };
//   // Mobile number limits by professional designation
//   const mobileNumberLimits = {
//     'Software Engineer': 2,
//     'Senior Software Engineer': 3,
//     'Team Lead': 4,
//     'Project Manager': 5,
//     'HR Manager': 3,
//     'Admin': 2,
//     'CEO': 10,
//     'Default': 2
//   };

//   // Validation functions
//   const validateEmail = (email) => {
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     return emailRegex.test(email);
//   };

//   const validatePhoneNumber = (phone) => {
//     const phoneRegex = /^[0-9]{10,15}$/;
//     return phoneRegex.test(phone);
//   };

//   const validateCurrentTab = () => {
//     const currentTabConfig = tabConfig[activeTab];
//     const errors = {};
//     let isValid = true;

//     currentTabConfig.required.forEach(field => {
//       const value = formData[field];
//       if (!value || value === '' || (Array.isArray(value) && value.length === 0)) {
//         errors[field] = 'This field is required';
//         isValid = false;
//       }
//     });

//     // Additional validations
//     if (activeTab === 0) { // Personal Info
//       if (formData.emp_name && formData.emp_name.length < 2) {
//         errors.emp_name = 'Name must be at least 2 characters';
//         isValid = false;
//       }
//     }

//     if (activeTab === 1) { // Contact Info
//       if (formData.emp_cemail && !validateEmail(formData.emp_cemail)) {
//         errors.emp_cemail = 'Please enter a valid email';
//         isValid = false;
//       }
//       if (formData.emp_pemail && !validateEmail(formData.emp_pemail)) {
//         errors.emp_pemail = 'Please enter a valid email';
//         isValid = false;
//       }
//       if (formData.emp_pmob && !validatePhoneNumber(formData.emp_pmob)) {
//         errors.emp_pmob = 'Please enter a valid phone number (10-15 digits)';
//         isValid = false;
//       }
//       if (formData.emp_cmob && !validatePhoneNumber(formData.emp_cmob)) {
//         errors.emp_cmob = 'Please enter a valid phone number (10-15 digits)';
//         isValid = false;
//       }

//       // Check mobile number limit
//       const designation = formData.emp_designation || 'Default';
//       const limit = mobileNumberLimits[designation] || mobileNumberLimits['Default'];
//       const currentMobileCount = [formData.emp_pmob, formData.emp_cmob].filter(phone => phone).length;
      
//       if (currentMobileCount > limit) {
//         errors.mobileLimit = `Maximum ${limit} mobile numbers allowed for ${designation}`;
//         isValid = false;
//       }
//     }

//     if (activeTab === 4) { // Emergency Contact
//       if (formData.emergencyPhone && !validatePhoneNumber(formData.emergencyPhone)) {
//         errors.emergencyPhone = 'Please enter a valid phone number (10-15 digits)';
//         isValid = false;
//       }
//     }

//     setFieldErrors(errors);
//     return isValid;
//   };

//   const handleNextTab = () => {
//     if (validateCurrentTab()) {
//       if (activeTab < tabConfig.length - 1) {
//         setActiveTab(activeTab + 1);
//       }
//     }
//   };

//   const handlePrevTab = () => {
//     if (activeTab > 0) {
//       setActiveTab(activeTab - 1);
//     }
//   };

//   const isTabCompleted = (tabIndex) => {
//     const currentTabConfig = tabConfig[tabIndex];
//     return currentTabConfig.required.every(field => {
//       const value = formData[field];
//       return value && value !== '' && (!Array.isArray(value) || value.length > 0);
//     });
//   };

//   // Predefined options
//   const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
//   const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say'];
//   const maritalStatusOptions = ['Single', 'Married', 'Divorced', 'Widowed'];
//   const emergencyRelations = ['Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Other'];
//   const skillsOptions = [
//    'Engineer1','Engineer2','Engineer3','Engineer4','Engineer5',
//    'Engineer6','Engineer7','Engineer8','Engineer9','Engineer10',
//   ];
//   const designationOptions = [
//     'Software Engineer', 'Senior Software Engineer', 'Team Lead', 
//     'Project Manager', 'HR Manager', 'Admin', 'CEO'
//   ];

//   useEffect(() => {
//     fetchEmployees();
//   }, []);

//   // useEffect(() => {
//   //   const filtered = employees.filter(emp =>
//   //     (emp.emp_name || emp.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//   //     (emp.emp_designation || emp.designation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//   //     (emp.department || emp.department || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//   //     (emp.gender || emp.gender || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//   //     (emp.exp || emp.exp || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
//   //     (emp.emp_cemail || emp.primaryEmail || '').toLowerCase().includes(searchTerm.toLowerCase())
//   //   );
//   //   setFilteredEmployees(filtered);
//   // }, [employees, searchTerm]);

//     useEffect(() => {
//     const q = (u) =>
//       (u.emp_name || u.name || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_designation || u.designation || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.department || u.department || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.gender || u.gender || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (String(u.emp_exp || '') || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
//       (u.emp_cemail || u.primaryEmail || '').toString().toLowerCase().includes(searchTerm.toLowerCase());

//     let f = employees.filter(q);

//     // Apply designation filter (exact match if set)
//     if (filters.designation) {
//       f = f.filter(u => (u.emp_designation || u.designation || '') === filters.designation);
//     }

//     // Apply department filter
//     if (filters.department) {
//       f = f.filter(u => (u.emp_category || u.department || '') === filters.department);
//     }

//     // Apply gender filter
//     if (filters.gender) {
//       f = f.filter(u => (u.gender || '') === filters.gender);
//     }

//     // Apply name filter (substring)
//     if (filters.emp_name) {
//       const nameSub = String(filters.emp_name);
//       f = f.filter(u => (u.emp_name || u.name || '').includes(nameSub));
//     }

//     // Apply experience filter ranges
//     if (filters.emp_experience) {
//       const val = filters.emp_experience;
//       f = f.filter(u => {
//         const e = Number(u.emp_exp || 0);
//         if (val === '0-1') return e >= 0 && e <= 1;
//         if (val === '1-3') return e > 1 && e <= 3;
//         if (val === '3-5') return e > 3 && e <= 5;
//         if (val === '5+') return e > 5;
//         return true;
//       });
//     }

//     setFilteredEmployees(f);
//     setPage(0);
//   }, [employees, searchTerm, filters]);

//   const normalizeEmployee = (emp) => ({
//     employee_id: emp.employee_id,
//     emp_name: emp.emp_name || emp.name || '',
//     emp_pemail: emp.emp_pemail || emp.primaryemail || '',
//     emp_cemail: emp.emp_cemail || emp.altemail || '',
//     emp_dob: emp.emp_dob || emp.dateofbirth || null,
//     emp_address: emp.emp_address || emp.address || '',
//     emp_designation: emp.emp_designation || emp.designation || '',
//     emp_exp: emp.emp_exp || 0,
//     emp_bgp: emp.emp_bgp || emp.bloodgroup || '',
//     per_hours: emp.per_hours || 0,
//     emp_category: emp.emp_category || emp.department || '',
//     emp_pmob: emp.emp_pmob || emp.primaryphone || '',
//     emp_cmob: emp.emp_cmob || emp.altphone || '',
//     // Add other fields...
//     employeeId: emp.employeeid || '',
//     name: emp.name || emp.emp_name || '',
//     dateOfBirth: emp.dateofbirth || emp.emp_dob || null,
//     bloodGroup: emp.bloodgroup || emp.emp_bgp || '',
//     gender: emp.gender || '',
//     maritalStatus: emp.maritalstatus || '',
//     parentName: emp.parentname || '',
//     primaryPhone: emp.primaryphone || emp.emp_pmob || '',
//     primaryEmail: emp.primaryemail || emp.emp_pemail || '',
//     altPhone: emp.altphone || emp.emp_cmob || '',
//     altEmail: emp.altemail || emp.emp_cemail || '',
//     address: emp.address || emp.emp_address || '',
//     city: emp.city || '',
//     state: emp.state || '',
//     country: emp.country || '',
//     postalCode: emp.postalcode || '',
//     designation: emp.designation || emp.emp_designation || '',
//     department: emp.department || emp.emp_category || '',
//     skills: Array.isArray(emp.skills) ? emp.skills : (emp.skills ? JSON.parse(emp.skills) : []),
//     joinDate: emp.joindate || null,
//     salary: emp.salary || '',
//     bankAccount: emp.bankaccount || '',
//     ifscCode: emp.ifsccode || '',
//     unique_identification_number: emp.unique_identification_number || '',
//     ssn_no: emp.ssn_no || '',
//     emergencyName: emp.emergencyname || '',
//     emergencyRelation: emp.emergencyrelation || '',
//     emergencyPhone: emp.emergencyphone || ''
//   });

//   const fetchEmployees = async () => {
//     try {
//       setLoading(true);
//       const response = await axios.get('https://25770bzk-5006.inc1.devtunnels.ms/api/employees');
//       const normalized = response.data.map(normalizeEmployee);
//       setEmployees(normalized);
//     } catch (error) {
//       setError('Failed to fetch employees');
//       console.error('Error:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const getAuthToken = () => sessionStorage.getItem('token') || localStorage.getItem('token') || null;
//   const getCurrentUser = () => {
//     try {
//       const raw = sessionStorage.getItem('user') || localStorage.getItem('user');
//       return raw ? JSON.parse(raw) : null;
//     } catch { return null; }
//   };

//   const handleDelete = async (employeeId, fetchEmployees) => {
//     if (!window.confirm('Are you sure you want to delete this employee?')) return;

//     try {
//       const token = getAuthToken();
//       if (!token) {
//         alert('Not authenticated. Please login again.');
//         return;
//       }

//       const user = getCurrentUser();
//       if (user && user.role && user.role.toLowerCase() !== 'admin') {
//         alert('You do not have permission to delete employees.');
//         return;
//       }

//       const response = await axios.delete(
//         `https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${employeeId}`,
//         {
//           headers: {
//             Accept: 'application/json',
//             Authorization: `Bearer ${token}`
//           }
//         }
//       );

//       if (response?.data?.success || response.status === 200) {
//         alert(response.data.message || 'Employee deleted successfully');
//         if (typeof fetchEmployees === 'function') fetchEmployees();
//       } else {
//         alert(response.data?.message || 'Employee deletion returned unexpected response');
//       }
//     } catch (error) {
//       console.error('Delete error:', error);
//       const msg = error?.response?.data?.error || error?.message || 'Failed to delete employee';
//       alert(msg);
//     }
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
    
//     // Validate all tabs before submission
//     let allTabsValid = true;
//     for (let i = 0; i < tabConfig.length; i++) {
//       const currentTab = activeTab;
//       setActiveTab(i);
//       if (!validateCurrentTab()) {
//         allTabsValid = false;
//         break;
//       }
//     }
//     setActiveTab(activeTab);

//     if (!allTabsValid) {
//       setError('Please fill all required fields correctly');
//       return;
//     }

//     try {
//       setLoading(true);
//       setError('');

//       const toISO = (d) => {
//         if (!d) return null;
//         const dt = d instanceof Date ? d : new Date(d);
//         if (isNaN(dt)) return null;
//         return dt.toISOString();
//       };

//       const salaryStr = (formData.salary !== undefined && formData.salary !== null && formData.salary !== '')
//         ? (typeof formData.salary === 'number' ? formData.salary.toFixed(2) : Number(String(formData.salary).replace(/[^0-9.\-]/g, '')).toFixed(2))
//         : null;

//       const submitData = {
//         emp_name: formData.emp_name || '',
//         emp_pemail: formData.emp_pemail || '',
//         emp_cemail: formData.emp_cemail || '',
//         emp_dob: toISO(formData.emp_dob),
//         emp_address: formData.emp_address || '',
//         emp_designation: formData.emp_designation || '',
//         emp_exp: Number(formData.emp_exp) || 0,
//         emp_bgp: formData.emp_bgp || '',
//         per_hours: Number(formData.per_hours) || 0,
//         emp_category: formData.emp_category || '',
//         emp_pmob: formData.emp_pmob || '',
//         emp_cmob: formData.emp_cmob || '',
//         joindate: toISO(formData.joinDate),
//         salary: salaryStr,
//         bankaccount: formData.bankAccount || '',
//         ifsccode: formData.ifscCode || '',
//         unique_identification_number: formData.unique_identification_number || '',
//         ssn_no: formData.ssn_no || '',
//         emergencyname: formData.emergencyName || '',
//         emergencyrelation: formData.emergencyRelation || '',
//         emergencyphone: formData.emergencyPhone || '',
//         employeeId: formData.employeeId || '',
//         gender: formData.gender || '',
//         maritalStatus: formData.maritalStatus || '',
//         parentName: formData.parentName || '',
//         city: formData.city || '',
//         state: formData.state || '',
//         country: formData.country || '',
//         postalCode: formData.postalCode || '',
//         skills: Array.isArray(formData.skills) ? formData.skills : []
//       };

//       const token = sessionStorage.getItem('token');
//       const headers = { 'Content-Type': 'application/json' };
//       if (token) headers.Authorization = `Bearer ${token}`;

//       if (editingEmployee) {
//         const url = `https://25770bzk-5006.inc1.devtunnels.ms/api/employees/${editingEmployee.employee_id}`;
//         const resp = await axios.put(url, submitData, { headers });
//         alert('Employee updated successfully');
//       } else {
//         const resp = await axios.post('https://25770bzk-5006.inc1.devtunnels.ms/api/employees', submitData, { headers });
//         alert('Employee created successfully');
//       }

//       setOpenDialog(false);
//       setEditingEmployee(null);
//       resetForm();
//       await fetchEmployees();
//     } catch (err) {
//       console.error('Submit error:', err, err?.response?.data);
//       const errorMsg = err.response?.data?.error || err.message || 'Failed to save employee';
//       setError(errorMsg);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleInputChange = (field, value) => {
//     setFormData(prev => ({
//       ...prev,
//       [field]: value
//     }));
    
//     // Clear field error when user starts typing
//     if (fieldErrors[field]) {
//       setFieldErrors(prev => ({
//         ...prev,
//         [field]: undefined
//       }));
//     }
//   };

//   const handleEdit = (employee) => {
//     setEditingEmployee(employee);
//     setFormData({
//       emp_name: employee.emp_name || '',
//       emp_pemail: employee.emp_pemail || '',
//       emp_cemail: employee.emp_cemail || '',
//       emp_dob: employee.emp_dob ? new Date(employee.emp_dob) : null,
//       emp_address: employee.emp_address || '',
//       emp_designation: employee.emp_designation || '',
//       emp_exp: employee.emp_exp || 0,
//       emp_bgp: employee.emp_bgp || '',
//       per_hours: employee.per_hours || 0,
//       emp_category: employee.emp_category || '',
//       emp_pmob: employee.emp_pmob || '',
//       emp_cmob: employee.emp_cmob || '',
//       employeeId: employee.employeeId || '',
//       gender: employee.gender || '',
//       maritalStatus: employee.maritalStatus || '',
//       parentName: employee.parentName || '',
//       city: employee.city || '',
//       state: employee.state || '',
//       country: employee.country || '',
//       postalCode: employee.postalCode || '',
//       joinDate: employee.joinDate ? new Date(employee.joinDate) : null,
//       salary: employee.salary || '',
//       bankAccount: employee.bankAccount || '',
//       ifscCode: employee.ifscCode || '',
//       unique_identification_number: employee.unique_identification_number || '',
//       ssn_no: employee.ssn_no || '',
//       emergencyName: employee.emergencyName || '',
//       emergencyRelation: employee.emergencyRelation || '',
//       emergencyPhone: employee.emergencyPhone || '',
//       skills: employee.skills || []
//     });
//     setOpenDialog(true);
//   };

//   const [viewingEmployee, setViewingEmployee] = useState(null);
//   const [openViewDialog, setOpenViewDialog] = useState(false);

//   const handleView = (employee) => { 
//     setViewingEmployee(employee);
//     setOpenViewDialog(true);
//   };

// const renderEmployeeDetails = () => {
//     if (!viewingEmployee) return null;

//     const emp = viewingEmployee;
//     const formatDate = (dateStr) => {
//       if (!dateStr) return 'N/A';
//       const date = new Date(dateStr);
//       return date.toLocaleDateString();
//     };

//     return (
//       <Box>
//         <Grid container spacing={2} sx={{ mb: 3 }}>
//           <Grid item xs={12} md={2}>
//             <Avatar sx={{
//               width: 100,
//               height: 100,
//               bgcolor: 'primary.main',
//               fontSize: 40
//             }}>
//               {(emp.emp_name || emp.name || 'U').charAt(0)}
//             </Avatar>
//           </Grid>
//           <Grid item xs={12} md={10}>
//             <Typography variant="h5" gutterBottom>
//               {emp.emp_name || emp.name}
//             </Typography>
//             <Grid container spacing={2}>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Employee ID:</strong> {emp.employeeid || emp.employeeId || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Designation:</strong> {emp.emp_designation || emp.designation || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Department:</strong> {emp.emp_category || emp.department || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Email:</strong> {emp.emp_cemail || emp.primaryEmail || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Phone:</strong> {emp.emp_pmob || emp.primaryPhone || 'N/A'}
//                 </Typography>
//               </Grid>
//               <Grid item xs={12} md={4}>
//                 <Typography variant="body2" color="text.secondary">
//                   <strong>Status:</strong> <Chip label="Active" color="success" size="small" />
//                 </Typography>
//               </Grid>
//             </Grid>
//           </Grid>
//         </Grid>

//         <Divider sx={{ my: 2 }} />

//         <Grid container spacing={3}>
//           {/* Personal Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Personal Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Date of Birth"
//                   secondary={formatDate(emp.emp_dob || emp.dateOfBirth) || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Blood Group"
//                   secondary={emp.emp_bgp || emp.bloodGroup || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Gender"
//                   secondary={emp.gender || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Marital Status"
//                   secondary={emp.maritalStatus || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Parent/Guardian"
//                   secondary={emp.parentName || 'N/A'}
//                 />
//               </ListItem>
//             </List>
//           </Grid>

//           {/* Contact Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Contact Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Address"
//                   secondary={emp.emp_address || emp.address || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="City"
//                   secondary={emp.city || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="State"
//                   secondary={emp.state || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Country"
//                   secondary={emp.country || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Postal Code"
//                   secondary={emp.postalCode || 'N/A'}
//                 />
//               </ListItem>
//             </List>
//           </Grid>

//           {/* Professional Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Professional Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Experience"
//                   secondary={`${emp.emp_exp || 0} years`}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Join Date"
//                   secondary={formatDate(emp.joinDate) || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Salary"
//                   secondary={emp.salary ? `$${parseFloat(emp.salary).toLocaleString()}` : 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Per Hour Charge"
//                   secondary={emp.per_hours ? `$${emp.per_hours}/hr` : 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Skills"
//                   secondary={
//                     Array.isArray(emp.skills) && emp.skills.length > 0
//                       ? emp.skills.join(', ')
//                       : 'N/A'
//                   }
//                 />
//               </ListItem>
//             </List>
//           </Grid>

//           {/* Additional Information */}
//           <Grid item xs={12} md={6}>
//             <Typography variant="h6" gutterBottom>Additional Information</Typography>
//             <List dense>
//               <ListItem>
//                 <ListItemText
//                   primary="Bank Account"
//                   secondary={emp.bankAccount || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="IFSC Code"
//                   secondary={emp.ifscCode || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="ID Number"
//                   secondary={emp.unique_identification_number || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="SSN"
//                   secondary={emp.ssn_no || 'N/A'}
//                 />
//               </ListItem>
//               <ListItem>
//                 <ListItemText
//                   primary="Emergency Contact"

//                   secondary={
//                     emp.emergencyName
//                       ? `${emp.emergencyName} (${emp.emergencyRelation}) - ${emp.emergencyPhone}`
//                       : 'N/A'
//                   }
//                 />
//               </ListItem>
//             </List>
//           </Grid>
//         </Grid>
//       </Box>
//     );
//   };

//   const resetForm = () => {
//     setFormData({
//       emp_name: '',
//       employeeId: '',
//       emp_dob: null,
//       emp_bgp: '',
//       gender: '',
//       maritalStatus: '',
//       parentName: '',
//       emp_pmob: '',
//       emp_cemail: '',
//       emp_pemail: '',
//       emp_cmob: '',
//       emp_address: '',
//       city: '',
//       state: '',
//       country: '',
//       postalCode: '',
//       emp_designation: '',
//       emp_category: '',
//       joinDate: null,
//       emp_exp: 0,
//       salary: '',
//       per_hours: 0,
//       skills: [],
//       bankAccount: '',
//       ifscCode: '',
//       unique_identification_number: '',
//       ssn_no: '',
//       emergencyName: '',
//       emergencyRelation: '',
//       emergencyPhone: ''
//     });
//     setFieldErrors({});
//     setActiveTab(0);
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setEditingEmployee(null);
//     setError('');
//     resetForm();
//   };

//   const handleExportCSV = () => {
//     const csvContent = [
//       ['Name', 'ID', 'Designation', 'Department', 'Email', 'Experience', 'Phone', 'Skills'],
//       ...filteredEmployees.map(emp => [
//         emp.emp_name || emp.name || '',
//         emp.employee_id || emp.employeeId || '',
//         emp.emp_designation || emp.designation || '',
//         emp.emp_category || emp.department || '',
//         emp.emp_cemail || emp.primaryEmail || '',
//         `${emp.emp_exp || 0} years`,
//         emp.emp_pmob || emp.primaryPhone || '',
//         Array.isArray(emp.skills) ? emp.skills.join('; ') : ''
//       ])
//     ].map(row => row.join(',')).join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'employees.csv';
//     a.click();
//   };

//   const canEdit = user?.role === 'Admin' || user?.role === 'Principal';
//   const canCreate = user?.role === 'Admin';

//   // Tab content renderer with improved layout
//   const renderTabContent = () => {
//     const currentDesignation = formData.emp_designation || 'Default';
//     const mobileLimit = mobileNumberLimits[currentDesignation] || mobileNumberLimits['Default'];

//     switch (activeTab) {
//       case 0: // Personal Information
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Full Name *"
//                 value={formData.emp_name}
//                 onChange={(e) => {
//                   const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, '');
//                   handleInputChange('emp_name', onlyLetters);
//                 }}
//                 error={!!fieldErrors.emp_name}
//                 helperText={fieldErrors.emp_name}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Employee ID *"
//                 value={formData.employeeId}
//                 onChange={(e) => handleInputChange('employeeId', e.target.value)}
//                 error={!!fieldErrors.employeeId}
//                 helperText={fieldErrors.employeeId}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <DatePicker
//                 label="Date of Birth *"
//                 value={formData.emp_dob}
//                 onChange={(newValue) => handleInputChange('emp_dob', newValue)}
//                 renderInput={(params) => (
//                   <TextField 
//                     {...params} 
//                     fullWidth 
//                     size="small"
//                     error={!!fieldErrors.emp_dob}
//                     helperText={fieldErrors.emp_dob}
//                     required
//                   />
//                 )}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.emp_bgp} required>
//                 <InputLabel>Blood Group *</InputLabel>
//                 <Select
//                   value={formData.emp_bgp}
//                   onChange={(e) => handleInputChange('emp_bgp', e.target.value)}
//                   label="Blood Group *"
//                 >
//                   {bloodGroups.map(group => (
//                     <MenuItem key={group} value={group}>{group}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.emp_bgp && <FormHelperText>{fieldErrors.emp_bgp}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.gender} required>
//                 <InputLabel>Gender *</InputLabel>
//                 <Select
//                   value={formData.gender}
//                   onChange={(e) => handleInputChange('gender', e.target.value)}
//                   label="Gender *"
//                 >
//                   {genderOptions.map(option => (
//                     <MenuItem key={option} value={option}>{option}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.gender && <FormHelperText>{fieldErrors.gender}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small">
//                 <InputLabel>Marital Status</InputLabel>
//                 <Select
//                   value={formData.maritalStatus}
//                   onChange={(e) => handleInputChange('maritalStatus', e.target.value)}
//                   label="Marital Status"
//                 >
//                   {maritalStatusOptions.map(option => (
//                     <MenuItem key={option} value={option}>{option}</MenuItem>
//                   ))}
//                 </Select>
//               </FormControl>
//             </Grid>
//             <Grid item xs={12}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Parent/Guardian Name *"
//                 value={formData.parentName}
//                 onChange={(e) => {
//                   const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, '');
//                   handleInputChange('parentName', onlyLetters);
//                 }}
//                 error={!!fieldErrors.parentName}
//                 helperText={fieldErrors.parentName}
//                 required
//               />
//             </Grid>
//           </Grid>
//         );

//       case 1: // Contact Information
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12}>
//               <Alert severity="info" sx={{ mb: 2 }}>
//                 Mobile Number Limit: {mobileLimit} numbers allowed for {currentDesignation}
//               </Alert>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Primary Phone *"
//                 value={formData.emp_pmob}
//                 inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
//                 onChange={(e) => {
//                   const numericValue = e.target.value.replace(/[^0-9]/g, '');
//                   handleInputChange('emp_pmob', numericValue);
//                 }}
//                 error={!!fieldErrors.emp_pmob}
//                 helperText={fieldErrors.emp_pmob}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Alternative Phone"
//                 value={formData.emp_cmob}
//                 inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
//                 onChange={(e) => {
//                   const numericValue = e.target.value.replace(/[^0-9]/g, '');
//                   handleInputChange('emp_cmob', numericValue);
//                 }}
//                 error={!!fieldErrors.emp_cmob}
//                 helperText={fieldErrors.emp_cmob}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Primary Email *"
//                 type="email"
//                 value={formData.emp_cemail}
//                 onChange={(e) => handleInputChange('emp_cemail', e.target.value)}
//                 error={!!fieldErrors.emp_cemail}
//                 helperText={fieldErrors.emp_cemail}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Alternative Email"
//                 type="email"
//                 value={formData.emp_pemail}
//                 onChange={(e) => handleInputChange('emp_pemail', e.target.value)}
//                 error={!!fieldErrors.emp_pemail}
//                 helperText={fieldErrors.emp_pemail}
//               />
//             </Grid>
//             <Grid item xs={12}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Address *"
//                 multiline
//                 rows={2}
//                 value={formData.emp_address}
//                 onChange={(e) => handleInputChange('emp_address', e.target.value)}
//                 error={!!fieldErrors.emp_address}
//                 helperText={fieldErrors.emp_address}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="City *"
//                 value={formData.city}
//                 onChange={(e) => handleInputChange('city', e.target.value)}
//                 error={!!fieldErrors.city}
//                 helperText={fieldErrors.city}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="State *"
//                 value={formData.state}
//                 onChange={(e) => handleInputChange('state', e.target.value)}
//                 error={!!fieldErrors.state}
//                 helperText={fieldErrors.state}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Country *"
//                 value={formData.country}
//                 onChange={(e) => handleInputChange('country', e.target.value)}
//                 error={!!fieldErrors.country}
//                 helperText={fieldErrors.country}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6} md={3}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Postal Code"
//                 value={formData.postalCode}
//                 onChange={(e) => handleInputChange('postalCode', e.target.value)}
//               />
//             </Grid>
//             {fieldErrors.mobileLimit && (
//               <Grid item xs={12}>
//                 <Alert severity="error">
//                   {fieldErrors.mobileLimit}
//                 </Alert>
//               </Grid>
//             )}
//           </Grid>
//         );

//       case 2: // Professional Information
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12} sm={6}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.emp_designation} required>
//                 <InputLabel>Designation *</InputLabel>
//                 <Select
//                   value={formData.emp_designation}
//                   onChange={(e) => handleInputChange('emp_designation', e.target.value)}
//                   label="Designation *"
//                 >
//                   {designationOptions.map(option => (
//                     <MenuItem key={option} value={option}>{option}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.emp_designation && <FormHelperText>{fieldErrors.emp_designation}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Department *"
//                 value={formData.emp_category}
//                 onChange={(e) => handleInputChange('emp_category', e.target.value)}
//                 error={!!fieldErrors.emp_category}
//                 helperText={fieldErrors.emp_category}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <DatePicker
//                 label="Join Date *"
//                 value={formData.joinDate}
//                 onChange={(newValue) => handleInputChange('joinDate', newValue)}
//                 renderInput={(params) => (
//                   <TextField 
//                     {...params} 
//                     fullWidth 
//                     size="small"
//                     error={!!fieldErrors.joinDate}
//                     helperText={fieldErrors.joinDate}
//                     required
//                   />
//                 )}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Experience (Years) *"
//                 type="number"
//                 value={formData.emp_exp}
//                 onChange={(e) => handleInputChange('emp_exp', parseInt(e.target.value) || 0)}
//                 error={!!fieldErrors.emp_exp}
//                 helperText={fieldErrors.emp_exp}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Salary *"
//                 type="number"
//                 value={formData.salary}
//                 onChange={(e) => handleInputChange('salary', e.target.value)}
//                 error={!!fieldErrors.salary}
//                 helperText={fieldErrors.salary}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Per Hour Charge"
//                 type="number"
//                 value={formData.per_hours}
//                 onChange={(e) => handleInputChange('per_hours', parseFloat(e.target.value) || 0)}
//               />
//             </Grid>
//             <Grid item xs={12}>
//               <Autocomplete
//                 multiple
//                 options={skillsOptions}
//                 value={formData.skills}
//                 onChange={(event, newValue) => handleInputChange('skills', newValue)}
//                 renderInput={(params) => (
//                   <TextField {...params} label="Skills" placeholder="Select Skills" size="small" />
//                 )}
//                 freeSolo
//               />
//             </Grid>
//           </Grid>
//         );

//       case 3: // Financial Information (Optional)
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12}>
//               <Alert severity="info">
//                 Financial information is optional and can be filled later.
//               </Alert>
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Bank Account Number"
//                 value={formData.bankAccount}
//                 onChange={(e) => handleInputChange('bankAccount', e.target.value)}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="IFSC Code"
//                 value={formData.ifscCode}
//                 onChange={(e) => handleInputChange('ifscCode', e.target.value)}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Unique ID Number (Aadhar/PAN)"
//                 value={formData.unique_identification_number}
//                 onChange={(e) => handleInputChange('unique_identification_number', e.target.value)}
//               />
//             </Grid>
//             <Grid item xs={12} sm={6}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="SSN Number"
//                 value={formData.ssn_no}
//                 onChange={(e) => handleInputChange('ssn_no', e.target.value)}
//               />
//             </Grid>
//           </Grid>
//         );

//       case 4: // Emergency Contact
//         return (
//           <Grid container spacing={2}>
//             <Grid item xs={12} sm={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Emergency Contact Name *"
//                 value={formData.emergencyName}
//                 onChange={(e) => {
//                   const onlyLetters = e.target.value.replace(/[^a-zA-Z\s]/g, '');
//                   handleInputChange('emergencyName', onlyLetters);
//                 }}
//                 error={!!fieldErrors.emergencyName}
//                 helperText={fieldErrors.emergencyName}
//                 required
//               />
//             </Grid>
//             <Grid item xs={12} sm={4}>
//               <FormControl fullWidth size="small" error={!!fieldErrors.emergencyRelation} required>
//                 <InputLabel>Relationship *</InputLabel>
//                 <Select
//                   value={formData.emergencyRelation}
//                   onChange={(e) => handleInputChange('emergencyRelation', e.target.value)}
//                   label="Relationship *"
//                 >
//                   {emergencyRelations.map(relation => (
//                     <MenuItem key={relation} value={relation}>{relation}</MenuItem>
//                   ))}
//                 </Select>
//                 {fieldErrors.emergencyRelation && <FormHelperText>{fieldErrors.emergencyRelation}</FormHelperText>}
//               </FormControl>
//             </Grid>
//             <Grid item xs={12} sm={4}>
//               <TextField
//                 fullWidth
//                 size="small"
//                 label="Emergency Contact Phone *"
//                 value={formData.emergencyPhone}
//                 inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 15 }}
//                 onChange={(e) => {
//                   const val = e.target.value.replace(/[^0-9]/g, '');
//                   handleInputChange('emergencyPhone', val);
//                 }}
//                 error={!!fieldErrors.emergencyPhone}
//                 helperText={fieldErrors.emergencyPhone}
//                 required
//               />
//             </Grid>
//           </Grid>
//         );

//       default:
//         return null;
//     }
//   };

//   return (
//     <LocalizationProvider dateAdapter={AdapterDateFns}>
//       <Box>
//         {/* View Employee Dialog */}
//         <Dialog
//           open={openViewDialog}
//           onClose={() => setOpenViewDialog(false)}
//           maxWidth="md"
//           fullWidth
//         >
//           <DialogTitle>
//             <Box display="flex" alignItems="center" justifyContent="space-between">
//               <Typography variant="h6">Employee Details</Typography>
//               <IconButton onClick={() => setOpenViewDialog(false)}>
//                 <Clear />
//               </IconButton>
//             </Box>
//           </DialogTitle>
//           <DialogContent dividers>
//             {renderEmployeeDetails()}
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={() => setOpenViewDialog(false)}>Close</Button>
//           </DialogActions>
//         </Dialog>

//         {/* Action Bar */}
//         {/* <Card sx={{ mb: 2 }}>
//           <CardContent sx={{ py: 2 }}>
//             <Grid container spacing={2} alignItems="center">
//               <Grid item xs={12} md={4}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   placeholder="Search employees..."
//                   value={searchTerm}
//                   onChange={(e) => setSearchTerm(e.target.value)}
//                   InputProps={{
//                     startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                   }}
//                 />
//               </Grid>
//               <Grid item xs={12} md={8}>
//                 <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
//                   <Button size="small" startIcon={<FilterList />} variant="outlined">
//                     FILTERS
//                   </Button>
//                   <Button size="small" startIcon={<Clear />} variant="outlined">
//                     CLEAR
//                   </Button>
//                   <Button size="small" startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
//                     EXPORT CSV
//                   </Button>
//                   {canCreate && (
//                     <Button size="small" startIcon={<Add />} variant="contained" onClick={() => setOpenDialog(true)}>
//                       ADD EMPLOYEE
//                     </Button>
//                   )}
//                 </Box>
//               </Grid>
//             </Grid>
//           </CardContent>
//         </Card> */}

//   <Card sx={{ mb: 2 }}>
//           <CardContent sx={{ py: 2 }}>
//             <Grid container spacing={2} alignItems="center">
//               <Grid item xs={12} md={4}>
//                 <TextField
//                   fullWidth
//                   size="small"
//                   placeholder="Search employees..."
//                   value={searchTerm}
//                   onChange={(e) => setSearchTerm(e.target.value)}
//                   InputProps={{
//                     startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
//                   }}
//                 />
//               </Grid>

//               <Grid item xs={12} md={8}>
//                 <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
//                   <Button size="small" startIcon={<FilterList />} variant="outlined" onClick={() => setShowFilters(s => !s)}>
//                     FILTERS
//                   </Button>
//                   <Button size="small" startIcon={<Clear />} variant="outlined" onClick={() => { clearAllFilters(); }}>
//                     CLEAR
//                   </Button>
//                   <Button size="small" startIcon={<FileDownload />} variant="outlined" onClick={handleExportCSV}>
//                     EXPORT CSV
//                   </Button>
//                   {user?.role === 'Admin' && (
//                     <Button size="small" startIcon={<Add />} variant="contained" onClick={() => setOpenDialog(true)}>
//                       ADD EMPLOYEE
//                     </Button>
//                   )}
//                 </Box>
//               </Grid>
//             </Grid>

//             {/* Collapsible Filters Panel */}
//             <Collapse in={showFilters}>
//               <Card variant="outlined" sx={{ mt: 2, p: 2 }}>
//                 <Grid container spacing={2} alignItems="center">
//                   <Grid item xs={12} md={4}>
//                     <TextField
//                       label="Name"
//                       size="small"
//                       fullWidth
//                       value={filters.emp_name}
//                       onChange={(e) => setFilters(f => ({ ...f, emp_name: e.target.value }))}
//                       placeholder="Filter by name"
//                     />
//                   </Grid>

//                   <Grid item xs={12} md={2}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Designation</InputLabel>
//                       <Select
//                         value={filters.designation}
//                         label="Designation"
//                         onChange={(e) => setFilters(f => ({ ...f, designation: e.target.value }))}
//                       >
//                         <MenuItem value="">All</MenuItem>
//                         {designationOptionsDerived.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
//                       </Select>
//                     </FormControl>
//                   </Grid>

//                   <Grid item xs={12} md={2}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Department</InputLabel>
//                       <Select
//                         value={filters.department}
//                         label="Department"
//                         onChange={(e) => setFilters(f => ({ ...f, department: e.target.value }))}
//                       >
//                         <MenuItem value="">All</MenuItem>
//                         {departmentOptionsDerived.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
//                       </Select>
//                     </FormControl>
//                   </Grid>

//                   <Grid item xs={12} md={2}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Gender</InputLabel>
//                       <Select
//                         value={filters.gender}
//                         label="Gender"
//                         onChange={(e) => setFilters(f => ({ ...f, gender: e.target.value }))}
//                       >
//                         <MenuItem value="">All</MenuItem>
//                         {genderOptions.map(g => <MenuItem key={g} value={g}>{g}</MenuItem>)}
//                       </Select>
//                     </FormControl>
//                   </Grid>

//                   <Grid item xs={12} md={2}>
//                     <FormControl fullWidth size="small">
//                       <InputLabel>Experience</InputLabel>
//                       <Select
//                         value={filters.emp_experience}
//                         label="Experience"
//                         onChange={(e) => setFilters(f => ({ ...f, emp_experience: e.target.value }))}
//                       >
//                         <MenuItem value="">All</MenuItem>
//                         <MenuItem value="0-1">0 - 1</MenuItem>
//                         <MenuItem value="1-3">1 - 3</MenuItem>
//                         <MenuItem value="3-5">3 - 5</MenuItem>
//                         <MenuItem value="5+">5+</MenuItem>
//                       </Select>
//                     </FormControl>
//                   </Grid>

//                   <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
//                     <Button size="small" variant="contained" onClick={() => { setPage(0); }}>
//                       Apply
//                     </Button>
//                     <Button size="small" variant="outlined" onClick={clearAllFilters}>
//                       Reset
//                     </Button>
//                   </Grid>
//                 </Grid>
//               </Card>
//             </Collapse>

//           </CardContent>
//         </Card>
//         {/* Employee Count */}
//         <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//           Showing {filteredEmployees.length} of {employees.length} employees
//         </Typography>

//         {/* Employee Table */}
//         <Card>
//           <TableContainer>
//             <Table size="small">
//               <TableHead>
//                 <TableRow>
//                   <TableCell>Employee</TableCell>
//                   <TableCell>Employee ID</TableCell>
//                   <TableCell>Designation</TableCell>
//                   <TableCell>Department</TableCell>
//                   <TableCell>Email</TableCell>
//                   <TableCell>Phone</TableCell>
//                   <TableCell>Experience</TableCell>
//                   <TableCell>Actions</TableCell>
//                 </TableRow>
//               </TableHead>
//               <TableBody>
//                 {filteredEmployees
//                   .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
//                   .map((employee) => (
//                     <TableRow key={employee.employee_id}>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//                           <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
//                             {(employee.emp_name || employee.name || 'U').charAt(0)}
//                           </Avatar>
//                           <Typography variant="body2">
//                             {employee.emp_name || employee.name}
//                           </Typography>
//                         </Box>
//                       </TableCell>
//                       <TableCell>
//                         <Chip
//                           label={employee.employee_id?.substring(0, 8) || employee.employeeId || 'N/A'}
//                           size="small"
//                           variant="outlined"
//                         />
//                       </TableCell>
//                       <TableCell>{employee.emp_designation || employee.designation}</TableCell>
//                       <TableCell>{employee.emp_category || employee.department}</TableCell>
//                       <TableCell>{employee.emp_cemail || employee.primaryEmail}</TableCell>
//                       <TableCell>{employee.emp_pmob || employee.primaryPhone}</TableCell>
//                       <TableCell>{employee.emp_exp || 0} years</TableCell>
//                       <TableCell>
//                         <Box sx={{ display: 'flex', gap: 0.5 }}>
//                           <IconButton onClick={() => handleView(employee)} size="small">
//                             <Visibility fontSize="small" />
//                           </IconButton>
//                           {canEdit && (
//                             <IconButton size="small" onClick={() => handleEdit(employee)}>
//                               <Edit fontSize="small" />
//                             </IconButton>
//                           )}
//                           {canCreate && (
//                             <IconButton onClick={() => handleDelete(employee.employee_id, fetchEmployees)} size="small" color="error">
//                               <Delete fontSize="small" />
//                             </IconButton>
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
//             count={filteredEmployees.length}
//             page={page}
//             onPageChange={(e, newPage) => setPage(newPage)}
//             rowsPerPage={rowsPerPage}
//             onRowsPerPageChange={(e) => setRowsPerPage(parseInt(e.target.value, 10))}
//             size="small"
//           />
//         </Card>

//         {/* Enhanced Add/Edit Employee Dialog */}
//         <Dialog
//           open={openDialog}
//           onClose={handleCloseDialog}
//           maxWidth="lg"
//           fullWidth
//         >
//           <DialogTitle>
//             <Box display="flex" alignItems="center" justifyContent="space-between">
//               <Typography variant="h6">
//                 {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
//               </Typography>
//               <IconButton onClick={handleCloseDialog}>
//                 <Clear />
//               </IconButton>
//             </Box>
//           </DialogTitle>

//           <form onSubmit={handleSubmit}>
//             <DialogContent sx={{ pb: 1 }}>
//               {error && (
//                 <Alert severity="error" sx={{ mb: 2 }}>
//                   {error}
//                 </Alert>
//               )}

//               {/* Progress Stepper */}
//               <Stepper activeStep={activeTab} alternativeLabel sx={{ mb: 3 }}>
//                 {tabConfig.map((tab, index) => (
//                   <Step key={index} completed={isTabCompleted(index)}>
//                     <StepLabel>{tab.label}</StepLabel>
//                   </Step>
//                 ))}
//               </Stepper>

//               {/* Tab Content */}
//               <Box sx={{ minHeight: 300 }}>
//                 {renderTabContent()}
//               </Box>
//             </DialogContent>

//             <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
//               <Box>
//                 <Button
//                   onClick={handlePrevTab}
//                   disabled={activeTab === 0}
//                   startIcon={<NavigateBefore />}
//                 >
//                   Previous
//                 </Button>
//               </Box>

//               <Box sx={{ display: 'flex', gap: 1 }}>
//                 <Button onClick={handleCloseDialog}>
//                   Cancel
//                 </Button>
                
//                 {activeTab < tabConfig.length - 1 ? (
//                   <Button
//                     onClick={handleNextTab}
//                     variant="contained"
//                     endIcon={<NavigateNext />}
//                   >
//                     Next
//                   </Button>
//                 ) : (
//                   <Button
//                     type="submit"
//                     variant="contained"
//                     disabled={loading}
//                   >
//                     {loading ? 'Saving...' : (editingEmployee ? 'Update Employee' : 'Create Employee')}
//                   </Button>
//                 )}
//               </Box>
//             </DialogActions>
//           </form>
//         </Dialog>
//       </Box>
//     </LocalizationProvider>
//   );
// };

// export default Employees; 