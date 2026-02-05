import React, { createContext, useCallback, useContext, useEffect, useState, useRef } from 'react';
import { KoneApi } from '../services/koneApi';

const WebSocketContext = createContext(null);

export const WebSocketProvider = ({ children }) => {
  const [status, setStatus] = useState('DISCONNECTED'); // CONNECTING, OPEN, CLOSED, ERROR
  const [lastMessage, setLastMessage] = useState(null);
  const [inventory, setInventory] = useState(null); // Building inventory
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const apiRef = useRef(new KoneApi());
  const listenersRef = useRef(new Set());

  const connect = useCallback((token) => {
    setStatus('CONNECTING');
    apiRef.current.connectWebSocket({
      token,
      onOpen: () => setStatus('OPEN'),
      onClose: () => setStatus('CLOSED'),
      onError: (err) => {
        console.error('WS Error', err);
        setStatus('ERROR');
      },
      onMessage: (msg) => {
        setLastMessage(msg);
        listenersRef.current.forEach(l => l(msg));
      }
    });
  }, []);

  const disconnect = useCallback(() => {
    apiRef.current.disconnectWebSocket();
    setStatus('CLOSED');
  }, []);

  const sendMessage = useCallback((msg) => {
    return apiRef.current.sendMessage(msg);
  }, []);

  const subscribe = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => listenersRef.current.delete(callback);
  }, []);

  const fetchInventory = useCallback(async (token) => {
    setInventoryLoading(true);
    try {
      const data = await apiRef.current.fetchInventory(token);
      console.log('[WebSocket] Inventory fetched:', data);
      setInventory(data);
      return data;
    } catch (error) {
      console.error('[WebSocket] Failed to fetch inventory:', error);
      setInventory(null);
      throw error;
    } finally {
      setInventoryLoading(false);
    }
  }, []);

  // Expose the raw API instance if needed for specific calls (like subscribeLiftMonitoring)
  const api = apiRef.current;

  return (
    <WebSocketContext.Provider value={{ status, connect, disconnect, sendMessage, subscribe, lastMessage, api, inventory, inventoryLoading, fetchInventory }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) throw new Error('useWebSocket must be used within WebSocketProvider');
  return context;
};
