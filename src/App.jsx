import React from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme';
import { WebSocketProvider } from './context/WebSocketContext';
import { TestHarnessProvider } from './context/TestHarnessContext';
import { LiftDataProvider } from './context/LiftDataContext';
import MainLayout from './layout/MainLayout';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <WebSocketProvider>
        <TestHarnessProvider>
          <LiftDataProvider>
            <MainLayout>
              <Dashboard />
            </MainLayout>
          </LiftDataProvider>
        </TestHarnessProvider>
      </WebSocketProvider>
    </ThemeProvider>
  );
}

export default App;
