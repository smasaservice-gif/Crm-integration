# CRM Platform Infrastructure

This directory contains the AWS CDK infrastructure code for the CRM Data Integration Platform.

## Prerequisites

- AWS CLI configured with appropriate credentials
- Node.js 18+ and npm
- AWS CDK CLI installed (`npm install -g aws-cdk`)

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp env.example .env
   # Edit .env with your AWS account details
   ```

3. **Bootstrap CDK (first time only)**
   ```bash
   npm run bootstrap
   ```

## Deployment

### Development Environment
```bash
ENVIRONMENT=dev npm run deploy
```

### Production Environment
```bash
ENVIRONMENT=prod npm run deploy
```

## Infrastructure Components

### Core Services
- **VPC**: Isolated network with public/private subnets
- **ECS Fargate**: Container orchestration for backend and frontend
- **RDS PostgreSQL**: Managed database service
- **ElastiCache Redis**: Caching and session storage
- **S3**: File storage for uploads
- **CloudFront**: CDN for static assets

### Security
- **Security Groups**: Network access control
- **IAM Roles**: Service permissions
- **Secrets Manager**: Secure credential storage
- **VPC Endpoints**: Private AWS service access

### Monitoring & Logging
- **CloudWatch Logs**: Application logging
- **ECS Container Insights**: Performance monitoring
- **RDS Performance Insights**: Database monitoring

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   CloudFront    │    │   Application   │    │   Database      │
│   (CDN)         │◄──►│   Load Balancer │◄──►│   (RDS)         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   S3 Bucket     │    │   ECS Fargate   │    │   ElastiCache   │
│   (Uploads)     │    │   (Containers)  │    │   (Redis)       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `CDK_DEFAULT_ACCOUNT` | AWS Account ID | Yes |
| `CDK_DEFAULT_REGION` | AWS Region | Yes |
| `ENVIRONMENT` | Environment name (dev/staging/prod) | Yes |
| `POSTGRES_PASSWORD` | Database password | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |

## Scaling

The infrastructure is designed to scale automatically:

- **ECS Services**: Auto-scaling based on CPU and memory utilization
- **RDS**: Read replicas can be added for read scaling
- **ElastiCache**: Cluster mode for horizontal scaling
- **S3**: Unlimited storage capacity

## Security Considerations

- All resources are deployed in private subnets where possible
- Database and cache are in isolated subnets
- Security groups restrict network access
- IAM roles follow principle of least privilege
- Secrets are stored in AWS Secrets Manager
- All data is encrypted at rest and in transit

## Cost Optimization

- **Development**: Uses t3.micro instances for cost efficiency
- **Production**: Uses appropriate instance sizes with auto-scaling
- **Storage**: S3 lifecycle policies for cost optimization
- **Monitoring**: CloudWatch logs retention policies

## Troubleshooting

### Common Issues

1. **CDK Bootstrap Required**
   ```bash
   npm run bootstrap
   ```

2. **Insufficient Permissions**
   - Ensure AWS credentials have necessary permissions
   - Check IAM policies for CDK deployment

3. **Resource Limits**
   - Check AWS service limits
   - Request limit increases if needed

### Useful Commands

```bash
# View current stack
npm run synth

# Check differences
npm run diff

# Destroy infrastructure
npm run destroy

# View logs
aws logs describe-log-groups --log-group-name-prefix /aws/ecs/crm-platform
```

## Monitoring

### Key Metrics to Monitor

- **ECS**: CPU/Memory utilization, task count
- **RDS**: Connection count, CPU utilization, storage
- **ElastiCache**: CPU utilization, memory usage
- **Application**: Response times, error rates

### Alerts

Set up CloudWatch alarms for:
- High CPU utilization (>80%)
- High memory utilization (>80%)
- Database connection count
- Application error rates
- Failed health checks

## Backup and Recovery

- **RDS**: Automated backups with 7-day retention
- **S3**: Versioning enabled for file uploads
- **Secrets**: Stored in AWS Secrets Manager with encryption

## Updates and Maintenance

- **ECS**: Rolling updates with zero downtime
- **RDS**: Maintenance windows for updates
- **ElastiCache**: Maintenance windows for updates
- **CDK**: Infrastructure updates via CDK deploy

## Support

For infrastructure issues:
1. Check CloudWatch logs
2. Review ECS service events
3. Check RDS and ElastiCache status
4. Review security group rules
5. Check IAM permissions

## Cost Estimation

### Development Environment
- ECS Fargate: ~$30-50/month
- RDS t3.micro: ~$15-20/month
- ElastiCache t3.micro: ~$15-20/month
- S3: ~$5-10/month
- **Total**: ~$65-100/month

### Production Environment
- ECS Fargate: ~$100-200/month
- RDS t3.small: ~$50-80/month
- ElastiCache t3.small: ~$50-80/month
- S3: ~$20-50/month
- **Total**: ~$220-410/month

*Costs may vary based on usage and region*

