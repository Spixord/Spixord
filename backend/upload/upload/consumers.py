# backend/upload/upload/consumers.py
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
import jwt
from django.conf import settings

class AssetConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user_id = self.scope['user'].id if self.scope['user'].is_authenticated else None

        if self.user_id:
            self.room_group_name = f'assets_{self.user_id}'

            # Join room group
            await self.channel_layer.group_add(
                self.room_group_name,
                self.channel_name
            )

            await self.accept()
        else:
            await self.close()

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        # Handle incoming messages if needed
        pass

    async def asset_update(self, event):
        # Send asset update to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'asset_update',
            'data': event['data']
        }))

class CommentConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.asset_id = self.scope['url_route']['kwargs']['asset_id']
        self.room_group_name = f'comments_{self.asset_id}'

        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        # Leave room group
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        text_data_json = json.loads(text_data)
        message_type = text_data_json.get('type')

        if message_type == 'heartbeat':
            await self.send(text_data=json.dumps({
                'type': 'heartbeat_response'
            }))

    # Receive message from room group
    async def comment_message(self, event):
        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'comment_update',
            'data': event['data']
        }))

    async def comment_update(self, event):
        # Send comment update to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'comment_update',
            'data': event['data']
        }))

    async def comment_delete(self, event):
        # Send comment deletion to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'comment_delete',
            'data': event['data']
        }))