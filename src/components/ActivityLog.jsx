import React from 'react';
import { Paper, Typography, List, ListItem, ListItemText, Box } from '@mui/material';
import { useLiftData } from '../context/LiftDataContext';
import { Circle } from '@mui/icons-material';

const getLogColor = (type) => {
    switch (type) {
        case 'error': return 'error.main';
        case 'warning': return 'warning.main';
        case 'success': return 'success.main';
        default: return 'text.secondary';
    }
};

export default function ActivityLog() {
    const { state } = useLiftData();
    const { logs } = state;

    return (
        <Paper sx={{ p: 2, flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Typography variant="h6" gutterBottom>Activity Log</Typography>
            <List dense sx={{ overflow: 'auto', flexGrow: 1 }}>
                {logs.map((log) => (
                    <ListItem key={log.id} sx={{ px: 1, py: 0.5 }}>
                        <ListItemText
                            primary={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Circle sx={{ fontSize: 8, color: getLogColor(log.type) }} />
                                    <Typography variant="body2">{log.message}</Typography>
                                </Box>
                            }
                            secondary={new Date(log.timestamp).toLocaleTimeString()}
                        />
                    </ListItem>
                ))}
            </List>
        </Paper>
    );
}
