# RDS
resource "aws_db_subnet_group" "dbsubnet" {
  count      = 1
  name       = "${var.app_name}-${var.environment}-db-subnet"
  subnet_ids = var.private_subnets
}

resource "aws_db_instance" "rds" {
  count                      = 1
  identifier                 = "${var.app_name}-${var.environment}-rds"
  engine                     = "postgres"
  engine_version             = "15.3"
  instance_class             = "db.t3.medium"
  allocated_storage          = var.allocated_storage
  username                   = var.master_username
  password                   = var.master_password
  skip_final_snapshot        = false
  final_snapshot_identifier  = "${var.app_name}-final-snapshot-${formatdate("YYYYMMDD-HHMM", timestamp())}"
  multi_az                   = var.multi_az
  publicly_accessible        = var.publicly_accessible
  db_subnet_group_name       = aws_db_subnet_group.dbsubnet[0].name
  storage_encrypted          = var.kms_key_id != null
  kms_key_id                 = var.kms_key_id
  apply_immediately          = true

  tags = {
    Name = "${var.app_name}-${var.environment}-rds"
  }
}