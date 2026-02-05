import React from 'react';
import { Box, AppBar, Toolbar, Typography, Button, IconButton, Chip } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { useWebSocket } from '../context/WebSocketContext';
import { useTestHarness } from '../context/TestHarnessContext';

export default function MainLayout({ children }) {
    const { status, disconnect } = useWebSocket();
    const { isTestMode, setIsTestMode } = useTestHarness();

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
            <AppBar position="static" color="default" elevation={1}>
                <Toolbar>
                    <IconButton edge="start" color="inherit" aria-label="menu" sx={{ mr: 2 }}>
                        <MenuIcon />
                    </IconButton>
                    <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                        KONE Lift Dashboard
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                        <Chip
                            label={status}
                            color={status === 'OPEN' ? 'success' : status === 'ERROR' ? 'error' : 'default'}
                            size="small"
                        />
                        <Button
                            variant={isTestMode ? "contained" : "outlined"}
                            color="warning"
                            size="small"
                            onClick={() => setIsTestMode(!isTestMode)}
                        >
                            {isTestMode ? 'Test Mode' : 'Live Mode'}
                        </Button>
                        {status === 'OPEN' && (
                            <Button color="inherit" onClick={disconnect}>Disconnect</Button>
                        )}
                    </Box>
                </Toolbar>
            </AppBar>
            <Box component="main" sx={{ flexGrow: 1, p: 2, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {children}
            </Box>
        </Box>
    );
}
