import React, { useState, useEffect } from 'react';
import { Paper, Typography, TextField, Button, Box } from '@mui/material';
import { useLiftData } from '../context/LiftDataContext';
import { useWebSocket } from '../context/WebSocketContext';

export default function BuildingConfigPanel() {
    const { buildingId, setBuildingId, state, fetchConfig, selectedTerminal, setSelectedTerminal } = useLiftData();
    const { inventory, inventoryLoading } = useWebSocket();
    const [localId, setLocalId] = useState(buildingId);
    const { buildingConfig } = state;

    // Extract buildings from inventory
    const buildings = inventory?.buildings || [];

    useEffect(() => {
        setLocalId(buildingId);
    }, [buildingId]);

    const handleSave = () => {
        setBuildingId(localId);
        localStorage.setItem('kone:buildingId', localId);
        fetchConfig(localId); // Trigger fetch explicitly
    };

    return (
        <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography variant="h6">Configuration</Typography>

            {/* Building Selector (if inventory available) */}
            {buildings.length > 0 && (
                <Box>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                        Select Building ({buildings.length} available)
                    </Typography>
                    <select
                        value={localId}
                        onChange={e => setLocalId(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '4px',
                            border: '1px solid #ccc',
                            backgroundColor: '#1e1e1e',
                            color: '#fff',
                            textOverflow: 'ellipsis',
                            overflow: 'hidden',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <option value="">-- Select --</option>
                        {buildings.map(building => (
                            <option key={building.id} value={building.id} title={`${building.name} - ${building.desc}`}>
                                {building.name} - {building.desc.substring(0, 20)}...
                            </option>
                        ))}
                    </select>
                </Box>
            )}

            {inventoryLoading && (
                <Typography variant="caption" color="text.secondary">Loading buildings...</Typography>
            )}

            <TextField
                label="Building ID"
                size="small"
                value={localId}
                onChange={(e) => setLocalId(e.target.value)}
                helperText={buildingConfig ? `Loaded: ${buildingConfig.buildingName || buildingConfig.buildingId || 'Config Active'}` : 'Select from dropdown or enter manually'}
            />
            <Button variant="contained" onClick={handleSave} disabled={localId === buildingId && buildingConfig}>
                {buildingConfig && localId === buildingId ? 'Refetch' : 'Load Config'}
            </Button>

            {/* Terminal Selector */}
            {buildingConfig?.terminals?.length > 0 && (
                <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color="text.secondary">Current Terminal</Typography>
                    <select
                        value={selectedTerminal}
                        onChange={e => setSelectedTerminal(e.target.value)}
                        style={{ width: '100%', padding: '8px', marginTop: '4px', borderRadius: '4px', border: '1px solid #ccc' }}
                    >
                        {buildingConfig.terminals.map(t => (
                            <option key={t.terminal_id} value={t.terminal_id}>
                                {t.name || `Terminal ${t.terminal_id}`}
                            </option>
                        ))}
                    </select>
                </Box>
            )}
        </Paper>
    );
}
