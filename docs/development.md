# Development Guide

This guide covers the development setup, workflow, and best practices for the CRM Data Integration Platform.

## Prerequisites

- Node.js 18+ and npm 8+
- Docker and Docker Compose
- PostgreSQL 15+ (or use Docker)
- Redis 7+ (or use Docker)
- Git

## Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/crm-data-integration-platform.git
   cd crm-data-integration-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Start development servers**
   ```bash
   npm run dev
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Documentation: http://localhost:5000/api-docs

## Development Environment

### Using Docker (Recommended)

```bash
# Start all services
npm run docker:up

# View logs
docker-compose logs -f

# Stop services
npm run docker:down
```

### Manual Setup

1. **Start PostgreSQL and Redis**
   ```bash
   # Using Docker
   docker run -d --name postgres -e POSTGRES_DB=crm_platform -e POSTGRES_USER=crm_user -e POSTGRES_PASSWORD=crm_password -p 5432:5432 postgres:15
   docker run -d --name redis -p 6379:6379 redis:7-alpine
   ```

2. **Set up the database**
   ```bash
   cd server
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

3. **Start the backend**
   ```bash
   cd server
   npm run dev
   ```

4. **Start the frontend**
   ```bash
   cd client
   npm start
   ```

## Project Structure

```
crm-data-integration-platform/
├── client/                 # React frontend
│   ├── public/            # Static assets
│   ├── src/               # Source code
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── hooks/         # Custom hooks
│   │   ├── services/      # API services
│   │   ├── store/         # Redux store
│   │   ├── types/         # TypeScript types
│   │   └── utils/         # Utility functions
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/               # Source code
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── middleware/    # Express middleware
│   │   ├── utils/         # Utility functions
│   │   └── types/         # TypeScript types
│   ├── prisma/            # Database schema
│   └── package.json
├── infrastructure/         # AWS CDK infrastructure
├── docker/                # Docker configuration
├── docs/                  # Documentation
└── scripts/               # Build and deployment scripts
```

## Development Workflow

### 1. Feature Development

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Follow the coding standards
   - Write tests for new functionality
   - Update documentation if needed

3. **Test your changes**
   ```bash
   npm test
   npm run lint
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

5. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

### 2. Database Changes

1. **Update Prisma schema**
   ```bash
   cd server
   # Edit prisma/schema.prisma
   ```

2. **Generate migration**
   ```bash
   npm run db:migrate
   ```

3. **Update seed data if needed**
   ```bash
   # Edit prisma/seed.ts
   npm run db:seed
   ```

### 3. API Development

1. **Define types in `src/types/`**
2. **Create routes in `src/routes/`**
3. **Implement services in `src/services/`**
4. **Add middleware in `src/middleware/`**
5. **Update API documentation**

### 4. Frontend Development

1. **Create components in `src/components/`**
2. **Add pages in `src/pages/`**
3. **Create hooks in `src/hooks/`**
4. **Update services in `src/services/`**
5. **Add types in `src/types/`**

## Coding Standards

### TypeScript

- Use strict mode
- Define interfaces for all data structures
- Use type guards for runtime type checking
- Prefer `interface` over `type` for object shapes
- Use `enum` for constants

### React

- Use functional components with hooks
- Follow the component composition pattern
- Use TypeScript for all components
- Implement proper error boundaries
- Use React.memo for performance optimization

### Node.js

- Use async/await over promises
- Implement proper error handling
- Use middleware for cross-cutting concerns
- Follow RESTful API design principles
- Implement proper logging

### Database

- Use Prisma for database operations
- Implement proper migrations
- Use transactions for complex operations
- Add proper indexes for performance
- Implement soft deletes where appropriate

## Testing

### Backend Testing

```bash
cd server
npm test                    # Run all tests
npm run test:watch         # Watch mode
npm run test:coverage      # Coverage report
```

### Frontend Testing

```bash
cd client
npm test                   # Run all tests
npm run test:watch        # Watch mode
npm run test:coverage     # Coverage report
```

### E2E Testing

```bash
npm run test:e2e          # Run E2E tests
```

## Debugging

### Backend Debugging

1. **Use VS Code debugger**
   - Set breakpoints in TypeScript files
   - Use the Node.js debug configuration

2. **Use console logging**
   ```typescript
   import { logger } from '@/utils/logger';
   logger.info('Debug message', { data });
   ```

3. **Use Prisma Studio**
   ```bash
   cd server
   npm run db:studio
   ```

### Frontend Debugging

1. **Use React Developer Tools**
2. **Use Redux DevTools**
3. **Use browser dev tools**
4. **Use console logging**
   ```typescript
   console.log('Debug message', data);
   ```

## Performance Optimization

### Backend

- Use database indexes
- Implement caching with Redis
- Use connection pooling
- Optimize database queries
- Implement rate limiting

### Frontend

- Use React.memo for components
- Implement code splitting
- Use lazy loading
- Optimize bundle size
- Implement proper caching

## Security Best Practices

### Backend

- Validate all inputs
- Use parameterized queries
- Implement proper authentication
- Use HTTPS in production
- Implement rate limiting
- Sanitize user inputs

### Frontend

- Validate forms on client side
- Use HTTPS in production
- Implement proper error handling
- Sanitize user inputs
- Use secure storage for tokens

## Environment Configuration

### Development

```bash
# .env
NODE_ENV=development
DATABASE_URL=postgresql://crm_user:crm_password@localhost:5432/crm_platform
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-development-secret
```

### Production

```bash
# .env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@prod-db:5432/crm_platform
REDIS_URL=redis://prod-redis:6379
JWT_SECRET=your-production-secret
```

## Common Issues and Solutions

### 1. Database Connection Issues

**Problem**: Cannot connect to PostgreSQL
**Solution**: 
- Check if PostgreSQL is running
- Verify connection string
- Check firewall settings

### 2. Redis Connection Issues

**Problem**: Cannot connect to Redis
**Solution**:
- Check if Redis is running
- Verify connection string
- Check Redis configuration

### 3. Port Conflicts

**Problem**: Port already in use
**Solution**:
- Change port in configuration
- Kill process using the port
- Use different ports for different services

### 4. Build Issues

**Problem**: Build fails
**Solution**:
- Clear node_modules and reinstall
- Check TypeScript errors
- Verify all dependencies are installed

### 5. Hot Reload Issues

**Problem**: Changes not reflected
**Solution**:
- Restart development server
- Clear browser cache
- Check file watcher limits

## Useful Commands

```bash
# Development
npm run dev                 # Start all services
npm run server:dev         # Start backend only
npm run client:dev         # Start frontend only

# Building
npm run build              # Build all
npm run server:build       # Build backend
npm run client:build       # Build frontend

# Testing
npm test                   # Run all tests
npm run server:test        # Backend tests
npm run client:test        # Frontend tests

# Linting
npm run lint               # Lint all
npm run server:lint        # Backend lint
npm run client:lint        # Frontend lint

# Database
npm run db:generate        # Generate Prisma client
npm run db:push            # Push schema changes
npm run db:migrate         # Run migrations
npm run db:seed            # Seed database
npm run db:studio          # Open Prisma Studio

# Docker
npm run docker:build       # Build containers
npm run docker:up          # Start containers
npm run docker:down        # Stop containers
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Update documentation
6. Submit a pull request

## Getting Help

- Check the documentation
- Search existing issues
- Create a new issue
- Join the development chat
- Contact the maintainers

## Resources

- [React Documentation](https://reactjs.org/docs)
- [Node.js Documentation](https://nodejs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)
- [Material-UI Documentation](https://mui.com/)
- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)

