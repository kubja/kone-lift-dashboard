// KONE API/WebSocket handler (class-based, complete)

export class KoneApi {
  constructor() {
    this.ws = null;
    this.handlers = {};
  }

  static uuidv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  async login({ username, password }) {
    const params = new URLSearchParams();
    params.append('grant_type', 'client_credentials');
    params.append('scope', 'application/inventory callgiving/* equipmentstatus/* robotcall/*');
    const basicAuth = btoa(`${username}:${password}`);
    const res = await fetch('https://dev.kone.com/api/v2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${basicAuth}`,
      },
      body: params
    });
    return res.json();
  }

  async fetchInventory(token) {
    try {
      const res = await fetch('https://dev.kone.com/api/v2/application/self/resources', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) {
        throw new Error(`Inventory fetch failed: ${res.status} ${res.statusText}`);
      }
      return res.json();
    } catch (error) {
      console.error('[KoneApi] Inventory fetch error:', error);
      throw error;
    }
  }

  connectWebSocket({ token, onOpen, onClose, onError, onMessage }) {
    const WS_BASE = 'wss://dev.kone.com/stream-v2';
    const url = `${WS_BASE}?accessToken=${encodeURIComponent(token)}`;
    this.ws = new WebSocket(url, 'koneapi');
    this.ws.onopen = () => onOpen && onOpen(this.ws);
    this.ws.onclose = () => onClose && onClose();
    this.ws.onerror = e => onError && onError(e);
    this.ws.onmessage = e => {
      try {
        const msg = JSON.parse(e.data);
        onMessage && onMessage(msg);
      } catch (err) {
        onError && onError(err);
      }
    };
    return this.ws;
  }

  sendMessage(obj) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(obj));
    return true;
  }

  disconnectWebSocket() {
    if (this.ws) this.ws.close();
    this.ws = null;
  }

  // Utility for buildingId formatting
  static formatBuildingId(buildingId) {
    return buildingId.startsWith('building:') ? buildingId : `building:${buildingId}`;
  }

  // Example: create-session
  sendCreateSession() {
    this.sendMessage({ type: 'create-session', requestId: KoneApi.uuidv4() });
  }

  // Example: subscribe monitoring
  sendSubscribeMonitoring(buildingId, groupId) {
    this.sendMessage({
      type: 'site-monitoring',
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'monitor',
      groupId,
      requestId: KoneApi.uuidv4(),
      payload: {
        sub: 'react-ui', duration: 300, subtopics: [
          'monitor-deck-position', 'monitor-call-state', 'monitor-lift-position', 'monitor-next-stop-eta', 'monitor-lift-status', 'monitor-door-state', 'monitor-action'
        ]
      }
    });
  }

  // Subscribe to monitor events filtered for specific lifts
  // liftIds: array of lift_id values
  // Subscribe to monitor events filtered for specific lifts.
  // liftIds: array of lift_id values (optional)
  // This will build subtopics like 'lift_{id}/status' and 'lift_{id}/doors'
  sendSubscribeLiftMonitoring(buildingId, groupId, liftIds = []) {
    const baseSubtopics = [
      // base topics kept minimal; client can also request lift-specific topics below
      'monitor-deck-position', 'monitor-lift-position', 'monitor-lift-status'
    ];

    const subtopics = [];

    if (Array.isArray(liftIds) && liftIds.length) {
      liftIds.forEach(id => {
        // follow the shape requested: lift_1/status, lift_1/doors
        subtopics.push(`lift_${id}/status`);
        subtopics.push(`lift_${id}/doors`);
      });
    }

    // ensure we always include base subtopics to get generic events as fallback
    baseSubtopics.forEach(s => { if (!subtopics.includes(s)) subtopics.push(s); });

    const payload = {
      sub: 'react-ui-lifts',
      duration: 300,
      subtopics
    };

    this.sendMessage({
      type: 'site-monitoring',
      requestId: KoneApi.uuidv4(),
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'monitor',
      groupId,
      payload
    });
  }

  // Example: fetch building config
  sendFetchBuildingConfig(buildingId, groupId) {
    const requestId = KoneApi.uuidv4();
    const payload = {
      type: 'common-api',
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'config',
      groupId,
      requestId,
      payload: { request_id: requestId }
    };
    console.log('[KoneApi] Sending building config request:', payload);
    this.sendMessage(payload);
  }

  // Example: make landing call
  // direction: 'up' | 'down' | null
  // requestId: optional, if provided will use this instead of generating
  sendLandingCall(buildingId, groupId, area, terminal, direction = null, requestId = null) {
    const finalRequestId = requestId || Math.floor(Date.now() % 1000000000);

    // Legacy action codes: 2001 (up), 2002 (down)
    let call = { action: 2001 }; // Default to up
    if (direction === 'up') call = { action: 2001 };
    if (direction === 'down') call = { action: 2002 };

    this.sendMessage({
      type: 'lift-call-api-v2',
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'action',
      groupId,
      payload: {
        request_id: finalRequestId,
        area,
        time: new Date().toISOString(),
        terminal,
        call
      }
    });

    return finalRequestId; // Return so caller can track it
  }

  // Example: make car call
  sendCarCall(buildingId, groupId, terminal, area, destination) {
    // Using numeric here too for consistency, though legacy used UUID. 
    // If strict consistency is needed, revert to UUID, but error suggests numeric constraint.
    const requestId = Math.floor(Date.now() % 1000000000);

    this.sendMessage({
      type: 'lift-call-api-v2',
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'action',
      groupId,
      payload: {
        request_id: requestId,
        time: new Date().toISOString(),
        terminal,
        area,
        call: { action: 5000, destination } // Legacy used 5000 for Car Calls
      }
    });
  }

  // Example: cancel request
  sendCancelRequest(buildingId, groupId, cancelRequestId) {
    const requestId = KoneApi.uuidv4();
    this.sendMessage({
      type: 'lift-call-api-v2',
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'action',
      groupId,
      payload: {
        type: 'lift-call-api-v2',
        cancelRequestId,
        requestId
      }
    });
  }

  // Example: hold door open
  sendHoldOpenCall(buildingId, groupId, liftDeckArea, servedArea, softTime = 30, hardTime = 10) {
    const requestId = Math.floor(Date.now() % 1000000000);
    this.sendMessage({
      type: 'lift-call-api-v2',
      buildingId: KoneApi.formatBuildingId(buildingId),
      callType: 'hold_open',
      groupId,
      payload: {
        request_id: requestId,
        time: new Date().toISOString(),
        lift_deck: liftDeckArea,
        served_area: servedArea,
        soft_time: softTime,
        hard_time: hardTime
      }
    });
  }
}
