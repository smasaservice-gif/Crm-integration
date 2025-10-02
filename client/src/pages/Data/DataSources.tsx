import React from 'react';
import { Box, Typography } from '@mui/material';

const DataSources: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Data Sources
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Manage your data sources and integrations.
      </Typography>
    </Box>
  );
};

export default DataSources;

