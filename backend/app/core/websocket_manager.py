import logging
from typing import List
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        if websocket not in self.active_connections:
            self.active_connections.append(websocket)

    async def disconnect(self, websocket: WebSocket):
        try:
            if websocket in self.active_connections:
                self.active_connections.remove(websocket)
        except ValueError:
            pass
        try:
            await websocket.close()
        except Exception:
            pass

    async def broadcast_json(self, data: dict):
        for connection in self.active_connections.copy(): 
            try:
                await connection.send_json(data)
            except Exception as e:
                logging.error(f"Lỗi khi broadcast: {e}")
                await self.disconnect(connection)

manager = ConnectionManager()