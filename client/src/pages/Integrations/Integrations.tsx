import React from 'react';
import { Box, Typography } from '@mui/material';

const Integrations: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Integrations
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Manage external system integrations.
      </Typography>
    </Box>
  );
};

export default Integrations;

