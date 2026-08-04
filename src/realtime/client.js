export function createRealtimeClient({
  path = "/ws",
  onStatus = () => {},
} = {}) {
  let socket = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let closedByUser = false;
  const listeners = new Map();
  const subscriptions = new Set();

  function emit(event, data) {
    for (const listener of listeners.get(event) ?? []) {
      listener(data);
    }
  }

  function getUrl() {
    const protocol =
      window.location.protocol === "https:"
        ? "wss:"
        : "ws:";

    return `${protocol}//${window.location.host}${path}`;
  }

  function send(value) {
    if (socket?.readyState !== WebSocket.OPEN) {
      return false;
    }

    socket.send(JSON.stringify(value));
    return true;
  }

  function resubscribe() {
    for (const channel of subscriptions) {
      send({
        type: "subscribe",
        channel,
      });
    }
  }

  function connect() {
    if (
      socket?.readyState === WebSocket.OPEN ||
      socket?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    closedByUser = false;
    onStatus("connecting");

    socket = new WebSocket(getUrl());

    socket.addEventListener("open", () => {
      reconnectAttempts = 0;
      onStatus("connected");
      resubscribe();
    });

    socket.addEventListener("message", (event) => {
      try {
        const message = JSON.parse(event.data);
        emit(message.event, message.data);
      } catch {
        // Geçersiz mesaj yok sayılır.
      }
    });

    socket.addEventListener("close", () => {
      onStatus("disconnected");

      if (closedByUser) {
        return;
      }

      reconnectAttempts += 1;

      const delay = Math.min(
        10_000,
        500 * 2 ** reconnectAttempts,
      );

      reconnectTimer = window.setTimeout(
        connect,
        delay,
      );
    });

    socket.addEventListener("error", () => {
      socket.close();
    });
  }

  return {
    connect,

    close() {
      closedByUser = true;
      window.clearTimeout(reconnectTimer);
      socket?.close();
    },

    subscribe(channel) {
      subscriptions.add(channel);

      send({
        type: "subscribe",
        channel,
      });

      return () => {
        subscriptions.delete(channel);

        send({
          type: "unsubscribe",
          channel,
        });
      };
    },

    on(event, listener) {
      if (!listeners.has(event)) {
        listeners.set(event, new Set());
      }

      listeners.get(event).add(listener);

      return () => {
        listeners.get(event)?.delete(listener);
      };
    },
  };
}
