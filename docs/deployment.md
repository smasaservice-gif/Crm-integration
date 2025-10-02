# Deployment Guide

This guide covers deploying the CRM Data Integration Platform to various environments.

## Prerequisites

- Docker and Docker Compose
- AWS CLI configured
- AWS CDK installed
- Domain name (for production)
- SSL certificate (for production)

## Deployment Options

### 1. Local Development

```bash
# Start all services locally
npm run dev

# Or using Docker
npm run docker:up
```

### 2. Docker Production

```bash
# Build and start production containers
docker-compose -f docker-compose.prod.yml up -d

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Stop services
docker-compose -f docker-compose.prod.yml down
```

### 3. AWS Deployment

```bash
# Deploy to AWS
cd infrastructure
npm run deploy
```

## Environment Configuration

### Development Environment

```bash
# .env
NODE_ENV=development
DATABASE_URL=postgresql://crm_user:crm_password@localhost:5432/crm_platform
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-development-secret
CORS_ORIGIN=http://localhost:3000
```

### Production Environment

```bash
# .env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@prod-db:5432/crm_platform
REDIS_URL=redis://prod-redis:6379
JWT_SECRET=your-production-secret
CORS_ORIGIN=https://yourdomain.com
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=your-s3-bucket
```

## Docker Deployment

### 1. Build Images

```bash
# Build all images
docker-compose -f docker-compose.prod.yml build

# Build specific service
docker-compose -f docker-compose.prod.yml build backend
```

### 2. Start Services

```bash
# Start all services
docker-compose -f docker-compose.prod.yml up -d

# Start specific service
docker-compose -f docker-compose.prod.yml up -d backend
```

### 3. Monitor Services

```bash
# View logs
docker-compose -f docker-compose.prod.yml logs -f

# View specific service logs
docker-compose -f docker-compose.prod.yml logs -f backend

# Check service status
docker-compose -f docker-compose.prod.yml ps
```

### 4. Update Services

```bash
# Pull latest images
docker-compose -f docker-compose.prod.yml pull

# Restart services
docker-compose -f docker-compose.prod.yml restart

# Update and restart
docker-compose -f docker-compose.prod.yml up -d --force-recreate
```

## AWS Deployment

### 1. Prerequisites

```bash
# Install AWS CDK
npm install -g aws-cdk

# Configure AWS CLI
aws configure

# Bootstrap CDK (first time only)
cd infrastructure
npm run bootstrap
```

### 2. Deploy Infrastructure

```bash
# Deploy to development
ENVIRONMENT=dev npm run deploy

# Deploy to production
ENVIRONMENT=prod npm run deploy
```

### 3. Deploy Application

```bash
# Build and push Docker images
docker build -t crm-platform-backend:latest ./server
docker build -t crm-platform-frontend:latest ./client

# Tag for ECR
docker tag crm-platform-backend:latest your-account.dkr.ecr.us-east-1.amazonaws.com/crm-platform-backend:latest
docker tag crm-platform-frontend:latest your-account.dkr.ecr.us-east-1.amazonaws.com/crm-platform-frontend:latest

# Push to ECR
docker push your-account.dkr.ecr.us-east-1.amazonaws.com/crm-platform-backend:latest
docker push your-account.dkr.ecr.us-east-1.amazonaws.com/crm-platform-frontend:latest

# Update ECS service
aws ecs update-service --cluster crm-platform-cluster --service crm-platform-backend --force-new-deployment
aws ecs update-service --cluster crm-platform-cluster --service crm-platform-frontend --force-new-deployment
```

## Database Migration

### 1. Local Migration

```bash
cd server
npm run db:migrate
npm run db:seed
```

### 2. Production Migration

```bash
# Connect to production database
psql $DATABASE_URL

# Run migrations
npm run db:migrate

# Seed data (if needed)
npm run db:seed
```

## SSL Certificate Setup

### 1. Using Let's Encrypt

```bash
# Install Certbot
sudo apt-get install certbot

# Generate certificate
sudo certbot certonly --standalone -d yourdomain.com

# Copy certificates to nginx
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ./nginx/ssl/key.pem
```

### 2. Using AWS Certificate Manager

```bash
# Request certificate
aws acm request-certificate --domain-name yourdomain.com --validation-method DNS

# Get certificate ARN
aws acm list-certificates

# Update infrastructure with certificate ARN
```

## Domain Configuration

### 1. DNS Setup

```bash
# Point domain to load balancer
# A record: yourdomain.com -> load-balancer-ip
# CNAME: www.yourdomain.com -> yourdomain.com
```

### 2. Load Balancer Configuration

```bash
# Update nginx configuration
# Edit nginx/nginx.prod.conf
# Update server_name with your domain
```

## Monitoring and Logging

### 1. CloudWatch Logs

