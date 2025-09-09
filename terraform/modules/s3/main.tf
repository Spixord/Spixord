provider "aws" {
  access_key                  = "test"
  secret_key                  = "test"
  region                      = "us-east-1"
  s3_use_path_style           = true
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true

  endpoints {
    s3 = "http://localstack:4566"
    dynamodb = "http://localstack:4566"
  }
}

resource "aws_s3_bucket" "upload_dev" {
  bucket = "upload-dev"
}

resource "aws_s3_bucket_cors_configuration" "upload_dev_cors" {
  bucket = aws_s3_bucket.upload_dev.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
    allowed_origins = ["*"]
    expose_headers  = ["ETag"]
  }
}


resource "aws_s3_bucket" "applications_gov_ids" {
  bucket = "applications-gov-ids"
}

resource "aws_s3_bucket_cors_configuration" "application_bucket_cors" {
  bucket = aws_s3_bucket.applications_gov_ids.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "DELETE", "HEAD"]
    allowed_origins = ["*"]
    expose_headers  = ["ETag"]
  }
}

resource "aws_dynamodb_table" "assets" {
  name         = "Assets"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "asset_id"

  attribute {
    name = "asset_id"
    type = "S"
  }
}

resource "aws_dynamodb_table" "comments" {
  name         = "Comments"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "commentId"

  # Primary key (comment UUID)
  attribute {
    name = "commentId"
    type = "S"
  }

  # Attributes required for the GSI (asset-scoped queries by time)
  attribute {
    name = "assetId"
    type = "S"
  }

  attribute {
    name = "createdAt"
    type = "S"
  }

  # GSI to query comments for an asset ordered by created_at
  global_secondary_index {
    name               = "AssetIndex"
    hash_key           = "assetId"
    range_key          = "createdAt"
    projection_type    = "ALL"
    # PAY_PER_REQUEST doesn't require provisioned_throughput
  }

  tags = {
    Environment = "local"
    Project     = "Schwarz"
  }
}
