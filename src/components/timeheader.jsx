import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Chip
} from '@mui/material';
import { AccessTime } from '@mui/icons-material';

const ZONE_OPTIONS = [
  { label: 'US (ET)', timeZone: 'America/New_York' },
  { label: 'Nepal (NPT)', timeZone: 'Asia/Kathmandu' },
];

const HeaderRight = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [tzAnchorEl, setTzAnchorEl] = useState(null);
  const [zone, setZone] = useState(ZONE_OPTIONS[0]); // default US

  // tick every second
  useEffect(() => {
    const iv = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  const openMenu = (e) => setTzAnchorEl(e.currentTarget);
  const closeMenu = () => setTzAnchorEl(null);
  const selectZone = (option) => {
    setZone(option);
    closeMenu();
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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

      {/* Time */}
      <Typography variant="body2" color="text.secondary">
        {currentTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
          timeZone: zone.timeZone,
        })}
      </Typography>

      {/* Active zone chip */}
      <Chip label={zone.label} size="small" variant="outlined" />

      {/* Timezone selector */}
      <IconButton onClick={openMenu} color="inherit">
        <AccessTime />
      </IconButton>
      <Menu
        anchorEl={tzAnchorEl}
        open={Boolean(tzAnchorEl)}
        onClose={closeMenu}
      >
        {ZONE_OPTIONS.map(opt => (
          <MenuItem
            key={opt.timeZone}
            selected={opt.timeZone === zone.timeZone}
            onClick={() => selectZone(opt)}
          >
            {opt.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
};

export default HeaderRight;
