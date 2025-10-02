import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ecsPatterns from 'aws-cdk-lib/aws-ecs-patterns';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as elasticache from 'aws-cdk-lib/aws-elasticache';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import { Construct } from 'constructs';

export interface CrmPlatformStackProps extends cdk.StackProps {
  environment: string;
}

export class CrmPlatformStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CrmPlatformStackProps) {
    super(scope, id, props);

    const { environment } = props;

    // VPC
    const vpc = new ec2.Vpc(this, 'VPC', {
      maxAzs: 2,
      natGateways: 1,
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
        },
        {
          cidrMask: 24,
          name: 'Private',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
        },
        {
          cidrMask: 24,
          name: 'Database',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
        },
      ],
    });

    // Security Groups
    const databaseSecurityGroup = new ec2.SecurityGroup(this, 'DatabaseSecurityGroup', {
      vpc,
      description: 'Security group for RDS database',
      allowAllOutbound: false,
    });

    const cacheSecurityGroup = new ec2.SecurityGroup(this, 'CacheSecurityGroup', {
      vpc,
      description: 'Security group for ElastiCache',
      allowAllOutbound: false,
    });

    const ecsSecurityGroup = new ec2.SecurityGroup(this, 'EcsSecurityGroup', {
      vpc,
      description: 'Security group for ECS tasks',
      allowAllOutbound: true,
    });

    // Allow ECS to access database
    databaseSecurityGroup.addIngressRule(
      ecsSecurityGroup,
      ec2.Port.tcp(5432),
      'Allow ECS to access PostgreSQL'
    );

    // Allow ECS to access cache
    cacheSecurityGroup.addIngressRule(
      ecsSecurityGroup,
      ec2.Port.tcp(6379),
      'Allow ECS to access Redis'
    );

    // S3 Bucket for file uploads
    const uploadsBucket = new s3.Bucket(this, 'UploadsBucket', {
      bucketName: `crm-platform-uploads-${environment}-${this.account}`,
      versioned: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      lifecycleRules: [
        {
          id: 'DeleteIncompleteMultipartUploads',
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(7),
        },
        {
          id: 'TransitionToIA',
          transitions: [
            {
              storageClass: s3.StorageClass.INFREQUENT_ACCESS,
              transitionAfter: cdk.Duration.days(30),
            },
            {
              storageClass: s3.StorageClass.GLACIER,
              transitionAfter: cdk.Duration.days(90),
            },
          ],
        },
      ],
    });

    // CloudFront Distribution
    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(uploadsBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      additionalBehaviors: {
        '/api/*': {
          origin: new origins.HttpOrigin('api.example.com'), // Replace with your API domain
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        },
      },
    });

    // RDS Database
    const database = new rds.DatabaseInstance(this, 'Database', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_15_4,
      }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MICRO),
      vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
      },
      securityGroups: [databaseSecurityGroup],
      databaseName: 'crm_platform',
      credentials: rds.Credentials.fromGeneratedSecret('crm_user'),
      backupRetention: cdk.Duration.days(7),
      deletionProtection: environment === 'prod',
      storageEncrypted: true,
      monitoringInterval: cdk.Duration.seconds(60),
      enablePerformanceInsights: true,
    });

    // ElastiCache Redis
    const cache = new elasticache.CacheCluster(this, 'Cache', {
      engine: elasticache.Engine.REDIS,
      nodeType: 'cache.t3.micro',
      numCacheNodes: 1,
      vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
      },
      securityGroups: [cacheSecurityGroup],
      cacheSubnetGroupName: new elasticache.CacheSubnetGroup(this, 'CacheSubnetGroup', {
        vpc,
        description: 'Subnet group for Redis cache',
      }).cacheSubnetGroupName,
    });

    // ECS Cluster
    const cluster = new ecs.Cluster(this, 'Cluster', {
      vpc,
      containerInsights: true,
    });

    // Task Definition for Backend
    const backendTaskDefinition = new ecs.FargateTaskDefinition(this, 'BackendTaskDefinition', {
      memoryLimitMiB: 1024,
      cpu: 512,
    });

    // Backend Container
    const backendContainer = backendTaskDefinition.addContainer('BackendContainer', {
      image: ecs.ContainerImage.fromRegistry('crm-platform-backend:latest'),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'crm-backend',
        logRetention: logs.RetentionDays.ONE_MONTH,
      }),
      environment: {
        NODE_ENV: environment === 'prod' ? 'production' : 'development',
        PORT: '5000',
        AWS_REGION: this.region,
      },
      secrets: {
        DATABASE_URL: ecs.Secret.fromSecretsManager(database.secret!, 'connectionString'),
        REDIS_URL: ecs.Secret.fromSecretsManager(
          new secretsmanager.Secret(this, 'RedisSecret', {
            description: 'Redis connection string',
            generateSecretString: {
              secretStringTemplate: JSON.stringify({ host: cache.clusterEndpoint.hostname }),
              generateStringKey: 'connectionString',
              excludeCharacters: '"@/\\',
            },
          })
        ),
        JWT_SECRET: ecs.Secret.fromSecretsManager(
          new secretsmanager.Secret(this, 'JwtSecret', {
            description: 'JWT secret for authentication',
            generateSecretString: {
              secretStringTemplate: '{}',
              generateStringKey: 'secret',
              excludeCharacters: '"@/\\',
            },
          })
        ),
      },
    });

    backendContainer.addPortMappings({
      containerPort: 5000,
      protocol: ecs.Protocol.TCP,
    });

    // Task Definition for Frontend
    const frontendTaskDefinition = new ecs.FargateTaskDefinition(this, 'FrontendTaskDefinition', {
      memoryLimitMiB: 512,
      cpu: 256,
    });

    // Frontend Container
    const frontendContainer = frontendTaskDefinition.addContainer('FrontendContainer', {
      image: ecs.ContainerImage.fromRegistry('crm-platform-frontend:latest'),
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'crm-frontend',
        logRetention: logs.RetentionDays.ONE_MONTH,
      }),
      environment: {
        REACT_APP_API_URL: `https://api.${environment}.crmplatform.com/api/v1`,
        REACT_APP_SOCKET_URL: `wss://api.${environment}.crmplatform.com`,
      },
    });

    frontendContainer.addPortMappings({
      containerPort: 80,
      protocol: ecs.Protocol.TCP,
    });

    // Backend Service
    const backendService = new ecsPatterns.ApplicationLoadBalancedFargateService(this, 'BackendService', {
      cluster,
      taskDefinition: backendTaskDefinition,
      desiredCount: environment === 'prod' ? 2 : 1,
      publicLoadBalancer: true,
      securityGroups: [ecsSecurityGroup],
      healthCheckGracePeriod: cdk.Duration.seconds(60),
      enableLogging: true,
    });

    // Frontend Service
    const frontendService = new ecsPatterns.ApplicationLoadBalancedFargateService(this, 'FrontendService', {
      cluster,
      taskDefinition: frontendTaskDefinition,
      desiredCount: environment === 'prod' ? 2 : 1,
      publicLoadBalancer: true,
      securityGroups: [ecsSecurityGroup],
      healthCheckGracePeriod: cdk.Duration.seconds(60),
      enableLogging: true,
    });

    // Auto Scaling for Backend
    const backendScaling = backendService.service.autoScaleTaskCount({
      minCapacity: 1,
      maxCapacity: environment === 'prod' ? 10 : 3,
    });

    backendScaling.scaleOnCpuUtilization('CpuScaling', {
      targetUtilizationPercent: 70,
      scaleInCooldown: cdk.Duration.seconds(300),
      scaleOutCooldown: cdk.Duration.seconds(300),
    });

    backendScaling.scaleOnMemoryUtilization('MemoryScaling', {
      targetUtilizationPercent: 80,
      scaleInCooldown: cdk.Duration.seconds(300),
      scaleOutCooldown: cdk.Duration.seconds(300),
    });

    // Auto Scaling for Frontend
    const frontendScaling = frontendService.service.autoScaleTaskCount({
      minCapacity: 1,
      maxCapacity: environment === 'prod' ? 5 : 2,
    });

    frontendScaling.scaleOnCpuUtilization('CpuScaling', {
      targetUtilizationPercent: 70,
      scaleInCooldown: cdk.Duration.seconds(300),
      scaleOutCooldown: cdk.Duration.seconds(300),
    });

    // IAM Role for ECS Tasks
    const taskRole = new iam.Role(this, 'TaskRole', {
      assumedBy: new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AmazonECSTaskExecutionRolePolicy'),
      ],
    });

    // Grant permissions to S3 bucket
    uploadsBucket.grantReadWrite(taskRole);

    // Grant permissions to Secrets Manager
    database.secret!.grantRead(taskRole);

    // Outputs
    new cdk.CfnOutput(this, 'BackendUrl', {
      value: `http://${backendService.loadBalancer.loadBalancerDnsName}`,
      description: 'Backend service URL',
    });

    new cdk.CfnOutput(this, 'FrontendUrl', {
      value: `http://${frontendService.loadBalancer.loadBalancerDnsName}`,
      description: 'Frontend service URL',
    });

    new cdk.CfnOutput(this, 'DatabaseEndpoint', {
      value: database.instanceEndpoint.hostname,
      description: 'Database endpoint',
    });

    new cdk.CfnOutput(this, 'CacheEndpoint', {
      value: cache.clusterEndpoint.hostname,
      description: 'Redis cache endpoint',
    });

    new cdk.CfnOutput(this, 'UploadsBucketName', {
      value: uploadsBucket.bucketName,
      description: 'S3 bucket for file uploads',
    });

    new cdk.CfnOutput(this, 'CloudFrontDistributionId', {
      value: distribution.distributionId,
      description: 'CloudFront distribution ID',
    });
  }
}

