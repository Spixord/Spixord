from rest_framework import serializers

from .models import Scene


class SceneSerializer(serializers.ModelSerializer):
    class Meta:
        model = Scene
        fields = ["id", "owner_id", "name", "data", "is_locked", "updated_at"]
