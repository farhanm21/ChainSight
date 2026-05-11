variable "aws_region"   { default = "ap-southeast-1" }
variable "environment"  { default = "development"; validation { condition = contains(["development","staging","production"], var.environment); error_message = "Must be development, staging, or production." } }
