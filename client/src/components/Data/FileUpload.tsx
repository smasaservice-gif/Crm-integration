import React, { useState, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  LinearProgress,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Card,
  CardContent,
  Divider
} from '@mui/material';
import {
  CloudUpload,
  CheckCircle,
  Error,
  Info,
  Delete,
  Visibility,
  Download
} from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';

interface FileUploadProps {
  onUploadSuccess?: (result: any) => void;
  onUploadError?: (error: string) => void;
}

interface UploadedFile {
  id: string;
  name: string;
  type: string;
  recordCount: number;
  status: string;
  uploadedAt: string;
  uploadedBy: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface ProcessingResult {
  dataSourceId: string;
  recordCount: number;
  processedRecords: number;
  errors: any[];
  summary: any;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onUploadSuccess,
  onUploadError
}) => {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [processingResult, setProcessingResult] = useState<ProcessingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewDialog, setPreviewDialog] = useState<{ open: boolean; dataSourceId: string | null }>({
    open: false,
    dataSourceId: null
  });
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; file: UploadedFile | null }>({
    open: false,
    file: null
  });
  const [deleting, setDeleting] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name.replace(/\.[^/.]+$/, ''));
      formData.append('description', `Uploaded file: ${file.name}`);

      const response = await api.uploadFile('/data/upload', formData, {
        onUploadProgress: (progressEvent: any) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          setUploadProgress(progress);
        },
      });

      if (response.data.success) {
        const result = {
          dataSourceId: response.data.data.id,
          recordCount: response.data.data.recordCount,
          processedRecords: response.data.data.processingResult.validRecords,
          errors: response.data.data.processingResult.errors,
          summary: response.data.data.processingResult.summary
        };
        setProcessingResult(result);
        setSuccess(`File uploaded and processed successfully! ${result.processedRecords} records processed.`);
        onUploadSuccess?.(result);
        
        // Refresh the uploaded files list
        await fetchUploadedFiles();
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Upload failed';
      setError(errorMessage);
      onUploadError?.(errorMessage);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [onUploadSuccess, onUploadError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/tab-separated-values': ['.tsv']
    },
    maxFiles: 1,
    disabled: uploading
  });

  const fetchUploadedFiles = async () => {
    try {
      const response = await api.get('/data/sources');
      if (response.data.success) {
        setUploadedFiles(response.data.data.sources);
      }
    } catch (err) {
      console.error('Failed to fetch uploaded files:', err);
    }
  };

  const handlePreview = async (dataSourceId: string) => {
    try {
      const response = await api.get(`/data/sources/${dataSourceId}/preview?limit=10`);
      if (response.data.success) {
        setPreviewData(response.data.data.preview);
        setPreviewDialog({ open: true, dataSourceId });
      }
    } catch (err) {
      console.error('Failed to fetch preview data:', err);
    }
  };

  const handleDelete = async (file: UploadedFile) => {
    setDeleteDialog({ open: true, file });
  };

  const confirmDelete = async () => {
    if (!deleteDialog.file) return;
    
    setDeleting(true);
    try {
      const response = await api.deleteDataSource(deleteDialog.file.id);
      if (response.data.success) {
        setSuccess(`File '${deleteDialog.file.name}' deleted successfully. ${response.data.data.removedRecords} records removed.`);
        setUploadedFiles(prev => prev.filter(f => f.id !== deleteDialog.file!.id));
        setDeleteDialog({ open: false, file: null });
        // Clear any processing result if it was for the deleted file
        if (processingResult?.dataSourceId === deleteDialog.file.id) {
          setProcessingResult(null);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete file');
    } finally {
      setDeleting(false);
    }
  };

  React.useEffect(() => {
    fetchUploadedFiles();
  }, []);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Data Upload
      </Typography>
      
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Upload CSV, Excel, or TSV files to populate your dashboard with customer data.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Upload Area */}
      <Paper
        {...getRootProps()}
        sx={{
          p: 4,
          textAlign: 'center',
          border: '2px dashed',
          borderColor: isDragActive ? 'primary.main' : 'grey.300',
          backgroundColor: isDragActive ? 'action.hover' : 'background.paper',
          cursor: uploading ? 'not-allowed' : 'pointer',
          opacity: uploading ? 0.6 : 1,
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            borderColor: 'primary.main',
            backgroundColor: 'action.hover'
          }
        }}
      >
        <input {...getInputProps()} />
        <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
        <Typography variant="h6" gutterBottom>
          {isDragActive ? 'Drop the file here' : 'Drag & drop a file here, or click to select'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Supports CSV, Excel (.xlsx, .xls), and TSV files up to 50MB
        </Typography>
        
        {uploading && (
          <Box sx={{ mt: 2 }}>
            <LinearProgress variant="determinate" value={uploadProgress} />
            <Typography variant="body2" sx={{ mt: 1 }}>
              Uploading... {uploadProgress}%
            </Typography>
          </Box>
        )}
      </Paper>

      {/* Processing Results */}
      {processingResult && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Processing Results
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="primary">
                    {processingResult.recordCount}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Records
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="success.main">
                    {processingResult.processedRecords}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Processed
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="error.main">
                    {processingResult.errors?.length || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Errors
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center">
                  <Typography variant="h4" color="info.main">
                    {processingResult.summary?.fields?.length || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Fields
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Uploaded Files List */}
      {uploadedFiles && uploadedFiles.length > 0 && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Uploaded Data Sources
            </Typography>
            <List>
              {uploadedFiles.map((file, index) => (
                <React.Fragment key={file.id}>
                  <ListItem
                    secondaryAction={
                      <Box>
                        <IconButton
                          edge="end"
                          onClick={() => handlePreview(file.id)}
                          title="Preview Data"
                        >
                          <Visibility />
                        </IconButton>
                        <IconButton
                          edge="end"
                          onClick={() => handleDelete(file)}
                          title="Delete"
                          color="error"
                        >
                          <Delete />
                        </IconButton>
                      </Box>
                    }
                  >
                    <ListItemIcon>
                      {file.status === 'active' ? (
                        <CheckCircle color="success" />
                      ) : (
                        <Error color="error" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={file.name}
                      secondary={
                        <Box>
                          <Typography variant="body2" component="span">
                            {file.type.toUpperCase()} • {file.recordCount} records • 
                            Uploaded by {file.uploadedBy.firstName} {file.uploadedBy.lastName}
                          </Typography>
                          <Box sx={{ mt: 0.5 }}>
                            <Chip
                              label={file.status}
                              size="small"
                              color={file.status === 'active' ? 'success' : 'error'}
                            />
                            <Chip
                              label={new Date(file.uploadedAt).toLocaleDateString()}
                              size="small"
                              variant="outlined"
                              sx={{ ml: 1 }}
                            />
                          </Box>
                        </Box>
                      }
                    />
                  </ListItem>
                  {index < uploadedFiles.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {/* Preview Dialog */}
      <Dialog
        open={previewDialog.open}
        onClose={() => setPreviewDialog({ open: false, dataSourceId: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Data Preview</DialogTitle>
        <DialogContent>
          {previewData && previewData.length > 0 ? (
            <Box sx={{ overflow: 'auto', maxHeight: 400 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f5f5f5' }}>
                    {Object.keys(previewData[0]).map((key) => (
                      <th key={key} style={{ padding: '8px', border: '1px solid #ddd', textAlign: 'left' }}>
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, index) => (
                    <tr key={index}>
                      {Object.values(row).map((value: any, cellIndex) => (
                        <td key={cellIndex} style={{ padding: '8px', border: '1px solid #ddd' }}>
                          {value?.toString() || '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          ) : (
            <Typography>No data available for preview</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewDialog({ open: false, dataSourceId: null })}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, file: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Are you sure you want to delete the data source <strong>"{deleteDialog.file?.name}"</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This action will permanently remove:
          </Typography>
          <Box component="ul" sx={{ mt: 1, pl: 2 }}>
            <li>All {deleteDialog.file?.recordCount} records from this data source</li>
            <li>The data source configuration</li>
            <li>Any analytics data associated with this source</li>
          </Box>
          <Alert severity="warning" sx={{ mt: 2 }}>
            This action cannot be undone.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteDialog({ open: false, file: null })}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmDelete}
            color="error"
            variant="contained"
            disabled={deleting}
            startIcon={deleting ? <LinearProgress size={16} /> : <Delete />}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
