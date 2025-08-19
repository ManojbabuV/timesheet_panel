import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Card,
  CardHeader,
  CardContent,
  CardActions,
  Typography,
  Grid,
  TextField,
  FormControlLabel,
  Switch,
  Button,
  IconButton,
  CircularProgress,
  Snackbar,
  Alert,
  Divider
} from '@mui/material';
import {
  MailOutline,
  Settings as SettingsIcon,
  Save as SaveIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Delete as DeleteIcon,
  Send as SendIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'https://25770bzk-5006.inc1.devtunnels.ms/api/email-config'; // matches your server route mount

export default function CustomMail() {
  // Try to pick up real auth user from context if available
  let authUser = null;
  try { authUser = useAuth()?.user ?? null; } catch (_) { authUser = null; }

  const [currentUser, setCurrentUser] = useState(authUser ?? {
    user_id: '',
    user_name: '',
    user_role: '',
    email: ''
  });

  const [emailConfig, setEmailConfig] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const [formData, setFormData] = useState({
    email: currentUser.email || '',
    password: '',
    smtp_server: 'mail.ifit.co.in',
    smtp_port: 587,
    is_secure: false
  });

  // axios instance using the configured base route and token
  const axiosAuth = () => {
    const token = sessionStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return axios.create({ baseURL: API_BASE, headers });
  };

  useEffect(() => { loadEmailConfig(); /* eslint-disable-next-line */ }, []);

  const openSnack = (message, severity = 'success') => setSnackbar({ open: true, message, severity });
  const closeSnack = () => setSnackbar(prev => ({ ...prev, open: false }));

  // load config from GET /api/email-config
  const loadEmailConfig = async () => {
    setLoading(true);
    try {
      const instance = axiosAuth();
      const res = await instance.get('/');
      if (res?.data) {
        const cfg = res.data;
        setEmailConfig(cfg);
        setFormData({
          email: cfg.email || currentUser.email || '',
          password: '',
          smtp_server: cfg.smtp_server || 'mail.ifit.co.in',
          smtp_port: cfg.smtp_port ?? 587,
          is_secure: Boolean(cfg.is_secure)
        });
        setCurrentUser(prev => ({ ...prev, email: cfg.email || prev.email }));
      } else {
        setEmailConfig(null);
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setEmailConfig(null);
      } else {
        console.error('loadEmailConfig err', err?.response?.data || err.message || err);
        openSnack('Failed to load email configuration', 'error');
      }
    } finally {
      setLoading(false);
      setIsEditing(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'smtp_port' ? (value === '' ? '' : Number(value)) : (type === 'checkbox' ? checked : value)
    }));
  };

  const validateForm = (requirePassword = true) => {
    if (!formData.email || (requirePassword && !formData.password) || !formData.smtp_server || (formData.smtp_port === '' || formData.smtp_port == null)) {
      openSnack('Please fill all required fields', 'warning');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) { openSnack('Enter a valid email', 'warning'); return false; }
    if (Number(formData.smtp_port) < 1 || Number(formData.smtp_port) > 65535) { openSnack('SMTP port must be 1-65535', 'warning'); return false; }
    return true;
  };

  // save (POST / or PUT /)
  const handleSubmit = async (e) => {
    e && e.preventDefault();
    const requirePassword = !emailConfig; // creating requires password
    if (!validateForm(requirePassword)) return;
    setLoading(true);
    try {
      const instance = axiosAuth();
      const payload = {
        email: formData.email,
        smtp_server: formData.smtp_server,
        smtp_port: Number(formData.smtp_port),
        is_secure: Boolean(formData.is_secure)
      };
      if (formData.password) payload.password = formData.password;

      if (emailConfig) {
        await instance.put('/', payload);
        openSnack('Configuration updated', 'success');
      } else {
        await instance.post('/', payload);
        openSnack('Configuration created', 'success');
      }

      // refresh to reflect server-side stored values (and clear password)
      await loadEmailConfig();
      setFormData(fd => ({ ...fd, password: '' }));
      setIsEditing(false);
    } catch (err) {
      console.error('save err', err?.response?.data || err.message || err);
      openSnack(err?.response?.data?.error || err?.response?.data?.message || 'Save failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // delete (DELETE /)
  const handleDelete = async () => {
    if (!window.confirm('Delete email configuration?')) return;
    setLoading(true);
    try {
      const instance = axiosAuth();
      const res = await instance.delete('/');
      setEmailConfig(null);
      setFormData({ email: '', password: '', smtp_server: 'mail.ifit.co.in', smtp_port: 587, is_secure: false });
      setIsEditing(false);
      openSnack(res.data?.message || 'Deleted', 'success');
    } catch (err) {
      console.error('delete err', err?.response?.data || err.message || err);
      openSnack(err?.response?.data?.error || 'Delete failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  // test connection (POST /test)
  const testConnection = async () => {
    // test requires a password input here — if you want to test using stored password,
    // call an endpoint that decrypts/stores server-side password and runs the test there.
    if (!validateForm(true)) return;
    setLoading(true);
    try {
      const instance = axiosAuth();
      const payload = { ...formData, smtp_port: Number(formData.smtp_port) };
      const res = await instance.post('/test', payload);
      if (res.data?.success) openSnack('Connection successful', 'success');
      else openSnack('Connection test failed', 'error');
    } catch (err) {
      console.error('test err', err?.response?.data || err.message || err);
      openSnack(err?.response?.data?.details || err?.response?.data?.error || 'Connection failed', 'error');
    } finally { setLoading(false); }
  };

  const handleEditClick = () => {
    if (!emailConfig) {
      setIsEditing(true);
      return;
    }
    setFormData({
      email: emailConfig.email || currentUser.email || '',
      password: '',
      smtp_server: emailConfig.smtp_server || 'mail.ifit.co.in',
      smtp_port: emailConfig.smtp_port ?? 587,
      is_secure: Boolean(emailConfig.is_secure)
    });
    setIsEditing(true);
  };

  return (
    <Box sx={{ p: 2 }}>
      <Card>
        <CardHeader
          avatar={<MailOutline />}
          title={<Typography variant="h6">Custom Mail Settings</Typography>}
          subheader="Configure credentials to send notifications from your account"
        />
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Card variant="outlined" sx={{ p: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <SettingsIcon color="primary" />
                  <Box>
                    <Typography variant="subtitle2">Current User</Typography>
                    <Typography variant="body2">{currentUser.user_name}</Typography>
                    <Typography variant="caption" color="text.secondary">{currentUser.user_role}</Typography>
                  </Box>
                </Box>
              </Card>
            </Grid>

            <Grid item xs={12} md={8}>
              <form onSubmit={handleSubmit}>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Email Address"
                      name="email"
                      fullWidth
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      label={emailConfig ? 'Password (leave blank to keep)' : 'Password'}
                      name="password"
                      fullWidth
                      value={formData.password}
                      onChange={handleChange}
                      type={showPassword ? 'text' : 'password'}
                      InputProps={{
                        endAdornment: (
                          <IconButton onClick={() => setShowPassword(s => !s)} edge="end">
                            {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                          </IconButton>
                        )
                      }}
                      {...(emailConfig ? {} : { required: true })}
                    />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      label="SMTP Server"
                      name="smtp_server"
                      fullWidth
                      value={formData.smtp_server}
                      onChange={handleChange}
                      required
                    />
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <TextField
                      label="SMTP Port"
                      name="smtp_port"
                      fullWidth
                      type="number"
                      value={formData.smtp_port}
                      onChange={handleChange}
                      inputProps={{ min: 1, max: 65535 }}
                      required
                    />
                  </Grid>

                  <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
                    <FormControlLabel
                      control={<Switch checked={formData.is_secure} onChange={(e) => setFormData(fd => ({ ...fd, is_secure: e.target.checked }))} />}
                      label="Use SSL/TLS"
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <Divider />
                  </Grid>

                  <Grid item xs={12} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={loading}>
                      {emailConfig ? 'Update Configuration' : 'Save Configuration'}
                    </Button>

                    <Button variant="outlined" startIcon={<SendIcon />} onClick={testConnection} disabled={loading}>
                      Test Connection
                    </Button>

                    {!isEditing && emailConfig && (
                      <Button color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={handleDelete} disabled={loading}>
                        Delete
                      </Button>
                    )}

                    {!isEditing && (
                      <Button variant="text" onClick={handleEditClick} disabled={loading}>
                        {emailConfig ? 'Edit' : 'Create'}
                      </Button>
                    )}

                    {loading && <CircularProgress size={20} sx={{ ml: 2 }} />}
                  </Grid>

                  {emailConfig && (
                    <Grid item xs={12}>
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle1">Current Configuration</Typography>
                        <Typography variant="body2">Email: {emailConfig.email}</Typography>
                        <Typography variant="body2">Server: {emailConfig.smtp_server}</Typography>
                        <Typography variant="body2">Port: {emailConfig.smtp_port}</Typography>
                        <Typography variant="body2">Security: {emailConfig.is_secure ? 'SSL/TLS' : 'Standard'}</Typography>
                      </Box>
                    </Grid>
                  )}

                </Grid>
              </form>
            </Grid>
          </Grid>
        </CardContent>
        <CardActions>
          <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
            Use "Test Connection" to verify credentials before saving. Passwords must be stored encrypted server-side (not hashed) if you want to send emails.
          </Typography>
        </CardActions>
      </Card>

      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={closeSnack} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Alert onClose={closeSnack} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
