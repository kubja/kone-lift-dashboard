import React from 'react';
import { Grid, Paper, Typography, Box } from '@mui/material';
import LoginPanel from '../components/LoginPanel';
import BuildingConfigPanel from '../components/BuildingConfigPanel';
import ShaftView from '../components/ShaftView';
import ActivityLog from '../components/ActivityLog';
import TestControls from '../components/TestControls';
import { useWebSocket } from '../context/WebSocketContext';
import { useLiftData } from '../context/LiftDataContext';

const Dashboard = () => {
    const { status } = useWebSocket();
    const { state, buildingId } = useLiftData();
    const { buildingConfig } = state;

    return (
        <Grid container spacing={3} sx={{ height: '100%', minHeight: 0, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
            {/* Sidebar: Controls & Logs */}
            <Grid item xs={12} md={3} lg={2} sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                minWidth: { md: '200px' },
                maxWidth: { md: '300px' },
                overflow: 'hidden',
                flexShrink: 0
            }}>
                <TestControls />
                <LoginPanel />
                {status === 'OPEN' && <BuildingConfigPanel />}
                <ActivityLog />
            </Grid>

            {/* Main View: Shafts */}
            <Grid item xs={12} md={9} lg={10} sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                flexGrow: 1,
                minWidth: 0 // Prevent grid item from overflowing container
            }}>
                <Paper sx={{ p: 0, flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <Typography
                        variant="h6"
                        gutterBottom
                        noWrap
                        sx={{
                            p: 2,
                            pb: 0,
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                        }}
                    >
                        {buildingConfig ? `Building: ${buildingConfig.buildingName || buildingConfig.buildingId || buildingId || 'Loaded'} ` : 'Lift Shaft View'}
                    </Typography>
                    <Box sx={{ flexGrow: 1, position: 'relative', overflow: 'hidden', display: 'flex' }}>
                        <ShaftView />
                    </Box>
                </Paper>

                {/* Debug Info */}
                <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid rgba(255,255,255,0.1)' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontFamily: 'monospace' }}>
                        DEBUG INFO: Lifts: {state.lifts?.length || 0} | Floors: {state.floors} | Config: {state.buildingConfig ? 'Loaded' : 'None'}
                    </Typography>
                    <details style={{ cursor: 'pointer', color: '#666' }}>
                        <summary>Show Full State</summary>
                        <pre style={{ fontSize: '10px', overflow: 'auto', maxHeight: '200px', color: '#aaa' }}>
                            {JSON.stringify({
                                buildingId: buildingId,
                                config: state.buildingConfig,
                                lifts: state.lifts,
                                mapping: state.areaToLiftMap
                            }, null, 2)}
                        </pre>
                    </details>
                </Box>
            </Grid>
        </Grid>
    );
};

export default Dashboard;
