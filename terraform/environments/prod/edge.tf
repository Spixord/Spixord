data "aws_route53_zone" "main" {
  provider = aws.mgmt_dns
  name     = var.domain_name
}

resource "aws_acm_certificate" "web" {
  domain_name               = var.domain_name
  subject_alternative_names = ["www.${var.domain_name}"]
  validation_method         = "DNS"
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "cert" {
  provider = aws.mgmt_dns
  for_each = { for o in aws_acm_certificate.web.domain_validation_options : o.domain_name => o }

  zone_id         = data.aws_route53_zone.main.zone_id
  name            = each.value.resource_record_name
  type            = each.value.resource_record_type
  records         = [each.value.resource_record_value]
  ttl             = 300
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "web" {
  certificate_arn         = aws_acm_certificate.web.arn
  validation_record_fqdns = [for r in aws_route53_record.cert : r.fqdn]
}

data "aws_cloudfront_cache_policy" "static" {
  name = "Managed-CachingOptimized"
}
data "aws_cloudfront_cache_policy" "none" {
  name = "Managed-CachingDisabled"
}
data "aws_cloudfront_origin_request_policy" "all" {
  name = "Managed-AllViewer"
}
data "aws_cloudfront_response_headers_policy" "security" {
  name = "Managed-SecurityHeadersPolicy"
}

resource "aws_cloudfront_origin_access_control" "web" {
  name                              = "${local.name}-web"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_function" "spa" {
  name    = "${local.name}-spa"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = <<-EOT
    function handler(event) {
      var request = event.request;
      var uri = request.uri;
      if (uri === '/editor') {
        return { statusCode: 301, statusDescription: 'Moved Permanently', headers: { location: { value: '/editor/' } } };
      }
      if (uri.indexOf('.') === -1) {
        request.uri = uri.indexOf('/editor/') === 0 ? '/editor/index.html' : '/index.html';
      }
      return request;
    }
  EOT
}

resource "aws_cloudfront_function" "editor_headers" {
  name    = "${local.name}-editor-headers"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = <<-EOT
    function handler(event) {
      var h = event.response.headers;
      h['cross-origin-opener-policy'] = { value: 'same-origin' };
      h['cross-origin-embedder-policy'] = { value: 'require-corp' };
      h['strict-transport-security'] = { value: 'max-age=31536000' };
      h['x-content-type-options'] = { value: 'nosniff' };
      h['x-frame-options'] = { value: 'DENY' };
      h['referrer-policy'] = { value: 'strict-origin-when-cross-origin' };
      h['content-security-policy'] = { value: [
        "default-src 'self'",
        "script-src 'self' 'wasm-unsafe-eval' blob:",
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self' data: blob: https://spixord.com https://${local.name}-editor-scenes-${local.account}.s3.amazonaws.com https://${local.name}-editor-scenes-${local.account}.s3.us-east-1.amazonaws.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'"
      ].join('; ') };
      return event.response;
    }
  EOT
}

resource "aws_cloudfront_distribution" "web" {
  enabled             = true
  aliases             = [var.domain_name, "www.${var.domain_name}"]
  default_root_object = "index.html"
  http_version        = "http2and3"

  origin {
    origin_id                = "web"
    domain_name              = module.s3_frontend.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.web.id
  }

  origin {
    origin_id   = "api"
    domain_name = "api.${var.domain_name}"
    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
      origin_read_timeout    = 60
    }
    custom_header {
      name  = "X-Origin-Verify"
      value = var.origin_verify_secret
    }
  }

  origin {
    origin_id                = "artemis"
    domain_name              = "${local.name}-artemis-site-${local.account}.s3.us-east-1.amazonaws.com"
    origin_access_control_id = aws_cloudfront_origin_access_control.web.id
  }

  ordered_cache_behavior {
    path_pattern           = "/editor*"
    target_origin_id       = "artemis"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true
    cache_policy_id        = data.aws_cloudfront_cache_policy.static.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.spa.arn
    }
    function_association {
      event_type   = "viewer-response"
      function_arn = aws_cloudfront_function.editor_headers.arn
    }
  }

  default_cache_behavior {
    target_origin_id           = "web"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.static.id
    response_headers_policy_id = data.aws_cloudfront_response_headers_policy.security.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.spa.arn
    }
  }

  dynamic "ordered_cache_behavior" {
    for_each = ["/api/*", "/oidc/*", "/ws/*"]
    content {
      path_pattern             = ordered_cache_behavior.value
      target_origin_id         = "api"
      viewer_protocol_policy   = "https-only"
      allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods           = ["GET", "HEAD"]
      cache_policy_id          = data.aws_cloudfront_cache_policy.none.id
      origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all.id
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.web.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  lifecycle {
    ignore_changes = [web_acl_id]
  }
}

resource "aws_s3_bucket_policy" "web" {
  bucket = module.s3_frontend.bucket_id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${module.s3_frontend.bucket_arn}/*"
      Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.web.arn } }
    }]
  })
}

resource "aws_route53_record" "root" {
  provider        = aws.mgmt_dns
  zone_id         = data.aws_route53_zone.main.zone_id
  name            = var.domain_name
  type            = "A"
  allow_overwrite = true
  alias {
    name                   = aws_cloudfront_distribution.web.domain_name
    zone_id                = aws_cloudfront_distribution.web.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "www" {
  provider        = aws.mgmt_dns
  zone_id         = data.aws_route53_zone.main.zone_id
  name            = "www.${var.domain_name}"
  type            = "A"
  allow_overwrite = true
  alias {
    name                   = aws_cloudfront_distribution.web.domain_name
    zone_id                = aws_cloudfront_distribution.web.hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "api" {
  provider = aws.mgmt_dns
  zone_id  = data.aws_route53_zone.main.zone_id
  name     = "api.${var.domain_name}"
  type     = "A"
  records  = [module.ec2.public_ip]
  ttl      = 300
}
