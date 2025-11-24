import { Queue, Worker, QueueEvents } from 'bullmq';
import { getRedisConnection } from '../config/redis';
import { jobProcessor } from '../services/jobProcessor';

// Track job counts
const importLogJobCounts = new Map<string, { total: number; completed: number; failed: number; startTime: number }>();

export interface JobQueueData {
  jobItem: any;
  sourceUrl: string;
  importLogId: string;
}

/**
 * QUEUE (producer)
 */
export const jobQueue = new Queue<JobQueueData>('job-import', {
  connection: getRedisConnection(),
  defaultJobOptions: {
    attempts: parseInt(process.env.MAX_RETRY_ATTEMPTS || '3', 10),
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 3600, count: 1000 },
    removeOnFail: { age: 86400 },
  },
});

/**
 * QUEUE EVENTS
 */
export const jobQueueEvents = new QueueEvents('job-import', {
  connection: getRedisConnection(),
});

/**
 * WORKER
 */
const concurrency = parseInt(process.env.MAX_CONCURRENCY || '5', 10);

export const jobWorker = new Worker<JobQueueData>(
  'job-import',
  async (job) => {
    const { jobItem, sourceUrl, importLogId } = job.data;

    console.log(`🔄 Processing job: ${jobItem.title?.substring(0, 50)}...`);

    const result = await jobProcessor.processJob({
      jobItem,
      sourceUrl,
      importLogId,
    });

    // Update import log
    await jobProcessor.updateImportLog(importLogId, result);

    if (!result.success) {
      throw new Error(result.error || 'Job processing failed');
    }

    return result;
  },
  {
    connection: getRedisConnection(),
    concurrency,
    limiter: {
      max: 100,
      duration: 1000,
    },
  }
);

/**
 * Worker Events
 */
jobWorker.on('completed', async (job) => {
  console.log(`✅ Job completed: ${job.id}`);
  if (job.data?.importLogId) {
    await handleJobCompletion(job.data.importLogId, 'completed');
  }
});

jobWorker.on('failed', async (job, err) => {
  console.error(`❌ Job failed: ${job?.id}`, err.message);
  if (job?.data?.importLogId) {
    await handleJobCompletion(job.data.importLogId, 'failed');
  }
});

/**
 * Track job completion
 */
async function handleJobCompletion(importLogId: string, status: 'completed' | 'failed') {
  const tracking = importLogJobCounts.get(importLogId);
  if (!tracking) return;

  if (status === 'completed') tracking.completed++;
  else tracking.failed++;

  const totalProcessed = tracking.completed + tracking.failed;

  if (totalProcessed >= tracking.total) {
    const duration = Date.now() - tracking.startTime;
    await jobProcessor.finalizeImportLog(importLogId, 'completed', undefined, duration);
    importLogJobCounts.delete(importLogId);

    console.log(`🏁 Import log ${importLogId} finished: ${tracking.completed} completed, ${tracking.failed} failed`);
  }
}

/**
 * Add jobs in batches
 */
export async function addJobsToQueue(jobs: any[], sourceUrl: string, importLogId: string) {
  if (jobs.length === 0) {
    console.log(`⚠️ No jobs for import log ${importLogId}`);
    return;
  }

  try {
    const batchSize = parseInt(process.env.JOB_BATCH_SIZE || '100', 10);

    // Setup tracker
    if (!importLogJobCounts.has(importLogId)) {
      importLogJobCounts.set(importLogId, {
        total: jobs.length,
        completed: 0,
        failed: 0,
        startTime: Date.now(),
      });
    }

    for (let i = 0; i < jobs.length; i += batchSize) {
      const batch = jobs.slice(i, i + batchSize);

      await jobQueue.addBulk(
        batch.map((jobItem) => ({
          name: 'process-job',
          data: { jobItem, sourceUrl, importLogId },
        }))
      );

      console.log(`📦 Added batch ${Math.floor(i / batchSize) + 1}: ${batch.length} jobs`);
    }
  } catch (error: any) {
    console.error(`❌ Failed to add jobs to queue for import log ${importLogId}:`, error.message);
    throw new Error(`Queue error: ${error.message}`);
  }
}

/**
 * Queue Stats
 */
export async function getQueueStats() {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    jobQueue.getWaitingCount(),
    jobQueue.getActiveCount(),
    jobQueue.getCompletedCount(),
    jobQueue.getFailedCount(),
    jobQueue.getDelayedCount(),
  ]);

  return {
    waiting,
    active,
    completed,
    failed,
    delayed,
    total: waiting + active + completed + failed + delayed,
  };
}
