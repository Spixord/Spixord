resource "aws_db_subnet_group" "main" {
  name       = "${var.app_name}-db-subnet-group"
  subnet_ids = var.private_subnets

  tags = {
    Name = "${var.app_name}-db-subnet-group"
  }
}

resource "aws_db_instance" "main" {
  identifier             = "${var.app_name}-rds"
  engine                 = "postgres"
  engine_version         = "17.6"
  instance_class         = var.db_instance_class
  allocated_storage      = var.allocated_storage
  storage_type           = "gp3"
  # iops and throughput optional.
  # iops                = 3000
  # storage_throughput  = 125

  db_name                = var.db_name
  username               = var.master_username
  password               = var.master_password

  # Network & Security
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = var.vpc_security_group_ids
  publicly_accessible    = false

  # Encryption
  storage_encrypted      = true
  kms_key_id             = var.kms_key_arn

  # Backups & Snapshots
  backup_retention_period   = var.backup_retention_period
  backup_window             = var.backup_window
  maintenance_window        = var.maintenance_window
  skip_final_snapshot       = false
  final_snapshot_identifier = "${var.app_name}-final-snapshot-${formatdate("YYYY-MM-DD-hhmm", timestamp())}"
  copy_tags_to_snapshot     = true

  # Performance Insights
  performance_insights_enabled          = var.performance_insights_enabled
  performance_insights_retention_period = var.performance_insights_retention_period

  # High Availability
  multi_az            = var.multi_az

  # Deletion Protection
  deletion_protection = var.deletion_protection
  apply_immediately   = false

  tags = {
    Name = "${var.app_name}-rds"
  }

  depends_on = [aws_db_subnet_group.main]
}