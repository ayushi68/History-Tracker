# System Architecture

## Overview

The Job Importer System is a scalable, queue-based job processing system designed to handle large-scale data imports from multiple external API sources. The architecture follows a microservices-ready design with clear separation of concerns.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client (Next.js)                        │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Import History UI / Queue Stats / Trigger Controls      │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP/REST
┌────────────────────────────┴────────────────────────────────────┐
│                    Server (Express/Node.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │ Import API   │  │ History API  │  │ Cron Scheduler│        │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘        │
│         │                  │                  │                 │
│  ┌──────┴──────────────────┴──────────────────┴───────┐        │
│  │            Import Service                          │        │
│  └──────┬──────────────────────────────────────────────┘        │
│         │                                                       │
│  ┌──────┴──────────┐  ┌──────────────────────┐                │
│  │ Job API Service │  │   Job Queue (BullMQ)  │                │
│  │ (XML/JSON Parse)│  └──────────┬───────────┘                │
│  └─────────────────┘             │                             │
└──────────────────────────────────┼─────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
            ┌───────▼────────┐            ┌────────▼────────┐
            │  Redis Queue   │            │  Worker Process │
            │  (Job Storage)  │            │  (Concurrency)  │
            └────────────────┘            └────────┬────────┘
                                                    │
                                    ┌───────────────┴───────────────┐
                                    │                               │
                            ┌───────▼────────┐            ┌─────────▼────────┐
                            │ Job Processor │            │  Import Log      │
                            │ (Upsert Logic)│            │  (Tracking)      │
                            └───────┬───────┘            └──────────────────┘
                                    │
                            ┌───────▼────────┐
                            │   MongoDB      │
                            │  (Jobs & Logs) │
                            └────────────────┘
```

## Component Architecture

### 1. Client Layer (Next.js)

**Purpose**: User interface for monitoring and controlling imports

**Components**:
- **Import History Screen**: Displays all import operations with filtering and pagination
- **Queue Statistics**: Real-time queue status monitoring
- **Import Controls**: Manual trigger for imports
- **Summary Dashboard**: Overall statistics

**Technology Stack**:
- Next.js 14 (App Router)
- React 18
- TypeScript
- Axios for API calls

### 2. Server Layer (Express/Node.js)

**Purpose**: API server handling import operations and data management

#### 2.1 API Routes

**Import Routes** (`/api/import`):
- `POST /trigger`: Trigger import from all sources
- `POST /trigger-custom`: Trigger import from custom URLs
- `GET /queue-stats`: Get queue statistics
- `GET /sources`: Get configured API sources

**History Routes** (`/api/history`):
- `GET /`: Get import history with pagination
- `GET /:id`: Get specific import log
- `GET /stats/summary`: Get summary statistics

#### 2.2 Services

**JobApiService**:
- Fetches jobs from external APIs
- Handles XML to JSON conversion
- Normalizes data from different feed formats
- Supports multiple API sources

**ImportService**:
- Orchestrates the import process
- Creates import log entries
- Manages batch processing
- Handles errors and retries

**JobProcessor**:
- Processes individual job items
- Implements upsert logic (findOneAndUpdate)
- Generates unique external IDs
- Updates import logs

#### 2.3 Queue System (BullMQ)

**Queue Configuration**:
- Queue name: `job-import`
- Connection: Redis
- Concurrency: Configurable (default: 5)
- Retry: Exponential backoff (max 3 attempts)
- Batch size: Configurable (default: 100)

**Worker Process**:
- Processes jobs concurrently
- Updates import logs in real-time
- Handles failures gracefully
- Implements rate limiting

#### 2.4 Scheduler

**CronScheduler**:
- Runs hourly imports (configurable)
- Can be enabled/disabled via environment variable
- Supports custom cron expressions

### 3. Data Layer

#### 3.1 MongoDB Collections

**Jobs Collection**:
- Stores all imported jobs
- Compound unique index: `(sourceUrl, externalId)`
- Text indexes for search: `title`, `description`, `company`
- Efficient upsert operations

**Import Logs Collection**:
- Tracks all import operations
- Stores statistics: total, new, updated, failed
- Failed job details with error reasons
- Indexed by timestamp and sourceUrl

#### 3.2 Redis

**Purpose**: Queue storage and job management

**Usage**:
- Job queue storage
- Job state management
- Rate limiting
- Retry scheduling

## Data Flow

### Import Flow

1. **Trigger**: User triggers import via API or cron scheduler
2. **Fetch**: JobApiService fetches jobs from external APIs
3. **Parse**: XML/JSON parsing and normalization
4. **Log Creation**: Import log entry created with status "processing"
5. **Queue**: Jobs added to Redis queue in batches
6. **Processing**: Workers process jobs concurrently
7. **Upsert**: Each job is upserted to MongoDB
8. **Log Update**: Import log updated with results
9. **Completion**: Import log status updated to "completed" or "failed"

### Upsert Logic

```typescript
// Atomic upsert operation
Job.findOneAndUpdate(
  { sourceUrl, externalId },
  { $set: jobData },
  { upsert: true, new: true }
)
```

**Benefits**:
- Prevents duplicates
- Efficient updates
- Atomic operations
- No race conditions

## Scalability Considerations

### Horizontal Scaling

1. **Multiple Workers**: Can run multiple worker processes
2. **Queue Distribution**: Redis distributes jobs across workers
3. **Database Sharding**: MongoDB can be sharded by sourceUrl
4. **Load Balancing**: API server can be load balanced

### Performance Optimizations

1. **Batch Processing**: Jobs added in batches to reduce Redis overhead
2. **Indexes**: Strategic indexes for efficient queries
3. **Connection Pooling**: MongoDB and Redis connection pooling
4. **Rate Limiting**: Queue rate limiting to prevent overload

### Handling Large Scale (1M+ Records)

1. **Streaming**: Can be extended to stream large datasets
2. **Pagination**: API responses paginated
3. **Batch Size**: Configurable batch sizes
4. **Concurrency Control**: Configurable worker concurrency
5. **Memory Management**: Efficient memory usage in workers

## Error Handling

### Retry Strategy

- **Exponential Backoff**: Delays increase exponentially
- **Max Attempts**: Configurable (default: 3)
- **Error Categorization**: Errors categorized for better tracking

### Failure Tracking

- **Failed Jobs**: Tracked in import logs
- **Error Details**: Error messages and reasons stored
- **Status Updates**: Real-time status updates

## Security Considerations

1. **Input Validation**: All inputs validated
2. **Error Messages**: Sanitized error messages
3. **Rate Limiting**: API rate limiting
4. **Environment Variables**: Sensitive data in environment variables

## Monitoring & Observability

1. **Queue Statistics**: Real-time queue metrics
2. **Import Logs**: Complete audit trail
3. **Health Checks**: Server health endpoints
4. **Error Logging**: Comprehensive error logging

## Future Enhancements

1. **Real-time Updates**: WebSocket/SSE for real-time updates
2. **Job Search**: Full-text search capabilities
3. **Analytics**: Advanced analytics and reporting
4. **Microservices**: Split into microservices
5. **Event Sourcing**: Event-driven architecture
6. **Caching**: Redis caching for frequently accessed data

## Technology Decisions

### Why BullMQ over Bull?

- Better TypeScript support
- Improved performance
- Better Redis connection handling
- Active maintenance

### Why Express over NestJS?

- Simpler for this use case
- Faster development
- Less boilerplate
- Easier to understand

### Why MongoDB?

- Flexible schema for job data
- Efficient upsert operations
- Good for document-based data
- Easy horizontal scaling

### Why Redis?

- Industry standard for queues
- High performance
- Reliable job storage
- Good for rate limiting

## Deployment Architecture

### Development
```
Local MongoDB + Local Redis + Local Server + Local Client
```

### Production
```
MongoDB Atlas + Redis Cloud + Server (Render/Railway) + Client (Vercel)
```

## Conclusion

This architecture provides:
- **Scalability**: Can handle millions of records
- **Reliability**: Retry logic and error handling
- **Maintainability**: Clear separation of concerns
- **Observability**: Complete tracking and monitoring
- **Flexibility**: Easy to extend and modify

