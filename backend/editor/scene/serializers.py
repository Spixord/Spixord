from rest_framework import serializers

from .models import SceneHead, Snapshot, Commit


class BlobPresignSerializer(serializers.Serializer):
    filename = serializers.CharField()
    content_type = serializers.CharField()
    size = serializers.IntegerField()
    sha256 = serializers.CharField(required=False, allow_blank=True)


class CreateSceneSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, allow_blank=True)


class SnapshotSerializer(serializers.Serializer):
    # input serializer for commit creation
    snapshot = serializers.JSONField()
    parent_commit = serializers.CharField(required=False, allow_null=True)
    message = serializers.CharField(required=False, allow_blank=True)


class SceneHeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = SceneHead
        fields = ["scene_id", "name", "head_commit", "created_at", "updated_at"]


class SnapshotModelSerializer(serializers.ModelSerializer):
    """
    Model serializer used for returning Snapshot instances in GET detail responses.
    """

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
    snapshot_id = serializers.CharField()
    message = serializers.CharField(required=False, allow_blank=True)


class WorkingSnapshotSerializer(serializers.Serializer):
    snapshot = serializers.JSONField()
    message = serializers.CharField(required=False, allow_blank=True)


class SnapshotDiffSerializer(serializers.Serializer):
    head_snapshot_id = serializers.CharField(read_only=True)
    working_snapshot_id = serializers.CharField()


class CommitWorkingSnapshotSerializer(serializers.Serializer):
    working_snapshot_id = serializers.CharField()
    message = serializers.CharField(required=False, allow_blank=True)
