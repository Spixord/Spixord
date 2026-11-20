from django.urls import path

from scene.views import (
    BlobCheckView,
    BlobPresignBatchView,
    BlobCompleteBatchView,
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
    SceneBulkDeleteView,
    BlobListView,
)

urlpatterns = [
    # Batch blob endpoints (only)
    path("blobs/check/", BlobCheckView.as_view(), name="blob-check"),
    path(
        "blobs/presign-batch/",
        BlobPresignBatchView.as_view(),
        name="blob-presign-batch",
    ),
    path(
        "blobs/complete-batch/",
        BlobCompleteBatchView.as_view(),
        name="blob-complete-batch",
    ),
    path(
        "blobs/<str:blob_id>/url/",
        BlobDownloadUrlView.as_view(),
        name="blob-download-url",
    ),
    path("blobs/", BlobListView.as_view(), name="blob-list"),
    # Scene endpoints
    path("scenes/create/", CreateSceneView.as_view(), name="create-scene"),
    path("scenes/", SceneListView.as_view(), name="scene-list"),
    path("scenes/bulk-delete/", SceneBulkDeleteView.as_view()),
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
