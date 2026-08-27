import { useEffect, useRef, useState, useCallback } from "react";

interface WebSocketMessage {
  type: string;
  data: any;
}

export const useWebSocket = (onMessage: (msg: WebSocketMessage) => void) => {
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<any>(null);
  const pingInterval = useRef<any>(null);

  const connect = useCallback(() => {
    // Clear any pending reconnect attempts
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
    }

    try {
      const socket = new WebSocket("ws://localhost:8000/ws/events");
      ws.current = socket;

      socket.onopen = () => {
        setIsConnected(true);
        console.log("WebSocket connected successfully to event stream.");

        // Start heartbeat ping interval (every 25 seconds) to prevent proxy timeout
        pingInterval.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send("ping");
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        if (event.data === "pong") {
          return;
        }

        try {
          const parsed = JSON.parse(event.data);
          onMessage(parsed);
        } catch (err) {
          console.error("Failed to parse WebSocket JSON payload:", err);
        }
      };

      socket.onclose = () => {
        setIsConnected(false);
        console.warn("WebSocket stream closed. Attempting to reconnect...");
        
        // Clean intervals
        if (pingInterval.current) {
          clearInterval(pingInterval.current);
        }

        // Schedule reconnection attempt in 3 seconds
        reconnectTimeout.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      socket.onerror = (error) => {
        console.error("WebSocket connection encountered an error:", error);
        socket.close();
      };

    } catch (err) {
      console.error("WebSocket instantiation failed:", err);
      reconnectTimeout.current = setTimeout(() => {
        connect();
      }, 5000);
    }
  }, [onMessage]);

  useEffect(() => {
    connect();

    return () => {
      if (ws.current) {
        ws.current.close();
      }
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (pingInterval.current) {
        clearInterval(pingInterval.current);
      }
    };
  }, [connect]);

  return { isConnected };
};
export default useWebSocket;
