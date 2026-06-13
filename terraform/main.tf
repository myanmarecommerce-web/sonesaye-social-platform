# Terraform Configuration for Sonesaye Production Infrastructure
# Multi-region, highly available deployment

terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket         = "sonesaye-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "terraform-locks"
  }
}

provider "aws" {
  region = var.primary_region

  default_tags {
    tags = {
      Environment = var.environment
      Project     = "Sonesaye"
      ManagedBy   = "Terraform"
      CreatedAt   = timestamp()
    }
  }
}

provider "aws" {
  alias  = "secondary"
  region = var.secondary_region

  default_tags {
    tags = {
      Environment = var.environment
      Project     = "Sonesaye"
      ManagedBy   = "Terraform"
    }
  }
}

# VPC - Primary Region
module "vpc_primary" {
  source = "./modules/vpc"

  environment       = var.environment
  region            = var.primary_region
  vpc_cidr          = "10.0.0.0/16"
  public_subnets   = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  private_subnets  = ["10.0.11.0/24", "10.0.12.0/24", "10.0.13.0/24"]
  database_subnets = ["10.0.21.0/24", "10.0.22.0/24", "10.0.23.0/24"]

  enable_nat_gateway = true
  enable_vpn_gateway = false
}

# VPC - Secondary Region
module "vpc_secondary" {
  providers = {
    aws = aws.secondary
  }

  source = "./modules/vpc"

  environment       = var.environment
  region            = var.secondary_region
  vpc_cidr          = "10.1.0.0/16"
  public_subnets   = ["10.1.1.0/24", "10.1.2.0/24", "10.1.3.0/24"]
  private_subnets  = ["10.1.11.0/24", "10.1.12.0/24", "10.1.13.0/24"]
  database_subnets = ["10.1.21.0/24", "10.1.22.0/24", "10.1.23.0/24"]

  enable_nat_gateway = true
  enable_vpn_gateway = false
}

# RDS Database - Primary Region
module "rds_primary" {
  source = "./modules/rds"

  environment          = var.environment
  identifier           = "sonesaye-primary"
  engine               = "postgres"
  engine_version       = "15.3"
  instance_class       = var.db_instance_class
  allocated_storage    = var.db_allocated_storage
  storage_encrypted    = true
  multi_az             = true
  backup_retention     = 30
  backup_window        = "03:00-04:00"
  maintenance_window   = "sun:04:00-sun:05:00"

  db_subnet_group_name = module.vpc_primary.db_subnet_group_name
  security_group_ids   = [module.vpc_primary.db_security_group_id]

  database_name = "sonesaye"
  username      = var.db_username
  password      = var.db_password

  enable_cloudwatch_logs_exports = ["postgresql"]
  copy_tags_to_snapshot          = true
  skip_final_snapshot            = false
  final_snapshot_identifier      = "sonesaye-primary-final-${formatdate("YYYY-MM-DD-hhmm", timestamp())}"
}

# RDS Database - Secondary Region (Read Replica)
module "rds_secondary" {
  providers = {
    aws = aws.secondary
  }

  source = "./modules/rds-replica"

  environment              = var.environment
  identifier               = "sonesaye-secondary"
  source_db_identifier    = module.rds_primary.db_instance_id
  instance_class          = var.db_instance_class
  storage_encrypted       = true
  backup_retention        = 30
  enable_cloudwatch_logs  = true

  db_subnet_group_name = module.vpc_secondary.db_subnet_group_name
  security_group_ids   = [module.vpc_secondary.db_security_group_id]
}

# ElastiCache Redis - Primary Region
module "redis_primary" {
  source = "./modules/redis"

  environment           = var.environment
  cluster_id            = "sonesaye-primary"
  engine_version        = "7.0"
  node_type             = var.redis_node_type
  num_cache_nodes       = 3
  parameter_group_name  = "default.redis7"
  engine                = "redis"
  port                  = 6379
  parameter_group_family = "redis7"
  automatic_failover    = true
  multi_az              = true
  at_rest_encryption    = true
  transit_encryption    = true
  auth_token            = var.redis_auth_token

  subnet_group_name = module.vpc_primary.elasticache_subnet_group_name
  security_group_ids = [module.vpc_primary.redis_security_group_id]

  snapshot_retention_limit = 5
  snapshot_window          = "03:00-05:00"
  maintenance_window       = "sun:05:00-sun:07:00"
}

# ElastiCache Redis - Secondary Region
module "redis_secondary" {
  providers = {
    aws = aws.secondary
  }

  source = "./modules/redis"

