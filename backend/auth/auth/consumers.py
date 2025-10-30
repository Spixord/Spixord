import json
import logging

from channels.generic.websocket import AsyncWebsocketConsumer

logger = logging.getLogger(__name__)


class WaitlistConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        """Handle WebSocket connection."""
        try:
            await self.channel_layer.group_add("waitlist_updates", self.channel_name)
            await self.accept()
            logger.info(f"WebSocket connected: {self.channel_name}")
        except Exception as e:
            logger.error(f"Connection error: {e}")
            await self.close()

    async def disconnect(self, close_code):
        """Handle WebSocket disconnection."""
        try:
            await self.channel_layer.group_discard(
                "waitlist_updates", self.channel_name
            )
            logger.info(f"WebSocket disconnected: {self.channel_name}")
        except Exception as e:
            logger.error(f"Disconnection error: {e}")

    async def receive(self, text_data=None, bytes_data=None):
        """Handle incoming messages from client."""
        try:
            if text_data:
                data = json.loads(text_data)
                # Handle any incoming messages from client if needed
                logger.debug(f"Received from client: {data}")
        except json.JSONDecodeError:
            logger.error("Invalid JSON received")
        except Exception as e:
            logger.error(f"Receive error: {e}")

    async def waitlist_update(self, event):
        """
        Receive message from group and send to WebSocket.
        This handler is called when a message is sent to the group.
        """
        try:
            # Extract the count from the event
            count = event.get("count")

            # Send message to WebSocket
            await self.send(
                text_data=json.dumps({"type": "waitlist_count_update", "count": count})
            )
        except Exception as e:
            logger.error(f"Error sending waitlist update: {e}")
