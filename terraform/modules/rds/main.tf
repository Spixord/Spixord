resource "aws_db_subnet_group" "main" {
  name       = "${var.app_name}-db-subnet-group"
  subnet_ids = var.private_subnets
}

resource "aws_db_instance" "main" {
  identifier            = "${var.app_name}-rds"
  engine                = "postgres"
  engine_version        = "18"
  instance_class        = var.db_instance_class
  allocated_storage     = 20
  max_allocated_storage = 40
  storage_type          = "gp3"

  db_name             = var.db_name
  username            = var.master_username
  password_wo         = var.master_password
  password_wo_version = var.password_version

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = var.vpc_security_group_ids
  publicly_accessible    = false
  multi_az               = false

  storage_encrypted = true
  kms_key_id        = var.kms_key_arn

  backup_retention_period    = 7
  backup_window              = "20:00-21:00"
  maintenance_window         = "sun:21:30-sun:22:30"
  auto_minor_version_upgrade = true
  copy_tags_to_snapshot      = true
  delete_automated_backups   = false
  deletion_protection        = true
  skip_final_snapshot        = false
  final_snapshot_identifier  = "${var.app_name}-final"

  lifecycle {
    prevent_destroy = true
  }
}