```bash
# View application logs
aws logs describe-log-groups --log-group-name-prefix /aws/ecs/crm-platform

# View specific log stream
aws logs get-log-events --log-group-name /aws/ecs/crm-platform/backend --log-stream-name stream-name
```

### 2. Application Monitoring

```bash
# Check ECS service status
aws ecs describe-services --cluster crm-platform-cluster --services crm-platform-backend

# Check RDS status
aws rds describe-db-instances --db-instance-identifier crm-platform-db
```

## Backup and Recovery

### 1. Database Backup

```bash
# Create manual backup
aws rds create-db-snapshot --db-instance-identifier crm-platform-db --db-snapshot-identifier crm-platform-backup-$(date +%Y%m%d)

# Restore from backup
aws rds restore-db-instance-from-db-snapshot --db-instance-identifier crm-platform-db-restored --db-snapshot-identifier crm-platform-backup-20240101
```

### 2. S3 Backup

```bash
# Sync S3 bucket
aws s3 sync s3://crm-platform-uploads s3://crm-platform-backups/$(date +%Y%m%d)
```

## Scaling

### 1. Horizontal Scaling

```bash
# Scale ECS service
aws ecs update-service --cluster crm-platform-cluster --service crm-platform-backend --desired-count 3

# Scale RDS read replicas
aws rds create-db-instance-read-replica --db-instance-identifier crm-platform-db-read-replica --source-db-instance-identifier crm-platform-db
```

### 2. Vertical Scaling

```bash
# Resize RDS instance
aws rds modify-db-instance --db-instance-identifier crm-platform-db --db-instance-class db.t3.small

# Resize ECS task
# Update task definition in CDK
```

## Security Hardening

### 1. Network Security

```bash
# Update security groups
# Restrict access to necessary ports only
# Use private subnets for databases
```

### 2. Application Security

```bash
# Enable HTTPS only
# Implement proper CORS
# Use secure headers
# Enable rate limiting
```

### 3. Data Security

```bash
# Encrypt data at rest
# Use secure connections
# Implement proper access controls
# Regular security audits
```

## Troubleshooting

### 1. Common Issues

**Problem**: Service won't start
**Solution**: Check logs, verify configuration, check dependencies

**Problem**: Database connection failed
**Solution**: Check connection string, verify database is running, check security groups

**Problem**: SSL certificate issues
**Solution**: Verify certificate validity, check domain configuration, renew if expired

### 2. Debug Commands

```bash
# Check container logs
docker logs container-name

# Check ECS task logs
aws logs get-log-events --log-group-name /aws/ecs/crm-platform --log-stream-name task-id

# Check database status
aws rds describe-db-instances --db-instance-identifier crm-platform-db

# Check load balancer health
aws elbv2 describe-target-health --target-group-arn target-group-arn
```

## Rollback Procedures

### 1. Application Rollback

```bash
# Rollback to previous version
docker-compose -f docker-compose.prod.yml up -d --force-recreate

# Rollback ECS service
aws ecs update-service --cluster crm-platform-cluster --service crm-platform-backend --task-definition previous-task-definition
```

### 2. Database Rollback

```bash
# Restore from backup
aws rds restore-db-instance-from-db-snapshot --db-instance-identifier crm-platform-db-rollback --db-snapshot-identifier backup-snapshot
```

## Performance Optimization

### 1. Application Performance

```bash
# Enable caching
# Optimize database queries
# Use CDN for static assets
# Implement compression
```

### 2. Infrastructure Performance

```bash
# Use appropriate instance types
# Enable auto-scaling
# Use read replicas
# Optimize network configuration
```

## Cost Optimization

### 1. Resource Optimization

```bash
# Use spot instances for non-critical workloads
# Implement auto-scaling
# Use reserved instances for predictable workloads
# Monitor and optimize storage
```

### 2. Monitoring Costs

```bash
# Set up billing alerts
# Use AWS Cost Explorer
# Implement cost allocation tags
# Regular cost reviews
```

## Maintenance

### 1. Regular Maintenance

```bash
# Update dependencies
# Apply security patches
# Monitor performance
# Review logs
```

### 2. Scheduled Maintenance

```bash
# Database maintenance windows
# OS updates
# Security updates
# Performance tuning
```

## Support and Documentation

### 1. Monitoring

- Set up CloudWatch alarms
- Monitor application metrics
- Track error rates
- Monitor performance

### 2. Documentation

- Keep deployment docs updated
- Document configuration changes
- Maintain runbooks
- Update troubleshooting guides

## Best Practices

1. **Use Infrastructure as Code**
2. **Implement proper monitoring**
3. **Use blue-green deployments**
4. **Implement proper backup strategies**
5. **Follow security best practices**
6. **Monitor costs regularly**
7. **Keep documentation updated**
8. **Test disaster recovery procedures**
9. **Use proper logging**
10. **Implement proper error handling**

