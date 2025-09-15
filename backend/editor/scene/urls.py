from django.urls import path
from rest_framework.routers import DefaultRouter

from scene.views import (
    BlobPresignView,
    BlobCompleteView,
    CreateSceneView,
    CreateCommitView,
    SceneListView,
    SceneDetailView,
    SnapshotDetailView,
    CommitDetailView,
    BlobDownloadUrlView,
    CommitWorkingSnapshotView,
    WorkingSnapshotDetailView,
    WorkingSnapshotView,
)

router = DefaultRouter()

urlpatterns = [
    path("blobs/presign/", BlobPresignView.as_view(), name="blob-presign"),
    path("blobs/complete/", BlobCompleteView.as_view(), name="blob-complete"),
    path(
        "blobs/<str:blob_id>/url/",
        BlobDownloadUrlView.as_view(),
        name="blob-download-url",
    ),
    path("scenes/create/", CreateSceneView.as_view(), name="create-scene"),
    path("scenes/", SceneListView.as_view(), name="scene-list"),
    path(
        "snapshots/<str:snapshot_id>/",
        SnapshotDetailView.as_view(),
        name="snapshot-detail",
    ),
    path("scenes/<str:scene_id>/", SceneDetailView.as_view(), name="scene-detail"),
    path(
        "scenes/<str:scene_id>/commits/",
        CreateCommitView.as_view(),
        name="scene-commits",
    ),
    path(
        "scenes/<str:scene_id>/commits/<str:commit_id>/",
        CommitDetailView.as_view(),
        name="commit-detail",
    ),
    path(
        "scenes/<str:scene_id>/working-snapshots/",
        WorkingSnapshotView.as_view(),
        name="working-snapshots",
    ),
    path(
        "scenes/<str:scene_id>/working-snapshots/<str:working_snapshot_id>/",
        WorkingSnapshotDetailView.as_view(),
        name="working-snapshot-detail",
    ),
    path(
        "scenes/<str:scene_id>/commit/",
        CommitWorkingSnapshotView.as_view(),
        name="commit-working-snapshot",
    ),
]
