import React from 'react';
import { Box, Paper, Typography, Button } from '@mui/material';

const LiftCar = ({ liftId, floor, doorState, status, isActiveCall, holdTimer, onHold }) => {
    // floor is 1-indexed. We need to convert to percentage or pixels.
    // Assuming ShaftView passes a calculation function or we use standard height.
    // For simplicity, let's assume each floor is 60px high.
    // We'll use bottom positioning.
    const floorHeight = 60;
    const bottomPos = (floor - 1) * floorHeight + 5; // Centered: (60-50)/2 = 5px offset

    const canHold = doorState === 'OPEN' || doorState === 'OPENED' || doorState === 'OPENING';

    return (
        <Box
            sx={{
                position: 'absolute',
                bottom: `${bottomPos}px`,
                left: '10px',
                width: '60px',
                height: '50px',
                transition: 'bottom 0.5s ease-in-out',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center'
            }}
        >
            <Paper
                elevation={4}
                sx={{
                    width: '100%',
                    height: '100%',
                    bgcolor: isActiveCall ? 'secondary.main' : 'primary.main',
                    color: 'primary.contrastText',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative'
                }}
            >
                {/* Hold Timer Countdown */}
                {holdTimer > 0 && (
                    <Box sx={{
                        position: 'absolute',
                        top: -24,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        bgcolor: 'warning.main',
                        color: 'warning.contrastText',
                        px: 0.8,
                        borderRadius: '10px',
                        fontWeight: 'bold',
                        fontSize: '0.7rem',
                        boxShadow: 2,
                        animation: 'pulse 1s infinite alternate',
                        '@keyframes pulse': {
                            from: { opacity: 0.8, transform: 'scale(0.95)' },
                            to: { opacity: 1, transform: 'scale(1.05)' }
                        }
                    }}>
                        {holdTimer}s
                    </Box>
                )}

                {/* Lift ID Label */}
                <Typography variant="caption" sx={{ lineHeight: 1, fontWeight: 'bold', mb: 0.5, zIndex: 2 }}>
                    {liftId}
                </Typography>

                {/* Door Container */}
                <Box sx={{ position: 'relative', width: '40px', height: '30px', bgcolor: '#333', overflow: 'hidden', display: 'flex' }}>
                    {/* Left Door Panel */}
                    <Box sx={{
                        height: '100%',
                        width: '50%',
                        bgcolor: '#ccc',
                        borderRight: '1px solid #999',
                        transition: 'transform 1s ease-in-out',
                        transform: (doorState === 'OPEN' || doorState === 'OPENED') ? 'translateX(-80%)' :
                            (doorState === 'OPENING') ? 'translateX(-50%)' :
                                (doorState === 'CLOSING') ? 'translateX(-20%)' : 'translateX(0%)'
                    }} />

                    {/* Right Door Panel */}
                    <Box sx={{
                        height: '100%',
                        width: '50%',
                        bgcolor: '#ccc',
                        borderLeft: '1px solid #999',
                        transition: 'transform 1s ease-in-out',
                        transform: (doorState === 'OPEN' || doorState === 'OPENED') ? 'translateX(80%)' :
                            (doorState === 'OPENING') ? 'translateX(50%)' :
                                (doorState === 'CLOSING') ? 'translateX(20%)' : 'translateX(0%)'
                    }} />
                </Box>

                <Typography variant="caption" sx={{ fontSize: '0.6rem', mt: 0.2 }}>
                    {doorState}
                </Typography>
            </Paper>

            {/* Hold Button - Follows car, enabled only when doors opening/open */}
            <Box sx={{ position: 'absolute', right: -45 }}>
                <Button
                    variant="contained"
                    size="small"
                    onClick={onHold}
                    disabled={!canHold}
                    sx={{
                        minWidth: 40,
                        height: 24,
                        fontSize: '0.6rem',
                        p: 0,
                        bgcolor: 'warning.main',
                        '&:hover': { bgcolor: 'warning.dark' },
                        '&.Mui-disabled': {
                            bgcolor: 'action.disabledBackground',
                            color: 'action.disabled'
                        }
                    }}
                >
                    Hold
                </Button>
            </Box>
        </Box>
    );
};

export default LiftCar;
