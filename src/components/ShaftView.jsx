import React, { useState } from 'react';
import { Box, Divider, Typography, IconButton, Chip, Popover, Button, Grid } from '@mui/material';
import { ArrowUpward, ArrowDownward, CallMade } from '@mui/icons-material';
import { useLiftData } from '../context/LiftDataContext';
import LiftCar from './LiftCar';

const FLOOR_HEIGHT = 60;

const ShaftView = () => {
    const { state, makeLandingCall, makeCarCall, holdDoor } = useLiftData();
    const { floors, lifts, liftPositions, liftDoorStates, buildingConfig, activeCalls } = state;

    // Track which lift is showing car call popover
    const [anchorEl, setAnchorEl] = useState(null);
    const [activeLiftId, setActiveLiftId] = useState(null);

    const handleOpenPopover = (event, liftId) => {
        setAnchorEl(event.currentTarget);
        setActiveLiftId(liftId);
    };

    const handleClosePopover = () => {
        setAnchorEl(null);
        setActiveLiftId(null);
    };

    // Generate floor numbers (reversed so top floor is at top)
    const floorNumbers = Array.from({ length: floors }, (_, i) => i + 1).reverse();

    // Helper to call landing
    const handleCall = (floor, direction) => {
        makeLandingCall(floor, direction);
    };

    // Helper to make car call - uses global terminal from context
    const handleCarCall = (liftId, destinationFloor) => {
        makeCarCall(liftId, destinationFloor);
        handleClosePopover();
    };

    return (
        <>
            <Box sx={{
                display: 'flex',
                gap: 4,
                height: '100%',
                overflowX: 'auto', // Horizontal scroll if needed
                overflowY: 'auto',
                p: 2,
                pt: 10, // Make room for Lift IDs
                position: 'relative',
                boxSizing: 'border-box',
                flexWrap: 'nowrap', // Prevent wrapping
                alignItems: 'flex-start'
            }}>

                {/* Floor Labels Column */}
                <Box sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    flexShrink: 0
                }}>
                    {floorNumbers.map(f => {
                        const upCall = activeCalls[`${f}-up`];
                        const downCall = activeCalls[`${f}-down`];

                        const getButtonColor = (call) => {
                            if (!call) return 'default';
                            return call.status === 'accepted' ? 'success' : 'warning';
                        };

                        return (
                            <Box key={f} sx={{
                                height: FLOOR_HEIGHT,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'flex-end',
                                gap: 1.5,
                                pr: 2,
                                boxSizing: 'border-box',
                                borderRight: '2px solid transparent' // Placeholder for alignment
                            }}>
                                <Typography variant="body2" color="text.secondary" sx={{
                                    fontWeight: 'medium',
                                    minWidth: 40,
                                    textAlign: 'right',
                                    lineHeight: 1
                                }}>
                                    F{f}
                                </Typography>
                                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
                                    {f < floors && (
                                        <IconButton
                                            size="small"
                                            onClick={() => handleCall(f, 'up')}
                                            color={getButtonColor(upCall)}
                                            sx={{
                                                p: 0,
                                                height: 20,
                                                bgcolor: upCall ? (upCall.status === 'accepted' ? 'success.dark' : 'warning.dark') : 'transparent',
                                                '&:hover': { bgcolor: upCall ? (upCall.status === 'accepted' ? 'success.main' : 'warning.main') : 'action.hover' }
                                            }}
                                        >
                                            <ArrowUpward sx={{ fontSize: 16 }} />
                                        </IconButton>
                                    )}
                                    {f > 1 && (
                                        <IconButton
                                            size="small"
                                            onClick={() => handleCall(f, 'down')}
                                            color={getButtonColor(downCall)}
                                            sx={{
                                                p: 0,
                                                height: 20,
                                                bgcolor: downCall ? (downCall.status === 'accepted' ? 'success.dark' : 'warning.dark') : 'transparent',
                                                '&:hover': { bgcolor: downCall ? (downCall.status === 'accepted' ? 'success.main' : 'warning.main') : 'action.hover' }
                                            }}
                                        >
                                            <ArrowDownward sx={{ fontSize: 16 }} />
                                        </IconButton>
                                    )}
                                </Box>
                            </Box>
                        );
                    })}
                </Box>

                {/* Shafts */}
                {lifts.map(lift => {
                    const liftId = lift.lift_id;
                    const currentFloor = liftPositions[liftId] || 1;
                    const doorMap = liftDoorStates[liftId] || {};
                    const doorObj = doorMap.side_1 || doorMap['1'] || Object.values(doorMap)[0];
                    const doorState = doorObj?.state || 'CLOSED';
                    return (
                        <Box key={liftId} sx={{
                            position: 'relative',
                            width: 80,
                            height: floors * FLOOR_HEIGHT,
                            bgcolor: 'background.paper',
                            borderLeft: '1px solid rgba(255,255,255,0.1)',
                            borderRight: '1px solid rgba(255,255,255,0.1)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            transition: 'width 0.3s ease',
                            flexShrink: 0
                        }}>
                            {/* Background grid lines for floors */}
                            {floorNumbers.map(f => (
                                <Divider key={f} sx={{ position: 'absolute', bottom: (f - 1) * FLOOR_HEIGHT, width: '100%' }} />
                            ))}

                            {/* Lift ID and Car Call Toggle */}
                            <Box sx={{ position: 'absolute', top: -70, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 'bold' }}>
                                    Lift {liftId}
                                </Typography>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<CallMade sx={{ fontSize: '0.8rem' }} />}
                                    onClick={(e) => handleOpenPopover(e, liftId)}
                                    sx={{
                                        fontSize: '0.65rem',
                                        py: 0.2,
                                        px: 1,
                                        minWidth: 0,
                                        borderRadius: 4,
                                        textTransform: 'none',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        color: 'text.primary',
                                        '&:hover': {
                                            bgcolor: 'primary.main',
                                            borderColor: 'primary.main'
                                        }
                                    }}
                                >
                                    Car Call
                                </Button>
                            </Box>



                            <LiftCar
                                liftId={liftId}
                                floor={currentFloor}
                                doorState={doorState}
                                isActiveCall={Boolean(state.activeCarCalls[liftId])}
                                holdTimer={state.holdTimers[liftId] || 0}
                                onHold={() => holdDoor(liftId)}
                            />
                        </Box>
                    );
                })}

                {/* If no lifts, show at least one demo shaft */}
                {lifts.length === 0 && (
                    <Box sx={{ p: 4, color: 'text.secondary' }}>
                        No lifts configured or connected. Connect to a building to view shaft.
                    </Box>
                )}

            </Box >

            {/* Global Car Call Popover */}
            < Popover
                open={Boolean(anchorEl)}
                anchorEl={anchorEl}
                onClose={handleClosePopover}
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'center',
                }
                }
                transformOrigin={{
                    vertical: 'top',
                    horizontal: 'center',
                }}
                PaperProps={{
                    sx: {
                        p: 2,
                        bgcolor: 'background.paper',
                        boxShadow: 24,
                        borderRadius: 2,
                        border: '1px solid rgba(255,255,255,0.1)',
                        maxWidth: 200
                    }
                }}
            >
                <Typography variant="subtitle2" gutterBottom sx={{ textAlign: 'center', color: 'text.secondary' }}>
                    Select Destination
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
                    {[...floorNumbers].reverse().map(f => (
                        <Button
                            key={f}
                            variant="soft"
                            size="small"
                            onClick={() => handleCarCall(activeLiftId, f)}
                            sx={{
                                minWidth: 40,
                                height: 32,
                                fontSize: '0.75rem',
                                bgcolor: 'rgba(255,255,255,0.05)',
                                '&:hover': { bgcolor: 'primary.main', color: 'white' }
                            }}
                        >
                            {f}
                        </Button>
                    ))}
                </Box>
            </Popover >
        </>
    );
};

export default ShaftView;
