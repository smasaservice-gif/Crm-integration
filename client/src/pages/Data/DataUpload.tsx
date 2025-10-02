import React from 'react';
import { Box, Typography } from '@mui/material';
import { FileUpload } from '../../components/Data/FileUpload';

const DataUpload: React.FC = () => {
  return (
    <Box>
      <FileUpload
        onUploadSuccess={(result) => {
          console.log('Upload successful:', result);
        }}
        onUploadError={(error) => {
          console.error('Upload error:', error);
        }}
      />
    </Box>
  );
};

export default DataUpload;