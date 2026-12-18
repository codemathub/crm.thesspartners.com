import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Table, Column } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { uiConfirm, uiAlert } from '../components/ui/GlobalDialog';
import { themeTokens } from '../theme/tokens';
import { AutocompleteIdInput } from '../components/AutocompleteIdInput';
import {
  Calendar,
  Clock,
  UserCheck,
  AlertCircle,
  RefreshCw,
  CalendarCheck,
  Trash2,
} from 'lucide-react';
import { api, Visit } from '../services/api';
import { parseUtcDate } from '../utils/dateUtils';

export interface VisitsViewProps {
  initialEnquiryId?: string | null;
  initialPropertyId?: string | null;
  onClearTargetIds?: () => void;
  userRole?: string;
}

export const VisitsView: React.FC<VisitsViewProps> = ({
  initialEnquiryId,
  initialPropertyId,
  onClearTargetIds,
  userRole,
}) => {
  const isSuperAdmin = userRole === 'super_admin' || userRole === 'admin';
  const [currentUserId, setCurrentUserId] = useState<string>('');
  useEffect(() => {
    api.me().then((u: any) => {
      if (u?.id || u?._id) setCurrentUserId(String(u.id || u._id));
    }).catch(() => {});
  }, []);
  const [timelineVisit, setTimelineVisit] = useState<Visit | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [detailVisit, setDetailVisit] = useState<any | null>(null);
  const [historyMonth, setHistoryMonth] = useState<string>('');
  const [visitMode, setVisitMode] = useState<'self' | 'assign' | 'open'>('self');
  const [isOtherProp, setIsOtherProp] = useState(false);
  const [externalPropSource, setExternalPropSource] = useState('');
  const [externalPropId, setExternalPropId] = useState('');
  const [externalPropDetails, setExternalPropDetails] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'open_pool' | 'today' | 'completed' | 'history'>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [total, setTotal] = useState(0);
  const [openClaimsCount, setOpenClaimsCount] = useState(0);
  const [todayVisitsCount, setTodayVisitsCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Users for assignment
  const [executives, setExecutives] = useState<any[]>([]);

  // Schedule Modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [enquiryId, setEnquiryId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [visitNotes, setVisitNotes] = useState('');
  const [externalOwnerName, setExternalOwnerName] = useState('');
  const [externalOwnerPhone, setExternalOwnerPhone] = useState('');
  const [externalFurnishing, setExternalFurnishing] = useState<'Semi' | 'Fully' | 'Raw'>('Semi');
  const [allowExternalOwnerMobile, setAllowExternalOwnerMobile] = useState(true);
  const [savingVisit, setSavingVisit] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  useEffect(() => {
    if (initialEnquiryId || initialPropertyId) {
      if (initialEnquiryId) setEnquiryId(initialEnquiryId);
      if (initialPropertyId) setPropertyId(initialPropertyId);
      setScheduleModalOpen(true);
      if (onClearTargetIds) onClearTargetIds();
    }
  }, [initialEnquiryId, initialPropertyId]);

  // Complete Modal
  const [completeVisitItem, setCompleteVisitItem] = useState<Visit | null>(null);
  const [outcome, setOutcome] = useState('Liked Property');
  const [remarks, setRemarks] = useState('');
  const [dealAmount, setDealAmount] = useState<string>('');

  // Reschedule Modal
  const [rescheduleItem, setRescheduleItem] = useState<Visit | null>(null);
  const [newDate, setNewDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  // Cancel Modal
  const [cancelItem, setCancelItem] = useState<Visit | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Reassign Modal
  const [reassignItem, setReassignItem] = useState<Visit | null>(null);
  const [reassignExec, setReassignExec] = useState('');

  const formatLocalDate = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getCalendarDays = () => {
    const days: Date[] = [];
    const now = new Date();
    for (let i = -7; i <= 13; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const fetchVisits = async () => {
    setLoading(true);
    try {
      const todayStr = formatLocalDate(new Date());
      const params: any = { search: searchQuery || undefined };

      if (selectedDate) {
        params.date = selectedDate;
      } else if (activeTab === 'open_pool') {
        params.open_claims_only = true;
      } else if (activeTab === 'today') {
        params.date = todayStr;
      } else if (activeTab === 'completed') {
        params.tab = 'completed';
      } else if (activeTab === 'history') {
        params.tab = 'history';
        if (historyMonth) params.month = historyMonth;
      } else if (activeTab === 'all') {
        params.tab = 'total';
      }

      const res = await api.getVisits(params);
      setVisits(res.items);
      setTotal(res.total);
      setOpenClaimsCount(res.open_claims_count);
      setTodayVisitsCount(res.today_visits_count);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.getUsers();
      const execs = res.filter((u: any) =>
        ['executive', 'field_executive', 'admin'].includes(String(u.role || '').toLowerCase()) &&
        String(u.account_status || 'active').toLowerCase() === 'active'
      );
      setExecutives(execs);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchVisits();
    fetchUsers();
  }, [activeTab, selectedDate, historyMonth]);

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPropId = isOtherProp ? 'OTHER' : propertyId.trim().toUpperCase();
    if (!enquiryId.trim() || !targetPropId || !scheduledAt) {
      setScheduleError('Enquiry ID, Property, and Scheduled Date/Time are required.');
      return;
    }
    if (isOtherProp && (!externalPropSource.trim() || !externalPropDetails.trim())) {
      setScheduleError('Please enter outside property source and full details.');
      return;
    }
    setSavingVisit(true);
    setScheduleError(null);
    try {
      await api.createVisit({
        enquiry_id: enquiryId.trim(),
        property_id: targetPropId,
        scheduled_at: new Date(scheduledAt).toISOString(),
        visit_mode: visitMode,
        assigned_to: visitMode === 'assign' && assignedTo ? assignedTo : undefined,
        external_property_label: isOtherProp ? `${externalPropSource.trim()} ${externalPropId.trim()}`.trim() : undefined,
        external_property_source: isOtherProp ? externalPropSource.trim() : undefined,
        external_property_id: isOtherProp ? externalPropId.trim() || undefined : undefined,
        external_property_details: isOtherProp ? externalPropDetails.trim() : undefined,
        external_owner_name: isOtherProp ? externalOwnerName.trim() || undefined : undefined,
        external_owner_phone: isOtherProp ? externalOwnerPhone.trim() || undefined : undefined,
        external_furnishing: isOtherProp ? externalFurnishing : undefined,
        notes: visitNotes.trim() || undefined,
        ...(isSuperAdmin && isOtherProp ? { allow_external_owner_mobile: allowExternalOwnerMobile } : {}),
      });
      setScheduleModalOpen(false);
      resetScheduleForm();
      setIsOtherProp(false);
      setExternalPropSource('');
      setExternalPropId('');
      setExternalPropDetails('');
      setVisitMode('self');
      fetchVisits();
    } catch (err: any) {
      setScheduleError(err.message || 'Failed to schedule visit.');
    } finally {
      setSavingVisit(false);
    }
  };

  const resetScheduleForm = () => {
    setEnquiryId('');
    setPropertyId('');
    setScheduledAt('');
    setAssignedTo('');
    setVisitNotes('');
    setScheduleError(null);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeVisitItem) return;
    try {
      if (outcome === 'Deal Closed') {
        await api.closeVisitDeal(completeVisitItem.visit_id, {
          deal_amount: dealAmount ? Number(dealAmount) : undefined,
          final_remarks: remarks.trim() || undefined,
        });
        uiAlert(`Deal closed directly from visit! Property '${completeVisitItem.property_id}' status updated to ${completeVisitItem.property_transaction_type === 'rent' ? 'Rented' : 'Sold'} and enquiry closed.`, 'Deal Closed', 'success');
      } else if (outcome === 'Aborted') {
        await api.abortVisitDeal(completeVisitItem.visit_id, {
          reason: remarks.trim() || 'Client decided not to proceed after site visit.',
          remarks: remarks.trim() || undefined,
        });
        uiAlert(`Enquiry linked to visit '${completeVisitItem.visit_id}' marked as aborted.`, 'Enquiry Aborted', 'info');
      } else {
        await api.completeVisit(completeVisitItem.visit_id, {
          outcome: outcome.trim() || undefined,
          remarks: remarks.trim() || undefined,
        });
      }
      setCompleteVisitItem(null);
      setDealAmount('');
      fetchVisits();
    } catch (err: any) {
      uiAlert(err.message || 'Could not mark visit completed.', 'Error', 'error');
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleItem || !newDate || !rescheduleReason.trim()) {
      uiAlert('Updated Date/Time and Reason are mandatory.', 'Validation', 'error');
      return;
    }
    try {
      await api.rescheduleVisit(rescheduleItem.visit_id, {
        new_scheduled_at: new Date(newDate).toISOString(),
        reason: rescheduleReason.trim(),
      });
      setRescheduleItem(null);
      fetchVisits();
    } catch (err: any) {
      uiAlert(err.message || 'Could not reschedule visit.', 'Error', 'error');
    }
  };

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelItem || !cancelReason.trim()) {
      uiAlert('Cancellation reason is mandatory.', 'Validation', 'error');
      return;
    }
    try {
      await api.cancelVisit(cancelItem.visit_id, cancelReason.trim());
      setCancelItem(null);
      fetchVisits();
    } catch (err: any) {
      uiAlert(err.message || 'Could not cancel visit.', 'Error', 'error');
    }
  };

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignItem || !reassignExec) {
      uiAlert('Please select an executive.', 'Validation', 'error');
      return;
    }
    try {
      await api.reassignVisit(reassignItem.visit_id, reassignExec);
      setReassignItem(null);
      fetchVisits();
    } catch (err: any) {
      uiAlert(err.message || 'Could not reassign visit.', 'Error', 'error');
    }
  };

  const columns: Column<Visit>[] = [
    {
      key: 'visit_id',
      header: 'Visit ID',
      render: (v) => <span style={{ fontWeight: 800, color: themeTokens.colors.primaryDark }}>{v.visit_id}</span>,
    },
    {
      key: 'scheduled_at',
      header: 'Scheduled Date & Time',
      render: (v) => {
        const d = parseUtcDate(v.scheduled_at);
        return (
          <div>
            <div style={{ fontWeight: 700, color: themeTokens.colors.textPrimary }}>
              {d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#4338CA' }}>
              {d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
            </div>
          </div>
        );
      },
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (v: any) => (
        <div>
          <div style={{ fontWeight: 600 }}>{v.customer_name}</div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
            {v.customer_phone ? v.customer_phone : (userRole === 'field_executive' ? 'Hidden by Admin' : '—')} • {v.enquiry_id}
          </div>
          {isSuperAdmin && v.property_id === 'OTHER' && (
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '11px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '3px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={v.allow_external_owner_mobile ?? true}
                  onChange={async (e) => {
                    await api.updateVisitMobileVisibility(v.visit_id, { allow_external_owner_mobile: e.target.checked });
                    fetchVisits();
                  }}
                />
                <span>Field: Ext Owner Mob</span>
              </label>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'property',
      header: 'Property Specification',
      render: (v: any) => (
        <div>
          <span style={{ fontWeight: 700, color: themeTokens.colors.primaryDark }}>{v.property_id}</span>
          <span style={{ fontSize: '12px', marginLeft: '6px' }}>{v.property_bhk}</span>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
            {v.property_society}{v.property_location ? `, ${v.property_location}` : ''}
          </div>
          {(v.unit_number || v.furnishing || v.area_sqft) && (
            <div style={{ fontSize: '11px', color: '#475569' }}>
              {v.unit_number ? `Unit: ${v.unit_number}` : ''}{v.furnishing ? ` • ${v.furnishing}` : ''}{v.area_sqft ? ` • ${v.area_sqft} sq.ft` : ''}
            </div>
          )}
          {v.property_id === 'OTHER' && (v.external_property_source || v.external_property_details) && (
            <div style={{ fontSize: '11px', color: '#92400E' }}>
              External: {v.external_property_source || 'Outside'} {v.external_property_id ? `(${v.external_property_id})` : ''} — {v.external_property_details || ''}
            </div>
          )}
          {v.owner_phone && (
            <div style={{ fontSize: '11px', color: '#0F172A' }}>Owner Mob: {v.owner_phone}</div>
          )}
        </div>
      ),
    },
    {
      key: 'claim_status',
      header: 'Assignment / Claim',
      render: (v) => {
        if (v.claim_status === 'unclaimed') {
          if (v.status === 'completed' || v.status === 'cancelled') {
            return <span style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>—</span>;
          }
          return (
            <span
              style={{
                display: 'inline-block',
                padding: '3px 8px',
                borderRadius: '6px',
                backgroundColor: '#FEF3C7',
                color: '#92400E',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              ● Open Pool (Unclaimed)
            </span>
          );
        }
        return (
          <div>
            <span style={{ fontWeight: 600, fontSize: '12px' }}>{v.assigned_name || 'Assigned'}</span>
            <div style={{ fontSize: '10px', color: themeTokens.colors.textSecondary }}>
              {v.claim_status === 'claimed' ? 'Claimed from pool' : 'Direct assignment'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => {
        let variant: 'success' | 'primary' | 'warning' | 'danger' | 'neutral' = 'neutral';
        if (v.status === 'completed') variant = 'success';
        else if (v.status === 'scheduled') variant = 'primary';
        else if (v.status === 'rescheduled') variant = 'warning';
        else if (v.status === 'cancelled') variant = 'danger';
        return <Badge label={v.status.toUpperCase()} variant={variant} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (v) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {v.status !== 'completed' && v.status !== 'cancelled' && (
            <>
              {(userRole !== 'executive' || (currentUserId && (String(v.assigned_to || '') === String(currentUserId) || ((v as any).assignment_type === 'self' && String((v as any).scheduled_by || '') === String(currentUserId))))) && (
                <Button
                  label="Complete"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCompleteVisitItem(v);
                    setOutcome('Liked Property');
                    setRemarks('');
                  }}
                />
              )}
              <Button
                label="Resched"
                variant="outline"
                size="sm"
                onClick={() => {
                  setRescheduleItem(v);
                  setNewDate('');
                  setRescheduleReason('');
                }}
              />
              <Button
                label="Reassign"
                variant="outline"
                size="sm"
                onClick={() => {
                  setReassignItem(v);
                  setReassignExec(v.assigned_to || '');
                }}
              />
              <Button
                label="Cancel"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCancelItem(v);
                  setCancelReason('');
                }}
              />
            </>
          )}
          {userRole !== 'field_executive' && v.status === 'completed' && ((v.outcome || '').toLowerCase().includes('interested') || (v.outcome || '').toLowerCase().includes('ready') || (v.outcome || '').toLowerCase().includes('close deal')) && !(v.outcome || '').toLowerCase().includes('not interested') && (
            <Button
              label="Schedule Meeting"
              variant="primary"
              size="sm"
              onClick={async () => {
                try {
                  await api.scheduleMeeting({
                    enquiry_id: v.enquiry_id,
                    property_id: v.property_id,
                    visit_id: v.visit_id,
                    scheduled_at: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
                    notes: `Meeting scheduled after visit #${v.visit_id} (${v.outcome})`,
                  });
                  uiAlert(`Meeting scheduled for ${v.customer_name} on ${v.property_id}!`, 'Meeting Scheduled', 'success');
                } catch (err: any) {
                  uiAlert(err.message || 'Could not schedule meeting', 'Error', 'error');
                }
              }}
            />
          )}
          {userRole !== 'field_executive' && v.status === 'completed' && ((v.outcome || '').toLowerCase().includes('another') || (v.outcome || '').toLowerCase().includes('revisit')) && (
            <Button
              label="Schedule Another Showing"
              variant="outline"
              size="sm"
              onClick={() => {
                setEnquiryId(v.enquiry_id);
                setScheduleModalOpen(true);
              }}
            />
          )}
          <Button
            label="Details"
            variant="outline"
            size="sm"
            onClick={async () => {
              setDetailVisit(v);
              try {
                const res = await api.getVisitTimeline(v.visit_id);
                setTimelineEvents(res.items || []);
              } catch {
                setTimelineEvents([]);
              }
            }}
          />
          <Button
            label="Log"
            variant="outline"
            size="sm"
            onClick={async () => {
              setTimelineVisit(v);
              try {
                const res = await api.getVisitTimeline(v.visit_id);
                setTimelineEvents(res.items || []);
              } catch {
                setTimelineEvents([]);
              }
            }}
          />
          {isSuperAdmin && (
            <Button
              label=""
              icon={<Trash2 size={13} />}
              variant="danger"
              size="sm"
              title="Delete Visit"
              onClick={async () => {
                if (!(await uiConfirm(`Permanently delete visit #${v.visit_id}? This cannot be undone.`, 'Delete Visit'))) return;
                try {
                  await api.deleteVisit(v.visit_id);
                  fetchVisits();
                } catch (err: any) {
                  uiAlert(`Delete failed: ${err.message}`, 'Error', 'error');
                }
              }}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '10px', fontWeight: 800, color: themeTokens.colors.primaryDark, letterSpacing: '0.08em' }}>
              ● DAILY SCHEDULE
            </span>
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '12px',
                backgroundColor: themeTokens.colors.primarySoft,
                color: themeTokens.colors.primaryDark,
                fontWeight: 700,
              }}
            >
              ⚡ {openClaimsCount} Open Claims Available
            </span>
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: themeTokens.colors.textPrimary, marginTop: '4px' }}>
            Visits & Field Operations
          </h1>
          <p style={{ fontSize: '13px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            Customer property showings, atomic open claim pool, and field dispatch execution.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            label="Refresh"
            icon={<RefreshCw size={14} />}
            variant="outline"
            onClick={fetchVisits}
          />
          <Button
            label="+ Schedule Visit"
            icon={<Calendar size={15} />}
            variant="primary"
            onClick={() => setScheduleModalOpen(true)}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: `1px solid ${themeTokens.colors.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: themeTokens.colors.textSecondary }}>Today's Scheduled</span>
            <Clock size={16} color={themeTokens.colors.primaryDark} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: themeTokens.colors.textPrimary, marginTop: '6px' }}>
            {todayVisitsCount}
          </div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            Due for execution today
          </div>
        </div>

        <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: `1px solid ${themeTokens.colors.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#92400E' }}>Available to Claim</span>
            <AlertCircle size={16} color="#F59E0B" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#92400E', marginTop: '6px' }}>
            {openClaimsCount}
          </div>
          <div style={{ fontSize: '11px', color: '#B45309', marginTop: '2px' }}>
            Unassigned in company pool
          </div>
        </div>

        <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: `1px solid ${themeTokens.colors.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: themeTokens.colors.textSecondary }}>Total Pipeline Visits</span>
            <CalendarCheck size={16} color={themeTokens.colors.primaryDark} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: themeTokens.colors.textPrimary, marginTop: '6px' }}>
            {total}
          </div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            Active visit schedule
          </div>
        </div>

        <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#FFFFFF', border: `1px solid ${themeTokens.colors.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: themeTokens.colors.textSecondary }}>Active Field Executives</span>
            <UserCheck size={16} color={themeTokens.colors.primaryDark} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: themeTokens.colors.textPrimary, marginTop: '6px' }}>
            {executives.length}
          </div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            Eligible to claim & conduct visits
          </div>
        </div>
      </div>

      {/* Main Content Card */}
      <Card>
        {/* Calendly-Style Interactive Date Picker Strip */}
        <div style={{ marginBottom: '20px', padding: '14px 16px', backgroundColor: '#F8FAFC', borderRadius: '10px', border: `1px solid ${themeTokens.colors.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} color="#4338CA" />
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B' }}>
                CALENDLY SCHEDULE BROWSER
              </span>
              {selectedDate && (
                <span style={{ fontSize: '12px', backgroundColor: '#EEF2FF', color: '#4338CA', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>
                  Active Filter: {new Date(selectedDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setSelectedDate(formatLocalDate(new Date()))}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: selectedDate === formatLocalDate(new Date()) ? '#4338CA' : '#FFFFFF',
                  color: selectedDate === formatLocalDate(new Date()) ? '#FFFFFF' : '#475569',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Today
              </button>
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '6px',
                    border: '1px solid #FCA5A5',
                    backgroundColor: '#FEF2F2',
                    color: '#DC2626',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Clear Date (All)
                </button>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Jump to:</span>
                <input
                  type="date"
                  value={selectedDate || ''}
                  onChange={(e) => setSelectedDate(e.target.value || null)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '5px',
                    border: '1px solid #CBD5E1',
                    fontSize: '11px',
                    backgroundColor: '#FFFFFF',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Horizontal scrollable date pills */}
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
            {getCalendarDays().map((day) => {
              const dayStr = formatLocalDate(day);
              const isSelected = selectedDate === dayStr;
              const isToday = dayStr === formatLocalDate(new Date());

              return (
                <div
                  key={dayStr}
                  onClick={() => setSelectedDate(isSelected ? null : dayStr)}
                  style={{
                    minWidth: '64px',
                    padding: '8px 6px',
                    borderRadius: '8px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    border: isSelected ? '2px solid #4338CA' : isToday ? '2px solid #6366F1' : '1px solid #E2E8F0',
                    backgroundColor: isSelected ? '#4338CA' : isToday ? '#EEF2FF' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#1E293B',
                    boxShadow: isSelected ? '0 2px 4px rgba(67, 56, 202, 0.25)' : 'none',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: isSelected ? '#E0E7FF' : isToday ? '#4338CA' : '#64748B' }}>
                    {day.toLocaleDateString('en-IN', { weekday: 'short' })}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 800, marginTop: '2px' }}>
                    {day.getDate()}
                  </div>
                  <div style={{ fontSize: '9px', fontWeight: 600, color: isSelected ? '#C7D2FE' : '#94A3B8' }}>
                    {day.toLocaleDateString('en-IN', { month: 'short' })}
                  </div>
                  {isToday && (
                    <div style={{ fontSize: '8px', fontWeight: 800, color: isSelected ? '#FFFFFF' : '#4338CA', marginTop: '2px' }}>
                      TODAY
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: `1px solid ${themeTokens.colors.border}`, paddingBottom: '12px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            {[
              { key: 'all', label: `All Visits (${total})` },
              { key: 'open_pool', label: `Open Claim Pool (${openClaimsCount})` },
              { key: 'today', label: `Today's Schedule (${todayVisitsCount})` },
              { key: 'completed', label: 'Completed' },
              { key: 'history', label: 'All History' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: activeTab === tab.key ? 700 : 500,
                  backgroundColor: activeTab === tab.key ? themeTokens.colors.primaryDark : themeTokens.colors.softSurface,
                  color: activeTab === tab.key ? '#FFFFFF' : themeTokens.colors.textSecondary,
                  transition: 'all 0.1s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {activeTab === 'history' && (
              <input
                type="month"
                value={historyMonth}
                onChange={(e) => setHistoryMonth(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: 6, border: `1px solid ${themeTokens.colors.border}`, fontSize: 12 }}
              />
            )}
            <div style={{ width: '260px' }}>
              <input
                placeholder="Search Visit ID, customer, property..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchVisits()}
                style={{
                  width: '100%',
                  padding: '7px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${themeTokens.colors.border}`,
                  fontSize: '12px',
                }}
              />
            </div>
          </div>
        </div>

        {/* Visits Table */}
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>
            Loading visits operational pipeline...
          </div>
        ) : (
          <Table columns={columns as any} data={visits} keyExtractor={(v: any) => v.visit_id} />
        )}
      </Card>

      {/* Schedule Visit Modal */}
      {scheduleModalOpen && (
        <Modal
          isOpen={scheduleModalOpen}
          onClose={() => setScheduleModalOpen(false)}
          title="Schedule Field Visit"
          maxWidth="560px"
        >
          <form onSubmit={handleCreateVisit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {scheduleError && (
              <div style={{ padding: '10px', backgroundColor: '#FEE2E2', borderRadius: '6px', color: '#B91C1C', fontSize: '13px' }}>
                {scheduleError}
              </div>
            )}

            <AutocompleteIdInput
              label="Target Enquiry / Client"
              placeholder="Search enquiry by name, phone, or ID..."
              value={enquiryId}
              onChange={setEnquiryId}
              entityType="enquiry"
              required
              helperText="Search client enquiries by typing 2-3 characters"
            />

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setIsOtherProp(false)} style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', background: !isOtherProp ? '#1D4ED8' : '#fff', color: !isOtherProp ? '#fff' : '#0F172A', fontWeight: 600, fontSize: 12 }}>
                Internal Property
              </button>
              <button type="button" onClick={() => setIsOtherProp(true)} style={{ flex: 1, padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', background: isOtherProp ? '#1D4ED8' : '#fff', color: isOtherProp ? '#fff' : '#0F172A', fontWeight: 600, fontSize: 12 }}>
                Other (Outside Property)
              </button>
            </div>

            {!isOtherProp ? (
              <AutocompleteIdInput
                label="Property ID (8-char)"
                placeholder="Search inventory by society, unit, or ID..."
                value={propertyId}
                onChange={setPropertyId}
                entityType="property"
                required
                helperText="Search properties by typing 2-3 characters of ID, Society, or Unit"
              />
            ) : (
              <div style={{ padding: 10, background: '#F8FAFC', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input placeholder="From where (Broker / Portal / Owner Name & Phone) *" value={externalPropSource} onChange={(e) => setExternalPropSource(e.target.value)} required style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }} />
                <input placeholder="Outside Property ID / Unit No." value={externalPropId} onChange={(e) => setExternalPropId(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <input placeholder="External Owner Name" value={externalOwnerName} onChange={(e) => setExternalOwnerName(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }} />
                  <input placeholder="External Owner Mobile" value={externalOwnerPhone} onChange={(e) => setExternalOwnerPhone(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }} />
                  <select value={externalFurnishing} onChange={(e) => setExternalFurnishing(e.target.value as any)} style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }}>
                    <option value="Semi">Semi</option>
                    <option value="Fully">Fully</option>
                    <option value="Raw">Raw</option>
                  </select>
                </div>
                {isSuperAdmin && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={allowExternalOwnerMobile} onChange={(e) => setAllowExternalOwnerMobile(e.target.checked)} />
                    <span>Show External Owner Mobile to Field Staff</span>
                  </label>
                )}
                <textarea rows={2} placeholder="Full details for Field Executive *" value={externalPropDetails} onChange={(e) => setExternalPropDetails(e.target.value)} required style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }} />
              </div>
            )}

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Scheduled Date & Time *
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assignment Mode *</label>
              <select
                value={visitMode}
                onChange={(e) => setVisitMode(e.target.value as any)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', marginBottom: 8 }}
              >
                <option value="self">Self (Assign to Me)</option>
                <option value="assign">Assign to Field Executive / Executive</option>
                <option value="open">Open Claim Pool</option>
              </select>
              {visitMode === 'assign' && (
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  <option value="">Select Field Executive / Executive...</option>
                  {executives.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.email}) - {u.role.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Visit Notes & Special Instructions
              </label>
              <textarea
                placeholder="e.g. Client prefers morning visit; show amenities & parking"
                value={visitNotes}
                onChange={(e) => setVisitNotes(e.target.value)}
                rows={2}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setScheduleModalOpen(false)} />
              <Button label={savingVisit ? 'Scheduling...' : 'Schedule Visit'} variant="primary" size="sm" disabled={savingVisit} />
            </div>
          </form>
        </Modal>
      )}

      {/* Complete Visit Modal */}
      {completeVisitItem && (
        <Modal
          isOpen={!!completeVisitItem}
          onClose={() => setCompleteVisitItem(null)}
          title={`Complete Visit ${completeVisitItem.visit_id}`}
          maxWidth="500px"
        >
          <form onSubmit={handleComplete} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Visit Outcome
              </label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="Liked Property">Liked Property (High Intent)</option>
                <option value="Deal Closed">🏆 Close Deal Now (Auto-Update Property to Rented/Sold)</option>
                <option value="Requested Second Visit">Requested Second Visit (with Family)</option>
                <option value="Wants Negotiation">Wants Price / Term Negotiation</option>
                <option value="Disliked - Layout">Disliked - Layout / Floor Plan</option>
                <option value="Disliked - Location">Disliked - Society / Location</option>
                <option value="Not Interested">Not Interested in Property</option>
                <option value="Aborted">❌ Abort Enquiry (Record Reason & Cancel)</option>
              </select>
            </div>

            {outcome === 'Deal Closed' && (
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Closed Deal Amount (₹)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 25000"
                  value={dealAmount}
                  onChange={(e) => setDealAmount(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>
            )}

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Remarks & Client Feedback
              </label>
              <textarea
                placeholder="Detailed client comments..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setCompleteVisitItem(null)} />
              <Button label="Mark Completed" variant="primary" size="sm" />
            </div>
          </form>
        </Modal>
      )}

      {/* Reschedule Visit Modal */}
      {rescheduleItem && (
        <Modal
          isOpen={!!rescheduleItem}
          onClose={() => setRescheduleItem(null)}
          title={`Reschedule Visit ${rescheduleItem.visit_id}`}
          maxWidth="500px"
        >
          <form onSubmit={handleReschedule} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                New Scheduled Date & Time *
              </label>
              <input
                type="datetime-local"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Reason for Rescheduling *
              </label>
              <input
                type="text"
                placeholder="e.g. Client requested evening slot"
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button label="Back" variant="outline" size="sm" type="button" onClick={() => setRescheduleItem(null)} />
              <Button label="Confirm Reschedule" variant="primary" size="sm" />
            </div>
          </form>
        </Modal>
      )}

      {/* Cancel Visit Modal */}
      {cancelItem && (
        <Modal
          isOpen={!!cancelItem}
          onClose={() => setCancelItem(null)}
          title={`Cancel Visit ${cancelItem.visit_id}`}
          maxWidth="500px"
        >
          <form onSubmit={handleCancel} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px', color: '#B91C1C' }}>
                Cancellation Reason *
              </label>
              <input
                type="text"
                placeholder="e.g. Customer cancelled / Property already booked"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #DC2626', fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button label="Back" variant="outline" size="sm" type="button" onClick={() => setCancelItem(null)} />
              <Button label="Confirm Cancellation" variant="danger" size="sm" />
            </div>
          </form>
        </Modal>
      )}

      {/* Reassign Visit Modal */}
      {reassignItem && (
        <Modal
          isOpen={!!reassignItem}
          onClose={() => setReassignItem(null)}
          title={`Reassign Visit ${reassignItem.visit_id}`}
          maxWidth="500px"
        >
          <form onSubmit={handleReassign} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Select New Responsible Executive *
              </label>
              <select
                value={reassignExec}
                onChange={(e) => setReassignExec(e.target.value)}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="">Select Executive...</option>
                {executives.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setReassignItem(null)} />
              <Button label="Reassign" variant="primary" size="sm" />
            </div>
          </form>
        </Modal>
      )}

      {/* Full Visit Detail Modal */}
      {detailVisit && (
        <Modal
          isOpen={!!detailVisit}
          onClose={() => setDetailVisit(null)}
          title={`Visit Full Details — ${detailVisit.visit_id}`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <div style={{ padding: 10, background: '#F8FAFC', borderRadius: 8 }}>
              <div><strong>Customer:</strong> {detailVisit.customer_name} ({detailVisit.customer_phone || '—'})</div>
              <div><strong>Enquiry:</strong> {detailVisit.enquiry_id}</div>
              <div><strong>Property:</strong> {detailVisit.property_id} — {detailVisit.property_society}</div>
              {detailVisit.external_property_source && (
                <div><strong>Outside Source:</strong> {detailVisit.external_property_source} (ID: {detailVisit.external_property_id || '—'}) — {detailVisit.external_property_details}</div>
              )}
              <div><strong>Scheduled:</strong> {new Date(detailVisit.scheduled_at).toLocaleString()}</div>
              <div><strong>Status:</strong> {detailVisit.status?.toUpperCase()}</div>
              {detailVisit.outcome && <div><strong>Outcome:</strong> {detailVisit.outcome}</div>}
              {detailVisit.remarks && <div><strong>Remarks:</strong> {detailVisit.remarks}</div>}
              {detailVisit.reschedule_reason && <div><strong>Reschedule Reason:</strong> {detailVisit.reschedule_reason}</div>}
            </div>
            <div style={{ fontWeight: 700, fontSize: 12 }}>Activity Log ({timelineEvents.length})</div>
            <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {timelineEvents.map((ev) => (
                <div key={ev.id} style={{ padding: 8, borderRadius: 6, border: '1px solid #E2E8F0', fontSize: 12 }}>
                  <div style={{ fontWeight: 700 }}>{ev.event_type} • {new Date(ev.created_at).toLocaleString()}</div>
                  <div>By: {ev.actor_name}</div>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {/* Visit Activity Timeline Modal */}
      {timelineVisit && (
        <Modal
          isOpen={!!timelineVisit}
          onClose={() => setTimelineVisit(null)}
          title={`Visit Activity Log — ${timelineVisit.visit_id}`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 400, overflowY: 'auto' }}>
            {timelineEvents.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: 13 }}>No activity events recorded yet.</div>
            ) : (
              timelineEvents.map((ev) => (
                <div key={ev.id} style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                    <span>{ev.event_type}</span>
                    <span style={{ color: '#64748b', fontWeight: 500 }}>{new Date(ev.created_at).toLocaleString()}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>By: {ev.actor_name}</div>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
