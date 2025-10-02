import React from 'react';
import { Box, Typography } from '@mui/material';

const Campaigns: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Campaigns
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Create and manage your marketing campaigns.
      </Typography>
    </Box>
  );
};

export default Campaigns;

