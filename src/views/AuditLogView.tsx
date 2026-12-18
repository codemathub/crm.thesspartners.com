import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Table, Column } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { uiConfirm } from '../components/ui/GlobalDialog';
import { themeTokens } from '../theme/tokens';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  Activity,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Key,
  Home,
  Building,
  Calendar,
  Eye,
  Copy,
  Check,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Clock,
  Archive,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from 'lucide-react';
import { api, AuditEventItem } from '../services/api';

const PAGE_SIZE = 25;

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'properties', label: 'Inventory' },
  { id: 'enquiry', label: 'Enquiries' },
  { id: 'visits', label: 'Visits' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'users', label: 'Users' },
  { id: 'performance', label: 'Performance' },
  { id: 'admin', label: 'Admin Logs' },
  { id: 'policy', label: '15-Day Policy' },
  { id: 'deletions', label: 'Deletions' },
];

const extractPlainDetails = (item: any): string => {
  const d = item.diff || item.details || {};
  const parts: string[] = [];
  if (item.summary && !String(item.summary).includes('performed')) {
    parts.push(item.summary);
  }
  if (d.message && !parts.includes(d.message)) parts.push(d.message);
  if (item.description && !parts.includes(item.description)) parts.push(item.description);
  if (d.notes) parts.push(`Notes: ${d.notes}`);
  if (item.notes && d.notes !== item.notes) parts.push(`Notes: ${item.notes}`);
  if (d.remarks) parts.push(`Remarks: ${d.remarks}`);
  if (d.reason) parts.push(`Reason: ${d.reason}`);
  if (d.reschedule_reason) parts.push(`Reschedule Reason: ${d.reschedule_reason}`);
  if (d.outcome) parts.push(`Outcome: ${d.outcome}`);
  if (d.token_notes) parts.push(`Token: ${d.token_notes}`);
  if (d.final_remarks) parts.push(`Closing: ${d.final_remarks}`);
  if (d.external_property_source) parts.push(`External Source: ${d.external_property_source}`);
  if (d.external_property_id) parts.push(`External Unit: ${d.external_property_id}`);
  if (d.external_property_details) parts.push(`External Details: ${d.external_property_details}`);
  if (parts.length === 0 && item.summary) parts.push(item.summary);
  return parts.join(' • ');
};

