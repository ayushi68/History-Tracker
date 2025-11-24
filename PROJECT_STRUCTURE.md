# Project Structure

```
assesment_tracker/
│
├── client/                          # Next.js Frontend Application
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx          # Root layout
│   │   │   ├── page.tsx            # Main dashboard page
│   │   │   └── globals.css         # Global styles
│   │   └── lib/
│   │       └── api.ts              # API client functions
│   ├── Dockerfile                  # Docker configuration
│   ├── next.config.js              # Next.js configuration
│   ├── package.json                # Client dependencies
│   ├── tsconfig.json               # TypeScript config
│   └── README.md                   # Client documentation
│
├── server/                          # Express Backend Application
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts         # MongoDB connection
│   │   │   └── redis.ts            # Redis connection
│   │   ├── models/
│   │   │   ├── Job.ts              # Job model schema
│   │   │   └── ImportLog.ts        # Import log model schema
│   │   ├── queues/
│   │   │   └── jobQueue.ts         # BullMQ queue setup
│   │   ├── routes/
│   │   │   ├── importRoutes.ts     # Import API routes
│   │   │   └── historyRoutes.ts    # History API routes
│   │   ├── schedulers/
│   │   │   └── cronScheduler.ts    # Cron job scheduler
│   │   ├── services/
│   │   │   ├── jobApiService.ts    # API fetching & XML parsing
│   │   │   ├── jobProcessor.ts     # Job processing logic
│   │   │   └── importService.ts    # Import orchestration
│   │   ├── utils/
│   │   │   └── errorHandler.ts     # Error handling utilities
│   │   └── index.ts                # Server entry point
│   ├── Dockerfile                  # Docker configuration
│   ├── nodemon.json                # Nodemon configuration
│   ├── package.json                # Server dependencies
│   ├── tsconfig.json               # TypeScript config
│   └── .env.example                # Environment variables template
│
├── docs/
│   └── architecture.md             # System architecture documentation
│
├── docker-compose.yml              # Docker Compose for local dev
├── package.json                    # Root package.json (workspaces)
├── README.md                       # Main documentation
├── SETUP.md                        # Quick setup guide
└── .gitignore                      # Git ignore rules

```

## Key Files Explained

### Backend (Server)

- **`src/index.ts`**: Main server entry point, sets up Express, connects to DB/Redis, starts cron
- **`src/services/jobApiService.ts`**: Fetches jobs from external APIs, converts XML to JSON
- **`src/services/jobProcessor.ts`**: Processes individual jobs, handles upsert logic
- **`src/services/importService.ts`**: Orchestrates the entire import process
- **`src/queues/jobQueue.ts`**: BullMQ queue configuration and worker setup
- **`src/models/Job.ts`**: MongoDB schema for job documents
- **`src/models/ImportLog.ts`**: MongoDB schema for import history tracking
- **`src/schedulers/cronScheduler.ts`**: Cron job scheduler for automated imports

### Frontend (Client)

- **`src/app/page.tsx`**: Main dashboard with import history table, stats, and controls
- **`src/lib/api.ts`**: API client functions for communicating with backend
- **`src/app/globals.css`**: Global styles and component styles

### Configuration

- **`docker-compose.yml`**: Local development setup for MongoDB and Redis
- **`server/.env`**: Server environment variables (create from .env.example)
- **`client/.env.local`**: Client environment variables

## Data Flow

1. **Import Trigger** → `importService.importJobsFromSource()`
2. **Fetch Jobs** → `jobApiService.fetchJobsFromApi()`
3. **Parse XML/JSON** → `jobApiService.parseXMLResponse()`
4. **Create Log** → `ImportLog.create()`
5. **Queue Jobs** → `addJobsToQueue()`
6. **Process Jobs** → `jobProcessor.processJob()` (via worker)
7. **Upsert to DB** → `Job.findOneAndUpdate()` with upsert
8. **Update Log** → `ImportLog.findByIdAndUpdate()`

## Key Design Decisions

1. **Queue-Based Processing**: Uses Redis + BullMQ for scalable background processing
2. **Atomic Upserts**: Uses `findOneAndUpdate` with upsert for thread-safe operations
3. **Batch Processing**: Jobs added to queue in configurable batches
4. **Retry Logic**: Exponential backoff for failed jobs
5. **Comprehensive Logging**: Every import operation is tracked in ImportLog collection
6. **Modular Architecture**: Clear separation between services, routes, and models