  environment           = var.environment
  cluster_id            = "sonesaye-secondary"
  engine_version        = "7.0"
  node_type             = var.redis_node_type
  num_cache_nodes       = 3
  parameter_group_name  = "default.redis7"
  engine                = "redis"
  port                  = 6379
  parameter_group_family = "redis7"
  automatic_failover    = true
  multi_az              = true
  at_rest_encryption    = true
  transit_encryption    = true
  auth_token            = var.redis_auth_token

  subnet_group_name = module.vpc_secondary.elasticache_subnet_group_name
  security_group_ids = [module.vpc_secondary.redis_security_group_id]

  snapshot_retention_limit = 5
  snapshot_window          = "03:00-05:00"
  maintenance_window       = "sun:05:00-sun:07:00"
}

# ECS Cluster - Primary Region
module "ecs_primary" {
  source = "./modules/ecs"

  environment                = var.environment
  cluster_name               = "sonesaye-primary"
  container_insights_enabled = true
  vpc_id                     = module.vpc_primary.vpc_id
  private_subnet_ids         = module.vpc_primary.private_subnet_ids
  security_group_ids         = [module.vpc_primary.app_security_group_id]

  app_name           = "sonesaye"
  app_image          = var.app_image
  app_port           = 3000
  app_cpu            = 512
  app_memory         = 1024
  app_desired_count  = 3
  app_min_count      = 3
  app_max_count      = 20

  environment_variables = {
    NODE_ENV       = var.environment
    DATABASE_URL   = module.rds_primary.db_connection_string
    REDIS_URL      = module.redis_primary.redis_connection_string
    LOG_LEVEL      = "info"
  }

  secrets = {
    JWT_SECRET                = var.jwt_secret
    OAUTH_SERVER_URL          = var.oauth_server_url
    VITE_APP_ID               = var.vite_app_id
    BUILT_IN_FORGE_API_KEY    = var.built_in_forge_api_key
  }

  load_balancer_target_group_arn = module.alb_primary.target_group_arn
  log_group_name                 = "/ecs/sonesaye-primary"
}

# ECS Cluster - Secondary Region
module "ecs_secondary" {
  providers = {
    aws = aws.secondary
  }

  source = "./modules/ecs"

  environment                = var.environment
  cluster_name               = "sonesaye-secondary"
  container_insights_enabled = true
  vpc_id                     = module.vpc_secondary.vpc_id
  private_subnet_ids         = module.vpc_secondary.private_subnet_ids
  security_group_ids         = [module.vpc_secondary.app_security_group_id]

  app_name           = "sonesaye"
  app_image          = var.app_image
  app_port           = 3000
  app_cpu            = 512
  app_memory         = 1024
  app_desired_count  = 3
  app_min_count      = 3
  app_max_count      = 20

  environment_variables = {
    NODE_ENV       = var.environment
    DATABASE_URL   = module.rds_secondary.db_connection_string
    REDIS_URL      = module.redis_secondary.redis_connection_string
    LOG_LEVEL      = "info"
  }

  secrets = {
    JWT_SECRET                = var.jwt_secret
    OAUTH_SERVER_URL          = var.oauth_server_url
    VITE_APP_ID               = var.vite_app_id
    BUILT_IN_FORGE_API_KEY    = var.built_in_forge_api_key
  }

  load_balancer_target_group_arn = module.alb_secondary.target_group_arn
  log_group_name                 = "/ecs/sonesaye-secondary"
}

# Application Load Balancer - Primary Region
module "alb_primary" {
  source = "./modules/alb"

  environment         = var.environment
  name                = "sonesaye-primary"
  vpc_id              = module.vpc_primary.vpc_id
  public_subnet_ids   = module.vpc_primary.public_subnet_ids
  security_group_ids  = [module.vpc_primary.alb_security_group_id]

  target_group_name = "sonesaye-primary-tg"
  target_port       = 3000
  target_protocol   = "HTTP"
  health_check_path = "/health"

  certificate_arn = var.ssl_certificate_arn_primary
  enable_https    = true
}

# Application Load Balancer - Secondary Region
module "alb_secondary" {
  providers = {
    aws = aws.secondary
  }

  source = "./modules/alb"

  environment         = var.environment
  name                = "sonesaye-secondary"
  vpc_id              = module.vpc_secondary.vpc_id
  public_subnet_ids   = module.vpc_secondary.public_subnet_ids
  security_group_ids  = [module.vpc_secondary.alb_security_group_id]

  target_group_name = "sonesaye-secondary-tg"
  target_port       = 3000
  target_protocol   = "HTTP"
  health_check_path = "/health"

  certificate_arn = var.ssl_certificate_arn_secondary
  enable_https    = true
}

# CloudFront Distribution
module "cloudfront" {
  source = "./modules/cloudfront"

  environment = var.environment
  domain_name = var.domain_name

