export const initialState = {
    lifts: [],
    liftPositions: {}, // liftId -> floor
    liftDoorStates: {}, // liftId -> { side: state }
    liftStatus: {}, // liftId -> status
    liftDestination: {}, // liftId -> destination
    requests: {}, // requestId -> request
    activeCalls: {}, // "floor-direction" -> { requestId, status: 'pending'|'accepted', floor, direction }
    buildingConfig: null,
    floors: 10,
    areaToLiftMap: {}, // areaId -> liftId
    liftDecks: {}, // liftId -> mainDeckAreaId
    activeCarCalls: {}, // liftId -> { requestId, destinationFloor, status }
    holdTimers: {}, // liftId -> remainingSeconds
    logs: [{ id: 'init', type: 'info', message: 'System initialized', timestamp: Date.now() }],
};

// Helper to map area ID (or raw derived value) to floor number
function getFloorFromArea(areaId, config) {
    if (!areaId || !config) return Math.round(Number(areaId) / 1000) || 1;

    // Legacy logic: slice(0,4) to match floor area prefix
    // e.g. deck area 1001010 -> prefix 1001 -> match destination
    const prefix = String(areaId).slice(0, 4);

    if (config.destinations) {
        // Try strict match first
        let dest = config.destinations.find(d => String(d.area_id) === String(areaId));
        if (dest) return dest.group_floor_id || dest.short_name || 1;

        // Try prefix match (Legacy behavior)
        dest = config.destinations.find(d => String(d.area_id) === prefix);
        if (dest) return dest.group_floor_id || dest.short_name || 1;
    }

    // Fallback for simple numeric IDs (e.g. 1000 -> Floor 1)
    if (Number(areaId) >= 1000) {
        return Math.round(Number(areaId) / 1000);
    }

    return Number(areaId) || 1;
}

