resource "aws_db_subnet_group" "main" {
  name       = "${var.app_name}-db-subnet-group"
  subnet_ids = var.private_subnets

  tags = {
    Name = "${var.app_name}-db-subnet-group"
  }
}

resource "aws_db_instance" "main" {
  identifier     = "${var.app_name}-rds"
  engine         = "postgres"
  engine_version = "17.6-R2"
  instance_class = "db.t3.micro"

  allocated_storage = var.allocated_storage
  storage_type      = "gp3"
  iops              = 3000
  storage_throughput = 125

  db_name  = "spixord_prod"
  username = var.master_username
  password = var.master_password

  # Network & Security
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = var.vpc_security_group_ids
  publicly_accessible    = false

  # Encryption
  storage_encrypted = true
  kms_key_id        = var.kms_key_arn

  # Backups & Snapshots
  backup_retention_period    = 30
  backup_window              = "03:00-04:00"
  maintenance_window         = "mon:04:00-mon:05:00"
  skip_final_snapshot        = false
  final_snapshot_identifier  = "${var.app_name}-final-snapshot-${formatdate("YYYY-MM-DD-hhmm", timestamp())}"
  copy_tags_to_snapshot      = true

  # Performance Insights
  performance_insights_enabled         = true
  performance_insights_retention_period = 7

  # High Availability
  multi_az = var.multi_az

  # Deletion Protection
  deletion_protection = false
  apply_immediately   = false

  tags = {
    Name = "${var.app_name}-rds"
  }

  depends_on = [aws_db_subnet_group.main]
}