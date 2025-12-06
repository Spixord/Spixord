# # backend/upload/upload/subscription_service.py

# import asyncio
# import json
# from typing import AsyncGenerator, Dict, Any
# from channels.layers import get_channel_layer
# from channels.exceptions import ChannelFull
# import strawberry
# from strawberry.types import Info


# class CommentSubscriptionService:
#     """Service to handle comment subscription broadcasting"""
    
#     def __init__(self):
#         self.channel_layer = get_channel_layer()
#         self._subscribers: Dict[str, set] = {}  # asset_id -> set of channel_names
    
#     async def subscribe_to_asset(self, asset_id: str, channel_name: str):
#         """Subscribe a channel to comment updates for an asset"""
#         if asset_id not in self._subscribers:
#             self._subscribers[asset_id] = set()
#         self._subscribers[asset_id].add(channel_name)
        
#         # Add to Redis channel group
#         group_name = f"comments_{asset_id}"
#         await self.channel_layer.group_add(group_name, channel_name)
    
#     async def unsubscribe_from_asset(self, asset_id: str, channel_name: str):
#         """Unsubscribe a channel from comment updates"""
#         if asset_id in self._subscribers:
#             self._subscribers[asset_id].discard(channel_name)
#             if not self._subscribers[asset_id]:
#                 del self._subscribers[asset_id]
        
#         # Remove from Redis channel group
#         group_name = f"comments_{asset_id}"
#         await self.channel_layer.group_discard(group_name, channel_name)
    
#     async def broadcast_comment_update(self, asset_id: str, update_data: Dict[str, Any]):
#         """Broadcast comment update to all subscribers of an asset"""
#         if not self.channel_layer:
#             return
            
#         group_name = f"comments_{asset_id}"
#         try:
#             await self.channel_layer.group_send(
#                 group_name,
#                 {
#                     "type": "comment_update",
#                     "data": update_data
#                 }
#             )
#         except ChannelFull:
#             # Handle channel full error
#             pass


# # Global instance
# comment_service = CommentSubscriptionService()


# # Updated broadcast function to use the service
# async def broadcast_comment_update(asset_id, mutation_type, comment_data=None, deleted_comment_id=None):
#     """Broadcast comment updates to WebSocket subscribers"""
#     update_data = {
#         "mutationType": mutation_type,
#         "assetId": asset_id,
#     }
    
#     if comment_data:
#         update_data["comment"] = comment_data
#     if deleted_comment_id:
#         update_data["deletedCommentId"] = deleted_comment_id
        
#     await comment_service.broadcast_comment_update(asset_id, update_data)