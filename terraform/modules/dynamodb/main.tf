resource "aws_dynamodb_table" "this" {
  name         = var.table_name
  billing_mode = var.billing_mode
  hash_key     = var.hash_key
  range_key    = length(trimspace(var.range_key)) > 0 ? var.range_key : null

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
      name            = global_secondary_index.value.name
      hash_key        = global_secondary_index.value.hash_key
      range_key       = lookup(global_secondary_index.value, "range_key", "") != "" ? global_secondary_index.value.range_key : null
      projection_type = lookup(global_secondary_index.value, "projection_type", "ALL")
    }
  }

  stream_enabled   = var.stream_enabled
  stream_view_type = var.stream_enabled ? var.stream_view_type : null

  deletion_protection_enabled = var.deletion_protection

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

  tags = merge(
    {
      "managed-by" = "terraform"
    },
    var.tags
  )
}
