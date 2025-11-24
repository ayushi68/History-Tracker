import { schedule, ScheduledTask } from 'node-cron';
import { importService } from '../services/importService';

export class CronScheduler {
  private cronJob: ScheduledTask | null = null;

  /**
   * Starts the cron scheduler
   */
  start(): void {
    // Check ENV
    if (process.env.ENABLE_CRON === 'false') {
      console.log('⏸️  Cron scheduler is disabled');
      return;
    }

    const schedulePattern = process.env.CRON_SCHEDULE || '0 * * * *'; // default every hour

    console.log(`⏰ Starting cron scheduler with schedule: ${schedulePattern}`);

    // Create cron job
    this.cronJob = schedule(
      schedulePattern,
      async () => {
        console.log('🔄 Cron job triggered - Starting scheduled import');
        try {
          await importService.importJobsFromAllSources();
          console.log('✅ Scheduled import completed');
        } catch (err: any) {
          console.error('❌ Scheduled import failed:', err.message);
        }
      },
      {
        timezone: 'UTC', // Valid option
      }
    );

    console.log('✅ Cron scheduler started');
  }

  /**
   * Stops the cron scheduler
   */
  stop(): void {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
      console.log('⏹️  Cron scheduler stopped');
    }
  }

  /**
   * Manually trigger cron
   */
  async triggerNow(): Promise<void> {
    console.log('🔧 Manually triggering import');
    await importService.importJobsFromAllSources();
  }
}

export const cronScheduler = new CronScheduler();