export const AuditLogView: React.FC = () => {
  const [events, setEvents] = useState<AuditEventItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [selectedEvent, setSelectedEvent] = useState<AuditEventItem | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [includeAdmin, setIncludeAdmin] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Staff / Users & Entity Selectors (Mobile Parity)
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState<string>('');
  const [perfUserId, setPerfUserId] = useState<string>('');
  const [perfData, setPerfData] = useState<any | null>(null);
  const [perfLoading, setPerfLoading] = useState<boolean>(false);
  const [perfSection, setPerfSection] = useState<'visits' | 'enquiries' | 'meetings' | 'deals' | 'other_actions'>('visits');

  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [userLogs, setUserLogs] = useState<AuditEventItem[]>([]);
  const [userLogsLoading, setUserLogsLoading] = useState<boolean>(false);

  const [selectedEntityId, setSelectedEntityId] = useState<string>('');
  const [recordPickerItems, setRecordPickerItems] = useState<any[]>([]);
  const [recordSearch, setRecordSearch] = useState<string>('');

  // 15-Day Policy
  const [policyProperties, setPolicyProperties] = useState<any[]>([]);
  const [policyLoading, setPolicyLoading] = useState<boolean>(false);
  const [policyLifecycle, setPolicyLifecycle] = useState<{ property: any; milestones: any[]; events: any[] } | null>(null);
  const [policyLifecycleLoading, setPolicyLifecycleLoading] = useState<boolean>(false);

  // Start-to-End Story Modal
  const [storyRecord, setStoryRecord] = useState<{ entityType: string; entityId: string; title: string } | null>(null);
  const [storyItems, setStoryItems] = useState<any[]>([]);
  const [storyLoading, setStoryLoading] = useState<boolean>(false);

  const fetchAuditLogs = async (query = search, category = categoryFilter, targetPage = page, incAdmin = includeAdmin, entId = selectedEntityId) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const catList = ['enquiry', 'properties', 'visits', 'meetings', 'users', 'performance', 'admin', 'policy', 'deletions'];
      const isCategory = catList.includes(category);
      const res = await api.getAuditLogs({
        search: query.trim() || undefined,
        category: isCategory ? category : undefined,
        event_type: !isCategory && category !== 'all' ? category : undefined,
        entity_id: entId || undefined,
        include_admin: incAdmin || category === 'admin',
        page: targetPage,
        limit: PAGE_SIZE,
      });
      setEvents(res.items || []);
      setTotalCount(res.total || 0);
      setTotalPages(res.pages || Math.max(1, Math.ceil((res.total || 0) / PAGE_SIZE)));
    } catch (err: any) {
      console.error('Failed to load real audit logs:', err);
      setErrorMsg(err?.message || 'Could not load activity logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getUsers().then((res: any) => {
      const list = Array.isArray(res) ? res : (res?.items || []);
      setAllUsers(list);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (categoryFilter === 'policy') {
      setPolicyLoading(true);
      api.get15DayPolicyProperties()
        .then((res) => setPolicyProperties(res.items || []))
        .catch(() => setPolicyProperties([]))
        .finally(() => setPolicyLoading(false));
    } else if (['properties', 'enquiry', 'visits', 'meetings'].includes(categoryFilter)) {
      const loadPicker = async () => {
        try {
          if (categoryFilter === 'properties') {
            const r: any = await api.getProperties({ limit: 40 });
            setRecordPickerItems((r.items || []).map((p: any) => ({ id: p.property_id, label: `${p.society_name || 'Property'} (${p.property_id})`, sub: `${p.property_type || ''} • ${p.location || ''}` })));
          } else if (categoryFilter === 'enquiry') {
            const r: any = await api.getEnquiries({ search: '' });
            setRecordPickerItems((r.items || []).map((e: any) => ({ id: e.enquiry_id, label: `${e.customer_name || 'Client'} (${e.enquiry_id})`, sub: e.looking_for || e.status || '' })));
          } else if (categoryFilter === 'visits') {
            const r: any = await api.getVisits({ limit: 40 });
            setRecordPickerItems((r.items || []).map((v: any) => ({ id: v.visit_id, label: `${v.customer_name || 'Visit'} (${v.visit_id})`, sub: v.property_society || v.property_id || '' })));
          } else if (categoryFilter === 'meetings') {
            const r: any = await api.getMeetings({});
            setRecordPickerItems((r.items || []).map((m: any) => ({ id: m.id, label: `${m.customer_name || 'Meeting'} (${m.id})`, sub: m.property_label || m.property_id || '' })));
          }
        } catch {
          setRecordPickerItems([]);
        }
      };
      loadPicker();
    }
    fetchAuditLogs(search, categoryFilter, page, includeAdmin, selectedEntityId);
  }, [categoryFilter, page, includeAdmin, selectedEntityId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchAuditLogs(search, categoryFilter, 1, includeAdmin, selectedEntityId);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadPerfForEmployee = async (uid: string) => {
    setPerfUserId(uid);
    if (!uid) { setPerfData(null); return; }
    setPerfLoading(true);
    try {
      const res = await api.getEmployeePerformance(uid);
      setPerfData(res);
    } catch {
      setPerfData(null);
    } finally {
      setPerfLoading(false);
    }
  };

  const loadUserFullHistory = async (uid: string) => {
    setSelectedUserId(uid);
    if (!uid) { setUserLogs([]); return; }
    setUserLogsLoading(true);
    try {
      const res = await api.getAuditLogs({ actor_id: uid, include_admin: true, limit: 150 });
      setUserLogs(res.items || []);
    } catch {
      setUserLogs([]);
    } finally {
      setUserLogsLoading(false);
    }
  };

  const openRecordTimeline = async (entityType: string, entityId: string, title?: string) => {
    const cleanId = String(entityId || '').trim();
    if (!cleanId || cleanId === '—') return;
    setStoryRecord({ entityType, entityId: cleanId, title: title || cleanId });
    setStoryLoading(true);
    setStoryItems([]);
    try {
      const t = (entityType || '').toLowerCase();
      if (t === 'enquiry') {
        const res = await api.getEnquiryTimeline(cleanId);
        setStoryItems(res.events || []);
      } else if (t === 'property') {
        const res = await api.getPropertyTimeline(cleanId);
        setStoryItems(res.items || []);
      } else if (t === 'visit') {
        const res = await api.getVisitTimeline(cleanId);
        setStoryItems(res.items || []);
      } else if (t === 'meeting') {
        const res = await api.getMeetingTimeline(cleanId);
        setStoryItems(res.items || []);
      } else if (t === 'deal') {
        const res = await api.getDealTimeline(cleanId);
        setStoryItems(res.items || []);
      } else {
        const res = await api.getAuditLogs({ entity_id: cleanId, include_admin: true, limit: 100 });
        setStoryItems(res.items || []);
      }
    } catch {
      setStoryItems([]);
    } finally {
      setStoryLoading(false);
    }
  };

  const openPolicyLifecycle = async (propertyId: string) => {
    setPolicyLifecycleLoading(true);
    try {
      const res = await api.get15DayPolicyLifecycle(propertyId);
      setPolicyLifecycle(res);
    } catch {
      setPolicyLifecycle(null);
    } finally {
      setPolicyLifecycleLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatTimestamp = (iso: string) => {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return iso;
    }
  };

  const formatRelativeTime = (iso: string) => {
    if (!iso) return '';
    try {
      const date = new Date(iso);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffSecs < 60) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const getRoleBadgeVariant = (role: string): 'primary' | 'info' | 'neutral' => {
    const r = (role || '').toLowerCase();
    if (r === 'super_admin') return 'primary';
    if (r === 'admin') return 'info';
    return 'neutral';
  };

  const getEventVisuals = (eventType: string) => {
    switch (eventType) {
      case 'user.deleted':
        return {
          icon: <Trash2 size={15} color="#DC2626" />,
          bg: '#FEE2E2',
          border: '#FECACA',
          color: '#991B1B',
          label: 'User Deleted',
        };
      case 'user.reactivated':
        return {
          icon: <UserCheck size={15} color="#16A34A" />,
          bg: '#DCFCE7',
          border: '#BBF7D0',
          color: '#166534',
          label: 'User Reactivated',
        };
      case 'user.deactivated':
        return {
          icon: <UserX size={15} color="#D97706" />,
          bg: '#FEF3C7',
          border: '#FDE68A',
          color: '#92400E',
          label: 'User Deactivated',
        };
      case 'user.created':
        return {
          icon: <Users size={15} color="#2563EB" />,
          bg: '#DBEAFE',
          border: '#BFDBFE',
          color: '#1E40AF',
          label: 'User Created',
        };
      case 'auth.password_reset':
        return {
          icon: <Key size={15} color="#7C3AED" />,
          bg: '#F3E8FF',
          border: '#E9D5FF',
          color: '#6B21A8',
          label: 'Password Reset',
        };
      case 'auth.login_override':
        return {
          icon: <ShieldAlert size={15} color="#DC2626" />,
          bg: '#FEE2E2',
          border: '#FECACA',
          color: '#991B1B',
          label: 'SA Override',
        };
      case 'auth.login_success':
        return {
          icon: <CheckCircle2 size={15} color="#16A34A" />,
          bg: '#DCFCE7',
          border: '#BBF7D0',
          color: '#166534',
          label: 'User Logged In',
        };
      case 'property.created':
        return {
          icon: <Home size={15} color="#059669" />,
          bg: '#D1FAE5',
          border: '#A7F3D0',
          color: '#065F46',
          label: 'Property Listed',
        };
      case 'property.updated':
        return {
          icon: <Building size={15} color="#0284C7" />,
          bg: '#E0F2FE',
          border: '#BAE6FD',
          color: '#0369A1',
          label: 'Property Updated',
        };
      case 'property.archived':
        return {
          icon: <Archive size={15} color="#64748B" />,
          bg: '#F1F5F9',
          border: '#CBD5E1',
          color: '#334155',
          label: 'Property Archived',
        };
      case 'property.deleted':
        return {
          icon: <Trash2 size={15} color="#DC2626" />,
          bg: '#FEE2E2',
          border: '#FECACA',
          color: '#991B1B',
          label: 'Property Deleted',
        };
      case 'visit.scheduled':
        return {
          icon: <Calendar size={15} color="#7C3AED" />,
          bg: '#F3E8FF',
          border: '#E9D5FF',
          color: '#6B21A8',
          label: 'Visit Scheduled',
        };
      case 'visit.completed':
        return {
          icon: <CheckCircle2 size={15} color="#16A34A" />,
          bg: '#DCFCE7',
          border: '#BBF7D0',
          color: '#166534',
          label: 'Visit Completed',
        };
      case 'customer.created':
        return {
          icon: <Users size={15} color="#0D9488" />,
          bg: '#CCFBF1',
          border: '#99F6E4',
          color: '#115E59',
          label: 'Client Registered',
        };
      case 'customer.deleted':
        return {
          icon: <Trash2 size={15} color="#DC2626" />,
          bg: '#FEE2E2',
          border: '#FECACA',
          color: '#991B1B',
          label: 'Customer Deleted',
        };
      case 'enquiry.created':
        return {
          icon: <FileText size={15} color="#4F46E5" />,
          bg: '#EEF2FF',
          border: '#C7D2FE',
          color: '#3730A3',
          label: 'Enquiry Logged',
        };
      case 'enquiry.deleted':
        return {
          icon: <Trash2 size={15} color="#DC2626" />,
          bg: '#FEE2E2',
          border: '#FECACA',
          color: '#991B1B',
          label: 'Enquiry Deleted',
        };
      case 'visit.deleted':
        return {
          icon: <Trash2 size={15} color="#DC2626" />,
          bg: '#FEE2E2',
          border: '#FECACA',
          color: '#991B1B',
          label: 'Visit Deleted',
        };
      default:
        return {
          icon: <Activity size={15} color="#1D4ED8" />,
          bg: themeTokens.colors.softSurface,
          border: themeTokens.colors.border,
          color: themeTokens.colors.primaryDark,
          label: eventType.replace('.', ' ').replace('_', ' ').toUpperCase(),
        };
    }
  };

  const getActorInitials = (name: string) => {
    if (!name) return 'SA';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const columns: Column<AuditEventItem>[] = [
    {
      key: 'event_type',
      header: 'Activity & Action',
      render: (e) => {
        const visual = getEventVisuals(e.event_type);
        return (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: visual.bg,
                border: `1px solid ${visual.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}
            >
              {visual.icon}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '13px', color: themeTokens.colors.textPrimary }}>
                  {e.action_label || visual.label}
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    padding: '1px 5px',
                    borderRadius: '4px',
                    backgroundColor: themeTokens.colors.softSurface,
                    color: themeTokens.colors.textSecondary,
                    border: `1px solid ${themeTokens.colors.border}`,
                  }}
                >
                  {e.event_type}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary, marginTop: '2px', lineHeight: 1.4 }}>
                {e.summary || `${e.actor_name} triggered ${e.event_type}`}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'entity_id',
      header: 'Target Record',
      render: (e) => (
        <div>
          <div style={{ fontWeight: 700, fontSize: '12px', color: themeTokens.colors.primaryDark }}>
            {e.entity_name || e.entity_id}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
            <Badge
              label={e.entity_type.toUpperCase()}
              variant="neutral"
              style={{ fontSize: '9px', padding: '1px 6px' }}
            />
            {e.entity_id && e.entity_id !== '—' && (
              <button
                type="button"
                onClick={(evt) => {
                  evt.stopPropagation();
                  copyToClipboard(e.entity_id, e.id);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: themeTokens.colors.textSecondary,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
                title="Click to copy Record ID"
              >
                <span>ID: {e.entity_id.length > 12 ? `${e.entity_id.slice(0, 10)}...` : e.entity_id}</span>
                {copiedId === e.id ? <Check size={10} color="#16A34A" /> : <Copy size={10} />}
              </button>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'actor_name',
      header: 'Performed By',
      render: (e) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              backgroundColor: themeTokens.colors.primaryDark,
              color: '#FFFFFF',
              fontSize: '11px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {getActorInitials(e.actor_name)}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '12px', color: themeTokens.colors.textPrimary }}>
              {e.actor_name}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
              <Badge
                label={e.actor_role.replace('_', ' ').toUpperCase()}
                variant={getRoleBadgeVariant(e.actor_role)}
                style={{ fontSize: '9px', padding: '1px 5px' }}
              />
              {e.actor_email && (
                <span style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
                  {e.actor_email}
                </span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'timestamp',
      header: 'Time & Origin',
      render: (e) => (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600, fontSize: '12px', color: themeTokens.colors.textPrimary }}>
            <Clock size={12} color={themeTokens.colors.textSecondary} />
            <span>{formatRelativeTime(e.timestamp)}</span>
          </div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            {formatTimestamp(e.timestamp)}
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'monospace', color: themeTokens.colors.textSecondary, marginTop: '1px' }}>
            IP: {e.ip_address || '127.0.0.1'}
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (e) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={(evt) => evt.stopPropagation()}>
          <Button
            label="Inspect"
            size="sm"
            variant="outline"
            icon={<Eye size={12} />}
            onClick={() => {
              setSelectedEvent(e);
            }}
          />
          <Button
            label="Delete"
            size="sm"
            variant="danger"
            icon={<Trash2 size={12} />}
            onClick={async () => {
              if (!(await uiConfirm('Permanently delete this log entry?', 'Delete Log Entry'))) return;
              await api.deleteAuditLog(e.id);
              setEvents((prev) => prev.filter((x) => x.id !== e.id));
              setTotalCount((c) => Math.max(0, c - 1));
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={24} color={themeTokens.colors.primaryDark} />
            <h1 style={{ fontSize: '22px', fontWeight: 800, color: themeTokens.colors.textPrimary, margin: 0 }}>
              Company Activity Log & Audit Trail
            </h1>
          </div>
          <p style={{ fontSize: '13px', color: themeTokens.colors.textSecondary, marginTop: '4px' }}>
            Real-time, plain-language operational log across team & admin activity. Logs older than 3 months are automatically deleted.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: themeTokens.colors.textPrimary, cursor: 'pointer', backgroundColor: '#F8FAFC', padding: '6px 12px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}` }}>
            <input
              type="checkbox"
              checked={includeAdmin}
              onChange={(e) => { setIncludeAdmin(e.target.checked); setPage(1); }}
            />
            <span>Include Admin Actions</span>
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: themeTokens.colors.success, fontWeight: 600, backgroundColor: '#DCFCE7', padding: '6px 12px', borderRadius: '6px', border: '1px solid #BBF7D0' }}>
            <ShieldCheck size={16} color={themeTokens.colors.success} />
            <span>Audit Trail Active</span>
          </div>

          <Button
            label="Refresh"
            variant="outline"
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            onClick={() => fetchAuditLogs()}
          />
        </div>
      </div>

      {/* Filter & Live Search Toolbar */}
      <Card style={{ marginBottom: '16px', padding: '14px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          {/* Search Input Box */}
          <div
            style={{
              flex: 1,
              minWidth: '280px',
              display: 'flex',
              alignItems: 'center',
              backgroundColor: themeTokens.colors.softSurface,
              borderRadius: '8px',
              padding: '8px 14px',
              border: `1px solid ${themeTokens.colors.border}`,
            }}
          >
            <Search size={16} color={themeTokens.colors.textSecondary} style={{ marginRight: '10px' }} />
            <input
              type="text"
              placeholder="Search by actor name, customer, property ID, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '13px',
                width: '100%',
                color: themeTokens.colors.textPrimary,
              }}
            />
          </div>

          {/* Quick Category Filter Pills matching Mobile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setCategoryFilter(cat.id);
                    setSelectedEntityId('');
                    setPage(1);
                  }}
                  style={{
                    backgroundColor: active ? themeTokens.colors.primaryDark : '#FFFFFF',
                    color: active ? '#FFFFFF' : themeTokens.colors.textSecondary,
                    border: `1px solid ${active ? themeTokens.colors.primaryDark : themeTokens.colors.border}`,
                    borderRadius: '20px',
                    padding: '6px 14px',
                    fontSize: '12px',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {cat.id === 'all' ? `All (${totalCount})` : cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Specialized Selectors matching Mobile ActivityLogScreen */}
      {categoryFilter === 'performance' && (
        <Card style={{ marginBottom: '16px', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 size={18} color={themeTokens.colors.primaryDark} />
              <span style={{ fontWeight: 700, fontSize: '14px' }}>Employee Performance Selector</span>
            </div>
            <select
              value={perfUserId}
              onChange={(e) => loadPerfForEmployee(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', minWidth: '260px' }}
            >
              <option value="">-- Select Staff Member --</option>
              {allUsers.filter((u) => ['executive', 'field_executive'].includes((u.role || '').toLowerCase())).map((u) => (
                <option key={u.id || u._id} value={u.id || u._id}>
                  {u.full_name || u.email} ({String(u.role || '').replace('_', ' ').toUpperCase()})
                </option>
              ))}
            </select>
          </div>
          {perfLoading && <div style={{ fontSize: '13px', color: themeTokens.colors.textSecondary }}>Loading performance summary...</div>}
          {perfData && !perfLoading && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(110px, 1fr))', gap: '10px', marginBottom: '14px' }}>
                {[
                  { key: 'visits' as const, label: 'Visits', count: perfData.visits?.total ?? perfData.counts?.visits ?? 0 },
                  { key: 'enquiries' as const, label: 'Enquiries', count: perfData.enquiries?.total ?? perfData.counts?.enquiries ?? 0 },
                  { key: 'meetings' as const, label: 'Meetings', count: perfData.meetings?.total ?? perfData.counts?.meetings ?? 0 },
                  { key: 'deals' as const, label: 'Deals', count: perfData.deals?.total ?? perfData.counts?.deals ?? 0 },
                  { key: 'other_actions' as const, label: 'Other Actions', count: perfData.other_actions?.total ?? perfData.counts?.other_actions ?? 0 },
                ].map((box) => (
                  <button
                    key={box.key}
                    type="button"
                    onClick={() => setPerfSection(box.key)}
                    style={{
                      padding: '10px',
                      borderRadius: '8px',
                      border: `1px solid ${perfSection === box.key ? themeTokens.colors.primaryDark : themeTokens.colors.border}`,
                      backgroundColor: perfSection === box.key ? '#EFF6FF' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: '18px', fontWeight: 800, color: themeTokens.colors.primaryDark }}>{box.count}</div>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: themeTokens.colors.textSecondary }}>{box.label}</div>
                  </button>
                ))}
              </div>
              {(() => {
                const rawSection = perfData[perfSection];
                const perfItems: any[] = Array.isArray(rawSection)
                  ? rawSection
                  : Array.isArray(rawSection?.items)
                    ? rawSection.items
                    : [];
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
                    {perfItems.length === 0 ? (
                      <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>No items in {perfSection.replace('_', ' ')}.</div>
                    ) : (
                      perfItems.map((item: any, idx: number) => (
                        <div
                          key={item.id || idx}
                          onClick={() => openRecordTimeline(item.entity_type || perfSection.slice(0, -1), item.entity_id || item.visit_id || item.enquiry_id || item.id || item.deal_id, item.title || item.customer_name)}
                          style={{ padding: '10px 12px', borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}`, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13px' }}>{item.title || item.customer_name || item.property_label || item.summary || item.entity_id || item.id}</div>
                            <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
                              {[item.subtitle, item.status, item.notes].filter(Boolean).join(' • ') || 'Recorded'}
                            </div>
                          </div>
                          <span style={{ fontSize: '11px', color: themeTokens.colors.primaryDark, fontWeight: 700 }}>View Story →</span>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </Card>
      )}

      {categoryFilter === 'users' && (
        <Card style={{ marginBottom: '16px', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={18} color={themeTokens.colors.primaryDark} />
              <span style={{ fontWeight: 700, fontSize: '14px' }}>User Full History (Login Till Now)</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Filter user..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ padding: '7px 10px', borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '12px' }}
              />
              <select
                value={selectedUserId}
                onChange={(e) => loadUserFullHistory(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', minWidth: '240px' }}
              >
                <option value="">-- Select Any User --</option>
                {allUsers
                  .filter((u) => !userSearch.trim() || `${u.full_name} ${u.email}`.toLowerCase().includes(userSearch.toLowerCase()))
                  .map((u) => (
                    <option key={u.id || u._id} value={u.id || u._id}>
                      {u.full_name || u.email} ({String(u.role || '').replace('_', ' ').toUpperCase()})
                    </option>
                  ))}
              </select>
            </div>
          </div>
          {userLogsLoading && <div style={{ fontSize: '13px', color: themeTokens.colors.textSecondary }}>Loading user history...</div>}
          {selectedUserId && !userLogsLoading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '240px', overflowY: 'auto' }}>
              {userLogs.length === 0 ? (
                <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>No activity recorded for this user.</div>
              ) : (
                userLogs.map((uLog) => (
                  <div key={uLog.id} style={{ padding: '8px 12px', borderRadius: '6px', backgroundColor: '#F8FAFC', border: `1px solid ${themeTokens.colors.border}`, display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ fontSize: '12px' }}>
                      <span style={{ fontWeight: 700 }}>{uLog.action_label || uLog.event_type}</span> — {extractPlainDetails(uLog)}
                    </div>
                    <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, whiteSpace: 'nowrap' }}>{formatTimestamp(uLog.timestamp)}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </Card>
      )}

      {categoryFilter === 'policy' && (
        <Card style={{ marginBottom: '16px', padding: '16px 20px' }}>
          <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '10px' }}>15-Day Policy Properties ({policyProperties.length})</div>
          {policyLoading ? (
            <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>Loading 15-Day Policy properties...</div>
          ) : policyProperties.length === 0 ? (
            <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>No 15-Day Policy properties found.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '10px' }}>
              {policyProperties.map((p: any) => (
                <div
                  key={p.property_id}
                  onClick={() => openPolicyLifecycle(p.property_id)}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}`, cursor: 'pointer', backgroundColor: '#FFFBEB' }}
                >
                  <div style={{ fontWeight: 700, fontSize: '13px', color: '#92400E' }}>{p.society_name || p.property_id}</div>
                  <div style={{ fontSize: '11px', color: '#78350F', marginTop: '2px' }}>{p.property_id} • {p.policy_task_status || 'Active'}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {['properties', 'enquiry', 'visits', 'meetings'].includes(categoryFilter) && recordPickerItems.length > 0 && (
        <Card style={{ marginBottom: '16px', padding: '12px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: themeTokens.colors.textSecondary }}>Filter by Record / Open Story:</span>
            <input
              type="text"
              placeholder="Filter selector..."
              value={recordSearch}
              onChange={(e) => setRecordSearch(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '12px' }}
            />
            <select
              value={selectedEntityId}
              onChange={(e) => { setSelectedEntityId(e.target.value); setPage(1); }}
              style={{ padding: '6px 10px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '12px', minWidth: '240px' }}
            >
              <option value="">All {categoryFilter}</option>
              {recordPickerItems
                .filter((it) => !recordSearch.trim() || `${it.label} ${it.sub}`.toLowerCase().includes(recordSearch.toLowerCase()))
                .map((it) => (
                  <option key={it.id} value={it.id}>{it.label} — {it.sub}</option>
                ))}
            </select>
            {selectedEntityId && (
              <Button
                label="View Start-to-End Story"
                size="sm"
                onClick={() => openRecordTimeline(categoryFilter === 'properties' ? 'property' : categoryFilter === 'visits' ? 'visit' : categoryFilter === 'meetings' ? 'meeting' : 'enquiry', selectedEntityId)}
              />
            )}
          </div>
        </Card>
      )}

      {/* Real Audit Events Table + Pagination */}
      {errorMsg && (
        <div style={{ marginBottom: '12px', padding: '12px 16px', borderRadius: '8px', backgroundColor: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', fontSize: '13px', fontWeight: 600 }}>
          {errorMsg}
        </div>
      )}
      <Card>
        {loading && events.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>
            Loading audit activities...
          </div>
        ) : (
          <>
            <Table
              columns={columns}
              data={events}
              keyExtractor={(e) => e.id}
              onRowClick={(e) => {
                setSelectedEvent(e);
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderTop: `1px solid ${themeTokens.colors.border}` }}>
              <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>
                Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} total records)
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Button
                  label="Previous"
                  size="sm"
                  variant="outline"
                  icon={<ChevronLeft size={14} />}
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                />
                <Button
                  label="Next"
                  size="sm"
                  variant="outline"
                  icon={<ChevronRight size={14} />}
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                />
              </div>
            </div>
          </>
        )}
      </Card>

      {/* User-Friendly Event Inspection Modal */}
      {selectedEvent && (
        <Modal
          isOpen={!!selectedEvent}
          onClose={() => setSelectedEvent(null)}
          title=""
          maxWidth="640px"
        >
          {(() => {
            const visual = getEventVisuals(selectedEvent.event_type);
            const diffObj = selectedEvent.diff && typeof selectedEvent.diff === 'object' ? selectedEvent.diff : null;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '75vh', overflowY: 'auto' }}>
                {/* Header Banner */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '14px', borderBottom: `1px solid ${themeTokens.colors.border}` }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: visual.bg,
                      border: `1px solid ${visual.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {visual.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: themeTokens.colors.textPrimary }}>
                      {selectedEvent.action_label || visual.label}
                    </div>
                    <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
                      {selectedEvent.summary || `Action logged at ${formatTimestamp(selectedEvent.timestamp)}`}
                    </div>
                  </div>
                  <Badge
                    label={selectedEvent.status.toUpperCase()}
                    variant={selectedEvent.status === 'success' ? 'success' : 'danger'}
                  />
                </div>

                {/* Information Grid: Actor & Target */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {/* Actor Card */}
                  <div style={{ padding: '12px', backgroundColor: themeTokens.colors.softSurface, borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}` }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: themeTokens.colors.textSecondary, textTransform: 'uppercase', marginBottom: '6px' }}>
                      Performed By (Actor)
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '13px', color: themeTokens.colors.textPrimary }}>
                      {selectedEvent.actor_name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                      <Badge
                        label={selectedEvent.actor_role.replace('_', ' ').toUpperCase()}
                        variant={getRoleBadgeVariant(selectedEvent.actor_role)}
                        style={{ fontSize: '10px' }}
                      />
                      {selectedEvent.actor_email && (
                        <span style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
                          {selectedEvent.actor_email}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '6px' }}>
                      IP Address: <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{selectedEvent.ip_address || '127.0.0.1'}</span>
                    </div>
                  </div>

                  {/* Target Card */}
                  <div style={{ padding: '12px', backgroundColor: themeTokens.colors.softSurface, borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}` }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: themeTokens.colors.textSecondary, textTransform: 'uppercase', marginBottom: '6px' }}>
                      Target Impacted
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '13px', color: themeTokens.colors.textPrimary }}>
                      {selectedEvent.entity_name || selectedEvent.entity_id}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                      <Badge
                        label={selectedEvent.entity_type.toUpperCase()}
                        variant="neutral"
                        style={{ fontSize: '10px' }}
                      />
                      <span style={{ fontSize: '11px', fontFamily: 'monospace', color: themeTokens.colors.textSecondary }}>
                        ID: {selectedEvent.entity_id}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '6px' }}>
                      Timestamp: {formatTimestamp(selectedEvent.timestamp)}
                    </div>
                  </div>
                </div>

                {/* Human-Readable Details Table */}
                {diffObj && Object.keys(diffObj).length > 0 && (
                  <div style={{ border: `1px solid ${themeTokens.colors.border}`, borderRadius: '8px', overflow: 'hidden' }}>
                    <div style={{ padding: '10px 14px', backgroundColor: themeTokens.colors.softSurface, borderBottom: `1px solid ${themeTokens.colors.border}`, fontWeight: 700, fontSize: '12px', color: themeTokens.colors.textPrimary }}>
                      Key Event Attributes & Changes
                    </div>
                    <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                      {Object.entries(diffObj).map(([key, val]) => (
                        <div key={key} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                          <span style={{ fontWeight: 600, color: themeTokens.colors.textSecondary, textTransform: 'capitalize' }}>
                            {key.replace(/_/g, ' ')}:
                          </span>
                          <span style={{ fontWeight: 700, color: themeTokens.colors.textPrimary, textAlign: 'right' }}>
                            {typeof val === 'object' && val !== null
                              ? Object.entries(val).filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => `${k.replace(/_/g, ' ')}: ${String(v)}`).join(', ') || '—'
                              : String(val ?? '—')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Actions & Close (Edit removed per policy) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: `1px solid ${themeTokens.colors.border}` }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {selectedEvent.entity_id && selectedEvent.entity_id !== '—' && (
                      <Button
                        label="View Start-to-End Story"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const ev = selectedEvent;
                          setSelectedEvent(null);
                          openRecordTimeline(ev.entity_type, ev.entity_id, ev.entity_name || ev.entity_id);
                        }}
                      />
                    )}
                    <Button
                      label="Delete Log"
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        if (!(await uiConfirm('Permanently delete this log entry?', 'Delete Log Entry'))) return;
                        await api.deleteAuditLog(selectedEvent.id);
                        setSelectedEvent(null);
                        fetchAuditLogs();
                      }}
                    />
                  </div>
                  <Button
                    label="Close"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedEvent(null)}
                  />
                </div>
              </div>
            );
          })()}
        </Modal>
      )}

      {/* Start-to-End Record Story Modal */}
      {storyRecord && (
        <Modal isOpen={!!storyRecord} onClose={() => setStoryRecord(null)} title={`Start-to-End History: ${storyRecord.title}`} maxWidth="640px">
          {storyLoading ? (
            <div style={{ padding: '24px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>Loading timeline...</div>
          ) : storyItems.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>No timeline events found.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '65vh', overflowY: 'auto' }}>
              {storyItems.map((ev: any, idx: number) => (
                <div key={ev.id || idx} style={{ padding: '10px 14px', borderRadius: '8px', border: `1px solid ${themeTokens.colors.border}`, backgroundColor: '#F8FAFC' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700, fontSize: '12px', color: themeTokens.colors.primaryDark }}>{ev.actor_name || 'Staff'} ({String(ev.actor_role || '').replace('_', ' ')})</span>
                    <span style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>{formatTimestamp(ev.created_at || ev.timestamp)}</span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: themeTokens.colors.textPrimary }}>{ev.title || ev.message || ev.action_label || ev.event_type}</div>
                  {ev.description && <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>{ev.description}</div>}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {/* 15-Day Policy Lifecycle Modal */}
      {(policyLifecycle || policyLifecycleLoading) && (
        <Modal isOpen={true} onClose={() => setPolicyLifecycle(null)} title="15-Day Policy Full Lifecycle" maxWidth="640px">
          {policyLifecycleLoading ? (
            <div style={{ padding: '24px', textAlign: 'center' }}>Loading lifecycle...</div>
          ) : policyLifecycle ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '65vh', overflowY: 'auto' }}>
              <div style={{ fontWeight: 800, fontSize: '15px' }}>{policyLifecycle.property?.society_name} ({policyLifecycle.property?.property_id})</div>
              {(policyLifecycle.milestones || []).map((m: any, idx: number) => (
                <div key={idx} style={{ padding: '8px 12px', borderRadius: '6px', backgroundColor: m.done ? '#DCFCE7' : '#FEF3C7', fontSize: '12px', fontWeight: 600 }}>
                  {m.done ? 'Done' : 'Pending'}: {m.label} {m.by ? `— by ${m.by}` : ''}
                </div>
              ))}
              {(policyLifecycle.events || []).map((ev: any, idx: number) => (
                <div key={idx} style={{ padding: '8px 12px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '12px' }}>
                  <div style={{ fontWeight: 700 }}>{ev.actor_name} • {formatTimestamp(ev.created_at)}</div>
                  <div>{extractPlainDetails(ev)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </Modal>
      )}
    </div>
  );
};
