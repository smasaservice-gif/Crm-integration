#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { CrmPlatformStack } from '../lib/crm-platform-stack';

const app = new cdk.App();

// Get environment variables
const account = process.env.CDK_DEFAULT_ACCOUNT;
const region = process.env.CDK_DEFAULT_REGION || 'us-east-1';
const environment = process.env.ENVIRONMENT || 'dev';

// Create the main stack
new CrmPlatformStack(app, `CrmPlatform-${environment}`, {
  env: {
    account,
    region,
  },
  environment,
  description: `CRM Data Integration Platform - ${environment} environment`,
});

// Add tags to all resources
cdk.Tags.of(app).add('Project', 'CRM-Platform');
cdk.Tags.of(app).add('Environment', environment);
cdk.Tags.of(app).add('ManagedBy', 'CDK');

