import { Router, Request, Response } from 'express';
import { ImportLog } from '../models/ImportLog';

const router = Router();

/**
 * GET /api/history
 * Get import history with pagination and filtering
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const sourceUrl = req.query.sourceUrl as string;
    const status = req.query.status as string;

    // Build filter
    const filter: any = {};
    if (sourceUrl) {
      filter.sourceUrl = sourceUrl;
    }
    if (status) {
      filter.status = status;
    }

    // Get total count
    const total = await ImportLog.countDocuments(filter);

    // Get import logs
    const logs = await ImportLog.find(filter)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.json({
      success: true,
      data: logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/history/:id
 * Get a specific import log by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const log = await ImportLog.findById(req.params.id).lean();

    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Import log not found',
      });
    }

    res.json({
      success: true,
      data: log,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/history/stats/summary
 * Get summary statistics
 */
router.get('/stats/summary', async (req: Request, res: Response) => {
  try {
    const [totalImports, totalJobs, newJobs, updatedJobs, failedJobs] = await Promise.all([
      ImportLog.countDocuments(),
      ImportLog.aggregate([
        { $group: { _id: null, total: { $sum: '$totalImported' } } },
      ]),
      ImportLog.aggregate([
        { $group: { _id: null, total: { $sum: '$newJobs' } } },
      ]),
      ImportLog.aggregate([
        { $group: { _id: null, total: { $sum: '$updatedJobs' } } },
      ]),
      ImportLog.aggregate([
        { $group: { _id: null, total: { $sum: '$failedJobs' } } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalImports,
        totalJobs: totalJobs[0]?.total || 0,
        newJobs: newJobs[0]?.total || 0,
        updatedJobs: updatedJobs[0]?.total || 0,
        failedJobs: failedJobs[0]?.total || 0,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * DELETE /api/history/:id
 * Delete a specific import log by ID
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const log = await ImportLog.findByIdAndDelete(req.params.id);

    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Import log not found',
      });
    }

    res.json({
      success: true,
      message: 'Import log deleted successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;

