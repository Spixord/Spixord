# backend/upload/asset/models.py

import uuid

from django.db import models


# class Asset(models.Model):
#     FORMAT_CHOICES = [
#         ('glb', 'GLB'),
#         ('obj', 'OBJ'),
#         ('fbx', 'FBX'),
#         ('blend', 'Blender'),
#         ('max', '3ds Max'),
#         ('maya', 'Maya'),
#     ]
#
#     RESOLUTION_CHOICES = [
#         ('1k', '1K'),
#         ('2k', '2K'),
#         ('4k', '4K'),
#         ('8k', '8K'),
#         ('mixed', 'Mixed'),
#         ('na', 'N/A'),
#     ]
#
#     STATUS_CHOICES = [
#         ('processing', 'Processing'),
#         ('completed', 'Completed'),
#         ('failed', 'Failed'),
#     ]
#
#     # Basic asset info
#     id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
#     title = models.CharField(max_length=200)
#     description = models.TextField(blank=True)
#
#     # Asset specifications
#     format = models.CharField(max_length=16, choices=FORMAT_CHOICES)
#     poly_count = models.IntegerField(null=True, blank=True)
#     resolution = models.CharField(max_length=16, choices=RESOLUTION_CHOICES, default='na')
#
#     # Dynamic file storage - JSON field to store all uploaded files
#     files = models.JSONField(default=dict, blank=True)
#     # Structure: {
#     #     "model_files": [{"name": "character.glb", "key": "s3_key", "size": 1024, "content_type": "model/gltf-binary"}],
#     #     "texture_files": [{"name": "diffuse.jpg", "key": "s3_key", "size": 2048, "content_type": "image/jpeg"}],
#     #     "image_files": [{"name": "preview.png", "key": "s3_key", "size": 512, "content_type": "image/png"}],
#     #     "other_files": [{"name": "readme.txt", "key": "s3_key", "size": 256, "content_type": "text/plain"}]
#     # }
#
#     # Processing status
#     status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='processing')
#
#     # Metadata
#     uploaded_by = models.UUIDField(help_text="User ID from the auth service")
#     uploaded_at = models.DateTimeField(auto_now_add=True)
#     updated_at = models.DateTimeField(auto_now=True)
#
#     # Marketplace visibility
#     is_published = models.BooleanField(default=False)
#     price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
#
#     # Tags and categories
#     tags = models.JSONField(default=list, blank=True)
#     category = models.CharField(max_length=50, blank=True)
#
#     class Meta:
#         ordering = ['-uploaded_at']
#
#     def __str__(self):
#         return f"{self.title} by {self.uploaded_by}"
#
#     @property
#     def storage_path(self):
#         """Returns the S3 storage path for this asset"""
#         return f"models/{self.uploaded_by}/{self.id}/"
#
#     @property
#     def total_files(self):
#         """Returns total number of uploaded files"""
#         return sum(len(file_list) for file_list in self.files.values())
#
#     def get_files_by_type(self, file_type):
#         """Get files of a specific type"""
#         return self.files.get(file_type, [])
#
#     def add_file(self, file_info, file_type='other_files'):
#         """Add a file to the asset"""
#         if file_type not in self.files:
#             self.files[file_type] = []
#         self.files[file_type].append(file_info)
#
#     def get_main_model_file(self):
#         """Get the primary model file"""
#         model_files = self.get_files_by_type('model_files')
#         return model_files[0] if model_files else None
#
#     def get_preview_image(self):
#         """Get the main preview image"""
#         image_files = self.get_files_by_type('image_files')
#         # Look for preview or thumbnail first
#         for img in image_files:
#             if 'preview' in img['name'].lower() or 'thumbnail' in img['name'].lower():
#                 return img
#         # Return first image if no preview found
#         return image_files[0] if image_files else None
#
#
# class AssetFile(models.Model):
#     """
#     Individual file model for more complex queries and relationships
#     """
#     FILE_TYPE_CHOICES = [
#         ('model', 'Model File'),
#         ('texture', 'Texture File'),
#         ('image', 'Image File'),
#         ('document', 'Document'),
#         ('other', 'Other'),
#     ]
#
#     id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
#     asset = models.ForeignKey(Asset, on_delete=models.CASCADE, related_name='asset_files')
#
#     # File info
#     name = models.CharField(max_length=255)
#     original_name = models.CharField(max_length=255)
#     file_type = models.CharField(max_length=20, choices=FILE_TYPE_CHOICES)
#     content_type = models.CharField(max_length=100)
#     size = models.BigIntegerField()  # Size in bytes
#
#     # S3 info
#     s3_key = models.CharField(max_length=500)
#     s3_bucket = models.CharField(max_length=100)
#
#     # Metadata
#     uploaded_at = models.DateTimeField(auto_now_add=True)
#     is_primary = models.BooleanField(default=False)  # Mark primary model file or preview image
#
#     class Meta:
#         ordering = ['uploaded_at']
#
#     def __str__(self):
#         return f"{self.name} ({self.asset.title})"