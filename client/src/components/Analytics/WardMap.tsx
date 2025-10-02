import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  IconButton,
  Tooltip,
  Paper,
  Chip,
  LinearProgress,
  Alert,
  Grid
} from '@mui/material';
import {
  Map as MapIcon,
  LocationOn,
  ZoomIn,
  ZoomOut,
  Layers
} from '@mui/icons-material';
import { api } from '../../services/api';

interface WardBoundary {
  id: string;
  name: string;
  properties: {
    complaintCount: number;
    resolutionRate: number;
    riskLevel: string;
  };
}

const RISK_COLORS = {
  low: '#4ade80',      // Green
  medium: '#facc15',   // Yellow
  high: '#f97316',     // Orange
  critical: '#dc2626'  // Red
};

const WardMap: React.FC = () => {
  const [mapData, setMapData] = useState<any>(null);
  const [selectedWard, setSelectedWard] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMapData();
  }, []);

  const fetchMapData = async () => {
    try {
      setLoading(true);
      
      const response = await api.get('/analytics/ward-map');
      if (response.data.success) {
        setMapData(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch map data:', error);
      // Simple fallback data
      setMapData({
        wardBoundaries: [
          {
            id: 'ward-cbd',
            name: 'Central Business District',
            properties: {
              complaintCount: 89,
              resolutionRate: 85.4,
              riskLevel: 'critical'
            }
          },
          {
            id: 'ward-north',
            name: 'Residential North',
            properties: {
              complaintCount: 67,
              resolutionRate: 86.6,
              riskLevel: 'medium'
            }
          },
          {
            id: 'ward-industrial',
            name: 'Industrial Zone',
            properties: {
              complaintCount: 45,
              resolutionRate: 84.4,
              riskLevel: 'high'
            }
          }
        ],
        hotspots: [
          {
            id: 'hotspot-cbd-1',
            name: 'Peak Traffic Congestion',
            type: 'complaint',
            severity: 'critical'
          },
          {
            id: 'hotspot-north-1',
            name: 'Housing Maintenance Issues',
            type: 'service_outage',
            severity: 'medium'
          }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  const getWardColor = (ward: WardBoundary) => {
    const color = RISK_COLORS[ward.properties.riskLevel as keyof typeof RISK_COLORS] || RISK_COLORS.low;
    return selectedWard === ward.id ? color + 'CC' : color + 'CC';
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>Loading ward map...</Typography>
      </Box>
    );
  }

  if (!mapData) {
    return (
      <Alert severity="error">
        Failed to load map data. Please refresh the page.
      </Alert>
    );
  }

  return (
    <Box sx={{ position: 'relative', height: '100%', width: '100%' }}>
      {/* Map Controls */}
      <Box sx={{ position: 'absolute', top: 16, left: 16, zIndex: 1000 }}>
        <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Tooltip title="Zoom In">
            <IconButton size="small">
              <ZoomIn />
            </IconButton>
          </Tooltip>
          <Tooltip title="Zoom Out">
            <IconButton size="small">
              <ZoomOut />
            </IconButton>
          </Tooltip>
          <Tooltip title="Toggle Hotspots">
            <IconButton size="small">
              <Layers />
            </IconButton>
          </Tooltip>
        </Paper>
      </Box>

      {/* Map Container */}
      <Box 
        sx={{ 
          width: '100%', 
          height: 600, 
          backgroundColor: '#f5f5f5',
          borderRadius: 3,
          position: 'relative',
          overflow: 'hidden',
          border: '1px solid #e0e0e0'
        }}
      >
        <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
          {/* Render Ward Boundaries */}
          {(mapData.wardBoundaries || []).map((ward: WardBoundary, index: number) => (
            <Box
              key={ward.id}
              sx={{
                position: 'absolute',
                left: `${20 + index * 15}%`,
                top: `${20 + index * 12}%`,
                width: `${8 + index * 2}vw`,
                height: `${6 + index * 2}vh`,
                backgroundColor: getWardColor(ward),
                borderRadius: '8px',
                border: selectedWard === ward.id ? '3px solid #1976d2' : '2px solid rgba(0,0,0,0.3)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '12px',
                textAlign: 'center',
                boxShadow: selectedWard === ward.id ? '0 4px 16px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.2)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'scale(1.05)',
                  zIndex: 10
                }
              }}
              onClick={() => setSelectedWard(ward.id)}
            >
              <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                {ward.name.split(' ')[0]}
              </Typography>
              <Chip 
                label={ward.properties.riskLevel.toUpperCase()} 
                size="small" 
                sx={{ 
                  backgroundColor: 'rgba(255,255,255,0.8)',
                  color: ward.properties.riskLevel,
                  fontSize: '9px',
                  height: 16,
                  mt: 0.5
                }} 
              />
            </Box>
          ))}
        </Box>
      </Box>

      {/* Selected Ward Details */}
      {selectedWard && (
        <Card sx={{ position: 'absolute', bottom: 16, left: 16, minWidth: 300, zIndex: 1000 }}>
          <CardContent>
            {(() => {
              const ward = mapData.wardBoundaries.find((w: WardBoundary) => w.id === selectedWard);
              if (!ward) return null;
              
              return (
                <>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LocationOn />
                    {ward.name}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Chip 
                      label={`Risk: ${ward.properties.riskLevel.toUpperCase()}`}
                      sx={{ backgroundColor: RISK_COLORS[ward.properties.riskLevel as keyof typeof RISK_COLORS], color: 'white' }}
                    />
                  </Box>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="h6">{ward.properties.complaintCount}</Typography>
                      <Typography variant="caption" color="text.secondary">Complaints</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="h6">{ward.properties.resolutionRate.toFixed(1)}%</Typography>
                      <Typography variant="caption" color="text.secondary">Resolution Rate</Typography>
                    </Grid>
                  </Grid>
                </>
              );
            })()}
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default WardMap;