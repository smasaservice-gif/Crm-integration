# System Architecture Documentation

This document provides a comprehensive overview of the CRM Data Integration and Campaign Development Platform architecture, including system design, component relationships, and technical decisions.

## Overview

The platform is designed as a modern, scalable, and extensible system that can evolve from a basic CRM data integration tool to a comprehensive Social Media as a Service (SMaaS) platform. The architecture follows microservices principles while maintaining simplicity for initial deployment.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           CRM Data Integration Platform                         │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐            │
│  │   Frontend      │    │   Backend API   │    │   Database      │            │
│  │   (React)       │◄──►│   (Node.js)     │◄──►│   (PostgreSQL)  │            │
│  └─────────────────┘    └─────────────────┘    └─────────────────┘            │
│           │                       │                       │                    │
│           │                       │                       │                    │
│           ▼                       ▼                       ▼                    │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐            │
│  │   Redux Store   │    │   Services      │    │   Redis Cache   │            │
│  │   State Mgmt    │    │   Layer         │    │   Session Store │            │
│  └─────────────────┘    └─────────────────┘    └─────────────────┘            │
│                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────┤
│                           External Integrations                                │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐            │
│  │   CRM Systems   │    │   Social Media  │    │   File Storage  │            │
│  │   (Salesforce,  │    │   Platforms     │    │   (AWS S3)      │            │
│  │   HubSpot, etc) │    │   (Facebook,    │    │                 │            │
│  │                 │    │   Twitter, etc) │    │                 │            │
│  └─────────────────┘    └─────────────────┘    └─────────────────┘            │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

## Component Architecture

### Frontend Architecture

#### Technology Stack
- **React 18**: Modern React with hooks and concurrent features
- **TypeScript**: Type-safe development
- **Redux Toolkit**: State management with RTK Query
- **React Router**: Client-side routing
- **Material-UI**: Component library
- **Axios**: HTTP client
- **Socket.io**: Real-time communication

#### Component Structure
```
src/
├── components/           # Reusable UI components
│   ├── Common/          # Generic components
│   ├── Layout/          # Layout components
│   ├── Forms/           # Form components
│   └── Charts/          # Data visualization
├── pages/               # Page components
│   ├── Auth/            # Authentication pages
│   ├── Dashboard/       # Dashboard pages
│   ├── Data/            # Data management pages
│   ├── Campaigns/       # Campaign pages
│   ├── Analytics/       # Analytics pages
│   └── SocialMedia/     # Social media pages
├── hooks/               # Custom React hooks
├── services/            # API services
├── store/               # Redux store
├── types/               # TypeScript types
└── utils/               # Utility functions
```

#### State Management
```typescript
// Redux Store Structure
interface RootState {
  auth: AuthState;
  ui: UIState;
  data: DataState;
  campaigns: CampaignState;
  analytics: AnalyticsState;
  socialMedia: SocialMediaState;
}

// RTK Query API
const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/v1',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['User', 'Customer', 'Campaign', 'Post'],
  endpoints: (builder) => ({
    // API endpoints
  }),
});
```

### Backend Architecture

#### Technology Stack
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **TypeScript**: Type-safe development
- **Prisma**: Database ORM
- **PostgreSQL**: Primary database
- **Redis**: Caching and session storage
- **JWT**: Authentication
- **Socket.io**: Real-time communication
- **Multer**: File upload handling
- **Winston**: Logging

#### Service Layer Architecture
```
src/
├── controllers/         # Request handlers
├── services/           # Business logic
├── models/             # Data models
├── middleware/         # Express middleware
├── routes/             # API routes
├── utils/              # Utility functions
├── types/              # TypeScript types
└── config/             # Configuration
```

