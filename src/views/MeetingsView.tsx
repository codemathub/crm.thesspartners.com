import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { uiConfirm, uiPrompt, uiAlert } from '../components/ui/GlobalDialog';
import { AutocompleteIdInput } from '../components/AutocompleteIdInput';
import { Calendar, Plus, Trash2, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';

interface MeetingsViewProps {
  userRole?: string;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({ userRole = 'executive' }) => {
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [enqId, setEnqId] = useState('');
  const [propId, setPropId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [staffUsers, setStaffUsers] = useState<any[]>([]);
  const [respUserId, setRespUserId] = useState('');
  const [respUserName, setRespUserName] = useState('');
  const [assignMeetingItem, setAssignMeetingItem] = useState<any | null>(null);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  // Deal Close modal
  const [dealMeeting, setDealMeeting] = useState<any | null>(null);
  const [ownerAsk, setOwnerAsk] = useState('');
  const [customerSays, setCustomerSays] = useState('');
  const [finalPrice, setFinalPrice] = useState('');
  const [tokenAmount, setTokenAmount] = useState('');
  const [tokenReceived, setTokenReceived] = useState(false);
  const [tokenReceiptShared, setTokenReceiptShared] = useState(false);
  const [conversionType, setConversionType] = useState<'direct_property' | 'broker_outer'>('direct_property');

  const canDelete = ['super_admin', 'admin'].includes(userRole.toLowerCase());

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getMeetings(statusFilter !== 'all' ? { status: statusFilter } : {});
      setMeetings(res.items || []);
    } catch (err) {
      console.error('Failed to load meetings', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadMeetings();
    const timer = setInterval(loadMeetings, 15000);
    api.getUsers().then((r: any) => {
      const list = r?.items || r || [];
      setStaffUsers(list.filter((u: any) =>
        ['super_admin', 'admin', 'executive', 'field_executive'].includes(String(u.role || '').toLowerCase()) &&
        String(u.account_status || 'active').toLowerCase() === 'active'
      ));
    }).catch(() => { });
    return () => clearInterval(timer);
  }, [loadMeetings]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !enqId.trim() || !propId.trim() || !scheduledAt) return;
    setSubmitting(true);
    try {
      await api.scheduleMeeting({
        enquiry_id: enqId.trim().toUpperCase(),
        property_id: propId.trim().toUpperCase(),
        scheduled_at: new Date(scheduledAt).toISOString(),
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
        responsible_user_id: respUserId || undefined,
        responsible_user_name: respUserName || undefined,
      });
      setScheduleOpen(false);
      setEnqId('');
      setPropId('');
      setScheduledAt('');
      setLocation('');
      setNotes('');
      setRespUserId('');
      setRespUserName('');
      loadMeetings();
    } catch (err: any) {
      uiAlert(err.message || 'Could not schedule meeting', 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReschedule = async (m: any) => {
    const newDt = await uiPrompt('Enter new date/time (YYYY-MM-DD HH:MM):', '', 'Reschedule Meeting', 'YYYY-MM-DD HH:MM');
    if (!newDt) return;
    const reason = await uiPrompt('Enter mandatory reschedule reason:', '', 'Reschedule Reason');
    if (!reason || !reason.trim()) return;
    try {
      await api.rescheduleMeeting(m.id, {
        scheduled_at: new Date(newDt.replace(' ', 'T')).toISOString(),
        reason: reason.trim(),
      });
      loadMeetings();
    } catch (err: any) {
      uiAlert(err.message || 'Could not reschedule meeting', 'Error', 'error');
    }
  };

  const handleFail = async (m: any) => {
    const reason = await uiPrompt('Enter mandatory meeting failure reason:', '', 'Mark Meeting Failed');
    if (!reason || !reason.trim()) return;
    try {
      await api.completeMeeting(m.id, { outcome: 'meeting_fail', reason: reason.trim() });
      loadMeetings();
    } catch (err: any) {
      uiAlert(err.message || 'Could not update meeting', 'Error', 'error');
    }
  };

  const handleConfirmDealClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealMeeting) return;
    setSubmitting(true);
    try {
      await api.closeEnquiryDeal(dealMeeting.enquiry_id, {
        property_id: dealMeeting.property_id,
        meeting_id: dealMeeting.id,
        conversion_type: conversionType,
        owner_ask: ownerAsk ? Number(ownerAsk) : undefined,
        customer_says: customerSays.trim() || undefined,
        final_price: finalPrice ? Number(finalPrice) : undefined,
        deal_amount: finalPrice ? Number(finalPrice) : undefined,
        token_amount: tokenAmount ? Number(tokenAmount) : undefined,
        token_checklist: {
          token_received: tokenReceived,
          token_receipt_shared: tokenReceiptShared,
        },
      });
      uiAlert(`Deal moved to Closing Deals for ${dealMeeting.customer_name}!`, 'Success', 'success');
      setDealMeeting(null);
      loadMeetings();
    } catch (err: any) {
      uiAlert(err.message || 'Could not close deal', 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!(await uiConfirm(`Delete meeting ${id}?`, 'Delete Meeting'))) return;
    try {
      await api.deleteMeeting(id);
      loadMeetings();
    } catch (err: any) {
      uiAlert(err.message || 'Failed to delete meeting', 'Error', 'error');
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#0F172A' }}>Meetings</h1>
          <p style={{ fontSize: 13, color: '#64748B', marginTop: 4 }}>
            Executive & Client meetings after site visits. 1 active meeting allowed per customer and property.
          </p>
        </div>
        <button
          onClick={() => setScheduleOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, border: 'none', background: '#1D4ED8', color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
        >
          <Plus size={16} /> Schedule Meeting
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        {[
          { id: 'all', label: 'All Meetings' },
          { id: 'scheduled', label: 'Scheduled' },
          { id: 'rescheduled', label: 'Rescheduled' },
          { id: 'deal_closed', label: 'Successful' },
          { id: 'meeting_fail', label: 'Meeting Failed' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            style={{
              padding: '7px 14px',
              borderRadius: 99,
              border: '1px solid #CBD5E1',
              background: statusFilter === tab.id ? '#0F172A' : '#fff',
              color: statusFilter === tab.id ? '#fff' : '#334155',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Loading meetings...</div>
      ) : meetings.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 12, padding: 48, textAlign: 'center', border: '1px solid #E2E8F0' }}>
          <Calendar size={36} style={{ color: '#94A3B8', marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: '#334155' }}>No meetings found</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {meetings.map((m) => (
            <div key={m.id} style={{ background: '#fff', borderRadius: 12, padding: 18, border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#1D4ED8' }}>{m.id}</span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: 99,
                    background: m.status === 'deal_closed' ? '#DCFCE7' : m.status === 'meeting_fail' ? '#FEE2E2' : '#EFF6FF',
                    color: m.status === 'deal_closed' ? '#166534' : m.status === 'meeting_fail' ? '#DC2626' : '#1D4ED8',
                  }}
                >
                  {m.status?.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, color: '#0F172A' }}>{m.customer_name || m.enquiry_id}</div>
              <div style={{ fontSize: 12, color: '#64748B', marginBottom: 8 }}>
                {m.customer_phone || '—'} • Enquiry {m.enquiry_id}
              </div>
              <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 12 }}>
                <div><strong>Property:</strong> {m.property_label || m.property_id}</div>
                <div><strong>When:</strong> {new Date(m.scheduled_at).toLocaleString()}</div>
                <div><strong>By:</strong> {m.scheduled_by_name}</div>
                {m.responsible_user_name && <div><strong>Assigned to:</strong> {m.responsible_user_name}</div>}
                {m.notes && <div><strong>Notes:</strong> {m.notes}</div>}
                {m.field_notes && <div style={{ color: '#1D4ED8', marginTop: 4 }}><strong>Field Note ({m.field_notified_by_name || 'Field Exec'}):</strong> {m.field_notes}</div>}
                {m.outcome_reason && <div style={{ color: '#DC2626' }}><strong>Reason:</strong> {m.outcome_reason}</div>}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(m.status === 'scheduled' || m.status === 'rescheduled') && (
                  <>
                    <button
                      onClick={async () => {
                        setDealMeeting(m);
                        setOwnerAsk('');
                        setCustomerSays('');
                        setFinalPrice('');
                        setTokenAmount('');
                        setTokenReceived(false);
                        setTokenReceiptShared(false);
                        if (m.property_id && m.property_id !== 'OTHER') {
                          try {
                            const prop = await api.getProperty(m.property_id);
                            if (prop?.expected_amount) setOwnerAsk(String(prop.expected_amount));
                          } catch { }
                        }
                      }}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '7px 10px', borderRadius: 8, border: 'none', background: '#16A34A', color: '#fff', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                    >
                      <CheckCircle2 size={14} /> Meeting Successful
                    </button>
                    <button
                      onClick={() => handleFail(m)}
                      style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 10px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#DC2626', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                    >
                      <XCircle size={14} /> Fail
                    </button>
                    <button
                      onClick={() => handleReschedule(m)}
                      style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff', color: '#334155', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                    >
                      <RotateCcw size={14} /> Resched
                    </button>
                    {userRole.toLowerCase() !== 'field_executive' && (
                      <button
                        onClick={() => {
                          setAssignMeetingItem(m);
                          setAssignUserId(m.responsible_user_id || '');
                          setAssignNotes(m.notes || '');
                        }}
                        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 10px', borderRadius: 8, border: '1px solid #99F6E4', background: '#F0FDFA', color: '#0F766E', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                      >
                        Assign
                      </button>
                    )}
                  </>
                )}
                {canDelete && (
                  <button
                    onClick={() => handleDelete(m.id)}
                    style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid #FECACA', background: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {scheduleOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: 16 }}>
          <form onSubmit={handleSchedule} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Schedule Meeting</h2>
            <AutocompleteIdInput
              label="Target Enquiry / Client"
              placeholder="Search enquiry ID, client, or phone..."
              value={enqId}
              onChange={setEnqId}
              entityType="enquiry"
              required
            />
            <AutocompleteIdInput
              label="Property ID"
              placeholder="Search property ID, society, unit..."
              value={propId}
              onChange={setPropId}
              entityType="property"
              required
            />
            <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <select
              value={respUserId}
              onChange={(e) => {
                const uid = e.target.value;
                setRespUserId(uid);
                const found = staffUsers.find((u: any) => String(u.id || u._id) === uid);
                setRespUserName(found ? (found.full_name || found.email) : '');
              }}
              style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff' }}
            >
              <option value="">Responsible Person (Self / Default)</option>
              {staffUsers.map((u: any) => (
                <option key={String(u.id || u._id)} value={String(u.id || u._id)}>
                  {u.full_name || u.email} ({u.role})
                </option>
              ))}
            </select>
            <input placeholder="Location (optional)" value={location} onChange={(e) => setLocation(e.target.value)} style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <textarea rows={2} placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => setScheduleOpen(false)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff' }}>Cancel</button>
              <button type="submit" disabled={submitting} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#1D4ED8', color: '#fff', fontWeight: 600 }}>
                {submitting ? 'Scheduling...' : 'Confirm Meeting'}
              </button>
            </div>
          </form>
        </div>
      )}

      {dealMeeting && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: 16 }}>
          <form onSubmit={handleConfirmDealClose} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Meeting Successful — {dealMeeting.id}</h2>
            <select value={conversionType} onChange={(e) => setConversionType(e.target.value as any)} style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }}>
              <option value="direct_property">Via Direct Property</option>
              <option value="broker_outer">Via Outer Broker</option>
            </select>
            <input type="number" placeholder="Owner Ask (₹)" value={ownerAsk} onChange={(e) => setOwnerAsk(e.target.value)} style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <input placeholder="Customer Says (Offer / Notes)" value={customerSays} onChange={(e) => setCustomerSays(e.target.value)} style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <input type="number" placeholder="Final Price (₹)" value={finalPrice} onChange={(e) => setFinalPrice(e.target.value)} required style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <input type="number" placeholder="Token Amount (₹)" value={tokenAmount} onChange={(e) => setTokenAmount(e.target.value)} style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }} />
            <div style={{ padding: 10, borderRadius: 8, background: '#F8FAFC', border: '1px dashed #1D4ED8', textAlign: 'center', fontSize: 12, color: '#1E293B' }}>
              <strong>Company Payment QR / UPI Slot</strong>
              <div style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>Scan G² Brothers Payment QR before ticking checklist</div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={tokenReceived} onChange={(e) => setTokenReceived(e.target.checked)} />
              Token Payment Received (QR / UPI)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={tokenReceiptShared} onChange={(e) => setTokenReceiptShared(e.target.checked)} />
              Token Receipt Shared with Client
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => setDealMeeting(null)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff' }}>Cancel</button>
              <button type="submit" disabled={submitting} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#16A34A', color: '#fff', fontWeight: 600 }}>
                {submitting ? 'Saving...' : 'Move to Closing Deals'}
              </button>
            </div>
          </form>
        </div>
      )}
      {assignMeetingItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: 16 }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!assignUserId || submitting) return;
              setSubmitting(true);
              try {
                await api.assignMeeting(assignMeetingItem.id, {
                  responsible_user_id: assignUserId,
                  notes: assignNotes.trim() || undefined,
                });
                setAssignMeetingItem(null);
                loadMeetings();
              } catch (err: any) {
                await uiAlert(err.message || 'Failed to assign meeting', 'Assignment Error');
              } finally {
                setSubmitting(false);
              }
            }}
            style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 460, padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Assign Meeting — {assignMeetingItem.id}</h2>
            <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 8, fontSize: 12, border: '1px solid #E2E8F0' }}>
              <div><strong>Enquiry / Customer:</strong> {assignMeetingItem.customer_name || assignMeetingItem.enquiry_id} ({assignMeetingItem.enquiry_id})</div>
              <div><strong>Property:</strong> {assignMeetingItem.property_label || assignMeetingItem.property_id}</div>
              <div><strong>Date & Time:</strong> {new Date(assignMeetingItem.scheduled_at).toLocaleString()}</div>
              <div><strong>Current Assignee:</strong> {assignMeetingItem.responsible_user_name || 'Unassigned'}</div>
            </div>
            <select
              value={assignUserId}
              onChange={(e) => setAssignUserId(e.target.value)}
              required
              style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff' }}
            >
              <option value="">Select Executive, Field Executive, or Admin...</option>
              {staffUsers.map((u: any) => (
                <option key={String(u.id || u._id)} value={String(u.id || u._id)}>
                  {u.full_name || u.email} ({u.role})
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              placeholder="Notes or instructions for the assigned person (optional)"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              style={{ padding: 8, borderRadius: 8, border: '1px solid #CBD5E1' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" onClick={() => setAssignMeetingItem(null)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#fff' }}>Cancel</button>
              <button type="submit" disabled={submitting} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#0F766E', color: '#fff', fontWeight: 600 }}>
                {submitting ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
