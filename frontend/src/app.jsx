import { useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8081/api/requests';
export default function App() {
  const [role, setRole] = useState('Employee');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Employee form state
  const [employeeName, setEmployeeName] = useState('');
  const [systemName, setSystemName] = useState('GitHub');
  const [reason, setReason] = useState('');

  // Manager & Filter state
  const [managerName, setManagerName] = useState('Manager1');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Audit history & AI risk state
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [riskRatings, setRiskRatings] = useState({});

  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error('Failed to fetch requests');
      const data = await res.json();
      setRequests(data);
      setError('');
    } catch {
      setError('Cannot connect to Spring Boot backend on http://localhost:8080. Ensure AccessflowApplication is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!employeeName.trim() || !reason.trim()) {
      setError('Please enter both your name and business justification.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeName: employeeName.trim(),
          systemName,
          reason: reason.trim(),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned ${res.status}`);
      }
      const created = await res.json();
      setEmployeeName('');
      setSystemName('GitHub');
      setReason('');
      await fetchRequests();
      showToast(`Request #${created.id || ''} for ${created.systemName || systemName} submitted! Switch to Manager role to review.`);
    } catch (err) {
      setError(err.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id) => {
    setError('');
    try {
      const res = await fetch(`${API_BASE}/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ managerName: managerName.trim() || 'Manager1' }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to approve request');
      }
      await fetchRequests();
      if (selectedHistoryId === id) fetchHistory(id);
      showToast(`Request #${id} approved by ${managerName.trim() || 'Manager1'}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRejectSubmit = async (id) => {
    if (!rejectionReason.trim()) {
      setError('Rejection reason is mandatory before rejecting a request.');
      return;
    }
    setError('');
    try {
      const res = await fetch(`${API_BASE}/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          managerName: managerName.trim() || 'Manager1',
          rejectionReason: rejectionReason.trim(),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to reject request');
      }
      setRejectingId(null);
      setRejectionReason('');
      await fetchRequests();
      if (selectedHistoryId === id) fetchHistory(id);
      showToast(`Request #${id} rejected and logged in audit history.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchHistory = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/${id}/history`);
      const data = await res.json();
      setSelectedHistoryId(id);
      setHistoryItems(data);
    } catch {
      setError('Failed to load audit history.');
    }
  };

  const evaluateRisk = (req) => {
    const text = `${req.systemName} ${req.reason}`.toLowerCase();
    let rating = {
      level: 'LOW RISK',
      note: 'Standard team collaboration tool with minimal security impact.',
    };

    if (
      req.systemName === 'AWS' ||
      text.includes('admin') ||
      text.includes('prod') ||
      text.includes('production') ||
      text.includes('root')
    ) {
      rating = {
        level: 'HIGH RISK',
        note: 'Privileged cloud/production access detected. Verify least-privilege IAM policy.',
      };
    } else if (
      req.systemName === 'GitHub' ||
      text.includes('write') ||
      text.includes('deploy')
    ) {
      rating = {
        level: 'MEDIUM RISK',
        note: 'Source repository / deployment access. Confirm repository scope.',
      };
    }

    setRiskRatings((prev) => ({ ...prev, [req.id]: rating }));
  };

  // Summary counts
  const totalCount = requests.length;
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  // Filtered requests
  const filteredRequests = requests.filter((req) => {
    const matchesStatus = statusFilter === 'ALL' || req.status === statusFilter;
    const matchesSearch =
      req.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.systemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.reason.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="page-wrapper">
      {/* Top Navigation Bar */}
      <nav className="navbar">
        <div className="nav-inner">
          <div className="brand">
            <div className="brand-logo">AF</div>
            <div>
              <h1>AccessFlow</h1>
              <span>Enterprise Tool Access &amp; Audit Governance</span>
            </div>
          </div>

          <div className="role-pill-group">
            <span className="role-label">Workspace View:</span>
            <div className="role-tabs">
              <button
                type="button"
                className={`role-tab ${role === 'Employee' ? 'active' : ''}`}
                onClick={() => {
                  setRole('Employee');
                  setRejectingId(null);
                  setError('');
                }}
              >
                Employee Portal
              </button>
              <button
                type="button"
                className={`role-tab ${role === 'Manager' ? 'active' : ''}`}
                onClick={() => {
                  setRole('Manager');
                  setRejectingId(null);
                  setError('');
                }}
              >
                Manager Console {pendingCount > 0 && <span className="pill-count">{pendingCount}</span>}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="container">
        {/* Notifications */}
        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
            <button onClick={() => setError('')}>×</button>
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')}>×</button>
          </div>
        )}

        {/* KPI Stats Row */}
        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-title">Total Requests</span>
            <strong className="stat-value">{totalCount}</strong>
          </div>
          <div className="stat-card pending-border">
            <span className="stat-title">Pending Approval</span>
            <strong className="stat-value text-amber">{pendingCount}</strong>
          </div>
          <div className="stat-card approved-border">
            <span className="stat-title">Approved</span>
            <strong className="stat-value text-green">{approvedCount}</strong>
          </div>
          <div className="stat-card rejected-border">
            <span className="stat-title">Rejected</span>
            <strong className="stat-value text-red">{rejectedCount}</strong>
          </div>
        </section>

        {/* Main Workspace Grid */}
        <div className={`workspace-grid ${role === 'Manager' ? 'full-width' : ''}`}>
          {/* Left Panel: Employee Request Form */}
          {role === 'Employee' && (
            <section className="card form-card">
              <div className="card-head">
                <h2>New Tool Access Request</h2>
                <p>Submit a request for manager review and audit tracking.</p>
              </div>

              <form onSubmit={handleCreateRequest}>
                <div className="form-group">
                  <label>Employee Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Jeevan MR"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Target System / Tool *</label>
                  <select
                    value={systemName}
                    onChange={(e) => setSystemName(e.target.value)}
                  >
                    <option value="GitHub">GitHub (Source Code &amp; Repos)</option>
                    <option value="AWS">AWS (Cloud Infrastructure)</option>
                    <option value="Slack">Slack (Team Messaging)</option>
                    <option value="Google Workspace">Google Workspace (Docs &amp; Drive)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Business Justification *</label>
                  <textarea
                    rows="4"
                    placeholder="Explain why you need access and which project it supports..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Access Request'}
                </button>
              </form>
            </section>
          )}

          {/* Right / Full Panel: Requests Table */}
          <section className="card table-card">
            <div className="table-toolbar">
              <div>
                <h2>{role === 'Manager' ? 'Manager Approval Queue & All Requests' : 'Submitted Access Requests'}</h2>
                <p className="muted-sm">
                  {role === 'Manager'
                    ? 'Review pending requests, run AI risk checks, and approve or reject with audit logging.'
                    : 'Track real-time approval status and inspect audit history.'}
                </p>
              </div>

              {role === 'Manager' && (
                <div className="reviewer-box">
                  <label>Approving Manager:</label>
                  <input
                    type="text"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Filter Tabs & Search */}
            <div className="filter-bar">
              <div className="filter-pills">
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status === 'ALL' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              <input
                type="text"
                className="search-input"
                placeholder="Search employee, tool, or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {loading ? (
              <div className="empty-state">Loading access requests...</div>
            ) : filteredRequests.length === 0 ? (
              <div className="empty-state">
                <strong>No matching requests found.</strong>
                <p>
                  {requests.length === 0
                    ? 'Switch to Employee Portal and submit your first access request.'
                    : 'Try clearing your search or status filter.'}
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Req ID</th>
                      <th>Employee</th>
                      <th>System</th>
                      <th>Justification &amp; Risk</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="id-cell">#{req.id}</td>
                        <td>
                          <div className="emp-name">{req.employeeName}</div>
                          <div className="date-sub">
                            {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : 'Today'}
                          </div>
                        </td>
                        <td>
                          <span className="system-chip">{req.systemName}</span>
                        </td>
                        <td className="reason-cell">
                          <div>{req.reason}</div>
                          {req.rejectionReason && (
                            <div className="rejection-callout">
                              <strong>Rejected by {req.decidedBy || 'Manager'}:</strong> {req.rejectionReason}
                            </div>
                          )}
                          {req.status === 'APPROVED' && req.decidedBy && (
                            <div className="approved-callout">
                              Approved by {req.decidedBy}
                            </div>
                          )}
                          {riskRatings[req.id] && (
                            <div className={`risk-banner ${riskRatings[req.id].level.replace(' ', '-')}`}>
                              <strong>AI Risk: {riskRatings[req.id].level}</strong> — {riskRatings[req.id].note}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`status-badge ${req.status}`}>{req.status}</span>
                        </td>
                        <td>
                          <div className="action-row">
                            {role === 'Manager' && req.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-approve"
                                  onClick={() => handleApprove(req.id)}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-reject"
                                  onClick={() => {
                                    setRejectingId(req.id);
                                    setRejectionReason('');
                                  }}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-ai"
                              onClick={() => evaluateRisk(req)}
                            >
                              AI Risk
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline"
                              onClick={() => fetchHistory(req.id)}
                            >
                              Audit Log
                            </button>
                          </div>

                          {rejectingId === req.id && (
                            <div className="reject-popover">
                              <input
                                type="text"
                                placeholder="Enter mandatory rejection reason..."
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                              />
                              <div className="reject-popover-btns">
                                <button
                                  type="button"
                                  className="btn btn-reject"
                                  onClick={() => handleRejectSubmit(req.id)}
                                >
                                  Confirm Reject
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  onClick={() => setRejectingId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Audit History Panel */}
        {selectedHistoryId !== null && (
          <section className="card audit-section">
            <div className="card-head row-between">
              <div>
                <h2>Audit History Trail — Request #{selectedHistoryId}</h2>
                <p className="muted-sm">Immutable chronological record of every status transition.</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setSelectedHistoryId(null)}
              >
                Close Audit Log
              </button>
            </div>

            <div className="timeline">
              {historyItems.map((item) => (
                <div key={item.id} className="timeline-item">
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-top">
                      <span className={`audit-tag ${item.action}`}>{item.action}</span>
                      <strong>{item.actor}</strong>
                      <span className="timeline-time">
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p>{item.details}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
