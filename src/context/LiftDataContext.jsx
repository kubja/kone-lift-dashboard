import React, { createContext, useContext, useReducer, useEffect, useState } from 'react';
import { useWebSocket } from './WebSocketContext';
import { useTestHarness } from './TestHarnessContext';
import { liftReducer, initialState } from '../reducers/liftReducer';

const LiftDataContext = createContext(null);

export const LiftDataProvider = ({ children }) => {
    const { subscribeToData } = useTestHarness();
    const { status, api } = useWebSocket();
    const [state, dispatch] = useReducer(liftReducer, initialState);

    // Initialize defaults from localStorage or config
    const [buildingId, setBuildingId] = React.useState(localStorage.getItem('kone:buildingId') || '');
    const [selectedTerminal, setSelectedTerminal] = React.useState(''); // Global terminal selection
    const groupId = '1'; // Default group

    // Auto-select first terminal when config loads
    useEffect(() => {
        if (!selectedTerminal && state.buildingConfig?.terminals?.length > 0) {
            setSelectedTerminal(state.buildingConfig.terminals[0].terminal_id);
        }
    }, [state.buildingConfig, selectedTerminal]);

    useEffect(() => {
        const unsub = subscribeToData((msg) => {
            handleMessage(msg, state, dispatch);
        });
        return unsub;
    }, [subscribeToData, state]);

    // Trigger initialization when WS opens
    useEffect(() => {
        if (status === 'OPEN' && api) {
            console.log('[LiftData] WS Open -> Initializing Session');
            api.sendCreateSession();

            // If we already have a building ID, try to fetch config immediately
            if (buildingId) {
                api.sendFetchBuildingConfig(buildingId, groupId);
            }
        }
    }, [status, api, buildingId, groupId]);

    // Orchestrate subscriptions: ONLY after config is loaded
    useEffect(() => {
        if (status === 'OPEN' && api && state.buildingConfig && buildingId) {
            console.log('[LiftData] Config loaded -> Subscribing to monitoring');

            // 1. Generic site monitoring
            api.sendSubscribeMonitoring(buildingId, groupId);

            // 2. Specific lift monitoring (if lifts found)
            if (state.lifts && state.lifts.length > 0) {
                const liftIds = state.lifts.map(l => l.lift_id);
                console.log('[LiftData] Subscribing to specific lift topics:', liftIds);
                api.sendSubscribeLiftMonitoring(buildingId, groupId, liftIds);
            }
        }
    }, [status, api, state.buildingConfig, state.lifts, buildingId, groupId]);

    // Generic interval for countdown timers (1s)
    useEffect(() => {
        const timer = setInterval(() => {
            dispatch({ type: 'DECREMENT_TIMERS' });
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const fetchConfig = (id) => {
        if (api && status === 'OPEN') {
            api.sendFetchBuildingConfig(id, groupId);
        }
    };

    const makeLandingCall = (floor, direction, terminalOverride = null) => {
        if (api && status === 'OPEN' && buildingId) {
            const area = floor * 1000;

            // Resolve terminal: override > global state > config default > 1
            let resolvedTerminal = terminalOverride || selectedTerminal;

            if (!resolvedTerminal) {
                if (state.buildingConfig?.terminals?.length > 0) {
                    resolvedTerminal = state.buildingConfig.terminals[0].terminal_id;
                } else {
                    resolvedTerminal = 1;
                }
            }

            // Generate requestId for tracking
            const requestId = Math.floor(Date.now() % 1000000000);

            // Track the request
            dispatch({ type: 'ADD_LANDING_CALL', payload: { requestId, floor, direction } });
            dispatch({ type: 'ADD_LOG', payload: { type: 'info', message: `Landing Call: Floor ${floor} ${direction}` } });

            console.log(`[LiftData] Making Landing Call: Floor ${floor} -> Area ${area} (Terminal ${resolvedTerminal}, RequestID: ${requestId})`);
            api.sendLandingCall(buildingId, groupId, area, resolvedTerminal, direction, requestId);
        }
    };

    const makeCarCall = (liftId, destinationFloor, terminalOverride = null) => {
        if (api && status === 'OPEN' && buildingId) {
            const destination = destinationFloor * 1000;
            // Car calls MUST use the Lift's own deck Area ID (not the floor)
            const area = state.liftDecks[liftId];

            if (!area) {
                console.error(`[LiftData] No deck area found for lift ${liftId}. Map:`, state.liftDecks);
                return;
            }

            // Resolve terminal: override > global state > config default > 1
            let resolvedTerminal = terminalOverride || selectedTerminal;

            if (!resolvedTerminal) {
                if (state.buildingConfig?.terminals?.length > 0) {
                    resolvedTerminal = state.buildingConfig.terminals[0].terminal_id;
                } else {
                    resolvedTerminal = 1;
                }
            }

            // Generate requestId for tracking
            const requestId = Math.floor(Date.now() % 1000000000);

            // Track the request
            dispatch({ type: 'ADD_CAR_CALL', payload: { liftId, requestId, destinationFloor } });
            dispatch({ type: 'ADD_LOG', payload: { type: 'info', message: `Car Call: Lift ${liftId} -> Floor ${destinationFloor}` } });

            console.log(`[LiftData] Making Car Call for Lift ${liftId}: DeckArea ${area}, Dest ${destination} (Terminal ${resolvedTerminal}, RequestID: ${requestId})`);
            api.sendCarCall(buildingId, groupId, resolvedTerminal, area, destination, requestId);
        }
    };

    const holdDoor = (liftId) => {
        if (api && status === 'OPEN' && buildingId) {
            const liftDeckArea = state.liftDecks[liftId];
            const currentFloor = state.liftPositions[liftId] || 1;
            const servedArea = currentFloor * 1000;

            if (!liftDeckArea) {
                console.error(`[LiftData] No deck area found for lift ${liftId} to hold doors.`);
                return;
            }

            dispatch({ type: 'ADD_LOG', payload: { type: 'info', message: `Hold Door: Lift ${liftId} at Floor ${currentFloor}` } });
            dispatch({ type: 'START_HOLD_TIMER', payload: { liftId, duration: 40 } }); // 30s soft + 10s hard
            console.log(`[LiftData] Holding Door for Lift ${liftId}: Deck ${liftDeckArea}, ServedArea ${servedArea}`);
            api.sendHoldOpenCall(buildingId, groupId, liftDeckArea, servedArea, 30, 10);
        }
    };

    return (
        <LiftDataContext.Provider value={{ state, dispatch, buildingId, setBuildingId, selectedTerminal, setSelectedTerminal, fetchConfig, makeLandingCall, makeCarCall, holdDoor }}>
            {children}
        </LiftDataContext.Provider>
    );
};

// Extracted handler - could be in a separate service
function handleMessage(msg, state, dispatch) {
    if (!msg) return;

    // Debug log RAW message
    console.log('[LiftData RAW]', msg);

    // Check for acknowledgment messages (statusCode 201)
    if (msg.statusCode === 201 && msg.requestId) {
        console.log(`[LiftData] Call Accepted: RequestID ${msg.requestId}`);
        dispatch({ type: 'ACCEPT_LANDING_CALL', payload: { requestId: msg.requestId } });
        dispatch({ type: 'ACCEPT_CAR_CALL', payload: { requestId: msg.requestId } });
        dispatch({ type: 'ADD_LOG', payload: { type: 'success', message: `Call Accepted (ID: ${msg.requestId})` } });
    }

    // Check for errors
    if (msg.statusCode >= 400 || msg.error) {
        const errorMsg = msg.error || msg.message || 'API Error';
        console.error(`[LiftData] API Error: ${errorMsg}`, msg);
        dispatch({ type: 'ADD_LOG', payload: { type: 'error', message: `Error: ${errorMsg}` } });
    }

    let payload = msg.data || msg.payload || msg;

    // Merge key root properties if payload was just the data block
    if (msg.data && typeof payload === 'object') {
        if (msg.groupId) payload = { ...payload, groupId: msg.groupId };
        if (msg.buildingId) payload = { ...payload, buildingId: msg.buildingId };
    }

    // Debug log to see what we are receiving
    // console.log('[LiftData] handleMessage:', msg.type, msg.callType); 

    // Broader check for config/response messages
    // Original app checked: (msg.callType === 'config' || msg.callType === 'response' || msg.type === 'config' || msg.type === 'response')
    if (msg.callType === 'config' || msg.type === 'config' || msg.callType === 'response' || msg.type === 'response') {
        // We assume valid config has specific fields like 'groups', 'floors', or 'areas'
        // Let's check payload content to be sure it's actually config data
        const isConfig = payload.groups || payload.floors || payload.areas || payload.destinations || payload.config;

        if (isConfig) {
            console.log('[LiftData] Received Config:', payload);
            dispatch({ type: 'SET_CONFIG', config: payload });
            return;
        }
    }

    // Need areaToLiftMap to process monitor events
    const { areaToLiftMap } = state;

    if (msg.callType === 'monitor' || msg.type?.startsWith('monitor-')) {
        // --- monitor-deck-position & monitor-lift-position ---
        if ('area' in payload && 'cur' in payload) {
            const liftId = areaToLiftMap[payload.area];
            if (liftId) {
                // Pass raw 'cur' (often area ID) as rawArea for advanced mapping
                dispatch({ type: 'UPDATE_LIFT_POSITION', payload: { liftId, floor: Math.round(payload.cur / 1000), rawArea: payload.cur } });
            }
        }

        // --- monitor-door-state (generic or specific) ---
        // Payload might be directly { area, state, lift_side } OR wrapped
        if ('area' in payload && 'state' in payload) {
            const liftId = areaToLiftMap[payload.area];
            // Parse state: preserve granular states for visualization
            const rawState = payload.state;
            let doorState = String(rawState).toUpperCase();
            // Normalize typical variants if needed, but keep OPENING/CLOSING
            if (rawState === 1 || rawState === true) doorState = 'OPEN';
            if (rawState === 0 || rawState === false) doorState = 'CLOSED';

            if (liftId) {
                dispatch({
                    type: 'UPDATE_DOOR_STATE',
                    payload: { liftId, side: payload.lift_side || 'side_1', state: doorState, landing: payload.landing }
                });

                // If doors are opening/open and we have a landing, complete any active calls for that floor
                if ((doorState === 'OPEN' || doorState === 'OPENED' || doorState === 'OPENING') && payload.landing) {
                    const floor = Math.round(payload.landing / 1000);
                    // Complete both up and down calls for this floor (lift arrived)
                    dispatch({ type: 'COMPLETE_LANDING_CALL', payload: { floor, direction: 'up' } });
                    dispatch({ type: 'COMPLETE_LANDING_CALL', payload: { floor, direction: 'down' } });

                    // Complete car call if this lift was heading here
                    const activeCarCall = state.activeCarCalls[liftId];
                    if (activeCarCall && Math.round(activeCarCall.destinationFloor) === floor) {
                        console.log(`[LiftData] Completing Car Call for Lift ${liftId} at Floor ${floor}`);
                        dispatch({ type: 'COMPLETE_CAR_CALL', payload: { liftId } });
                        dispatch({ type: 'ADD_LOG', payload: { type: 'success', message: `Lift ${liftId} arrived at destination` } });
                    }
                }
            }
        }

        // --- monitor-lift-status ---
        if ('fault_active' in payload && 'lift_mode' in payload) {
            // This might come with decks array or directly if specific topic
            // If payload is from lift_x/status, likely contains keys.
            // We need to map back to liftId. If message comes from lift_x/status topic, we might need context.
            // But usually payload has an identifier?
            // Fallback: If payload has decks array, use that to find liftId
            if (Array.isArray(payload.decks)) {
                payload.decks.forEach(deck => {
                    const liftId = areaToLiftMap[deck.area];
                    if (liftId) {
                        dispatch({ type: 'UPDATE_LIFT_STATUS', payload: { liftId, status: payload.lift_mode } });
                    }
                });
            }
        }
    }
}

export const useLiftData = () => {
    const context = useContext(LiftDataContext);
    if (!context) throw new Error("useLiftData must be used within LiftDataProvider");
    return context;
};
