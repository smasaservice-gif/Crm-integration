import React from 'react';
import { Box, Typography } from '@mui/material';

const Users: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Users
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Manage system users and permissions.
      </Typography>
    </Box>
  );
};

export default Users;