  origins = [
    {
      domain_name = module.alb_primary.alb_dns_name
      origin_id   = "primary"
    },
    {
      domain_name = module.alb_secondary.alb_dns_name
      origin_id   = "secondary"
    }
  ]

  default_cache_behavior = {
    allowed_methods  = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "primary"
    ttl              = 0
    compress         = true
  }

  cache_behaviors = [
    {
      path_pattern     = "/api/*"
      allowed_methods  = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods   = ["GET", "HEAD"]
      target_origin_id = "primary"
      ttl              = 0
      compress         = true
    },
    {
      path_pattern     = "/static/*"
      allowed_methods  = ["GET", "HEAD"]
      cached_methods   = ["GET", "HEAD"]
      target_origin_id = "primary"
      ttl              = 86400
      compress         = true
    }
  ]

  certificate_arn = var.cloudfront_certificate_arn
  enabled         = true
  is_ipv6_enabled = true
}

# S3 Bucket for Static Assets
module "s3_assets" {
  source = "./modules/s3"

  environment = var.environment
  bucket_name = "sonesaye-assets-${var.environment}"

  versioning_enabled      = true
  server_side_encryption  = true
  public_read_access      = false
  cors_enabled            = true
  lifecycle_rules = [
    {
      id                 = "delete-old-versions"
      noncurrent_version_expiration_days = 30
    }
  ]

  replication_enabled = true
  replication_role_arn = aws_iam_role.s3_replication.arn
  replication_destination_bucket = module.s3_assets_secondary.bucket_arn
}

# S3 Bucket for Static Assets - Secondary Region
module "s3_assets_secondary" {
  providers = {
    aws = aws.secondary
  }

  source = "./modules/s3"

  environment = var.environment
  bucket_name = "sonesaye-assets-${var.environment}-secondary"

  versioning_enabled      = true
  server_side_encryption  = true
  public_read_access      = false
  cors_enabled            = true
}

# Route 53 Health Checks
module "route53_health_checks" {
  source = "./modules/route53"

  environment = var.environment
  domain_name = var.domain_name

  health_checks = [
    {
      name              = "primary-alb"
      type              = "HTTPS"
      ip_address        = module.alb_primary.alb_dns_name
      port              = 443
      resource_path     = "/health"
      failure_threshold = 3
      request_interval  = 30
    },
    {
      name              = "secondary-alb"
      type              = "HTTPS"
      ip_address        = module.alb_secondary.alb_dns_name
      port              = 443
      resource_path     = "/health"
      failure_threshold = 3
      request_interval  = 30
    }
  ]

  failover_routing = true
  primary_region   = var.primary_region
  secondary_region = var.secondary_region
}

# CloudWatch Monitoring
module "monitoring" {
  source = "./modules/monitoring"

  environment = var.environment

  log_groups = [
    "/ecs/sonesaye-primary",
    "/ecs/sonesaye-secondary",
    "/rds/sonesaye-primary",
    "/rds/sonesaye-secondary"
  ]

  alarms = [
    {
      name            = "high-error-rate"
      metric_name     = "ErrorRate"
      threshold       = 1
      comparison      = "GreaterThanThreshold"
      evaluation_periods = 2
    },
    {
      name            = "high-response-time"
      metric_name     = "ResponseTime"
      threshold       = 1000
      comparison      = "GreaterThanThreshold"
      evaluation_periods = 3
    },
    {
      name            = "high-cpu-usage"
      metric_name     = "CPUUtilization"
      threshold       = 80
      comparison      = "GreaterThanThreshold"
      evaluation_periods = 2
    }
  ]

  sns_topic_arn = var.sns_topic_arn
}

# Outputs
output "primary_alb_dns_name" {
  description = "Primary ALB DNS name"
  value       = module.alb_primary.alb_dns_name
}

output "secondary_alb_dns_name" {
  description = "Secondary ALB DNS name"
  value       = module.alb_secondary.alb_dns_name
}

output "cloudfront_domain_name" {
  description = "CloudFront distribution domain name"
  value       = module.cloudfront.domain_name
}

output "rds_primary_endpoint" {
  description = "Primary RDS endpoint"
  value       = module.rds_primary.endpoint
  sensitive   = true
}

output "rds_secondary_endpoint" {
  description = "Secondary RDS endpoint"
  value       = module.rds_secondary.endpoint
  sensitive   = true
}

output "redis_primary_endpoint" {
  description = "Primary Redis endpoint"
  value       = module.redis_primary.endpoint
  sensitive   = true
}

output "redis_secondary_endpoint" {
  description = "Secondary Redis endpoint"
  value       = module.redis_secondary.endpoint
  sensitive   = true
}
