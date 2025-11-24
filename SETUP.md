# Quick Setup Guide

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js 18+ installed (`node --version`)
- ✅ npm installed (`npm --version`)
- ✅ MongoDB running (local or MongoDB Atlas connection string)
- ✅ Redis running (local or Redis Cloud connection string)

## Step-by-Step Setup

### 1. Install Dependencies

```bash
# From root directory
npm run install:all
```

Or manually:
```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Start MongoDB and Redis

#### Option A: Using Docker Compose (Recommended)

```bash
docker-compose up -d
```

This will start:
- MongoDB on port 27017
- Redis on port 6379

#### Option B: Manual Setup

**MongoDB:**
- Install MongoDB locally or use MongoDB Atlas
- Ensure it's running on port 27017 (default)

**Redis:**
- Install Redis locally or use Redis Cloud
- Ensure it's running on port 6379 (default)

### 3. Configure Environment Variables

#### Server Configuration

Create `server/.env`:

```env
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/job_importer
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
JOB_BATCH_SIZE=100
MAX_CONCURRENCY=5
MAX_RETRY_ATTEMPTS=3
CRON_SCHEDULE=0 * * * *
ENABLE_CRON=true
```

**For MongoDB Atlas:**
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/job_importer
```

**For Redis Cloud:**
```
REDIS_HOST=your-redis-host.redislabs.com
REDIS_PORT=12345
REDIS_PASSWORD=your-redis-password
```

#### Client Configuration

Create `client/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 4. Start the Application

#### Development Mode (Recommended)

From root directory:
```bash
npm run dev
```

This starts both server and client concurrently.

Or start separately:

**Terminal 1 - Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

### 5. Verify Installation

1. **Check Server Health:**
   ```bash
   curl http://localhost:3001/health
   ```
   Should return: `{"status":"ok","timestamp":"..."}`

2. **Check Queue Stats:**
   ```bash
   curl http://localhost:3001/api/import/queue-stats
   ```

3. **Open Frontend:**
   - Navigate to http://localhost:3000
   - You should see the Job Importer System dashboard

### 6. Trigger Your First Import

**Via UI:**
- Click "Trigger Import" button on the dashboard

**Via API:**
```bash
curl -X POST http://localhost:3001/api/import/trigger
```

## Troubleshooting

### MongoDB Connection Issues

**Error:** `MongoServerError: connect ECONNREFUSED`

**Solution:**
1. Ensure MongoDB is running: `mongod` or check Docker container
2. Verify connection string in `.env`
3. Check MongoDB port (default: 27017)
4. For MongoDB Atlas, ensure IP is whitelisted

### Redis Connection Issues

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Solution:**
1. Ensure Redis is running: `redis-server` or check Docker container
2. Verify Redis host/port in `.env`
3. Check Redis password if required

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3001`

**Solution:**
1. Change PORT in `server/.env`
2. Or kill the process using the port:
   ```bash
   # Windows
   netstat -ano | findstr :3001
   taskkill /PID <PID> /F
   
   # Mac/Linux
   lsof -ti:3001 | xargs kill
   ```

### Module Not Found Errors

**Solution:**
```bash
# Reinstall dependencies
cd server && rm -rf node_modules && npm install
cd ../client && rm -rf node_modules && npm install
```

### TypeScript Errors

**Solution:**
```bash
# Rebuild TypeScript
cd server && npm run build
```

## Next Steps

1. **Review Configuration:**
   - Adjust `MAX_CONCURRENCY` for worker processes
   - Adjust `JOB_BATCH_SIZE` for batch processing
   - Modify `CRON_SCHEDULE` for import frequency

2. **Monitor Imports:**
   - Check import history in the UI
   - Monitor queue statistics
   - Review failed jobs

3. **Customize:**
   - Add more API sources in `server/src/services/importService.ts`
   - Adjust retry logic in `server/src/queues/jobQueue.ts`
   - Customize UI in `client/src/app/page.tsx`

## Production Deployment

See main README.md for production deployment instructions.

