resource "aws_cloudfront_origin_access_identity" "s3_oai" {
  comment = "OAI for ${var.domain_name} S3 assets"
}

resource "aws_cloudfront_distribution" "assets" {
  enabled = true
  comment = "${var.domain_name} CDN for assets"

  origin {
    domain_name = var.s3_bucket_regional_name
    origin_id   = "s3AssetsBucket"

    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.s3_oai.cloudfront_access_identity_path
    }
  }

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "s3AssetsBucket"

    forwarded_values {
      query_string = false

      cookies {
        forward = "none"
      }

      headers = ["Origin"]
    }

    compress               = true
    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 3600
    max_ttl                = 86400
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = var.acm_certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  tags = {
    Name = "${var.domain_name}-cdn"
  }

  depends_on = [aws_cloudfront_origin_access_identity.s3_oai]
}

# S3 bucket policy granting CloudFront OAI access
resource "aws_s3_bucket_policy" "cloudfront_oai_policy" {
  bucket = var.s3_bucket_id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AllowCloudFrontOAIRead"
        Effect = "Allow"
        Principal = {
          CanonicalUser = aws_cloudfront_origin_access_identity.s3_oai.s3_canonical_user_id
        }
        Action   = "s3:GetObject"
        Resource = "arn:aws:s3:::${var.s3_bucket_id}/*"
      },
      {
        Sid    = "AllowCloudFrontOAIList"
        Effect = "Allow"
        Principal = {
          CanonicalUser = aws_cloudfront_origin_access_identity.s3_oai.s3_canonical_user_id
        }
        Action   = "s3:ListBucket"
        Resource = "arn:aws:s3:::${var.s3_bucket_id}"
      }
    ]
  })
}

resource "aws_cloudfront_distribution" "api" {
  count   = var.create_api_cdn ? 1 : 0
  enabled = true
  comment = "${var.domain_name} API via CloudFront"

  origin {
    domain_name = var.api_origin_domain_name
    origin_id   = "apiOrigin"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = var.api_origin_protocol == "https" ? "https-only" : "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id       = "apiOrigin"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET","HEAD","OPTIONS","PUT","POST","PATCH","DELETE"]
    cached_methods         = ["GET","HEAD"]
    compress               = true

    forwarded_values {
      query_string = true
      cookies { forward = "all" }
      headers = ["Host", "Authorization", "Origin", "User-Agent", "Accept"]
    }

    min_ttl     = 0
    default_ttl = 0
    max_ttl     = 0
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    acm_certificate_arn      = var.acm_certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  tags = {
    Name = "${var.domain_name}-api-cdn"
  }

  depends_on = [aws_cloudfront_origin_access_identity.s3_oai] # harmless if OAI exists
}