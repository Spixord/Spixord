resource "aws_s3_bucket" "main" {
  bucket = var.bucket_name
  acl    = "private"

  force_destroy = false

  versioning {
    enabled = var.enable_versioning
  }

  server_side_encryption_configuration {
    rule {
      apply_server_side_encryption_by_default {
        sse_algorithm = var.server_side_encryption
        kms_master_key_id = var.server_side_encryption == "aws:kms" ? var.kms_key_id : null
      }
    }
  }

  tags = {
    Name        = var.bucket_name
    Environment = var.environment
  }
}

resource "aws_s3_bucket_public_access_block" "block" {
  bucket = aws_s3_bucket.main.id

  block_public_acls       = var.block_public
  block_public_policy     = var.block_public
  ignore_public_acls      = var.block_public
  restrict_public_buckets = var.block_public
}

resource "aws_s3_bucket_server_side_encryption_configuration" "extra" {
  count = 0 # left intentionally; kept for extension if needed
}

resource "aws_s3_bucket_policy" "cloudfront_policy" {
  count = var.restrict_to_cloudfront ? 1 : 0
  bucket = aws_s3_bucket.main.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid = "AllowCloudFrontServicePrincipal"
        Effect = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action   = "s3:GetObject"
        Resource = "arn:aws:s3:::${aws_s3_bucket.main.id}/*"
        Condition = {
          StringEquals = {
            "AWS:SourceArn" = "*" # tightened by CloudFront OAI/OAC ideally; placeholder
          }
        }
      }
    ]
  })
}

resource "aws_s3_bucket_cors_configuration" "cors" {
  count    = length(var.cors_rules) > 0 ? 1 : 0
  bucket   = aws_s3_bucket.main.id
  cors_rule = [
    for r in var.cors_rules : {
      allowed_headers = r.allowed_headers
      allowed_methods = r.allowed_methods
      allowed_origins = r.allowed_origins
      expose_headers  = lookup(r, "expose_headers", null)
      max_age_seconds = lookup(r, "max_age_seconds", 3000)
    }
  ]
}