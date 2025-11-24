'use client';

import { useState, useEffect } from 'react';
import {
  getImportHistory,
  getSummaryStats,
  getQueueStats,
  triggerImport,
  deleteImportLog,
  ImportLog,
} from '../lib/api';
import { format } from 'date-fns';
import './globals.css';

export default function Home() {
  const [importHistory, setImportHistory] = useState<ImportLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [summaryStats, setSummaryStats] = useState<any>(null);
  const [queueStats, setQueueStats] = useState<any>(null);
  const [filterSourceUrl, setFilterSourceUrl] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [historyResponse, statsResponse, queueResponse] = await Promise.all([
        getImportHistory(page, 20, filterSourceUrl || undefined, filterStatus || undefined),
        getSummaryStats(),
        getQueueStats(),
      ]);

      setImportHistory(historyResponse.data);
      setTotalPages(historyResponse.pagination.pages);
      setSummaryStats(statsResponse.stats);
      setQueueStats(queueResponse.stats);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to load data: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, filterSourceUrl, filterStatus]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!importing) {
        loadData();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [importing, page, filterSourceUrl, filterStatus]);

  const handleTriggerImport = async () => {
    try {
      setImporting(true);
      setMessage(null);
      const response = await triggerImport();
      setMessage({ type: 'success', text: response.message || 'Import triggered successfully' });
      // Reload data after a short delay
      setTimeout(() => {
        loadData();
      }, 2000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to trigger import: ${error.message}` });
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this import log? This action cannot be undone.')) {
      return;
    }

    try {
      setDeletingId(id);
      await deleteImportLog(id);
      setMessage({ type: 'success', text: 'Import log deleted successfully' });
      // Reload data to reflect the deletion
      loadData();
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to delete import log: ${error.message}` });
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { class: string; label: string }> = {
      completed: { class: 'badge-success', label: 'Completed' },
      processing: { class: 'badge-processing', label: 'Processing' },
      failed: { class: 'badge-danger', label: 'Failed' },
    };
    const badge = badges[status] || { class: 'badge-info', label: status };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: '24px', fontSize: '32px', fontWeight: '700' }}>
        Job Importer System
      </h1>

      {message && (
        <div className={message.type === 'success' ? 'success' : 'error'}>
          {message.text}
        </div>
      )}

      {/* Summary Stats */}
      {summaryStats && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Imports</h3>
            <div className="value">{summaryStats.totalImports}</div>
          </div>
          <div className="stat-card">
            <h3>Total Jobs</h3>
            <div className="value">{summaryStats.totalJobs}</div>
          </div>
          <div className="stat-card">
            <h3>New Jobs</h3>
            <div className="value">{summaryStats.newJobs}</div>
          </div>
          <div className="stat-card">
            <h3>Updated Jobs</h3>
            <div className="value">{summaryStats.updatedJobs}</div>
          </div>
          <div className="stat-card">
            <h3>Failed Jobs</h3>
            <div className="value">{summaryStats.failedJobs}</div>
          </div>
        </div>
      )}

      {/* Queue Stats */}
      {queueStats && (
        <div className="card">
          <h2 style={{ marginBottom: '16px' }}>Queue Statistics</h2>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <div>
              <strong>Waiting:</strong> {queueStats.waiting}
            </div>
            <div>
              <strong>Active:</strong> {queueStats.active}
            </div>
            <div>
              <strong>Completed:</strong> {queueStats.completed}
            </div>
            <div>
              <strong>Failed:</strong> {queueStats.failed}
            </div>
            <div>
              <strong>Total:</strong> {queueStats.total}
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Import History</h2>
          <button
            className="btn btn-primary"
            onClick={handleTriggerImport}
            disabled={importing}
          >
            {importing ? 'Importing...' : 'Trigger Import'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="filter-bar">
          <input
            type="text"
            placeholder="Filter by source URL..."
            value={filterSourceUrl}
            onChange={(e) => {
              setFilterSourceUrl(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
          <button className="btn btn-secondary" onClick={() => loadData()}>
            Refresh
          </button>
        </div>
      </div>

      {/* Import History Table */}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : importHistory.length === 0 ? (
          <div className="loading">No import history found</div>
        ) : (
          <>
            <table className="table">
              <thead>
                <tr>
                  <th>File Name (URL)</th>
                  <th>Timestamp</th>
                  <th>Total</th>
                  <th>New</th>
                  <th>Updated</th>
                  <th>Failed</th>
                  <th>Status</th>
                  <th>Duration</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {importHistory.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <div style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.fileName}
                      </div>
                    </td>
                    <td>{format(new Date(log.timestamp), 'MMM dd, yyyy HH:mm:ss')}</td>
                    <td>{log.totalFetched}</td>
                    <td>
                      <span className="badge badge-success">{log.newJobs}</span>
                    </td>
                    <td>
                      <span className="badge badge-info">{log.updatedJobs}</span>
                    </td>
                    <td>
                      {log.failedJobs > 0 ? (
                        <span className="badge badge-danger">{log.failedJobs}</span>
                      ) : (
                        <span>0</span>
                      )}
                    </td>
                    <td>{getStatusBadge(log.status)}</td>
                    <td>
                      {log.duration
                        ? `${(log.duration / 1000).toFixed(2)}s`
                        : '-'}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDelete(log._id)}
                        disabled={deletingId === log._id}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        {deletingId === log._id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="pagination">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

