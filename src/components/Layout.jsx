import React, { useState } from 'react';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Chip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  People,
  Work,
  AccessTime,
  Person,
  Assessment,
  Business,
  AccountCircle,
  Logout,
  SupervisorAccount,
  BorderRight,
  Settings,
  Mail,
} from '@mui/icons-material';
import logo from './company1.png';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HeaderRight from './timeheader';

const drawerWidth = 240;

const Layout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleClose();
    navigate('/login');
  };

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard', roles: ['Admin', 'Principal'] },
    { text: 'Project', icon: <Work />, path: '/projects', roles: ['Admin', 'Principal', 'Employee'] },
    { text: 'Timesheet', icon: <AccessTime />, path: '/timesheets', roles: ['Admin', 'Principal'] },
    { text: 'EmployeeTimesheet', icon: <AccessTime />, path: '/empsheet', roles: [ 'Principal', 'Employee'] },
    { text: 'Employee', icon: <People />, path: '/employees', roles: ['Admin', 'Principal'] },
    { text: 'Customer', icon: <Business />, path: '/customers', roles: ['Admin', 'Principal'] },
    { text: 'User', icon: <SupervisorAccount />, path: '/users', roles: ['Admin'] },
    { text: 'Report', icon: <Assessment />, path: '/reports', roles: ['Admin', 'Principal'] },
    // { text: 'Mail', icon: <Mail />, path: '/mail', roles: ['Admin', 'Principal','Employee'] },
  ];

  const filteredMenuItems = menuItems.filter(item => 
    item.roles.includes(user?.role)
  );

  const drawer = (
    <Box sx={{ height: '100vh', backgroundColor: '#6c7782ff', display: 'flex', flexDirection: 'column' }}>
      <Box 
        sx={{ 
          p: 0, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          minHeight: 64,
          orderTopRight:'2px solid black',
          backgroundColor: '#ffffffff',
          width: '100%'
        }}
      >
        <Box
          component="img"
          src={logo}
          alt="Company Logo"
          sx={{
            width: '100%',
            height: 64,
            objectFit: 'cover',
            display: 'block'
          }}
        />
      </Box>
      <List sx={{ backgroundColor: '#5a6978ff', flex: 1, py: 1 }}>
        {filteredMenuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              onClick={() => navigate(item.path)}
              selected={location.pathname === item.path}
              sx={{
                color: 'white',
                mx: 1,
                borderRadius: 1,
                '&.Mui-selected': {
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  '& .MuiListItemIcon-root': {
                    color: 'white',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.15)',
                  },
                },
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.08)',
                },
              }}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          backgroundColor: 'white',
          color: 'text.primary',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {filteredMenuItems.find(item => item.path === location.pathname)?.text || 'Dashboard'}
          </Typography>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <HeaderRight/>
            <Chip
              label={`${user?.role} (${user?.role})`}
              size="small"
              color="primary"
              variant="outlined"
            />
            
            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleMenu}
              color="inherit"
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                {user?.name?.charAt(0) || 'A'}
              </Avatar>
            </IconButton>
            <Menu
              id="menu-appbar"
              anchorEl={anchorEl}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',  
              }}
              open={Boolean(anchorEl)}
              onClose={handleClose}
            >
              <MenuItem onClick={handleClose}>
                <ListItemIcon>
                  <AccountCircle fontSize="small" />
                </ListItemIcon>
                <ListItemText primary={user?.name} secondary={user?.email} />
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Logout" />
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              backgroundColor: '#2c3e50',
              border: 'none'
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              backgroundColor: '#2c3e50',
              border: 'none',
              position: 'fixed',
              height: '100vh',
              left: 0,
              top: 0
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
          minHeight: '100vh',
          backgroundColor: '#f5f5f5',
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
// import React, { useState } from 'react';
// import {
//   Box,
//   Drawer,
//   AppBar,
//   Toolbar,
//   List,
//   Typography,
//   Divider,
//   IconButton,
//   ListItem,
//   ListItemButton,
//   ListItemIcon,
//   ListItemText,
//   Avatar,
//   Menu,
//   MenuItem,
//   Chip,
// } from '@mui/material';
// import {
//   Menu as MenuIcon,
//   Dashboard,
//   People,
//   Work,
//   AccessTime,
//   Person,
//   Assessment,
//   Business,
//   AccountCircle,
//   Logout,
//   SupervisorAccount,
// } from '@mui/icons-material';
// import logo from './company1.png';
// import { useNavigate, useLocation } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import HeaderRight from './timeheader';

// const drawerWidth = 240;

// const Layout = ({ children }) => {
//   const [mobileOpen, setMobileOpen] = useState(false);
//   const [anchorEl, setAnchorEl] = useState(null);
//   const navigate = useNavigate();
//   const location = useLocation();
//   const { user, logout } = useAuth();

//   const handleDrawerToggle = () => {
//     setMobileOpen(!mobileOpen);
//   };

//   const handleMenu = (event) => {
//     setAnchorEl(event.currentTarget);
//   };

//   const handleClose = () => {
//     setAnchorEl(null);
//   };

//   const handleLogout = () => {
//     logout();
//     handleClose();
//     navigate('/login');
//   };

//   const menuItems = [
//     { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard', roles: ['Admin', 'Principal'] },
//     { text: 'Project', icon: <Work />, path: '/projects', roles: ['Admin', 'Principal', 'Employee'] },
//     { text: 'Timesheet', icon: <AccessTime />, path: '/timesheets', roles: ['Admin', 'Principal'] },
//     { text: 'EmployeeTimesheet', icon: <AccessTime />, path: '/empsheet', roles: [ 'Principal', 'Employee'] },
//     { text: 'Employee', icon: <People />, path: '/employees', roles: ['Admin', 'Principal'] },
//     { text: 'Customer', icon: <Business />, path: '/customers', roles: ['Admin', 'Principal'] },
//     { text: 'User', icon: <SupervisorAccount />, path: '/users', roles: ['Admin'] },
//     { text: 'Report', icon: <Assessment />, path: '/reports', roles: ['Admin', 'Principal'] },
//   ];