export function liftReducer(state, action) {
    switch (action.type) {
        case 'SET_CONFIG': {
            const { config } = action;
            console.log('[LiftReducer] Processing SET_CONFIG', config);

            // Robust extraction based on original App.js logic
            const groups = config.groups || [];
            // Default to group 1 or first group
            // Log what we are looking for
            const targetGroupId = config.groupId || 1;
            console.log(`[LiftReducer] Looking for groupId: ${targetGroupId} in ${groups.length} groups`);

            const group = groups.find(g => String(g.group_id) === String(targetGroupId) || g.group_id === Number(targetGroupId)) || groups[0];

            if (!group) {
                console.error('[LiftReducer] NO GROUP FOUND matching ID or fallback.');
            } else {
                console.log('[LiftReducer] Group found:', group);
            }

            const foundLifts = (group && group.lifts) ? group.lifts : [];
            console.log(`[LiftReducer] Found ${foundLifts.length} lifts`);

            const mapping = {};
            const deckMapping = {}; // liftId -> mainDeckAreaId
            foundLifts.forEach(l => {
                if (l.decks) {
                    // Store the first deck as the "main" one for calls
                    if (l.decks.length > 0) {
                        deckMapping[l.lift_id] = l.decks[0].area_id || l.decks[0].areaId || l.decks[0].area;
                    }
                    l.decks.forEach(d => {
                        const aid = d.area_id || d.areaId || d.area;
                        if (aid) mapping[aid] = l.lift_id;
                    });
                }
            });
            console.log('[LiftReducer] Area mapping keys:', Object.keys(mapping));

            // Floors calculation (Legacy App.js logic)
            let floorCount = state.floors;
            if (config.floors && Array.isArray(config.floors)) {
                floorCount = config.floors.length;
            } else if (config.areas && Array.isArray(config.areas)) {
                try {
                    const max = Math.max(...config.areas.map(a => a.id || a).map(v => Number(v) || 0));
                    if (max > 0) floorCount = Math.max(1, Math.round(max / 1000));
                } catch (e) { /* ignore */ }
            } else if (config.destinations && Array.isArray(config.destinations)) {
                // Correctly count unique floors using group_floor_id
                const uniqueFloors = new Set(config.destinations.map(d => d.group_floor_id).filter(id => id !== undefined));
                if (uniqueFloors.size > 0) {
                    floorCount = uniqueFloors.size;
                } else {
                    floorCount = config.destinations.length; // Fallback
                }
            }
            console.log('[LiftReducer] Calculated floor count:', floorCount);

            console.log('[LiftReducer] Config applied. Lifts:', foundLifts.length, 'Floors:', floorCount);

            return {
                ...state,
                buildingConfig: config,
                lifts: foundLifts,
                areaToLiftMap: mapping,
                liftDecks: deckMapping,
                floors: floorCount,
                activeCarCalls: {}, // Clear on config change
                activeCalls: {},
            };
        }
        case 'UPDATE_LIFT_POSITION': {
            const { liftId, floor, rawArea } = action.payload; // expecting rawArea now too

            // If we have rawArea, try to map it using config
            let mappedFloor = floor;
            if (rawArea && state.buildingConfig) {
                mappedFloor = getFloorFromArea(rawArea, state.buildingConfig);
            }

            console.log(`[LiftReducer] Pos Update: ${liftId} -> ${mappedFloor} (Raw: ${rawArea})`);

            return {
                ...state,
                liftPositions: { ...state.liftPositions, [liftId]: mappedFloor }
            };
        }
        case 'UPDATE_DOOR_STATE': {
            const { liftId, side, state: doorState, landing } = action.payload;

            let newState = {
                ...state,
                liftDoorStates: {
                    ...state.liftDoorStates,
                    [liftId]: {
                        ...(state.liftDoorStates[liftId] || {}),
                        [side]: { state: doorState, landing }
                    }
                }
            };

            // INFER POSITION from landing if present (Legacy Logic!)
            if (landing) {
                const mappedFloor = getFloorFromArea(landing, state.buildingConfig);
                console.log(`[LiftReducer] Door Landing Update: ${liftId} -> ${mappedFloor} (Landing: ${landing})`);
                newState.liftPositions = {
                    ...state.liftPositions,
                    [liftId]: mappedFloor
                };
            }

            // RESET HOLD TIMER if doors just closed
            if (doorState === 'CLOSED') {
                newState.holdTimers = { ...newState.holdTimers, [liftId]: 0 };
            }

            return newState;
        }
        case 'UPDATE_LIFT_STATUS': {
            const { liftId, status } = action.payload;
            return {
                ...state,
                liftStatus: { ...state.liftStatus, [liftId]: status }
            };
        }
        case 'UPDATE_DESTINATION': {
            const { liftId, destination } = action.payload;
            return {
                ...state,
                liftDestination: { ...state.liftDestination, [liftId]: destination }
            };
        }
        case 'ADD_LANDING_CALL': {
            const { requestId, floor, direction } = action.payload;
            const key = `${floor}-${direction}`;
            return {
                ...state,
                activeCalls: {
                    ...state.activeCalls,
                    [key]: { requestId, floor, direction, status: 'pending', timestamp: Date.now() }
                }
            };
        }
        case 'ACCEPT_LANDING_CALL': {
            const { requestId } = action.payload;
            // Find the call with this requestId and mark as accepted
            const newCalls = { ...state.activeCalls };
            Object.keys(newCalls).forEach(key => {
                if (newCalls[key].requestId === requestId) {
                    newCalls[key] = { ...newCalls[key], status: 'accepted' };
                }
            });
            return { ...state, activeCalls: newCalls };
        }
        case 'COMPLETE_LANDING_CALL': {
            const { floor, direction } = action.payload;
            const key = `${floor}-${direction}`;
            const newCalls = { ...state.activeCalls };
            delete newCalls[key];
            return { ...state, activeCalls: newCalls };
        }
        case 'ADD_CAR_CALL': {
            const { liftId, requestId, destinationFloor } = action.payload;
            return {
                ...state,
                activeCarCalls: {
                    ...state.activeCarCalls,
                    [liftId]: { requestId, destinationFloor, status: 'pending', timestamp: Date.now() }
                }
            };
        }
        case 'ACCEPT_CAR_CALL': {
            const { requestId } = action.payload;
            const newCarCalls = { ...state.activeCarCalls };
            Object.keys(newCarCalls).forEach(liftId => {
                if (newCarCalls[liftId].requestId === requestId) {
                    newCarCalls[liftId] = { ...newCarCalls[liftId], status: 'accepted' };
                }
            });
            return { ...state, activeCarCalls: newCarCalls };
        }
        case 'COMPLETE_CAR_CALL': {
            const { liftId } = action.payload;
            const newCarCalls = { ...state.activeCarCalls };
            delete newCarCalls[liftId];
            return { ...state, activeCarCalls: newCarCalls };
        }
        case 'START_HOLD_TIMER': {
            const { liftId, duration } = action.payload;
            return {
                ...state,
                holdTimers: { ...state.holdTimers, [liftId]: duration }
            };
        }
        case 'DECREMENT_TIMERS': {
            const newTimers = { ...state.holdTimers };
            Object.keys(newTimers).forEach(id => {
                if (newTimers[id] > 0) newTimers[id] -= 1;
            });
            return { ...state, holdTimers: newTimers };
        }
        case 'RESET_HOLD_TIMER': {
            const { liftId } = action.payload;
            return {
                ...state,
                holdTimers: { ...state.holdTimers, [liftId]: 0 }
            };
        }
        case 'ADD_LOG': {
            const { type, message } = action.payload;
            const newLog = {
                id: Math.random().toString(36).substr(2, 9),
                type, // 'info', 'success', 'error', 'warning'
                message,
                timestamp: Date.now()
            };
            return {
                ...state,
                logs: [newLog, ...state.logs].slice(0, 100) // Keep last 100 logs
            };
        }
        default:
            return state;
    }
}
