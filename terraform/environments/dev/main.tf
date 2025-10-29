module "applications_gov_ids" {
  source      = "../../modules/s3"
  bucket_name = "applications-gov-ids-dev"

  enable_versioning = false
  tags = {
    environment = "dev"
    purpose     = "gov-ids"
  }

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["*"]
      expose_headers  = ["ETag"]
    }
  ]
}

module "upload_dev" {
  source = "../../modules/s3"
  bucket_name = "upload-dev"

  enable_versioning = false
  tags = {
    environment = "dev"
    purpose = "upload-assets"
  }

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["*"]
      expose_headers  = ["ETag"]
    }
  ]
}

module "editor_scenes" {
  source      = "../../modules/s3"
  bucket_name = "editor-scenes-dev"
  enable_versioning = true
  tags = {
    environment = "dev"
    purpose     = "editor-scenes"
  }

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["*"]
      expose_headers  = ["ETag"]
    }
  ]
}

module "dynamodb_assets" {
  source    = "../../modules/dynamodb"
  table_name = "Assets"
  hash_key   = "asset_id"

  attributes = [
    { name = "asset_id", type = "S" }
  ]

  billing_mode = "PAY_PER_REQUEST"

  tags = {
    Environment = "dev"
    Project     = "Spixord"
  }
}

module "dynamodb_comments" {
  source    = "../../modules/dynamodb"
  table_name = "Comments"
  hash_key   = "commentId"

  attributes = [
    { name = "commentId", type = "S" },
    { name = "assetId", type = "S" },
    { name = "createdAt", type = "S" }
  ]

  global_secondary_indexes = [
    {
      name = "AssetIndex",
      hash_key = "assetId",
      range_key = "createdAt",
      projection_type = "ALL"
    }
  ]

  billing_mode = "PAY_PER_REQUEST"

  tags = {
    Environment = "dev"
    Project     = "Spixord"
  }
}

