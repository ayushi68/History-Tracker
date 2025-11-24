import { Job as BullJob } from 'bullmq';
import { Job, IJob } from '../models/Job';
import { ImportLog, IFailedJob } from '../models/ImportLog';
import { JobFeedItem } from './jobApiService';
import { retryWithBackoff } from '../utils/errorHandler';

export interface ProcessJobData {
  jobItem: JobFeedItem;
  sourceUrl: string;
  importLogId: string;
}

export interface ProcessJobResult {
  success: boolean;
  isNew: boolean;
  jobId?: string;
  error?: string;
  reason?: string;
}

export class JobProcessor {
  /**
   * Processes a single job item and upserts it to MongoDB
   */
  async processJob(data: ProcessJobData): Promise<ProcessJobResult> {
    const { jobItem, sourceUrl, importLogId } = data;

    try {
      // Generate external ID from guid or URL
      const externalId = this.generateExternalId(jobItem, sourceUrl);

      // Validate required fields
      if (!jobItem.title || !externalId) {
        return {
          success: false,
          isNew: false,
          error: 'Missing required fields',
          reason: 'Title or external ID is missing',
        };
      }

      // Prepare job data
      const jobData = {
        title: jobItem.title.trim(),
        description: jobItem.description?.trim() || '',
        company: jobItem.company?.trim() || '',
        location: jobItem.location?.trim() || '',
        salary: jobItem.salary?.trim() || '',
        category: jobItem.category?.trim() || '',
        jobType: jobItem.jobType?.trim() || '',
        region: jobItem.region?.trim() || '',
        url: jobItem.url?.trim() || '',
        sourceUrl: sourceUrl,
        externalId: externalId,
        publishedDate: jobItem.pubDate ? new Date(jobItem.pubDate) : undefined,
      };

      // Upsert job using findOneAndUpdate for atomic operation with retry
      const existingJob = await retryWithBackoff(
        () => Job.findOne({
          sourceUrl: sourceUrl,
          externalId: externalId,
        }),
        3,
        1000
      );

      const isNew = !existingJob;

      const updatedJob = await retryWithBackoff(
        () => Job.findOneAndUpdate(
          { sourceUrl: sourceUrl, externalId: externalId },
          { $set: jobData },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        ),
        3,
        1000
      );

      return {
        success: true,
        isNew: isNew,
        jobId: updatedJob._id.toString(),
      };
    } catch (error: any) {
      console.error('Error processing job:', error.message);
      return {
        success: false,
        isNew: false,
        error: error.message,
        reason: this.categorizeError(error),
      };
    }
  }

  /**
   * Generates a unique external ID for a job item
   */
  private generateExternalId(jobItem: JobFeedItem, sourceUrl: string): string {
    // Use guid if available
    if (jobItem.guid) {
      return jobItem.guid.toString();
    }

    // Use URL if available
    if (jobItem.url) {
      try {
        const url = new URL(jobItem.url);
        return url.pathname + url.search;
      } catch {
        return jobItem.url;
      }
    }

    // Fallback: generate from title and source
    const titleHash = this.simpleHash(jobItem.title || '');
    const sourceHash = this.simpleHash(sourceUrl);
    return `${sourceHash}_${titleHash}`;
  }

  /**
   * Simple hash function for generating IDs
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Categorizes error for better tracking
   */
  private categorizeError(error: any): string {
    if (error.name === 'ValidationError') {
      return 'Validation Error';
    }
    if (error.code === 11000) {
      return 'Duplicate Key Error';
    }
    if (error.message?.includes('connection')) {
      return 'Database Connection Error';
    }
    if (error.message?.includes('timeout')) {
      return 'Timeout Error';
    }
    return 'Unknown Error';
  }

  /**
   * Updates import log with job processing result
   */
  async updateImportLog(
    importLogId: string,
    result: ProcessJobResult
  ): Promise<void> {
    try {
      const update: any = {};

      if (result.success) {
        update.$inc = {
          totalImported: 1,
          [result.isNew ? 'newJobs' : 'updatedJobs']: 1,
        };
      } else {
        update.$inc = {
          failedJobs: 1,
        };
        update.$push = {
          failedJobsDetails: {
            jobId: result.jobId,
            error: result.error || 'Unknown error',
            reason: result.reason || 'Unknown reason',
          } as IFailedJob,
        };
      }

      await ImportLog.findByIdAndUpdate(importLogId, update);
    } catch (error: any) {
      console.error('Error updating import log:', error.message);
    }
  }

  /**
   * Finalizes import log after all jobs are processed
   */
  async finalizeImportLog(
    importLogId: string,
    status: 'completed' | 'failed',
    error?: string,
    duration?: number
  ): Promise<void> {
    try {
      await ImportLog.findByIdAndUpdate(importLogId, {
        status,
        error,
        duration,
        updatedAt: new Date(),
      });
    } catch (error: any) {
      console.error('Error finalizing import log:', error.message);
    }
  }
}

export const jobProcessor = new JobProcessor();

