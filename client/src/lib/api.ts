import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface ImportLog {
  _id: string;
  fileName: string;
  sourceUrl: string;
  timestamp: string;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failedJobsDetails: Array<{
    jobId?: string;
    error: string;
    reason: string;
  }>;
  status: 'processing' | 'completed' | 'failed';
  error?: string;
  duration?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ImportHistoryResponse {
  success: boolean;
  data: ImportLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface QueueStats {
  success: boolean;
  stats: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
    total: number;
  };
}

export interface SummaryStats {
  success: boolean;
  stats: {
    totalImports: number;
    totalJobs: number;
    newJobs: number;
    updatedJobs: number;
    failedJobs: number;
  };
}

// Import History API
export const getImportHistory = async (
  page: number = 1,
  limit: number = 20,
  sourceUrl?: string,
  status?: string
): Promise<ImportHistoryResponse> => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  
  if (sourceUrl) params.append('sourceUrl', sourceUrl);
  if (status) params.append('status', status);

  const response = await apiClient.get(`/api/history?${params.toString()}`);
  return response.data;
};

export const getImportLogById = async (id: string): Promise<{ success: boolean; data: ImportLog }> => {
  const response = await apiClient.get(`/api/history/${id}`);
  return response.data;
};

export const getSummaryStats = async (): Promise<SummaryStats> => {
  const response = await apiClient.get('/api/history/stats/summary');
  return response.data;
};

// Import API
export const triggerImport = async (): Promise<{ success: boolean; message: string; results: any[] }> => {
  const response = await apiClient.post('/api/import/trigger');
  return response.data;
};

export const triggerCustomImport = async (urls: string[]): Promise<{ success: boolean; message: string; results: any[] }> => {
  const response = await apiClient.post('/api/import/trigger-custom', { urls });
  return response.data;
};

export const getQueueStats = async (): Promise<QueueStats> => {
  const response = await apiClient.get('/api/import/queue-stats');
  return response.data;
};

export const getImportSources = async (): Promise<{ success: boolean; sources: string[] }> => {
  const response = await apiClient.get('/api/import/sources');
  return response.data;
};

export const deleteImportLog = async (id: string): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.delete(`/api/history/${id}`);
  return response.data;
};

