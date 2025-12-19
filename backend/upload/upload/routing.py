# backend/upload/upload/routing.py

from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/comments/(?P<asset_id>[^/]+)/$', consumers.CommentConsumer.as_asgi()),
    re_path(r'ws/assets/$', consumers.AssetConsumer.as_asgi()),
]
