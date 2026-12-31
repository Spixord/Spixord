module "applications_gov_ids" {
  source = "../../modules/s3"
  providers = {
    aws = aws.local
  }
  bucket_name = "applications-gov-ids-dev"

  enable_versioning = false

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["*"]
      expose_headers  = ["ETag"]
    }
  ]
  app_name    = "spixord"
  environment = "local"
}

module "store_dev" {
  source = "../../modules/s3"
  providers = {
    aws = aws.local
  }
  bucket_name = "store-dev"

  enable_versioning = false

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["*"]
      expose_headers  = ["ETag"]
    }
  ]
  app_name    = "spixord"
  environment = "local"
}

module "editor_scenes" {
  source = "../../modules/s3"
  providers = {
    aws = aws.local
  }
  bucket_name       = "editor-scenes-dev"
  enable_versioning = true

  cors_rules = [
    {
      allowed_headers = ["*"]
      allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
      allowed_origins = ["*"]
      expose_headers  = ["ETag"]
    }
  ]
  app_name    = "spixord"
  environment = "local"
}

module "dynamodb_assets" {
  source = "../../modules/dynamodb"
  providers = {
    aws = aws.local
  }
  table_name = "Assets"
  hash_key   = "asset_id"

  attributes = [
    { name = "asset_id", type = "S" }
  ]

  billing_mode = "PAY_PER_REQUEST"

  tags = {
    Environment = "local"
    Project     = "Spixord"
  }
}

module "dynamodb_comments" {
  source = "../../modules/dynamodb"
  providers = {
    aws = aws.local
  }
  table_name = "Comments"
  hash_key   = "commentId"

  attributes = [
    { name = "commentId", type = "S" },
    { name = "assetId", type = "S" },
    { name = "createdAt", type = "S" }
  ]

  global_secondary_indexes = [
    {
      name            = "AssetIndex",
      hash_key        = "assetId",
      range_key       = "createdAt",
      projection_type = "ALL"
    }
  ]

  billing_mode = "PAY_PER_REQUEST"

  tags = {
    Environment = "local"
    Project     = "Spixord"
  }
}
