import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { uiConfirm, uiPrompt, uiAlert } from '../components/ui/GlobalDialog';
import { CheckCircle2, FileCheck2, Search, Trash2, ClipboardCheck } from 'lucide-react';

interface ClosingDealsViewProps {
  userRole?: string;
}

const DOC_LABELS: { key: string; label: string }[] = [
  { key: 'aadhaar_first_party', label: 'Aadhaar Card (1st Party / Owner)' },
  { key: 'aadhaar_second_party', label: 'Aadhaar Card (2nd Party / Client)' },
  { key: 'pan_or_id', label: 'PAN Card / Secondary ID Proof' },
  { key: 'rent_agreement_signed', label: 'Rent / Sale Agreement Signed' },
  { key: 'police_verification', label: 'Police Verification Submitted' },
  { key: 'society_noc_move_in', label: 'Society NOC & Move-in Cleared' },
];

export const ClosingDealsView: React.FC<ClosingDealsViewProps> = ({ userRole = 'admin' }) => {
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const [docChecklist, setDocChecklist] = useState<Record<string, boolean>>({});
  const [tokenChecklist, setTokenChecklist] = useState<Record<string, boolean>>({});
  const [firstPartyName, setFirstPartyName] = useState('');
  const [firstPartyPhone, setFirstPartyPhone] = useState('');
  const [secondPartyName, setSecondPartyName] = useState('');
  const [secondPartyPhone, setSecondPartyPhone] = useState('');
  const [tenureMonths, setTenureMonths] = useState('');
  const [lockInMonths, setLockInMonths] = useState('');
  const [finalPaymentAmount, setFinalPaymentAmount] = useState('');
  const [finalRemarks, setFinalRemarks] = useState('');

  const canDelete = ['super_admin', 'admin'].includes(userRole.toLowerCase());

  const loadDeals = useCallback(async () => {
    try {
      const res = await api.getDeals({ stage: 'closing', search: search || undefined });
      setDeals(res.items || []);
    } catch (err) {
      console.error('Failed to load closing deals', err);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadDeals();
    const timer = setInterval(loadDeals, 15000);
    return () => clearInterval(timer);
  }, [loadDeals]);

  const openChecklist = (deal: any) => {
    setSelectedDeal(deal);
    setDocChecklist({
      aadhaar_first_party: false,
      aadhaar_second_party: false,
      pan_or_id: false,
      rent_agreement_signed: false,
      police_verification: false,
      society_noc_move_in: false,
      ...(deal.doc_checklist || {}),
    });
    setTokenChecklist({
      token_received: false,
      token_receipt_shared: false,
      ...(deal.token_checklist || {}),
    });
    setFirstPartyName(deal.first_party_name || '');
    setFirstPartyPhone(deal.first_party_phone || '');
    setSecondPartyName(deal.second_party_name || '');
    setSecondPartyPhone(deal.second_party_phone || '');
    setTenureMonths(deal.tenure_months != null ? String(deal.tenure_months) : '11');
    setLockInMonths(deal.lock_in_months != null ? String(deal.lock_in_months) : '6');
    setFinalPaymentAmount(deal.final_payment_amount != null ? String(deal.final_payment_amount) : String(deal.deal_amount || ''));
    setFinalRemarks(deal.final_remarks || '');
  };

  const handleSave = async () => {
    if (!selectedDeal) return;
    setSaving(true);
    try {
      await api.updateDealChecklist(selectedDeal.deal_id, {
        doc_checklist: docChecklist,
        token_checklist: tokenChecklist,
        first_party_name: firstPartyName || undefined,
        first_party_phone: firstPartyPhone || undefined,
        second_party_name: secondPartyName || undefined,
        second_party_phone: secondPartyPhone || undefined,
        tenure_months: tenureMonths ? Number(tenureMonths) : undefined,
        lock_in_months: lockInMonths ? Number(lockInMonths) : undefined,
        final_payment_amount: finalPaymentAmount ? Number(finalPaymentAmount) : undefined,
        final_remarks: finalRemarks || undefined,
      });
      await loadDeals();
      setSelectedDeal(null);
    } catch (err: any) {
      uiAlert(err.message || 'Failed to save checklist', 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!selectedDeal) return;
    setSaving(true);
    try {
      await api.updateDealChecklist(selectedDeal.deal_id, {
        doc_checklist: docChecklist,
        token_checklist: tokenChecklist,
        first_party_name: firstPartyName || undefined,
        first_party_phone: firstPartyPhone || undefined,
        second_party_name: secondPartyName || undefined,
        second_party_phone: secondPartyPhone || undefined,
        tenure_months: tenureMonths ? Number(tenureMonths) : undefined,
        lock_in_months: lockInMonths ? Number(lockInMonths) : undefined,
        final_payment_amount: finalPaymentAmount ? Number(finalPaymentAmount) : undefined,
        final_remarks: finalRemarks || undefined,
      });
      await api.finalizeDeal(selectedDeal.deal_id);
      await loadDeals();
      setSelectedDeal(null);
    } catch (err: any) {
      uiAlert(err.message || 'Failed to finalize deal', 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dealId: string) => {
    if (!(await uiConfirm(`Delete deal ${dealId}?`, 'Delete Deal'))) return;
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
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#0f172a' }}>Closing Deals</h1>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            Complete documentation, Aadhaar, Rent Agreement & tenure details before moving to Closed Deals.
          </p>
        </div>
        <div style={{ position: 'relative', width: 280 }}>
          <Search size={16} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deal, customer, property..."
            style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading closing deals...</div>
      ) : deals.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 12, padding: 48, textAlign: 'center', border: '1px solid #e2e8f0' }}>
          <FileCheck2 size={36} style={{ color: '#94a3b8', marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: '#334155' }}>No deals currently in closing</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Deals initiated from Meetings or Enquiries appear here for documentation.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {deals.map((d) => {
            const docs = d.doc_checklist || {};
            const completedCount = DOC_LABELS.filter((item) => docs[item.key]).length;
            return (
              <div key={d.deal_id} style={{ background: '#fff', borderRadius: 12, padding: 18, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#1d4ed8' }}>{d.deal_id}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 99, background: '#fef3c7', color: '#92400e' }}>
                    CLOSING ({completedCount}/{DOC_LABELS.length} DOCS)
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 15, color: '#0f172a' }}>{d.customer_name}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
                  {d.customer_id ? `Customer ID: ${d.customer_id} • ` : ''}{d.customer_phone || 'No phone'} • Enquiry {d.enquiry_id}
                </div>
                <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 12 }}>
                  <div><strong>Property:</strong> {d.property_id} ({d.property_society || 'External'})</div>
                  <div><strong>Final Price:</strong> ₹{Number(d.final_price ?? d.deal_amount ?? 0).toLocaleString()} ({d.transaction_type?.toUpperCase()})</div>
                  {d.owner_ask != null && <div><strong>Owner Ask:</strong> ₹{Number(d.owner_ask).toLocaleString()}</div>}
                  {d.customer_says && <div><strong>Customer Says:</strong> {d.customer_says}</div>}
                  {d.token_amount != null && <div><strong>Token:</strong> ₹{Number(d.token_amount).toLocaleString()}</div>}
                  <div><strong>Executive:</strong> {d.responsible_executive_name}</div>
                </div>
                {d.abort_request_status === 'pending' && (
                  <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 12 }}>
                    <div style={{ fontWeight: 700, color: '#92400e' }}>
                      Abort Request Pending Admin Approval{d.abort_request_reason ? `: ${d.abort_request_reason}` : ''}
                    </div>
                    {canDelete && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <button
                          onClick={async () => {
                            try {
                              await api.decideDealAbort(d.deal_id, true);
                              await loadDeals();
                            } catch (e: any) { uiAlert(e.message || 'Failed', 'Error', 'error'); }
                          }}
                          style={{ flex: 1, padding: '6px 10px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                        >
                          Approve Abort
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await api.decideDealAbort(d.deal_id, false);
                              await loadDeals();
                            } catch (e: any) { uiAlert(e.message || 'Failed', 'Error', 'error'); }
                          }}
                          style={{ flex: 1, padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff', color: '#0f172a', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                        >
                          Reject
                        </button>
                        <button
                          onClick={async () => {
                            const r = await uiPrompt('Edit Abort Request reason:', d.abort_request_reason || '', 'Edit Abort Request');
                            if (!r || !r.trim()) return;
                            try {
                              await api.updateAbortRequest(d.deal_id, { reason: r.trim() });
                              await loadDeals();
                            } catch (e: any) { uiAlert(e.message || 'Failed', 'Error', 'error'); }
                          }}
                          style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (!(await uiConfirm('Delete this abort request?', 'Delete Abort Request'))) return;
                            try {
                              await api.deleteAbortRequest(d.deal_id);
                              await loadDeals();
                            } catch (e: any) { uiAlert(e.message || 'Failed', 'Error', 'error'); }
                          }}
                          style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                        >
                          Del
                        </button>
                      </div>
                    )}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => openChecklist(d)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 12px', borderRadius: 8, border: 'none', background: '#1d4ed8', color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                  >
                    <ClipboardCheck size={15} /> Docs & Finalize
                  </button>
                  {!canDelete && d.abort_request_status !== 'pending' && (
                    <button
                      onClick={async () => {
                        const r = await uiPrompt('Enter mandatory reason for Abort Request to Admin:', '', 'Request Deal Abort');
                        if (!r || r.trim().length < 3) return;
                        try {
                          await api.requestDealAbort(d.deal_id, r.trim());
                          await loadDeals();
                        } catch (e: any) { uiAlert(e.message || 'Failed', 'Error', 'error'); }
                      }}
                      style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                    >
                      Abort Req
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(d.deal_id)}
                      style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                      title="Delete Deal"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedDeal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Documentation Checklist — {selectedDeal.deal_id}</h2>
              <button onClick={() => setSelectedDeal(null)} style={{ border: 'none', background: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}>×</button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8, textTransform: 'uppercase' }}>Token Verification</div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input type="checkbox" checked={!!tokenChecklist.token_received} onChange={(e) => setTokenChecklist({ ...tokenChecklist, token_received: e.target.checked })} />
                  Token Amount Received
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                  <input type="checkbox" checked={!!tokenChecklist.token_receipt_shared} onChange={(e) => setTokenChecklist({ ...tokenChecklist, token_receipt_shared: e.target.checked })} />
                  Token Receipt Shared with Client
                </label>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8, textTransform: 'uppercase' }}>Required Documents</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {DOC_LABELS.map((item) => (
                  <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: 8, borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer', background: docChecklist[item.key] ? '#f0fdf4' : '#fff' }}>
                    <input
                      type="checkbox"
                      checked={!!docChecklist[item.key]}
                      onChange={(e) => setDocChecklist({ ...docChecklist, [item.key]: e.target.checked })}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>1st Party Name (Owner)</label>
                <input value={firstPartyName} onChange={(e) => setFirstPartyName(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>1st Party Phone</label>
                <input value={firstPartyPhone} onChange={(e) => setFirstPartyPhone(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>2nd Party Name (Tenant/Buyer)</label>
                <input value={secondPartyName} onChange={(e) => setSecondPartyName(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>2nd Party Phone</label>
                <input value={secondPartyPhone} onChange={(e) => setSecondPartyPhone(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Agreement Tenure (Months)</label>
                <input type="number" value={tenureMonths} onChange={(e) => setTenureMonths(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Lock-in Period (Months)</label>
                <input type="number" value={lockInMonths} onChange={(e) => setLockInMonths(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Final Payment Amount (₹)</label>
              <input type="number" value={finalPaymentAmount} onChange={(e) => setFinalPaymentAmount(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Closing Remarks</label>
              <textarea rows={2} value={finalRemarks} onChange={(e) => setFinalRemarks(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', marginTop: 4 }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button onClick={() => setSelectedDeal(null)} style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleSave} disabled={saving} style={{ padding: '9px 14px', borderRadius: 8, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Saving...' : 'Save Progress'}
              </button>
              <button onClick={handleFinalize} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                <CheckCircle2 size={16} /> Move to Closed Deals
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
