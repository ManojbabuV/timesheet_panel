import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Menu,
  MenuItem
} from '@mui/material';
import { AccessTime } from '@mui/icons-material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import logo from './company1.png';
const ZONE_OPTIONS = [
  { label: 'US (ET)', timeZone: 'America/New_York' },
  { label: 'Nepal (NPT)', timeZone: 'Asia/Kathmandu' },
];

const HeaderRight = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [anchorEl, setAnchorEl] = useState(null);
  const [zone, setZone] = useState(ZONE_OPTIONS[0]);

  useEffect(() => {
    const iv = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(iv); 
  }, []);

  const openMenu = (e) => setAnchorEl(e.currentTarget);
  const closeMenu = () => setAnchorEl(null);
  const selectZone = (opt) => {
    setZone(opt);
    closeMenu();
  };
  const menuOpen = Boolean(anchorEl);

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {/* Logo + Company Name */}
      {/* <Box sx={{alignItems: 'center'}}> <img
          src={logo}  
          alt="Shangrila Enterprises Logo"
          style={{ height: 32 }}
        />  */}
         
      {/* </Box> */}

      {/* Time + Date stacked */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.2 }}>
        {/* Time */}
        <Typography variant="body1" color="text.primary" sx={{ fontWeight: 600 }}>
          {currentTime.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
            timeZone: zone.timeZone,
          })}
        </Typography>

        {/* Date */}
        <Typography variant="body2" color="text.secondary">
          {currentTime.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: zone.timeZone,
          })}
        </Typography>
      </Box>

      {/* Timezone Selector */}
      <Box
        onClick={openMenu}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 1,
          border: 1,
          borderColor: 'divider',
          borderRadius: 1.5,
          px: 1,
          py: 0.25,
          minWidth: 170,
          cursor: 'pointer',
          '&:hover': { boxShadow: 1 }
        }}
        aria-haspopup="true"
        aria-expanded={menuOpen ? 'true' : undefined}
      >
        <AccessTime fontSize="small" />
        <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <Typography
            variant="body2"
            noWrap
            sx={{ fontWeight: 500 }}
            title={zone.label}
          >
            {zone.label}
          </Typography>
        </Box>
        <ExpandMoreIcon
          fontSize="small"
          sx={{
            transform: menuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 160ms ease'
          }}
        />
      </Box>

      {/* Menu */}
      <Menu
        anchorEl={anchorEl}
        open={menuOpen}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{ elevation: 4 }}
      >
        {ZONE_OPTIONS.map((opt) => (
          <MenuItem
            key={opt.timeZone}
            selected={opt.timeZone === zone.timeZone}
            onClick={() => selectZone(opt)}
            sx={{ gap: 1 }}
          >
            <AccessTime fontSize="small" />
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2">{opt.label}</Typography>
            </Box>
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
};

export default HeaderRight;

//  import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Typography,
//   Menu,
//   MenuItem
// } from '@mui/material';
// import { AccessTime } from '@mui/icons-material';
// import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

// const ZONE_OPTIONS = [
//   { label: 'US (ET)', timeZone: 'America/New_York' },
//   { label: 'Nepal (NPT)', timeZone: 'Asia/Kathmandu' },
// ];

// const HeaderRight = () => {
//   const [currentTime, setCurrentTime] = useState(new Date());
//   const [anchorEl, setAnchorEl] = useState(null);
//   const [zone, setZone] = useState(ZONE_OPTIONS[0]);

//   useEffect(() => {
//     const iv = setInterval(() => setCurrentTime(new Date()), 1000);
//     return () => clearInterval(iv);
//   }, []);

//   const openMenu = (e) => setAnchorEl(e.currentTarget);
//   const closeMenu = () => setAnchorEl(null);
//   const selectZone = (opt) => {
//     setZone(opt);
//     closeMenu();
//   };
//   const menuOpen = Boolean(anchorEl);

//   return (
//     <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//       {/* Logo + Company Name */}
//       <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//         {/* <img
//           src="/logo.png" // <-- Place your logo image in the public folder
//           alt="Shangrila Enterprises Logo"
//           style={{ height: 32 }}
//         /> */}
//         <Typography variant="h6" sx={{ fontWeight: 'bold', whiteSpace: 'nowrap' }}>
//           Shangrila Enterprises
//         </Typography>
//       </Box>

//       {/* Date */}
//       <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
//         {currentTime.toLocaleDateString('en-US', {
//           weekday: 'long',
//           year: 'numeric',
//           month: 'long',
//           day: 'numeric',
//           timeZone: zone.timeZone,
//         })}
//       </Typography>

//       {/* Time */}
//       <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
//         {currentTime.toLocaleTimeString('en-US', {
//           hour: '2-digit',
//           minute: '2-digit',
//           second: '2-digit',
//           hour12: true,
//           timeZone: zone.timeZone,
//         })}
//       </Typography>

//       {/* Timezone Selector */}
//       <Box
//         onClick={openMenu}
//         sx={{
//           display: 'inline-flex',
//           alignItems: 'center',
//           gap: 1,
//           border: 1,
//           borderColor: 'divider',
//           borderRadius: 1.5,
//           px: 1,
//           py: 0.25,
//           minWidth: 170,
//           cursor: 'pointer',
//           '&:hover': { boxShadow: 1 }
//         }}
//         aria-haspopup="true"
//         aria-expanded={menuOpen ? 'true' : undefined}
//       >
//         <AccessTime fontSize="small" />
//         <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
//           <Typography
//             variant="body2"
//             noWrap
//             sx={{ fontWeight: 500 }}
//             title={zone.label}
//           >
//             {zone.label}
//           </Typography>
//         </Box>
//         <ExpandMoreIcon
//           fontSize="small"
//           sx={{
//             transform: menuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
//             transition: 'transform 160ms ease'
//           }}
//         />
//       </Box>

//       {/* Menu */}
//       <Menu
//         anchorEl={anchorEl}
//         open={menuOpen}
//         onClose={closeMenu}
//         anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
//         transformOrigin={{ vertical: 'top', horizontal: 'left' }}
//         PaperProps={{ elevation: 4 }}
//       >
//         {ZONE_OPTIONS.map((opt) => (
//           <MenuItem
//             key={opt.timeZone}
//             selected={opt.timeZone === zone.timeZone}
//             onClick={() => selectZone(opt)}
//             sx={{ gap: 1 }}
//           >
//             <AccessTime fontSize="small" />
//             <Box sx={{ flex: 1 }}>
//               <Typography variant="body2">{opt.label}</Typography>
//             </Box>
//           </MenuItem>
//         ))}
//       </Menu>
//     </Box>
//   );
// };

// export default HeaderRight;




// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Typography,
//   IconButton,
//   Menu,
//   MenuItem,
//   Chip
// } from '@mui/material';
// import { AccessTime } from '@mui/icons-material';

// const ZONE_OPTIONS = [
//   { label: 'US (ET)', timeZone: 'America/New_York' },
//   { label: 'Nepal (NPT)', timeZone: 'Asia/Kathmandu' },
// ];

// const HeaderRight = () => {
//   const [currentTime, setCurrentTime] = useState(new Date());
//   const [tzAnchorEl, setTzAnchorEl] = useState(null);
//   const [zone, setZone] = useState(ZONE_OPTIONS[0]); // default US

//   // tick every second
//   useEffect(() => {
//     const iv = setInterval(() => setCurrentTime(new Date()), 1000);
//     return () => clearInterval(iv);
//   }, []);

//   const openMenu = (e) => setTzAnchorEl(e.currentTarget);
//   const closeMenu = () => setTzAnchorEl(null);
//   const selectZone = (option) => {
//     setZone(option);
//     closeMenu();
//   };

//   return (
//     <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//       {/* Date */}
//       <Typography variant="body2" color="text.secondary">
//         {currentTime.toLocaleDateString('en-US', {
//           weekday: 'long',
//           year: 'numeric',
//           month: 'long',
//           day: 'numeric',
//           timeZone: zone.timeZone,
//         })}
//       </Typography>

//       {/* Time */}
//       <Typography variant="body2" color="text.secondary">
//         {currentTime.toLocaleTimeString('en-US', {
//           hour: '2-digit',
//           minute: '2-digit',
//           second: '2-digit',
//           hour12: true,
//           timeZone: zone.timeZone,
//         })}
//       </Typography>

//       {/* Active zone chip */}
//       <Chip label={zone.label} size="small" variant="outlined" />

//       {/* Timezone selector */}
//       <IconButton onClick={openMenu} color="inherit">
//         <AccessTime />
//       </IconButton>
//       <Menu
//         anchorEl={tzAnchorEl}
//         open={Boolean(tzAnchorEl)}
//         onClose={closeMenu}
//       >
//         {ZONE_OPTIONS.map(opt => (
//           <MenuItem
//             key={opt.timeZone}
//             selected={opt.timeZone === zone.timeZone}
//             onClick={() => selectZone(opt)}
//           >
//             {opt.label}
//           </MenuItem>
//         ))}
//       </Menu>
//     </Box>
//   );
// };

// export default HeaderRight;
