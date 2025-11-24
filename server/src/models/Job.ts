import mongoose, { Schema, Document } from 'mongoose';

export interface IJob extends Document {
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

const JobSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: true,
      index: true,
    },
    description: {
      type: String,
    },
    company: {
      type: String,
      index: true,
    },
    location: {
      type: String,
    },
    salary: {
      type: String,
    },
    category: {
      type: String,
      index: true,
    },
    jobType: {
      type: String,
    },
    region: {
      type: String,
    },
    url: {
      type: String,
    },
    sourceUrl: {
      type: String,
      required: true,
      index: true,
    },
    externalId: {
      type: String,
      required: true,
    },
    publishedDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient upsert operations
JobSchema.index({ sourceUrl: 1, externalId: 1 }, { unique: true });

// Text index for search capabilities
JobSchema.index({ title: 'text', description: 'text', company: 'text' });

export const Job = mongoose.model<IJob>('Job', JobSchema);

