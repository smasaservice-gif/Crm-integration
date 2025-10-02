import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter } from 'react-router-dom';

// Import global styles and font setup
import './index.css';
import { fontFamily, typographyStyles } from './fonts/inter';

import App from './App';
import { store } from './store';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
      light: '#ff5983',
      dark: '#9a0036',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    // Use Inter font family as per SMAAS guide
    fontFamily: fontFamily.inter,
    
    // Headings: 600-700 weight with tracking-tight (letterSpacing)
    h1: {
      fontSize: '2.5rem',
      fontWeight: 600,
      letterSpacing: '-0.02em', // tracking-tight
      lineHeight: 1.25, // leading-snug
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 600,
      letterSpacing: '-0.02em',
      lineHeight: 1.25,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 600,
      letterSpacing: '-0.02em',
      lineHeight: 1.25,
    },
    h4: {
      fontSize: '1.5rem',
      fontWeight: 600,
      letterSpacing: '-0.02em',
      lineHeight: 1.25,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 600,
      letterSpacing: '-0.02em',
      lineHeight: 1.25,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 600,
      letterSpacing: '-0.02em',
      lineHeight: 1.25,
    },
    // Body text: 400 weight with leading-relaxed
    body1: {
      fontSize: '1rem', // 16px
      fontWeight: 400,
      letterSpacing: '0em', // tracking-normal
      lineHeight: 1.625, // leading-relaxed (26px on 16px base)
    },
    body2: {
      fontSize: '0.9375rem', // 15px as per SMAAS guide
      fontWeight: 400,
      letterSpacing: '0em',
      lineHeight: 1.625,
    },
    // Labels/Buttons: 500 weight
    button: {
      fontSize: '0.875rem', // text-sm
      fontWeight: 500, // font-medium
      letterSpacing: '0em',
      lineHeight: 1.25,
      textTransform: 'none', // Avoid uppercase transformation
    },
    // Small text
    caption: {
      fontSize: '0.875rem', // text-sm
      fontWeight: 400,
      letterSpacing: '0em',
      lineHeight: 1.25,
    },
    // Overline text
    overline: {
      fontSize: '0.75rem',
      fontWeight: 500,
      letterSpacing: '0em',
      lineHeight: 1.25,
      textTransform: 'none',
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          fontWeight: 500, // Medium weight per SMAAS guide
          fontSize: '0.875rem', // text-sm
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          fontFamily: fontFamily.inter,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontFamily: fontFamily.inter,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
          fontWeight: 500, // Medium weight for labels
          fontSize: '0.875rem', // text-sm
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
          fontWeight: 500,
          fontSize: '0.875rem',
          textTransform: 'none',
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
        },
      },
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
        },
      },
    },
    MuiListItemText: {
      styleOverrides: {
        root: {
          fontFamily: fontFamily.inter,
        },
      },
    },
  },
});

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <BrowserRouter>
            <AuthProvider>
              <SocketProvider>
                <App />
              </SocketProvider>
            </AuthProvider>
          </BrowserRouter>
        </ThemeProvider>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </Provider>
  </React.StrictMode>
);

