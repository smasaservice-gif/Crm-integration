# Database Documentation

This document provides comprehensive information about the database schema, relationships, and operations for the CRM Data Integration Platform.

## Overview

The platform uses PostgreSQL as the primary database with Prisma as the ORM. The database is designed to support:

- User management and authentication
- Data source management and processing
- Campaign creation and management
- Social media post management
- Integration management
- Analytics and reporting

## Database Schema

### Core Tables

#### Users
Stores user information and authentication data.

```sql
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'VIEWER',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMP
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `email`: User email address (unique)
- `password`: Hashed password
- `first_name`: User's first name
- `last_name`: User's last name
- `role`: User role (ADMIN, MANAGER, ANALYST, VIEWER)
- `is_active`: Whether the user account is active
- `created_at`: Account creation timestamp
- `updated_at`: Last update timestamp
- `last_login_at`: Last login timestamp

**Indexes:**
- Primary key on `id`
- Unique index on `email`
- Index on `role`
- Index on `is_active`

#### Data Sources
Stores information about uploaded data files and API connections.

```sql
CREATE TABLE data_sources (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL,
    file_path TEXT,
    file_name TEXT,
    file_size BIGINT,
    record_count INTEGER,
    processed_record_count INTEGER,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    config JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    uploaded_by TEXT NOT NULL REFERENCES users(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `name`: Data source name
- `description`: Optional description
- `type`: Data source type (CSV, EXCEL, API, DATABASE)
- `file_path`: Path to uploaded file
- `file_name`: Original file name
- `file_size`: File size in bytes
- `record_count`: Total number of records
- `processed_record_count`: Number of successfully processed records
- `status`: Data source status (ACTIVE, INACTIVE, ERROR)
- `config`: Configuration data (JSON)
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `uploaded_by`: User who uploaded the data

**Indexes:**
- Primary key on `id`
- Index on `type`
- Index on `status`
- Index on `uploaded_by`
- Index on `created_at`

#### Campaigns
Stores campaign information and configuration.

```sql
CREATE TABLE campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL,
    target_audience JSONB,
    channels TEXT[] NOT NULL,
    content JSONB NOT NULL,
    timing JSONB,
    budget JSONB,
    objectives TEXT[],
    success_metrics TEXT[],
    status TEXT NOT NULL DEFAULT 'DRAFT',
    activated_at TIMESTAMP,
    paused_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by TEXT NOT NULL REFERENCES users(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `name`: Campaign name
- `description`: Optional description
- `type`: Campaign type (PREVENTIVE, EDUCATIONAL, SERVICE_UPDATE, MAINTENANCE_NOTICE)
- `target_audience`: Target audience configuration (JSON)
- `channels`: Communication channels (array)
- `content`: Campaign content (JSON)
- `timing`: Timing configuration (JSON)
- `budget`: Budget information (JSON)
- `objectives`: Campaign objectives (array)
- `success_metrics`: Success metrics (array)
- `status`: Campaign status (DRAFT, ACTIVE, PAUSED, COMPLETED, CANCELLED)
- `activated_at`: Activation timestamp
- `paused_at`: Pause timestamp
- `completed_at`: Completion timestamp
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `created_by`: User who created the campaign

**Indexes:**
- Primary key on `id`
- Index on `type`
- Index on `status`
- Index on `created_by`
- Index on `created_at`
- Index on `activated_at`

#### Social Media Posts
Stores social media post information and scheduling.

```sql
CREATE TABLE social_media_posts (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL,
    content JSONB NOT NULL,
    scheduling JSONB,
    targeting JSONB,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    published_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by TEXT NOT NULL REFERENCES users(id),
    campaign_id TEXT REFERENCES campaigns(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `platform`: Social media platform (FACEBOOK, TWITTER, INSTAGRAM, LINKEDIN)
- `content`: Post content (JSON)
- `scheduling`: Scheduling configuration (JSON)
- `targeting`: Targeting configuration (JSON)
- `status`: Post status (DRAFT, SCHEDULED, PUBLISHED, FAILED)
- `published_at`: Publication timestamp
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `created_by`: User who created the post
- `campaign_id`: Associated campaign (optional)

**Indexes:**
- Primary key on `id`
- Index on `platform`
- Index on `status`
- Index on `created_by`
- Index on `campaign_id`
- Index on `created_at`
- Index on `published_at`

#### Integrations
Stores external system integration configurations.

```sql
CREATE TABLE integrations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT,
    config JSONB NOT NULL,
    data_mapping JSONB,
    sync_settings JSONB,
    status TEXT NOT NULL DEFAULT 'INACTIVE',
    last_tested TIMESTAMP,
    last_sync_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by TEXT NOT NULL REFERENCES users(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `name`: Integration name
- `type`: Integration type (SALESFORCE, ZENDESK, SERVICENOW, CUSTOM)
- `description`: Optional description
- `config`: Integration configuration (JSON)
- `data_mapping`: Data mapping configuration (JSON)
- `sync_settings`: Synchronization settings (JSON)
- `status`: Integration status (ACTIVE, INACTIVE, ERROR)
- `last_tested`: Last test timestamp
- `last_sync_at`: Last synchronization timestamp
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `created_by`: User who created the integration

**Indexes:**
- Primary key on `id`
- Index on `type`
- Index on `status`
- Index on `created_by`
- Index on `created_at`

### Data Tables

#### Customer Data
Stores processed customer information from data sources.

```sql
CREATE TABLE customer_data (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    address JSONB,
    ward TEXT,
    suburb TEXT,
    service_history JSONB,
    complaint_history JSONB,
    satisfaction_scores JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    data_source_id TEXT REFERENCES data_sources(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `customer_id`: Customer identifier
- `first_name`: Customer's first name
- `last_name`: Customer's last name
- `email`: Customer's email address
- `phone`: Customer's phone number
- `address`: Customer's address (JSON)
- `ward`: Ward information
- `suburb`: Suburb information
- `service_history`: Service history (JSON)
- `complaint_history`: Complaint history (JSON)
- `satisfaction_scores`: Satisfaction scores (JSON)
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `data_source_id`: Source data source

**Indexes:**
- Primary key on `id`
- Index on `customer_id`
- Index on `email`
- Index on `ward`
- Index on `suburb`
- Index on `data_source_id`
- Index on `created_at`

#### Service Requests
Stores service request information.

```sql
CREATE TABLE service_requests (
    id TEXT PRIMARY KEY,
    request_id TEXT UNIQUE NOT NULL,
    customer_id TEXT NOT NULL,
    service_type TEXT NOT NULL,
    category TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'OPEN',
    description TEXT NOT NULL,
    location JSONB,
    ward TEXT,
    suburb TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMP,
    resolution_time INTEGER,
    assigned_to TEXT,
    recurrence_count INTEGER NOT NULL DEFAULT 0,
    data_source_id TEXT REFERENCES data_sources(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `request_id`: Unique request identifier
- `customer_id`: Customer identifier
- `service_type`: Type of service
- `category`: Service category
- `priority`: Request priority (LOW, MEDIUM, HIGH, URGENT)
- `status`: Request status (OPEN, IN_PROGRESS, RESOLVED, CLOSED)
- `description`: Request description
- `location`: Location information (JSON)
- `ward`: Ward information
- `suburb`: Suburb information
- `created_at`: Creation timestamp
- `resolved_at`: Resolution timestamp
- `resolution_time`: Resolution time in hours
- `assigned_to`: Assigned technician
- `recurrence_count`: Number of recurrences
- `data_source_id`: Source data source

**Indexes:**
- Primary key on `id`
- Unique index on `request_id`
- Index on `customer_id`
- Index on `service_type`
- Index on `category`
- Index on `priority`
- Index on `status`
- Index on `ward`
- Index on `suburb`
- Index on `created_at`
- Index on `resolved_at`
- Index on `data_source_id`

#### Complaints
Stores complaint information.

```sql
CREATE TABLE complaints (
    id TEXT PRIMARY KEY,
    complaint_id TEXT UNIQUE NOT NULL,
    customer_id TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'SUBMITTED',
    description TEXT NOT NULL,
    location JSONB,
    ward TEXT,
    suburb TEXT,
    submitted_at TIMESTAMP NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMP,
    resolution_time INTEGER,
    satisfaction_rating INTEGER,
    root_cause TEXT,
    data_source_id TEXT REFERENCES data_sources(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `complaint_id`: Unique complaint identifier
- `customer_id`: Customer identifier
- `category`: Complaint category
- `subcategory`: Complaint subcategory
- `priority`: Complaint priority (LOW, MEDIUM, HIGH, URGENT)
- `status`: Complaint status (SUBMITTED, INVESTIGATING, RESOLVED, CLOSED)
- `description`: Complaint description
- `location`: Location information (JSON)
- `ward`: Ward information
- `suburb`: Suburb information
- `submitted_at`: Submission timestamp
- `resolved_at`: Resolution timestamp
- `resolution_time`: Resolution time in hours
- `satisfaction_rating`: Satisfaction rating (1-5)
- `root_cause`: Root cause analysis
- `data_source_id`: Source data source

**Indexes:**
- Primary key on `id`
- Unique index on `complaint_id`
- Index on `customer_id`
- Index on `category`
- Index on `subcategory`
- Index on `priority`
- Index on `status`
- Index on `ward`
- Index on `suburb`
- Index on `submitted_at`
- Index on `resolved_at`
- Index on `data_source_id`

### System Tables

#### Analytics Reports
Stores generated analytics reports.

```sql
CREATE TABLE analytics_reports (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    parameters JSONB NOT NULL,
    results JSONB NOT NULL,
    generated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    generated_by TEXT NOT NULL REFERENCES users(id)
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `name`: Report name
- `type`: Report type
- `parameters`: Report parameters (JSON)
- `results`: Report results (JSON)
- `generated_at`: Generation timestamp
- `generated_by`: User who generated the report

**Indexes:**
- Primary key on `id`
- Index on `type`
- Index on `generated_by`
- Index on `generated_at`

#### Audit Logs
Stores system audit logs.

```sql
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    resource_id TEXT,
    details JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `user_id`: User who performed the action
- `action`: Action performed
- `resource`: Resource affected
- `resource_id`: Resource identifier
- `details`: Additional details (JSON)
- `ip_address`: IP address
- `user_agent`: User agent string
- `created_at`: Action timestamp

**Indexes:**
- Primary key on `id`
- Index on `user_id`
- Index on `action`
- Index on `resource`
- Index on `resource_id`
- Index on `created_at`

#### System Configuration
Stores system configuration settings.

```sql
CREATE TABLE system_config (
    id TEXT PRIMARY KEY,
    key TEXT UNIQUE NOT NULL,
    value JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

**Fields:**
- `id`: Unique identifier (CUID)
- `key`: Configuration key
- `value`: Configuration value (JSON)
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp

**Indexes:**
- Primary key on `id`
- Unique index on `key`

## Relationships

### Entity Relationship Diagram

```
Users (1) ──── (N) DataSources
Users (1) ──── (N) Campaigns
Users (1) ──── (N) SocialMediaPosts
Users (1) ──── (N) Integrations
Users (1) ──── (N) AnalyticsReports

DataSources (1) ──── (N) CustomerData
DataSources (1) ──── (N) ServiceRequests
DataSources (1) ──── (N) Complaints

Campaigns (1) ──── (N) SocialMediaPosts
```

### Foreign Key Constraints

- `data_sources.uploaded_by` → `users.id`
- `campaigns.created_by` → `users.id`
- `social_media_posts.created_by` → `users.id`
- `social_media_posts.campaign_id` → `campaigns.id`
- `integrations.created_by` → `users.id`
- `customer_data.data_source_id` → `data_sources.id`
- `service_requests.data_source_id` → `data_sources.id`
- `complaints.data_source_id` → `data_sources.id`
- `analytics_reports.generated_by` → `users.id`
- `audit_logs.user_id` → `users.id`

## Data Types and Enums

### User Roles
```sql
CREATE TYPE user_role AS ENUM ('ADMIN', 'MANAGER', 'ANALYST', 'VIEWER');
```

### Data Source Types
```sql
CREATE TYPE data_source_type AS ENUM ('CSV', 'EXCEL', 'API', 'DATABASE');
```

### Data Source Status
```sql
CREATE TYPE data_source_status AS ENUM ('ACTIVE', 'INACTIVE', 'ERROR');
```

### Campaign Types
```sql
CREATE TYPE campaign_type AS ENUM ('PREVENTIVE', 'EDUCATIONAL', 'SERVICE_UPDATE', 'MAINTENANCE_NOTICE');
```

### Campaign Status
```sql
CREATE TYPE campaign_status AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');
```

### Social Media Platforms
```sql
CREATE TYPE social_media_platform AS ENUM ('FACEBOOK', 'TWITTER', 'INSTAGRAM', 'LINKEDIN');
```

### Social Media Post Status
```sql
CREATE TYPE social_media_post_status AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'FAILED');
```

### Integration Types
```sql
CREATE TYPE integration_type AS ENUM ('SALESFORCE', 'ZENDESK', 'SERVICENOW', 'CUSTOM');
```

### Integration Status
```sql
CREATE TYPE integration_status AS ENUM ('ACTIVE', 'INACTIVE', 'ERROR');
```

### Service Priority
```sql
CREATE TYPE service_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
```

### Service Status
```sql
CREATE TYPE service_status AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');
```

### Complaint Status
```sql
CREATE TYPE complaint_status AS ENUM ('SUBMITTED', 'INVESTIGATING', 'RESOLVED', 'CLOSED');
```

## Indexes and Performance

### Primary Indexes
All tables have primary key indexes on the `id` field.

### Secondary Indexes
- **Users**: `email`, `role`, `is_active`
- **Data Sources**: `type`, `status`, `uploaded_by`, `created_at`
- **Campaigns**: `type`, `status`, `created_by`, `created_at`, `activated_at`
- **Social Media Posts**: `platform`, `status`, `created_by`, `campaign_id`, `created_at`, `published_at`
- **Integrations**: `type`, `status`, `created_by`, `created_at`
- **Customer Data**: `customer_id`, `email`, `ward`, `suburb`, `data_source_id`, `created_at`
- **Service Requests**: `request_id`, `customer_id`, `service_type`, `category`, `priority`, `status`, `ward`, `suburb`, `created_at`, `resolved_at`, `data_source_id`
- **Complaints**: `complaint_id`, `customer_id`, `category`, `subcategory`, `priority`, `status`, `ward`, `suburb`, `submitted_at`, `resolved_at`, `data_source_id`
- **Analytics Reports**: `type`, `generated_by`, `generated_at`
- **Audit Logs**: `user_id`, `action`, `resource`, `resource_id`, `created_at`
- **System Config**: `key`

### Composite Indexes
- `(ward, suburb)` for geographic queries
- `(status, created_at)` for status-based queries
- `(type, status)` for type and status filtering

## Data Validation

### Constraints
- Email addresses must be valid format
- Phone numbers must be valid format
- Dates must be valid timestamps
- JSON fields must be valid JSON
- Array fields must contain valid values
- Enum fields must match defined values

### Business Rules
- Users must have unique email addresses
- Data sources must have valid file paths or API endpoints
- Campaigns must have valid content and channels
- Social media posts must have valid platform and content
- Integrations must have valid configuration
- Service requests must have valid customer and service information
- Complaints must have valid customer and category information

## Backup and Recovery

### Backup Strategy
- **Full Backup**: Daily at 2 AM
- **Incremental Backup**: Every 6 hours
- **Transaction Log Backup**: Every 15 minutes
- **Retention**: 30 days for full backups, 7 days for incremental

### Recovery Procedures
1. **Point-in-time Recovery**: Restore to specific timestamp
2. **Full Recovery**: Restore from full backup
3. **Partial Recovery**: Restore specific tables or data
4. **Disaster Recovery**: Restore to different server

### Backup Commands
```bash
# Full backup
pg_dump -h localhost -U crm_user -d crm_platform > backup_$(date +%Y%m%d).sql

# Incremental backup
pg_dump -h localhost -U crm_user -d crm_platform --data-only > incremental_$(date +%Y%m%d_%H%M).sql

# Restore from backup
psql -h localhost -U crm_user -d crm_platform < backup_20240101.sql
```

## Security

### Access Control
- **Database Users**: Separate users for different operations
- **Role-based Access**: Different roles for different access levels
- **Connection Limits**: Limit concurrent connections
- **IP Restrictions**: Restrict access by IP address

### Data Encryption
- **At Rest**: Database encryption enabled
- **In Transit**: SSL/TLS encryption for connections
- **Sensitive Data**: Additional encryption for sensitive fields

### Audit Trail
- **All Changes**: Logged in audit_logs table
- **User Actions**: Tracked with user ID and timestamp
- **Data Access**: Monitored and logged
- **Security Events**: Logged for security monitoring

## Monitoring and Maintenance

### Performance Monitoring
- **Query Performance**: Monitor slow queries
- **Index Usage**: Monitor index effectiveness
- **Connection Pooling**: Monitor connection usage
- **Storage Usage**: Monitor disk space usage

### Maintenance Tasks
- **Index Maintenance**: Rebuild indexes regularly
- **Statistics Update**: Update table statistics
- **Vacuum**: Clean up dead tuples
- **Analyze**: Update query planner statistics

### Monitoring Queries
```sql
-- Slow queries
SELECT query, mean_time, calls, total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Table sizes
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Migration and Versioning

### Migration Strategy
- **Version Control**: All schema changes in version control
- **Incremental Changes**: Small, incremental migrations
- **Rollback Support**: Ability to rollback changes
- **Testing**: Test migrations in development first

### Migration Commands
```bash
# Generate migration
npx prisma migrate dev --name add_new_field

# Apply migrations
npx prisma migrate deploy

# Reset database
npx prisma migrate reset

# Check migration status
npx prisma migrate status
```

### Version Control
- **Schema Files**: Prisma schema in version control
- **Migration Files**: All migrations in version control
- **Seed Data**: Seed data in version control
- **Documentation**: Keep documentation updated

## Best Practices

### Design Principles
1. **Normalization**: Proper database normalization
2. **Consistency**: Consistent naming conventions
3. **Performance**: Optimize for common queries
4. **Scalability**: Design for future growth
5. **Security**: Implement proper security measures

### Development Practices
1. **Use Transactions**: Wrap related operations in transactions
2. **Validate Data**: Validate data before insertion
3. **Handle Errors**: Proper error handling
4. **Use Indexes**: Create appropriate indexes
5. **Monitor Performance**: Monitor query performance

### Maintenance Practices
1. **Regular Backups**: Schedule regular backups
2. **Monitor Logs**: Monitor database logs
3. **Update Statistics**: Keep statistics updated
4. **Clean Up**: Remove old data regularly
5. **Security Updates**: Apply security updates promptly

## Troubleshooting

### Common Issues

#### Connection Issues
- **Problem**: Cannot connect to database
- **Solution**: Check connection string, verify database is running, check firewall settings

#### Performance Issues
- **Problem**: Slow queries
- **Solution**: Check indexes, analyze query plans, optimize queries

#### Data Issues
- **Problem**: Data inconsistency
- **Solution**: Check constraints, validate data, use transactions

#### Migration Issues
- **Problem**: Migration fails
- **Solution**: Check migration files, verify database state, rollback if needed

### Debug Commands
```sql
-- Check database connections
SELECT * FROM pg_stat_activity;

-- Check table sizes
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public';

-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Check slow queries
SELECT query, mean_time, calls, total_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

## Support and Resources

### Documentation
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Database Design Best Practices](https://www.postgresql.org/docs/current/ddl.html)

### Tools
- **pgAdmin**: GUI for PostgreSQL administration
- **Prisma Studio**: GUI for Prisma database management
- **psql**: Command-line interface for PostgreSQL
- **pg_dump**: Backup utility for PostgreSQL

### Community
- [PostgreSQL Community](https://www.postgresql.org/community/)
- [Prisma Community](https://www.prisma.io/community/)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/postgresql)

