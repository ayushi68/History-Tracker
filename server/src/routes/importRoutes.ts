import { Router, Request, Response } from 'express';
import { importService } from '../services/importService';
import { getQueueStats } from '../queues/jobQueue';

const router = Router();

/**
 * GET /api/import
 * Get available import endpoints
 */
router.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Job Import API',
    endpoints: {
      trigger: 'POST /api/import/trigger - Trigger import from all sources',
      triggerCustom: 'POST /api/import/trigger-custom - Trigger import from custom URLs',
      queueStats: 'GET /api/import/queue-stats - Get queue statistics',
      sources: 'GET /api/import/sources - Get all configured API sources',
    },
  });
});

/**
 * POST /api/import/trigger
 * Manually trigger import from all sources
 */
router.post('/trigger', async (req: Request, res: Response) => {
  try {
    const results = await importService.importJobsFromAllSources();
    res.json({
      success: true,
      message: 'Import triggered successfully',
      results,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/import/trigger-custom
 * Trigger import from custom URLs
 */
router.post('/trigger-custom', async (req: Request, res: Response) => {
  try {
    const { urls } = req.body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'URLs array is required',
      });
    }

    const results = await importService.importJobsFromCustomSources(urls);
    res.json({
      success: true,
      message: 'Custom import triggered successfully',
      results,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/import/queue-stats
 * Get queue statistics
 */
router.get('/queue-stats', async (req: Request, res: Response) => {
  try {
    const stats = await getQueueStats();
    res.json({
      success: true,
      stats,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/import/sources
 * Get all configured API sources
 */
router.get('/sources', async (req: Request, res: Response) => {
  try {
    const sources = importService.getApiUrls();
    res.json({
      success: true,
      sources,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;

