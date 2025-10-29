resource "aws_cloudfront_origin_access_identity" "oai" {
  comment = "OAI for ${var.domain_name}"
}

resource "aws_cloudfront_distribution" "main" {
  enabled = true

  origin {
    domain_name = var.s3_bucket_regional_name
    origin_id   = "s3Origin"

    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.oai.cloudfront_access_identity_path
    }
  }

  origin {
    domain_name = var.origin_domain
    origin_id   = "albOrigin"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    allowed_methods  = ["DELETE","GET","HEAD","OPTIONS","PATCH","POST","PUT"]
    cached_methods   = ["GET","HEAD"]
    target_origin_id = "albOrigin"

    forwarded_values {
      query_string = true
      cookies { forward = "all" }
      headers = ["Host","Authorization","Origin","Referer","User-Agent","CloudFront-Forwarded-Proto"]
    }

    viewer_protocol_policy = var.enable_ssl ? "redirect-to-https" : "allow-all"
    min_ttl                = 0
    default_ttl            = 0
    max_ttl                = 0
  }

  cache_behavior {
    allowed_methods  = ["GET","HEAD","OPTIONS"]
    cached_methods   = ["GET","HEAD"]
    target_origin_id = "s3Origin"
    path_pattern     = "/*.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot|map)$"

    forwarded_values {
      query_string = false
      cookies { forward = "none" }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 3600
    max_ttl                = 86400
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    dynamic "acm" {
      for_each = var.enable_ssl && var.acm_certificate_arn != null ? [1] : []
      content {
        cloudfront_default_certificate = false
        acm_certificate_arn            = var.acm_certificate_arn
        ssl_support_method             = "sni-only"
        minimum_protocol_version       = "TLSv1.2_2021"
      }
    }

    cloudfront_default_certificate = var.enable_ssl ? false : true
  }

  tags = { Name = "${var.domain_name}-cdn" }

  depends_on = [aws_cloudfront_origin_access_identity.oai]
}

resource "aws_s3_bucket_policy" "frontend_policy" {
  bucket = var.s3_bucket_id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid = "AllowCloudFrontServicePrincipal"
        Effect = "Allow"
        Principal = {
          CanonicalUser = aws_cloudfront_origin_access_identity.oai.s3_canonical_user_id
        }
        Action = "s3:GetObject"
        Resource = "arn:aws:s3:::${var.s3_bucket_id}/*"
      }
    ]
  })
}

data "aws_route53_zone" "main" {
  name = var.domain_name
}

resource "aws_route53_record" "cloudfront" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = var.domain_name
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.main.domain_name
    zone_id                = aws_cloudfront_distribution.main.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "cloudfront_www" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = "www.${var.domain_name}"
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.main.domain_name
    zone_id                = aws_cloudfront_distribution.main.hosted_zone_id
    evaluate_target_health = false
  }
}