#### Service Layer Pattern
```typescript
// Service Interface
interface IDataService {
  createCustomer(data: CreateCustomerRequest): Promise<Customer>;
  updateCustomer(id: string, data: UpdateCustomerRequest): Promise<Customer>;
  deleteCustomer(id: string): Promise<void>;
  getCustomers(filters: CustomerFilters): Promise<PaginatedResponse<Customer>>;
}

// Service Implementation
class DataService implements IDataService {
  constructor(
    private prisma: PrismaClient,
    private redis: RedisClient,
    private logger: Logger
  ) {}

  async createCustomer(data: CreateCustomerRequest): Promise<Customer> {
    try {
      const customer = await this.prisma.customer.create({
        data: {
          ...data,
          id: generateId(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      // Cache the result
      await this.redis.setex(`customer:${customer.id}`, 3600, JSON.stringify(customer));

      this.logger.info('Customer created', { customerId: customer.id });
      return customer;
    } catch (error) {
      this.logger.error('Failed to create customer', { error, data });
      throw error;
    }
  }
}
```

### Database Architecture

#### Database Design Principles
- **Normalization**: Proper database normalization
- **Indexing**: Strategic indexing for performance
- **Constraints**: Data integrity constraints
- **Migrations**: Version-controlled schema changes
- **Seeding**: Development data seeding

#### Core Entities
```sql
-- Users and Authentication
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'USER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Customer Data
CREATE TABLE customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address JSONB,
    demographics JSONB,
    preferences JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Service Requests
CREATE TABLE service_requests (
    id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(id),
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    location JSONB,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Campaigns
CREATE TABLE campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    target_audience JSONB,
    content JSONB,
    scheduling JSONB,
    metrics JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    created_by TEXT NOT NULL REFERENCES users(id)
);

-- Social Media Posts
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

#### Database Indexes
```sql
-- Performance indexes
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_created_at ON customers(created_at);
CREATE INDEX idx_service_requests_customer_id ON service_requests(customer_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_created_at ON service_requests(created_at);
CREATE INDEX idx_campaigns_created_by ON campaigns(created_by);
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_social_media_posts_platform ON social_media_posts(platform);
CREATE INDEX idx_social_media_posts_status ON social_media_posts(status);
CREATE INDEX idx_social_media_posts_created_by ON social_media_posts(created_by);
```

## Data Flow Architecture

### Request Flow
```
1. Client Request
   ↓
2. Load Balancer (Nginx)
   ↓
3. API Gateway (Express.js)
   ↓
4. Authentication Middleware
   ↓
5. Route Handler
   ↓
6. Service Layer
   ↓
7. Database Layer (Prisma)
   ↓
8. Database (PostgreSQL)
   ↓
9. Response Back to Client
```

### Data Processing Flow
```
1. Data Ingestion (CSV/Excel/API)
   ↓
2. Data Validation
   ↓
3. Data Transformation
   ↓
4. Data Storage (PostgreSQL)
   ↓
5. Data Analysis (Hotspot Analysis)
   ↓
6. Campaign Generation
   ↓
7. Social Media Integration
   ↓
8. Performance Tracking
```

## Security Architecture

### Authentication and Authorization
```typescript
// JWT Authentication
interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

// Role-based Access Control
enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  USER = 'USER',
  VIEWER = 'VIEWER'
}

// Permission System
interface Permission {
  resource: string;
  action: string;
  conditions?: any;
}

const PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.ADMIN]: [
    { resource: '*', action: '*' }
  ],
  [UserRole.MANAGER]: [
    { resource: 'customers', action: 'read' },
    { resource: 'customers', action: 'write' },
    { resource: 'campaigns', action: 'read' },
    { resource: 'campaigns', action: 'write' },
    { resource: 'analytics', action: 'read' }
  ],
  [UserRole.USER]: [
    { resource: 'customers', action: 'read' },
    { resource: 'campaigns', action: 'read' },
    { resource: 'campaigns', action: 'write' }
  ],
  [UserRole.VIEWER]: [
    { resource: 'customers', action: 'read' },
    { resource: 'campaigns', action: 'read' },
    { resource: 'analytics', action: 'read' }
  ]
};
```

### Data Security
- **Encryption**: AES-256 encryption for sensitive data
- **Hashing**: bcrypt for password hashing
- **HTTPS**: TLS 1.3 for data in transit
- **Input Validation**: Comprehensive input validation
- **SQL Injection Prevention**: Parameterized queries
- **XSS Protection**: Content Security Policy
- **CSRF Protection**: CSRF tokens

### API Security
```typescript
// Rate Limiting
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

