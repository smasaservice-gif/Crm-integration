import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Typography,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Dashboard,
  Storage,
  Campaign,
  Analytics,
  Settings,
  People,
  Share,
  Upload,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

interface MenuItem {
  text: string;
  icon: React.ReactNode;
  path: string;
  roles?: string[];
}

const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const menuItems: MenuItem[] = [
    {
      text: 'Dashboard',
      icon: <Dashboard />,
      path: '/dashboard',
    },
    {
      text: 'Data Sources',
      icon: <Storage />,
      path: '/data',
    },
    {
      text: 'Upload Data',
      icon: <Upload />,
      path: '/data/upload',
      roles: ['ADMIN', 'MANAGER', 'ANALYST'],
    },
    {
      text: 'Campaign Intelligence',
      icon: <Campaign />,
      path: '/campaigns/intelligence',
      roles: ['ADMIN', 'MANAGER', 'ANALYST'],
    },
    {
      text: 'Social Media',
      icon: <Share />,
      path: '/social-media',
    },
    {
      text: 'Analytics',
      icon: <Analytics />,
      path: '/analytics',
    },
    {
      text: 'Integrations',
      icon: <Settings />,
      path: '/integrations',
      roles: ['ADMIN', 'MANAGER'],
    },
    {
      text: 'Users',
      icon: <People />,
      path: '/users',
      roles: ['ADMIN', 'MANAGER'],
    },
  ];

  const handleItemClick = (path: string) => {
    navigate(path);
    if (isMobile) {
      onClose();
    }
  };

  const filteredMenuItems = menuItems.filter(item => {
    if (!item.roles) return true;
    return user?.role && item.roles.includes(user.role);
  });

  const drawerContent = (
    <Box sx={{ width: 240, height: '100%', flexShrink: 0 }}>
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography 
          variant="h6" 
          sx={{ 
            color: 'primary.main',
            fontWeight: 600, // Semi-bold weight per SMAAS guide
            fontSize: '1.125rem', // text-lg equivalent
            letterSpacing: '-0.02em', // tracking-tight
            lineHeight: 1.25, // leading-snug
            fontFamily: '"Inter", ui-sans-serif, system-ui',
          }}
        >
          CRM Platform
        </Typography>
      </Box>

      <Divider />

      <List>
        {filteredMenuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => handleItemClick(item.path)}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: theme.palette.primary.main,
                  color: theme.palette.primary.contrastText,
                  '&:hover': {
                    backgroundColor: theme.palette.primary.dark,
                  },
                  '& .MuiListItemIcon-root': {
                    color: theme.palette.primary.contrastText,
                  },
                },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText 
                primary={item.text}
                sx={{
                  '& .MuiListItemText-primary': {
                    fontSize: '0.875rem', // text-sm
                    fontWeight: 500, // Medium weight per SMAAS guide
                    letterSpacing: '0em', // tracking-normal
                    lineHeight: 1.25,
                    fontFamily: '"Inter", ui-sans-serif, system-ui',
                  },
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Drawer
      variant={isMobile ? 'temporary' : 'persistent'}
      anchor="left"
      open={open}
      onClose={onClose}
      sx={{
        width: 240,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 240,
          boxSizing: 'border-box',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};

export default Sidebar;