//   const filteredMenuItems = menuItems.filter(item => 
//     item.roles.includes(user?.role)
//   );

//   const drawer = (
//   <div>
//     <Box 
//       sx={{ 
//         p: 2, 
//         display: 'flex', 
//         alignItems: 'center', 
//         justifyContent: 'center',
//         gap: 2,
//         minHeight: 64 // Match AppBar height
//       }}
//     >
//       <Box
//         component="img"
//         src={logo}
//         alt="Company Logo"
//         sx={{
//           width: 120, // Adjust based on your logo size
//           height: 'auto',
//           maxHeight: 40,
//           objectFit: 'contain'
//         }}
//       />
//     </Box>
//     <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />
//     <List>
//       {filteredMenuItems.map((item) => (
//         <ListItem key={item.text} disablePadding>
//           <ListItemButton
//             onClick={() => navigate(item.path)}
//             selected={location.pathname === item.path}
//             sx={{
//               color: 'white',
//               '&.Mui-selected': {
//                 backgroundColor: 'rgba(255,255,255,0.1)',
//                 '&:hover': {
//                   backgroundColor: 'rgba(255,255,255,0.15)',
//                 },
//               },
//               '&:hover': {
//                 backgroundColor: 'rgba(255,255,255,0.08)',
//               },
//             }}
//           >
//             <ListItemIcon sx={{ color: 'white', minWidth: 40 }}>
//               {item.icon}
//             </ListItemIcon>
//             <ListItemText primary={item.text} />
//           </ListItemButton>
//         </ListItem>
//       ))}
//     </List>
//   </div>
// );

//   return (
//     <Box sx={{ display: 'flex' }}>
//       <AppBar
//         position="fixed"
//         sx={{
//           width: { sm: `calc(100% - ${drawerWidth}px)` },
//           ml: { sm: `${drawerWidth}px` },
//           backgroundColor: 'white',
//           color: 'text.primary',
//           boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
//         }}
//       >
//         <Toolbar>
//           <IconButton
//             color="inherit"
//             aria-label="open drawer"
//             edge="start"
//             onClick={handleDrawerToggle}
//             sx={{ mr: 2, display: { sm: 'none' } }}
//           >
//             <MenuIcon />
//           </IconButton>
//           <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
//             {filteredMenuItems.find(item => item.path === location.pathname)?.text || 'Dashboard'}
//           </Typography>
          
//           <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//             {/* <Typography variant="body2" color="text.secondary">
//               {new Date().toLocaleDateString('en-US', {
//                 weekday: 'long',
//                 year: 'numeric',
//                 month: 'long',
//                 day: 'numeric',
//               })}
//             </Typography>
//             <Typography variant="body2" color="text.secondary">
//               {new Date().toLocaleTimeString('en-US', {
//                 hour: '2-digit',
//                 minute: '2-digit',
//                 second: '2-digit',
//                 hour12: true,
//               })}
//             </Typography> */}
//               <HeaderRight/>
//             <Chip
//               label={`${user?.role} (${user?.role})`}
//               size="small"
//               color="primary"
//               variant="outlined"
//             />
            
//             <IconButton
//               size="large"
//               aria-label="account of current user"
//               aria-controls="menu-appbar"
//               aria-haspopup="true"
//               onClick={handleMenu}
//               color="inherit"
//             >
//               <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
//                 {user?.name?.charAt(0) || 'A'}
//               </Avatar>
//             </IconButton>
//             <Menu
//               id="menu-appbar"
//               anchorEl={anchorEl}
//               anchorOrigin={{
//                 vertical: 'bottom',
//                 horizontal: 'right',
//               }}
//               keepMounted
//               transformOrigin={{
//                 vertical: 'top',
//                 horizontal: 'right',
//               }}
//               open={Boolean(anchorEl)}
//               onClose={handleClose}
//             >
//               <MenuItem onClick={handleClose}>
//                 <ListItemIcon>
//                   <AccountCircle fontSize="small" />
//                 </ListItemIcon>
//                 <ListItemText primary={user?.name} secondary={user?.email} />
//               </MenuItem>
//               <Divider />
//               <MenuItem onClick={handleLogout}>
//                 <ListItemIcon>
//                   <Logout fontSize="small" />
//                 </ListItemIcon>
//                 <ListItemText primary="Logout" />
//               </MenuItem>
//             </Menu>
//           </Box>
        
//         </Toolbar>
//       </AppBar>
//       <Box
//         component="nav"
//         sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
//         aria-label="mailbox folders"
//       >
//         <Drawer
//           variant="temporary"
//           open={mobileOpen}
//           onClose={handleDrawerToggle}
//           ModalProps={{
//             keepMounted: true,
//           }}
//           sx={{
//             display: { xs: 'block', sm: 'none' },
//             '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
//           }}
//         >
//           {drawer}
//         </Drawer>
//         <Drawer
//           variant="permanent"
//           sx={{
//             display: { xs: 'none', sm: 'block' },
//             '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
//           }}
//           open
//         >
//           {drawer}
//         </Drawer>
//       </Box>
//       <Box
//         component="main"
//         sx={{
//           flexGrow: 1,
//           p: 3,
//           width: { sm: `calc(100% - ${drawerWidth}px)` },
//           mt: 8,
//           minHeight: '100vh',
//           backgroundColor: '#f5f5f5',
//         }}
//       >
//         {children}
//       </Box>
//     </Box>
//   );
// };

// export default Layout;