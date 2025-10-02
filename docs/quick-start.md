# Quick Start Guide

## 🚀 Getting Started with CRM Data Integration Platform

### Prerequisites
- Node.js 18+ and npm
- Docker and Docker Compose
- Git

### 1. Clone and Setup
```bash
git clone <repository-url>
cd CRM
npm install
```

### 2. Environment Configuration
```bash
# Copy environment files
cp env.example .env
cp server/env.example server/.env
cp client/env.example client/.env

# Edit configuration files with your settings
```

### 3. Start Development Environment
```bash
# Start all services
docker-compose up -d

# Check service status
docker-compose ps
```

### 4. Database Setup
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed with sample data
npx prisma db seed
```

### 5. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Database**: localhost:5432
- **Redis**: localhost:6379

### 6. Create Your First Integration

#### Option A: Using the Web Interface
1. Open http://localhost:3000
2. Register/Login
3. Navigate to "Integrations"
4. Click "Create Integration"
5. Select CRM type (Salesforce, Zendesk, ServiceNow, or Custom)
6. Configure connection settings
7. Test connection
8. Start data sync

#### Option B: Using API
```bash
# Register user
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123",
    "firstName": "Admin",
    "lastName": "User"
  }'

# Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'

# Create integration (use JWT from login)
curl -X POST http://localhost:3001/api/v1/integrations \
  -H "Authorization: Bearer <your-jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test CRM",
    "type": "custom",
    "config": {
      "apiEndpoint": "https://api.example.com",
      "authentication": {
        "type": "api_key",
        "credentials": {
          "apiKey": "your-api-key"
        }
      }
    }
  }'
```

### 7. Upload and Process Data

#### CSV/Excel File Upload
```bash
# Upload file
curl -X POST http://localhost:3001/api/v1/data/upload \
  -H "Authorization: Bearer <your-jwt-token>" \
  -F "file=@sample-data.csv" \
  -F "config={\"processingMode\":\"immediate\"}"

# Check processing status
curl -X GET http://localhost:3001/api/v1/data/status/{jobId} \
  -H "Authorization: Bearer <your-jwt-token>"
```

### 8. View Analytics and Reports

#### Access Analytics Dashboard
1. Navigate to "Analytics" in the web interface
2. View hotspot analysis
3. Check performance scores
4. Generate reports

#### API Access
```bash
# Get hotspot analysis
curl -X GET http://localhost:3001/api/v1/analytics/hotspots \
  -H "Authorization: Bearer <your-jwt-token>"

# Get performance scores
curl -X GET http://localhost:3001/api/v1/analytics/performance \
  -H "Authorization: Bearer <your-jwt-token>"

# Generate report
curl -X POST http://localhost:3001/api/v1/analytics/reports \
  -H "Authorization: Bearer <your-jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "hotspot",
    "timeRange": {
      "startDate": "2024-01-01",
      "endDate": "2024-12-31"
    }
  }'
```

### 9. Monitor System Health
```bash
# Check system health
curl -X GET http://localhost:3001/api/v1/health

# View logs
docker-compose logs -f server
docker-compose logs -f client
```

### 10. Development Commands
```bash
# Backend development
cd server
npm run dev

# Frontend development
cd client
npm run dev

# Database management
npx prisma studio
npx prisma migrate dev
npx prisma generate

# Testing
npm run test
npm run test:integration
```

## 🔧 Configuration Examples

### Salesforce Integration
```json
{
  "name": "Salesforce CRM",
  "type": "salesforce",
  "config": {
    "apiEndpoint": "https://your-instance.salesforce.com",
    "apiVersion": "v58.0",
    "authentication": {
      "type": "oauth",
      "credentials": {
        "clientId": "your-client-id",
        "clientSecret": "your-client-secret",
        "redirectUri": "http://localhost:3001/auth/salesforce/callback"
      }
    },
    "rateLimits": {
      "requestsPerMinute": 1000,
      "requestsPerHour": 10000
    }
  },
  "dataMapping": {
    "sourceFields": ["Id", "Name", "Email", "Phone"],
    "targetFields": ["customerId", "name", "email", "phone"]
  },
  "syncSettings": {
    "frequency": "hourly",
    "batchSize": 1000
  }
}
```

### Zendesk Integration
```json
{
  "name": "Zendesk Support",
  "type": "zendesk",
  "config": {
    "apiEndpoint": "https://your-subdomain.zendesk.com",
    "authentication": {
      "type": "basic",
      "credentials": {
        "email": "your-email@example.com",
        "token": "your-api-token"
      }
    }
  },
  "syncSettings": {
    "frequency": "realtime",
    "batchSize": 500
  }
}
```

### ServiceNow Integration
```json
{
  "name": "ServiceNow ITSM",
  "type": "servicenow",
  "config": {
    "apiEndpoint": "https://your-instance.service-now.com",
    "authentication": {
      "type": "basic",
      "credentials": {
        "username": "your-username",
        "password": "your-password"
      }
    }
  },
  "syncSettings": {
    "frequency": "daily",
    "batchSize": 2000
  }
}
```

## 📊 Sample Data Format

### Customer Data CSV
```csv
customerId,firstName,lastName,email,phone,address,ward,suburb
CUST001,John,Doe,john.doe@example.com,+1234567890,"123 Main St",Ward 1,Suburb A
CUST002,Jane,Smith,jane.smith@example.com,+1234567891,"456 Oak Ave",Ward 2,Suburb B
```

### Service Request Data CSV
```csv
requestId,customerId,serviceType,category,priority,status,description,ward,suburb,createdAt,resolvedAt,resolutionTime
REQ001,CUST001,Water Leak,Infrastructure,high,resolved,"Water leak in main pipe",Ward 1,Suburb A,2024-01-15T10:00:00Z,2024-01-15T14:30:00Z,4.5
REQ002,CUST002,Street Light,Infrastructure,medium,open,"Street light not working",Ward 2,Suburb B,2024-01-16T08:00:00Z,,,
```

## 🚨 Troubleshooting

### Common Issues

1. **Port conflicts**
   ```bash
   # Check if ports are in use
   lsof -i :3000
   lsof -i :3001
   lsof -i :5432
   lsof -i :6379
   ```

2. **Database connection issues**
   ```bash
   # Reset database
   docker-compose down -v
   docker-compose up -d postgres
   npx prisma migrate reset
   ```

3. **Redis connection issues**
   ```bash
   # Check Redis
   docker-compose exec redis redis-cli ping
   ```

4. **File upload issues**
   - Check file size (max 50MB)
   - Verify file format (CSV, Excel, TSV, JSON)
   - Ensure proper field mapping

### Getting Help

- Check logs: `docker-compose logs -f`
- Database issues: `npx prisma studio`
- API documentation: `docs/api.md`
- Architecture: `docs/architecture.md`

## 🎯 Next Steps

1. **Explore Features**
   - Set up multiple CRM integrations
   - Upload sample data
   - Generate analytics reports
   - Test hotspot analysis

2. **Customize**
   - Configure field mappings
   - Set up custom transformations
   - Create custom reports
   - Implement webhooks

3. **Scale**
   - Deploy to AWS using CDK
   - Set up monitoring and alerting
   - Configure backup and recovery
   - Implement CI/CD pipeline

4. **Integrate**
   - Connect to your existing CRM systems
   - Set up real-time data synchronization
   - Implement custom business logic
   - Build custom dashboards

