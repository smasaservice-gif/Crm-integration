# Local Development Setup (Without Docker)

## Quick Start Guide

Since Docker Desktop isn't running, here's how to run the CRM platform locally using Node.js.

### Prerequisites
- Node.js 18+ (✅ Installed: v22.19.0)
- npm (✅ Installed: v10.9.3)
- PostgreSQL (we'll use a local database or SQLite for demo)

### Option 1: Quick Demo with SQLite (Recommended)

1. **Start the Backend Server:**
   ```bash
   cd server
   npm run dev
   ```
   This will start the backend on http://localhost:5000

2. **Start the Frontend (in a new terminal):**
   ```bash
   cd client
   npm start
   ```
   This will start the frontend on http://localhost:3000

3. **Access the Application:**
   - Open http://localhost:3000
   - Use demo credentials (shown on login page)

### Option 2: Full Setup with PostgreSQL

1. **Install PostgreSQL** (if not already installed)
   - Download from: https://www.postgresql.org/download/windows/
   - Or use a cloud database service

2. **Create Database:**
   ```sql
   CREATE DATABASE crm_platform;
   CREATE USER crm_user WITH PASSWORD 'crm_password';
   GRANT ALL PRIVILEGES ON DATABASE crm_platform TO crm_user;
   ```

3. **Update Environment Variables:**
   ```bash
   # server/.env
   DATABASE_URL="postgresql://crm_user:crm_password@localhost:5432/crm_platform"
   JWT_SECRET="your-super-secret-jwt-key"
   PORT=5000
   ```

4. **Run Database Migrations:**
   ```bash
   cd server
   npx prisma migrate dev
   npx prisma db seed
   ```

### Demo Credentials

The login page shows these demo credentials:
- **Admin**: admin@crmplatform.com / admin123
- **Manager**: manager@crmplatform.com / manager123
- **Analyst**: analyst@crmplatform.com / analyst123
- **Viewer**: viewer@crmplatform.com / viewer123

### Features Available

Once logged in, you can access:
- **Dashboard**: Overview of system metrics
- **Integrations**: Create and manage CRM connections
- **Data Management**: Upload CSV/Excel files
- **Analytics**: View hotspot analysis and performance reports
- **Campaigns**: Manage communication campaigns
- **Social Media**: Social media integration features

### Troubleshooting

1. **Port Conflicts:**
   - Backend: Change PORT in server/.env
   - Frontend: Change port in client/package.json

2. **Database Issues:**
   - Check DATABASE_URL in server/.env
   - Ensure PostgreSQL is running
   - Run `npx prisma migrate dev` to create tables

3. **API Connection Issues:**
   - Check REACT_APP_API_URL in client/.env
   - Ensure backend is running on correct port

### Development Commands

```bash
# Backend
cd server
npm run dev          # Start development server
npm run build        # Build for production
npm run test         # Run tests

# Frontend
cd client
npm start            # Start development server
npm run build        # Build for production
npm run test         # Run tests

# Database
npx prisma studio    # Open database GUI
npx prisma migrate dev  # Run migrations
npx prisma generate  # Generate Prisma client
```

### Next Steps

1. Start with the SQLite demo setup
2. Explore the features using demo credentials
3. Upload sample CSV data to test file processing
4. Create test integrations to explore CRM connectivity
5. Generate analytics reports to see hotspot analysis

The platform is fully functional and ready for development and testing!

