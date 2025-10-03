import React, { useState } from 'react';
import { Box, Tabs, Tab, Container } from '@mui/material';
import CampaignIntelligence from '../../components/Campaigns/CampaignIntelligence';
import DepartmentCampaignView from '../../components/Campaigns/DepartmentCampaignView';
import CampaignManagement from '../../components/Campaigns/CampaignManagement';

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
      id={`campaigns-tabpanel-${index}`}
      aria-labelledby={`campaigns-tab-${index}`}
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

const Campaigns: React.FC = () => {
  const [value, setValue] = useState(0);

  const handleChange = (event: React.SyntheticEvent, newValue: number) => {
    setValue(newValue);
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={value} onChange={handleChange} aria-label="campaigns tabs">
          <Tab label="🎯 Campaign Intelligence" />
          <Tab label="📊 Department View" />
          <Tab label="⚙️ Campaign Management" />
        </Tabs>
      </Box>

      <TabPanel value={value} index={0}>
        <CampaignIntelligence />
      </TabPanel>
      
      <TabPanel value={value} index={1}>
        <DepartmentCampaignView />
      </TabPanel>
      
      <TabPanel value={value} index={2}>
        <CampaignManagement />
      </TabPanel>
    </Container>
  );
};

export default Campaigns;

