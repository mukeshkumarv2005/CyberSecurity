"""WebSocket Connection Manager for real-time security alerts and events broadcasting."""
from typing import List, Dict, Any
from fastapi import WebSocket

from app.core.logging import Loggers

logger = Loggers.websocket


class ConnectionManager:
    """Manages active WebSocket connections to broadcast events and alerts in real-time."""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        """Accept a new client connection and register it in the active list."""
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info("New WebSocket client connected", active_connections_count=len(self.active_connections))

    def disconnect(self, websocket: WebSocket):
        """Unregister a client connection from the active list."""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info("WebSocket client disconnected", active_connections_count=len(self.active_connections))

    async def send_personal_message(self, message: Dict[str, Any], websocket: WebSocket):
        """Send a direct JSON message to a single WebSocket client."""
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.error("Failed to send message to client", error=str(e))

    def broadcast(self, message: Dict[str, Any]):
        """Broadcast a JSON message asynchronously to all registered active clients.

        Note: Uses helper task runner to avoid blocking FastAPI router context in thread environments.
        """
        import asyncio

        if not self.active_connections:
            return

        logger.info("Broadcasting WebSocket message to clients", count=len(self.active_connections), msg_type=message.get("type"))
        
        # Safely broadcast to all connections, catching broken pipe/closed connection exceptions
        inactive = []
        for connection in self.active_connections:
            try:
                # We schedule the send_json in the running loop
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    loop.create_task(connection.send_json(message))
                else:
                    asyncio.run(connection.send_json(message))
            except Exception as e:
                logger.warning("Failed to broadcast to client, queueing for removal", error=str(e))
                inactive.append(connection)

        # Clean up dead connections
        for conn in inactive:
            self.disconnect(conn)
