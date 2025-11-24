import { jobApiService, JobApiResponse } from './jobApiService';
import { addJobsToQueue } from '../queues/jobQueue';
import { ImportLog } from '../models/ImportLog';
import { jobProcessor } from './jobProcessor';

export interface ImportResult {
  success: boolean;
  importLogId: string;
  totalFetched: number;
  error?: string;
}

export class ImportService {
  private readonly jobApiUrls = [
    'https://jobicy.com/?feed=job_feed',
    'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
    'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
    'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
    'https://jobicy.com/?feed=job_feed&job_categories=data-science',
    'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
    'https://jobicy.com/?feed=job_feed&job_categories=business',
    'https://jobicy.com/?feed=job_feed&job_categories=management',
    'https://www.higheredjobs.com/rss/articleFeed.cfm',
  ];

  /**
   * Imports jobs from a single API source
   */
  async importJobsFromSource(sourceUrl: string): Promise<ImportResult> {
    const startTime = Date.now();
    let importLog: any = null;

    try {
      // Create import log entry
      const fileName = this.extractFileName(sourceUrl);
      importLog = await ImportLog.create({
        fileName,
        sourceUrl,
        timestamp: new Date(),
        totalFetched: 0,
        totalImported: 0,
        newJobs: 0,
        updatedJobs: 0,
        failedJobs: 0,
        failedJobsDetails: [],
        status: 'processing',
      });

      console.log(`🚀 Starting import for: ${sourceUrl}`);
      console.log(`📝 Import log ID: ${importLog._id}`);

      // Fetch jobs from API
      const apiResponse = await jobApiService.fetchJobsFromApi(sourceUrl);
      const jobs = apiResponse.items;

      // Update total fetched
      await ImportLog.findByIdAndUpdate(importLog._id, {
        totalFetched: jobs.length,
      });

      if (jobs.length === 0) {
        await jobProcessor.finalizeImportLog(
          importLog._id.toString(),
          'completed',
          undefined,
          Date.now() - startTime
        );
        return {
          success: true,
          importLogId: importLog._id.toString(),
          totalFetched: 0,
        };
      }

      // Add jobs to queue for processing
      await addJobsToQueue(jobs, sourceUrl, importLog._id.toString());

      // Note: We don't wait for all jobs to complete here
      // The queue will process them asynchronously
      // The import log will be updated by the worker

      return {
        success: true,
        importLogId: importLog._id.toString(),
        totalFetched: jobs.length,
      };
    } catch (error: any) {
      console.error('❌ Import error:', error.message);

      if (importLog) {
        await jobProcessor.finalizeImportLog(
          importLog._id.toString(),
          'failed',
          error.message,
          Date.now() - startTime
        );
      }

      return {
        success: false,
        importLogId: importLog?._id?.toString() || '',
        totalFetched: 0,
        error: error.message,
      };
    }
  }

  /**
   * Imports jobs from all configured API sources
   */
  async importJobsFromAllSources(): Promise<ImportResult[]> {
    console.log(`🚀 Starting import from ${this.jobApiUrls.length} sources`);
    const results: ImportResult[] = [];

    for (const url of this.jobApiUrls) {
      try {
        const result = await this.importJobsFromSource(url);
        results.push(result);
        
        // Add a small delay between sources to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error: any) {
        console.error(`❌ Failed to import from ${url}:`, error.message);
        results.push({
          success: false,
          importLogId: '',
          totalFetched: 0,
          error: error.message,
        });
      }
    }

    return results;
  }

  /**
   * Imports jobs from custom API URLs
   */
  async importJobsFromCustomSources(urls: string[]): Promise<ImportResult[]> {
    const results: ImportResult[] = [];

    for (const url of urls) {
      try {
        const result = await this.importJobsFromSource(url);
        results.push(result);
      } catch (error: any) {
        console.error(`❌ Failed to import from ${url}:`, error.message);
        results.push({
          success: false,
          importLogId: '',
          totalFetched: 0,
          error: error.message,
        });
      }
    }

    return results;
  }

  /**
   * Extracts a readable filename from URL
   */
  private extractFileName(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const searchParams = urlObj.searchParams.toString();
      
      if (pathname && pathname !== '/') {
        return pathname.split('/').pop() || url;
      }
      
      if (searchParams) {
        return `${urlObj.hostname}?${searchParams}`;
      }
      
      return urlObj.hostname || url;
    } catch {
      return url;
    }
  }

  /**
   * Gets all configured API URLs
   */
  getApiUrls(): string[] {
    return [...this.jobApiUrls];
  }
}

export const importService = new ImportService();

