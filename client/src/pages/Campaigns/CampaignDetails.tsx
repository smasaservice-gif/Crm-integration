import React from 'react';
import { Box, Typography } from '@mui/material';

const CampaignDetails: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Campaign Details
      </Typography>
      <Typography variant="body1" color="text.secondary">
        View and edit campaign details.
      </Typography>
    </Box>
  );
};

export default CampaignDetails;