// CORS Configuration
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
  optionsSuccessStatus: 200
};

// Security Headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
```

## Performance Architecture

### Caching Strategy
```typescript
// Redis Caching
class CacheService {
  constructor(private redis: RedisClient) {}

  async get<T>(key: string): Promise<T | null> {
    const value = await this.redis.get(key);
    return value ? JSON.parse(value) : null;
  }

  async set<T>(key: string, value: T, ttl: number = 3600): Promise<void> {
    await this.redis.setex(key, ttl, JSON.stringify(value));
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}

// Cache Keys
const CACHE_KEYS = {
  USER: (id: string) => `user:${id}`,
  CUSTOMER: (id: string) => `customer:${id}`,
  CUSTOMERS_LIST: (filters: string) => `customers:list:${filters}`,
  CAMPAIGN: (id: string) => `campaign:${id}`,
  ANALYTICS: (filters: string) => `analytics:${filters}`,
};
```

### Database Optimization
```typescript
// Connection Pooling
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  log: ['query', 'info', 'warn', 'error'],
});

// Query Optimization
class OptimizedDataService {
  async getCustomersWithPagination(
    page: number = 1,
    limit: number = 10,
    filters: CustomerFilters = {}
  ): Promise<PaginatedResponse<Customer>> {
    const skip = (page - 1) * limit;
    
    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        skip,
        take: limit,
        where: this.buildWhereClause(filters),
        orderBy: { createdAt: 'desc' },
        include: {
          serviceRequests: {
            take: 5,
            orderBy: { createdAt: 'desc' }
          }
        }
      }),
      this.prisma.customer.count({
        where: this.buildWhereClause(filters)
      })
    ]);

    return {
      data: customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    };
  }
}
```

### Frontend Performance
```typescript
// Code Splitting
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Campaigns = lazy(() => import('./pages/Campaigns/Campaigns'));
const Analytics = lazy(() => import('./pages/Analytics/Analytics'));

// Memoization
const CustomerList = memo(({ customers, onSelect }: CustomerListProps) => {
  const memoizedCustomers = useMemo(() => 
    customers.map(customer => ({
      ...customer,
      displayName: `${customer.firstName} ${customer.lastName}`
    })), [customers]
  );

  return (
    <div>
      {memoizedCustomers.map(customer => (
        <CustomerCard key={customer.id} customer={customer} onSelect={onSelect} />
      ))}
    </div>
  );
});

// Virtual Scrolling
const VirtualizedList = ({ items, renderItem }: VirtualizedListProps) => {
  const [visibleItems, setVisibleItems] = useState<number[]>([]);
  
  useEffect(() => {
    // Virtual scrolling logic
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const index = parseInt(entry.target.getAttribute('data-index') || '0');
          setVisibleItems(prev => [...prev, index]);
        }
      });
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div>
      {visibleItems.map(index => (
        <div key={index} data-index={index}>
          {renderItem(items[index])}
        </div>
      ))}
    </div>
  );
};
```

## Scalability Architecture

### Horizontal Scaling
```yaml
# Kubernetes Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: crm-platform-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: crm-platform-api
  template:
    metadata:
      labels:
        app: crm-platform-api
    spec:
      containers:
      - name: api
        image: crm-platform-api:latest
        ports:
        - containerPort: 3000
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: database-secret
              key: url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: redis-secret
              key: url
```

### Load Balancing
```nginx
# Nginx Configuration
upstream api_backend {
    server api1:3000;
    server api2:3000;
    server api3:3000;
}

upstream frontend_backend {
    server frontend1:80;
    server frontend2:80;
}

