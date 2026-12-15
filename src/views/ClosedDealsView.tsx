import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { uiConfirm, uiPrompt, uiAlert } from '../components/ui/GlobalDialog';
import { Award, Search, Trash2, RotateCcw } from 'lucide-react';

interface ClosedDealsViewProps {
  userRole?: string;
}

export const ClosedDealsView: React.FC<ClosedDealsViewProps> = ({ userRole = 'admin' }) => {
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [voidModalDeal, setVoidModalDeal] = useState<any | null>(null);
  const [voidType, setVoidType] = useState<'before_lock_in' | 'after_lock_in'>('before_lock_in');
  const [voidReason, setVoidReason] = useState('');
  const [relogEnquiry, setRelogEnquiry] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const canDelete = ['super_admin', 'admin'].includes(userRole.toLowerCase());

  const loadDeals = useCallback(async () => {
    try {
      const res = await api.getDeals({ stage: 'closed', search: search || undefined });
      setDeals(res.items || []);
    } catch (err) {
      console.error('Failed to load closed deals', err);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadDeals();
    const timer = setInterval(loadDeals, 15000);
    return () => clearInterval(timer);
  }, [loadDeals]);

  const handleVoidSubmit = async () => {
    if (!voidModalDeal || !voidReason.trim()) {
      uiAlert('Please enter a reason for voiding the tenure.', 'Validation', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.voidDealTenure(voidModalDeal.deal_id, {
        void_type: voidType,
        reason: voidReason.trim(),
        relog_enquiry: relogEnquiry,
      });
      setVoidModalDeal(null);
      setVoidReason('');
      await loadDeals();
    } catch (err: any) {
      uiAlert(err.message || 'Failed to void tenure', 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (dealId: string) => {
    if (!(await uiConfirm(`Permanently delete deal ${dealId}?`, 'Delete Deal'))) return;
    try {
      await api.deleteDeal(dealId);
      await loadDeals();
    } catch (err: any) {
      uiAlert(err.message || 'Failed to delete deal', 'Error', 'error');
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#0f172a' }}>Closed Deals</h1>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            Completed deals with finalized documentation. Manage agreement tenure & lock-in voids if a tenant vacates.
          </p>
        </div>
        <div style={{ position: 'relative', width: 280 }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search closed deal, customer, property..."
            style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading closed deals...</div>
      ) : deals.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 12, padding: 48, textAlign: 'center', border: '1px solid #e2e8f0' }}>
          <Award size={36} style={{ color: '#94a3b8', marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: '#334155' }}>No closed deals yet</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {deals.map((d) => (
            <div key={d.deal_id} style={{ background: '#fff', borderRadius: 12, padding: 18, border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#15803d' }}>{d.deal_id}</span>
                <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 99, background: '#dcfce7', color: '#166534' }}>
                  CLOSED
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, color: '#0f172a' }}>{d.customer_name}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
                {d.customer_id ? `Customer ID: ${d.customer_id} • ` : ''}{d.customer_phone || '—'} • Enquiry {d.enquiry_id}
              </div>
              <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 12 }}>
                <div><strong>Property:</strong> {d.property_id} ({d.property_society || 'External'})</div>
                <div><strong>Final Price:</strong> ₹{Number(d.final_price ?? d.deal_amount ?? 0).toLocaleString()} ({d.transaction_type?.toUpperCase()})</div>
                {d.owner_ask != null && <div><strong>Owner Ask:</strong> ₹{Number(d.owner_ask).toLocaleString()}</div>}
                {d.customer_says && <div><strong>Customer Says:</strong> {d.customer_says}</div>}
                {d.tenure_months != null && (
                  <div><strong>Tenure:</strong> {d.tenure_months} mo (Lock-in: {d.lock_in_months || 0} mo)</div>
                )}
                <div><strong>Executive:</strong> {d.responsible_executive_name}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setVoidModalDeal(d)}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 12px', borderRadius: 8, border: '1px solid #fed7aa', background: '#fff7ed', color: '#c2410c', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                >
                  <RotateCcw size={14} /> Void Tenure / Re-open
                </button>
                {canDelete && (
                  <>
                    <button
                      onClick={async () => {
                        const nextAmt = await uiPrompt('Edit Final Deal Amount (₹):', String(d.final_price ?? d.deal_amount ?? ''), 'Edit Deal Amount');
                        if (nextAmt === null) return;
                        const num = Number(nextAmt);
                        if (!Number.isFinite(num) || num <= 0) {
                          uiAlert('Enter a valid positive amount', 'Validation', 'error');
                          return;
                        }
                        await api.updateDeal(d.deal_id, { final_price: num, deal_amount: num });
                        loadDeals();
                      }}
                      style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      title="Edit Deal"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(d.deal_id)}
                      style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                      title="Delete Deal"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {voidModalDeal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 460, padding: 24 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 18, fontWeight: 700 }}>Void Tenure — {voidModalDeal.deal_id}</h2>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 14 }}>
              This will re-open property <strong>{voidModalDeal.property_id}</strong> back to <strong>Available</strong> in Inventory.
            </p>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Void Timing</label>
              <select
                value={voidType}
                onChange={(e) => setVoidType(e.target.value as any)}
                style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }}
              >
                <option value="before_lock_in">Before Lock-in Period</option>
                <option value="after_lock_in">After Lock-in Period</option>
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Reason</label>
              <textarea
                rows={3}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Tenant vacated early..."
                style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 18, cursor: 'pointer' }}>
              <input type="checkbox" checked={relogEnquiry} onChange={(e) => setRelogEnquiry(e.target.checked)} />
              Re-log customer enquiry back to active pipeline
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setVoidModalDeal(null)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleVoidSubmit} disabled={submitting} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                {submitting ? 'Processing...' : 'Confirm Void Tenure'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
