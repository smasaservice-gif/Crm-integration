import React, { useState } from 'react';
import { Box, Tabs, Tab, Container } from '@mui/material';
import { DataAnalytics } from '../../components/Analytics/DataAnalytics';
import ComprehensiveAnalytics from '../../components/Analytics/ComprehensiveAnalytics';
import SDIDashboard from '../../components/Analytics/SDIDashboard';
import HotspotAnalysis from '../../components/Analytics/HotspotAnalysis';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analytics-tabpanel-${index}`}
      aria-labelledby={`analytics-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ py: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const Analytics: React.FC = () => {
  const [value, setValue] = useState(0);

  const handleChange = (event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={value} onChange={handleChange} aria-label="analytics tabs">
          <Tab label="📊 Data Analytics" />
          <Tab label="📈 Comprehensive Analytics" />
          <Tab label="🎯 SDI Dashboard" />
          <Tab label="🗺️ Hotspot Analysis" />
        </Tabs>
      </Box>

      <TabPanel value={value} index={0}>
        <DataAnalytics />
      </TabPanel>
      
      <TabPanel value={value} index={1}>
        <ComprehensiveAnalytics />
      </TabPanel>
      
      <TabPanel value={value} index={2}>
        <SDIDashboard />
      </TabPanel>
      
      <TabPanel value={value} index={3}>
        <HotspotAnalysis />
      </TabPanel>
    </Container>
  );
};

export default Analytics;