server {
    listen 80;
    server_name api.crmplatform.com;
    
    location / {
        proxy_pass http://api_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    server_name crmplatform.com;
    
    location / {
        proxy_pass http://frontend_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Database Scaling
```typescript
// Read Replicas
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL, // Primary
    },
  },
});

const prismaRead = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_READ_URL, // Read replica
    },
  },
});

// Database Service with Read/Write Split
class DatabaseService {
  async write<T>(operation: (prisma: PrismaClient) => Promise<T>): Promise<T> {
    return operation(prisma);
  }

  async read<T>(operation: (prisma: PrismaClient) => Promise<T>): Promise<T> {
    return operation(prismaRead);
  }
}
```

## Monitoring and Observability

### Logging Architecture
```typescript
// Structured Logging
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'crm-platform-api' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

// Request Logging Middleware
const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('HTTP Request', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });
  });
  
  next();
};
```

### Metrics Collection
```typescript
// Prometheus Metrics
import { register, Counter, Histogram, Gauge } from 'prom-client';

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

const activeConnections = new Gauge({
  name: 'active_connections',
  help: 'Number of active connections'
});

// Metrics Middleware
const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route?.path || req.path;
    
    httpRequestDuration
      .labels(req.method, route, res.statusCode.toString())
      .observe(duration);
    
    httpRequestTotal
      .labels(req.method, route, res.statusCode.toString())
      .inc();
  });
  
  next();
};
```

### Health Checks
```typescript
// Health Check Endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: 'unknown',
      redis: 'unknown',
      external_apis: 'unknown'
    }
  };

  try {
    // Check database
    await prisma.$queryRaw`SELECT 1`;
    health.services.database = 'healthy';
  } catch (error) {
    health.services.database = 'unhealthy';
    health.status = 'unhealthy';
  }

  try {
    // Check Redis
    await redis.ping();
    health.services.redis = 'healthy';
  } catch (error) {
    health.services.redis = 'unhealthy';
    health.status = 'unhealthy';
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
});
```

## Deployment Architecture

### Development Environment
```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: crm_platform
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  server:
    build: ./server
    ports:
      - "3001:3000"
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres:5432/crm_platform
      REDIS_URL: redis://redis:6379
    depends_on:
      - postgres
      - redis
    volumes:
      - ./server:/app
      - /app/node_modules

  client:
    build: ./client
    ports:
      - "3000:80"
    depends_on:
      - server
    volumes:
      - ./client:/app
      - /app/node_modules

volumes:
  postgres_data:
  redis_data:
```

### Production Environment
```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.prod.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - server
      - client

  server:
    build:
      context: ./server
      dockerfile: Dockerfile.prod
    environment:
      DATABASE_URL: ${DATABASE_URL}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production
    depends_on:
      - postgres
      - redis

  client:
    build:
      context: ./client
      dockerfile: Dockerfile.prod
    depends_on:
      - server

  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

### AWS Infrastructure
```typescript
// AWS CDK Stack
export class CrmPlatformStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // VPC
    const vpc = new Vpc(this, 'CrmPlatformVPC', {
      maxAzs: 2,
      natGateways: 1,
    });

    // RDS Database
    const database = new DatabaseInstance(this, 'Database', {
      engine: DatabaseInstanceEngine.postgres({
        version: PostgresEngineVersion.VER_15,
      }),
      instanceType: InstanceType.of(InstanceClass.T3, InstanceSize.MICRO),
      vpc,
      multiAz: false,
      allocatedStorage: 20,
      storageType: StorageType.GP2,
      deletionProtection: false,
    });

    // ElastiCache Redis
    const redis = new CacheCluster(this, 'Redis', {
      engine: CacheEngine.REDIS,
      nodeType: 'cache.t3.micro',
      numCacheNodes: 1,
      vpc,
    });

    // ECS Cluster
    const cluster = new Cluster(this, 'CrmPlatformCluster', {
      vpc,
    });

    // ECS Service
    const service = new FargateService(this, 'CrmPlatformService', {
      cluster,
      taskDefinition: new FargateTaskDefinition(this, 'TaskDefinition'),
      desiredCount: 2,
      vpcSubnets: {
        subnetType: SubnetType.PRIVATE_WITH_EGRESS,
      },
    });

    // Application Load Balancer
    const alb = new ApplicationLoadBalancer(this, 'ALB', {
      vpc,
      internetFacing: true,
    });

    // Target Group
    const targetGroup = new ApplicationTargetGroup(this, 'TargetGroup', {
      vpc,
      port: 3000,
      protocol: ApplicationProtocol.HTTP,
      targetType: TargetType.IP,
    });

    // Listener
    alb.addListener('Listener', {
      port: 80,
      defaultTargetGroups: [targetGroup],
    });
  }
}
```

## Migration Strategy

### From Basic CRM to SMaaS
```typescript
// Migration Service
class MigrationService {
  async migrateToSMaaS(): Promise<void> {
    // Phase 1: Add social media tables
    await this.addSocialMediaTables();
    
    // Phase 2: Migrate existing data
    await this.migrateExistingData();
    
    // Phase 3: Add new features
    await this.addSMaaSFeatures();
    
    // Phase 4: Update API endpoints
    await this.updateAPIEndpoints();
  }

  private async addSocialMediaTables(): Promise<void> {
    // Add social media related tables
    await prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS social_media_posts (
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
    `;
  }

  private async migrateExistingData(): Promise<void> {
    // Migrate existing campaign data to support social media
    const campaigns = await prisma.campaign.findMany();
    
    for (const campaign of campaigns) {
      await prisma.campaign.update({
        where: { id: campaign.id },
        data: {
          content: {
            ...campaign.content,
            socialMedia: {
              enabled: false,
              platforms: [],
              scheduling: null
            }
          }
        }
      });
    }
  }
}
```

### Database Migration Strategy
```typescript
// Prisma Migration
// 1. Create migration file
// 2. Update schema.prisma
// 3. Run migration
// 4. Update application code
// 5. Test migration
// 6. Deploy to production

// Example migration
export async function up(prisma: PrismaClient) {
  await prisma.$executeRaw`
    ALTER TABLE campaigns 
    ADD COLUMN social_media_config JSONB;
  `;
  
  await prisma.$executeRaw`
    UPDATE campaigns 
    SET social_media_config = '{"enabled": false, "platforms": []}' 
    WHERE social_media_config IS NULL;
  `;
}

export async function down(prisma: PrismaClient) {
  await prisma.$executeRaw`
    ALTER TABLE campaigns 
    DROP COLUMN social_media_config;
  `;
}
```

## Best Practices

### Code Organization
- **Modular Architecture**: Separate concerns into modules
- **Dependency Injection**: Use DI for better testability
- **Interface Segregation**: Define clear interfaces
- **Single Responsibility**: Each class/function has one responsibility

### Error Handling
```typescript
// Global Error Handler
class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Error Handling Middleware
const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = 'Internal Server Error';

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    statusCode = 400;
    message = 'Database error';
  }

  logger.error('Error occurred', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    statusCode
  });

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};
```

### Testing Strategy
```typescript
// Unit Tests
describe('DataService', () => {
  let dataService: DataService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = {
      customer: {
        create: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    } as any;

    dataService = new DataService(mockPrisma, mockRedis, mockLogger);
  });

  it('should create a customer', async () => {
    const customerData = {
      name: 'John Doe',
      email: 'john@example.com',
    };

    mockPrisma.customer.create.mockResolvedValue({
      id: 'customer-id',
      ...customerData,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await dataService.createCustomer(customerData);

    expect(result.id).toBe('customer-id');
    expect(result.name).toBe('John Doe');
    expect(mockPrisma.customer.create).toHaveBeenCalledWith({
      data: expect.objectContaining(customerData),
    });
  });
});

// Integration Tests
describe('Customer API', () => {
  let app: Express;
  let authToken: string;

  beforeAll(async () => {
    app = createApp();
    authToken = await getAuthToken();
  });

  it('should create a customer via API', async () => {
    const customerData = {
      name: 'Jane Doe',
      email: 'jane@example.com',
    };

    const response = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${authToken}`)
      .send(customerData)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.customer.name).toBe('Jane Doe');
  });
});
```

## Conclusion

This architecture provides a solid foundation for the CRM Data Integration and Campaign Development Platform, with clear pathways for evolution into a comprehensive SMaaS solution. The modular design, comprehensive security measures, and scalability considerations ensure the platform can grow with business needs while maintaining performance and reliability.

The architecture supports both immediate requirements (CRM data integration and campaign development) and future expansion (social media management, advanced analytics, and enterprise features), making it a robust and future-proof solution.

