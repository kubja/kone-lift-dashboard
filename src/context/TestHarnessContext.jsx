import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useWebSocket } from './WebSocketContext';

const TestHarnessContext = createContext(null);

export const TestHarnessProvider = ({ children }) => {
    const { subscribe } = useWebSocket();
    const [isTestMode, setIsTestMode] = useState(false);
    const [mockMessages, setMockMessages] = useState([]);
    const listenersRef = React.useRef(new Set());

    // Listen to real messages to pass them through if not in test mode, 
    // or to log them behaviorally.
    useEffect(() => {
        const unsub = subscribe((msg) => {
            if (!isTestMode) {
                broadcast(msg);
            }
        });
        return unsub;
    }, [subscribe, isTestMode]);

    const broadcast = useCallback((msg) => {
        listenersRef.current.forEach(l => l(msg));
    }, []);

    const subscribeToData = useCallback((cb) => {
        listenersRef.current.add(cb);
        return () => {
            listenersRef.current.delete(cb);
        };
    }, []);

    const injectMessage = useCallback((msg) => {
        if (!isTestMode) {
            console.warn('Injecting message but NOT in test mode. It might be mixed with real data.');
        }
        console.log('[TestHarness] Injecting:', msg);
        broadcast(msg);
    }, [isTestMode, broadcast]);

    const runScenario = useCallback((scenarioName) => {
        console.log(`Running scenario: ${scenarioName}`);
        if (scenarioName === 'moving_up') {
            const liftId = 'LIFT01';
            let floor = 1;
            const interval = setInterval(() => {
                floor++;
                injectMessage({
                    type: 'monitor-lift-position',
                    data: { area: `deck_area_${liftId}`, cur: floor * 1000, moving_state: 'up' }, // Simplified payload structure
                    // Note: Real payload structure depends on API. We will refine this.
                });
                if (floor >= 5) clearInterval(interval);
            }, 1000);
        }
    }, [injectMessage]);

    return (
        <TestHarnessContext.Provider value={{ isTestMode, setIsTestMode, injectMessage, subscribeToData, runScenario }}>
            {children}
        </TestHarnessContext.Provider>
    );
};

export const useTestHarness = () => {
    const context = useContext(TestHarnessContext);
    if (!context) throw new Error('useTestHarness must be used within TestHarnessProvider');
    return context;
};
