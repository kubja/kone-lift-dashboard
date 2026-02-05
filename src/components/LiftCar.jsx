import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import NoMeetingRoomIcon from '@mui/icons-material/NoMeetingRoom';

const LiftCar = ({ liftId, floor, doorState, status, isActiveCall }) => {
    // floor is 1-indexed. We need to convert to percentage or pixels.
    // Assuming ShaftView passes a calculation function or we use standard height.
    // For simplicity, let's assume each floor is 60px high.
    // We'll use bottom positioning.
    const floorHeight = 60;
    const bottomPos = (floor - 1) * floorHeight + 5; // Centered: (60-50)/2 = 5px offset

    return (
        <Paper
            elevation={4}
            sx={{
                position: 'absolute',
                bottom: `${bottomPos}px`,
                left: '10px',
                width: '60px',
                height: '50px',
                bgcolor: isActiveCall ? 'secondary.main' : 'primary.main',
                color: 'primary.contrastText',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'bottom 0.5s ease-in-out', // Smooth animation
                zIndex: 10
            }}
        >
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
    );
};

export default LiftCar;
