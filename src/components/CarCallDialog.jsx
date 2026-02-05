import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem } from '@mui/material';

export default function CarCallDialog({ open, onClose, onCall, terminals = [], liftId }) {
    const [destination, setDestination] = useState('');
    const [terminal, setTerminal] = useState(terminals[0]?.terminal_id || 1);

    const handleCall = () => {
        if (destination) {
            onCall(terminal, parseInt(destination, 10));
            onClose();
        }
    };

    return (
        <Dialog open={open} onClose={onClose}>
            <DialogTitle>Make Car Call {liftId ? `for ${liftId}` : ''}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1, minWidth: 300 }}>
                <TextField
                    label="Destination Floor"
                    type="number"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                    fullWidth
                    autoFocus
                />

                {terminals.length > 0 && (
                    <TextField
                        select
                        label="Terminal"
                        value={terminal}
                        onChange={e => setTerminal(e.target.value)}
                        fullWidth
                    >
                        {terminals.map((t) => (
                            <MenuItem key={t.terminal_id} value={t.terminal_id}>
                                {t.name || `Terminal ${t.terminal_id}`}
                            </MenuItem>
                        ))}
                    </TextField>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Cancel</Button>
                <Button onClick={handleCall} variant="contained">Call</Button>
            </DialogActions>
        </Dialog>
    );
}
