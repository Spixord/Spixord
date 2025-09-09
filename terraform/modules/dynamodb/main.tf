provider "aws" {
  access_key                  = "test"
  secret_key                  = "test"
  region                      = "us-east-1"
  s3_use_path_style           = true
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true

  endpoints {
    dynamodb = "http://localstack:4566"
  }
}

resource "aws_dynamodb_table" "this" {
  name         = var.table_name
  billing_mode = var.billing_mode
  hash_key     = var.hash_key

  # optional range key
  range_key = length(trimspace(var.range_key)) > 0 ? var.range_key : null

  dynamic "attribute" {
    for_each = var.attributes
    content {
      name = attribute.value.name
      type = attribute.value.type
    }
  }

  dynamic "global_secondary_index" {
    for_each = var.global_secondary_indexes
    content {
      name               = global_secondary_index.value.name
      hash_key           = global_secondary_index.value.hash_key
      range_key          = length(trimspace(global_secondary_index.value.range_key)) > 0 ? global_secondary_index.value.range_key : null
      projection_type    = lookup(global_secondary_index.value, "projection_type", "ALL")
    }
  }

  # provider v5+ accepts stream_enabled and stream_view_type as top-level attributes
  stream_enabled   = var.stream_enabled
  stream_view_type = var.stream_enabled ? var.stream_view_type : null

  server_side_encryption {
    enabled     = var.enable_sse
    kms_key_arn = length(trimspace(var.kms_key_arn)) > 0 ? var.kms_key_arn : null
  }

  point_in_time_recovery {
    enabled = var.point_in_time_recovery
  }

  lifecycle {
    prevent_destroy = false
  }

  tags = merge({
    "managed-by" = "terraform"
  }, var.tags)
}
