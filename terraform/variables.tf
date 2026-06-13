# Terraform Variables for Sonesaye Infrastructure

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "prod"
}

variable "primary_region" {
  description = "Primary AWS region"
  type        = string
  default     = "us-east-1"
}

variable "secondary_region" {
  description = "Secondary AWS region for disaster recovery"
  type        = string
  default     = "eu-west-1"
}

variable "tertiary_region" {
  description = "Tertiary AWS region for global presence"
  type        = string
  default     = "ap-southeast-1"
}

# Database Configuration
variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.r6i.xlarge"
}

variable "db_allocated_storage" {
  description = "Allocated storage in GB"
  type        = number
  default     = 100
}

variable "db_username" {
  description = "Database master username"
  type        = string
  sensitive   = true
}

variable "db_password" {
  description = "Database master password"
  type        = string
  sensitive   = true
}

# Redis Configuration
variable "redis_node_type" {
  description = "Redis node type"
  type        = string
  default     = "cache.r6g.xlarge"
}

variable "redis_auth_token" {
  description = "Redis authentication token"
  type        = string
  sensitive   = true
}

# Application Configuration
variable "app_image" {
  description = "Docker image URI for application"
  type        = string
}

variable "app_desired_count" {
  description = "Desired number of application instances"
  type        = number
  default     = 3
}

variable "app_min_count" {
  description = "Minimum number of application instances"
  type        = number
  default     = 3
}

variable "app_max_count" {
  description = "Maximum number of application instances"
  type        = number
  default     = 20
}

# SSL/TLS Certificates
variable "ssl_certificate_arn_primary" {
  description = "ARN of SSL certificate for primary region"
  type        = string
}

variable "ssl_certificate_arn_secondary" {
  description = "ARN of SSL certificate for secondary region"
  type        = string
}

variable "cloudfront_certificate_arn" {
  description = "ARN of SSL certificate for CloudFront"
  type        = string
}

# Domain Configuration
variable "domain_name" {
  description = "Primary domain name"
  type        = string
  default     = "sonesaye.com"
}

variable "domain_name_secondary" {
  description = "Secondary domain name for failover"
  type        = string
  default     = "sonesaye-backup.com"
}

# Authentication & API Configuration
variable "jwt_secret" {
  description = "JWT secret key"
  type        = string
  sensitive   = true
}

variable "oauth_server_url" {
  description = "OAuth server URL"
  type        = string
}

variable "vite_app_id" {
  description = "Vite app ID"
  type        = string
  sensitive   = true
}

variable "built_in_forge_api_key" {
  description = "Built-in Forge API key"
  type        = string
  sensitive   = true
}

# Monitoring Configuration
variable "sns_topic_arn" {
  description = "SNS topic ARN for alerts"
  type        = string
}

variable "slack_webhook_url" {
  description = "Slack webhook URL for notifications"
  type        = string
  sensitive   = true
}

# Backup Configuration
variable "backup_retention_days" {
  description = "Number of days to retain backups"
  type        = number
  default     = 30
}

variable "backup_window" {
  description = "Backup window (UTC)"
  type        = string
  default     = "03:00-04:00"
}

# Maintenance Configuration
variable "maintenance_window" {
  description = "Maintenance window (UTC)"
  type        = string
  default     = "sun:04:00-sun:05:00"
}

# Cost Optimization
variable "enable_spot_instances" {
  description = "Enable Spot instances for cost optimization"
  type        = bool
  default     = false
}

variable "spot_price" {
  description = "Maximum Spot instance price"
  type        = string
  default     = "0.50"
}

# Tags
variable "tags" {
  description = "Additional tags for all resources"
  type        = map(string)
  default = {
    Project     = "Sonesaye"
    ManagedBy   = "Terraform"
    CostCenter  = "Engineering"
  }
}
