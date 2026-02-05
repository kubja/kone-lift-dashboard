import React from 'react';
import { Paper, Typography, Button, Box } from '@mui/material';
import { useTestHarness } from '../context/TestHarnessContext';

export default function TestControls() {
    const { isTestMode, runScenario } = useTestHarness();

    if (!isTestMode) return null;

    return (
        <Paper sx={{ p: 2, mb: 2, bgcolor: 'warning.dark', color: 'warning.contrastText' }}>
            <Typography variant="h6" gutterBottom>Test Controls</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                    variant="contained"
                    color="secondary"
                    onClick={() => runScenario('moving_up')}
                >
                    Simulate Lift Moving Up
                </Button>
            </Box>
        </Paper>
    );
}
