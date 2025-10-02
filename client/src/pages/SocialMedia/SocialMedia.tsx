import React from 'react';
import { Box, Typography } from '@mui/material';

const SocialMedia: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Social Media
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Manage your social media posts and campaigns.
      </Typography>
    </Box>
  );
};

export default SocialMedia;

