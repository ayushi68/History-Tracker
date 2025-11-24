import mongoose, { Schema, Document } from 'mongoose';

export interface IFailedJob {
  jobId?: string;
  error: string;
  reason: string;
}

export interface IImportLog extends Document {
  fileName: string;
  sourceUrl: string;
  timestamp: Date;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failedJobsDetails: IFailedJob[];
  status: 'processing' | 'completed' | 'failed';
  error?: string;
  duration?: number; // in milliseconds
  createdAt: Date;
  updatedAt: Date;
}

const FailedJobSchema: Schema = new Schema(
  {
    jobId: String,
    error: String,
    reason: String,
  },
  { _id: false }
);

const ImportLogSchema: Schema = new Schema(
  {
    fileName: {
      type: String,
      required: true,
      index: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      index: true,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    totalFetched: {
      type: Number,
      required: true,
      default: 0,
    },
    totalImported: {
      type: Number,
      required: true,
      default: 0,
    },
    newJobs: {
      type: Number,
      required: true,
      default: 0,
    },
    updatedJobs: {
      type: Number,
      required: true,
      default: 0,
    },
    failedJobs: {
      type: Number,
      required: true,
      default: 0,
    },
    failedJobsDetails: {
      type: [FailedJobSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['processing', 'completed', 'failed'],
      default: 'processing',
      index: true,
    },
    error: {
      type: String,
    },
    duration: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient querying
ImportLogSchema.index({ timestamp: -1 });
ImportLogSchema.index({ sourceUrl: 1, timestamp: -1 });

export const ImportLog = mongoose.model<IImportLog>('ImportLog', ImportLogSchema, 'import_logs');

