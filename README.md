# Job Importer System

A scalable job import system that pulls data from external APIs, queues jobs using Redis, imports them into MongoDB using worker processes, and provides a comprehensive import history tracking interface.

## 🚀 Features

- **Multi-Source API Integration**: Fetches jobs from multiple XML/JSON API sources
- **Queue-Based Processing**: Uses Redis + BullMQ for scalable background job processing
- **Efficient Upsert Logic**: Prevents duplicates and efficiently handles updates
- **Import History Tracking**: Complete tracking of all import operations with detailed statistics
- **Cron Scheduling**: Automated hourly imports
- **Retry Logic**: Exponential backoff for failed jobs
- **Real-time Monitoring**: Queue statistics and import status tracking
- **Modern UI**: Next.js frontend with responsive design

## 📋 Prerequisites

- Node.js 18+ and npm
- MongoDB (local or MongoDB Atlas)
- Redis (local or Redis Cloud)

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd assesment_tracker
```

### 2. Install dependencies

```bash
# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Environment Setup

#### Server Environment

Create `server/.env` file:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/job_importer
# For MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/job_importer

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Job Processing Configuration
JOB_BATCH_SIZE=100
MAX_CONCURRENCY=5
MAX_RETRY_ATTEMPTS=3

# Cron Configuration
CRON_SCHEDULE=0 * * * *
ENABLE_CRON=true
```

#### Client Environment

Create `client/.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## 🏃 Running the Application

### Development Mode

#### Option 1: Run from root (recommended)

```bash
# From root directory
npm run dev
```

This will start both server and client concurrently.

#### Option 2: Run separately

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

### Production Mode

**Build:**
```bash
# Build server
cd server
npm run build

# Build client
cd ../client
npm run build
```

**Start:**
```bash
# Start server
cd server
npm start

# Start client
cd client
npm start
```

## 📡 API Endpoints

### Import Endpoints

- `POST /api/import/trigger` - Trigger import from all configured sources
- `POST /api/import/trigger-custom` - Trigger import from custom URLs
  ```json
  {
    "urls": ["https://example.com/feed"]
  }
  ```
- `GET /api/import/queue-stats` - Get queue statistics
- `GET /api/import/sources` - Get all configured API sources

### History Endpoints

- `GET /api/history` - Get import history with pagination
  - Query params: `page`, `limit`, `sourceUrl`, `status`
- `GET /api/history/:id` - Get specific import log
- `GET /api/history/stats/summary` - Get summary statistics

### Health Check

- `GET /health` - Server health check

## 🗄️ Database Schema

### Jobs Collection

```typescript
{
  title: string;
  description?: string;
  company?: string;
  location?: string;
  salary?: string;
  category?: string;
  jobType?: string;
  region?: string;
  url?: string;
  sourceUrl: string;
  externalId: string;
  publishedDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

### Import Logs Collection

```typescript
{
  fileName: string;
  sourceUrl: string;
  timestamp: Date;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failedJobsDetails: Array<{
    jobId?: string;
    error: string;
    reason: string;
  }>;
  status: 'processing' | 'completed' | 'failed';
  error?: string;
  duration?: number;
  createdAt: Date;
  updatedAt: Date;
}
```

## 🔧 Configuration

### Batch Processing

- `JOB_BATCH_SIZE`: Number of jobs to add to queue per batch (default: 100)
- `MAX_CONCURRENCY`: Number of concurrent workers (default: 5)
- `MAX_RETRY_ATTEMPTS`: Maximum retry attempts for failed jobs (default: 3)

### Cron Schedule

- `CRON_SCHEDULE`: Cron expression for scheduled imports (default: `0 * * * *` - hourly)
- `ENABLE_CRON`: Enable/disable cron scheduler (default: `true`)

## 📊 Architecture

See [docs/architecture.md](./docs/architecture.md) for detailed architecture documentation.

## 🧪 Testing

### Manual Testing

1. **Trigger Import:**
   ```bash
   curl -X POST http://localhost:3001/api/import/trigger
   ```

2. **Check Queue Stats:**
   ```bash
   curl http://localhost:3001/api/import/queue-stats
   ```

3. **View Import History:**
   ```bash
   curl http://localhost:3001/api/history?page=1&limit=20
   ```

## 🐳 Docker Deployment (Optional)

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  server:
    build: ./server
    ports:
      - "3001:3001"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/job_importer
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - mongodb
      - redis

  client:
    build: ./client
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://server:3001
    depends_on:
      - server

volumes:
  mongodb_data:
```

## 🚀 Deployment

### Vercel (Frontend)

1. Connect your GitHub repository to Vercel
2. Set environment variable: `NEXT_PUBLIC_API_URL`
3. Deploy

### Render/Railway (Backend)

1. Create new service
2. Set environment variables
3. Connect MongoDB Atlas and Redis Cloud
4. Deploy

## 📝 Notes

- The system is designed to handle large-scale imports (1M+ records)
- Jobs are processed asynchronously using Redis queues
- Failed jobs are automatically retried with exponential backoff
- Import logs track all operations for audit purposes
- The system uses compound indexes for efficient upsert operations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is part of an assessment task.

## 🐛 Troubleshooting

### MongoDB Connection Issues

- Ensure MongoDB is running
- Check connection string format
- Verify network access for MongoDB Atlas

### Redis Connection Issues

- Ensure Redis is running
- Check Redis host and port
- Verify Redis password if required

### Queue Not Processing

- Check Redis connection
- Verify worker is running
- Check queue statistics endpoint

### Import Failures

- Check API endpoints are accessible
- Verify XML/JSON parsing
- Review failed job details in import logs

