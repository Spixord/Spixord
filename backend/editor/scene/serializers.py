from rest_framework import serializers

from .models import SceneHead, Snapshot, Commit


class BlobCheckItemSerializer(serializers.Serializer):
    sha = serializers.CharField(max_length=64)
    size = serializers.IntegerField(min_value=0)
    content_type = serializers.CharField(max_length=128)
    filename = serializers.CharField(max_length=255)


class BlobCheckSerializer(serializers.Serializer):
    items = BlobCheckItemSerializer(many=True)


class BlobPresignBatchItemSerializer(serializers.Serializer):
    sha = serializers.CharField(max_length=64)
    filename = serializers.CharField(max_length=255)
    content_type = serializers.CharField(max_length=128)
    size = serializers.IntegerField(min_value=0)


class BlobPresignBatchSerializer(serializers.Serializer):
    items = BlobPresignBatchItemSerializer(many=True)


class BlobCompleteBatchItemSerializer(serializers.Serializer):
    blob_id = serializers.CharField(max_length=128)
    size = serializers.IntegerField(min_value=0)
    content_type = serializers.CharField(max_length=128)
    filename = serializers.CharField(max_length=255, required=False, allow_blank=True)


class BlobCompleteBatchSerializer(serializers.Serializer):
    items = BlobCompleteBatchItemSerializer(many=True)


class CreateSceneSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, allow_blank=True, max_length=255)


class SnapshotSerializer(serializers.Serializer):
    snapshot = serializers.JSONField()
    parent_commit = serializers.CharField(required=False, allow_null=True)
    message = serializers.CharField(required=False, allow_blank=True)


class SceneHeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = SceneHead
        fields = ["scene_id", "name", "head_commit", "created_at", "updated_at"]


class RenameSceneSerializer(serializers.Serializer):
    name = serializers.CharField(
        max_length=255, allow_blank=False, trim_whitespace=True
    )

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Name cannot be empty.")
        return value


class BulkSceneIdsSerializer(serializers.Serializer):
    scene_ids = serializers.ListField(
        child=serializers.UUIDField(), min_length=1, max_length=100
    )


class SnapshotModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Snapshot
        fields = ["id", "data", "created_at"]


class CommitSerializer(serializers.ModelSerializer):
    snapshot_id = serializers.CharField(source="snapshot.id", read_only=True)
    scene_id = serializers.CharField(source="scene.scene_id", read_only=True)

    class Meta:
        model = Commit
        fields = [
            "id",
            "snapshot_id",
            "parent",
            "author_id",
            "message",
            "created_at",
            "scene_id",
        ]
        read_only_fields = fields


class CreateCommitSerializer(serializers.Serializer):
    snapshot_id = serializers.CharField(max_length=64)
    message = serializers.CharField(required=False, allow_blank=True)


class WorkingSnapshotSerializer(serializers.Serializer):
    snapshot = serializers.JSONField()
    message = serializers.CharField(required=False, allow_blank=True)


class CommitWorkingSnapshotSerializer(serializers.Serializer):
    working_snapshot_id = serializers.CharField(max_length=64)
    message = serializers.CharField(required=False, allow_blank=True)
