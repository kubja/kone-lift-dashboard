import React, { useState, useEffect } from 'react';
import { Paper, Typography, TextField, Button, Box, Alert, Collapse } from '@mui/material';
import { useWebSocket } from '../context/WebSocketContext';
import { KoneApi } from '../services/koneApi';

export default function LoginPanel() {
    const { connect, status, fetchInventory } = useWebSocket();
    const [username, setUsername] = useState(localStorage.getItem('kone:username') || '');
    const [password, setPassword] = useState('');
    const [token, setToken] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => { localStorage.setItem('kone:username', username); }, [username]);

    const handleLogin = async () => {
        setLoading(true);
        setError('');
        try {
            const api = new KoneApi();
            const data = await api.login({ username, password });
            if (data.access_token) {
                setToken(data.access_token);
                connect(data.access_token);

                // Fetch building inventory
                try {
                    await fetchInventory(data.access_token);
                    console.log('[Login] Building inventory fetched successfully');
                } catch (invError) {
                    console.warn('[Login] Failed to fetch inventory:', invError);
                    // Don't fail login if inventory fetch fails
                }
            } else {
                setError(data.error_description || 'Login failed');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleConnectToken = () => {
        if (token) connect(token);
    };

    if (status === 'OPEN') {
        return (
            <Paper sx={{ p: 2 }}>
                <Typography variant="subtitle1" color="success.main">System Connected</Typography>
                <Typography variant="body2" color="text.secondary">Logged in as {username}</Typography>
            </Paper>
        )
    }

    return (
        <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography variant="h6">Connection</Typography>
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
                label="Client ID"
                size="small"
                value={username}
                onChange={e => setUsername(e.target.value)}
                fullWidth
            />
            <TextField
                label="Client Secret"
                size="small"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                fullWidth
            />

            <Box sx={{ display: 'flex', gap: 1 }}>
                <Button variant="contained" onClick={handleLogin} disabled={loading} fullWidth>
                    {loading ? 'Logging in...' : 'Login & Connect'}
                </Button>
            </Box>

            <Typography variant="caption" sx={{ textAlign: 'center' }}>- OR -</Typography>

            <TextField
                label="Access Token"
                size="small"
                value={token}
                onChange={e => setToken(e.target.value)}
                fullWidth
            />
            <Button variant="outlined" onClick={handleConnectToken} disabled={!token}>
                Connect with Token
            </Button>

        </Paper>
    );
}
