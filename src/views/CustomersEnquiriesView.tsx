import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Table, Column } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { uiConfirm, uiAlert } from '../components/ui/GlobalDialog';
import { themeTokens } from '../theme/tokens';
import { Search, Plus, FileText, AlertTriangle, Eye, Share2, Download, Upload, Phone, MessageCircle, Calendar, CheckCircle2, Clock, UserCheck, Trash2 } from 'lucide-react';
import { api, validateMobileNumber } from '../services/api';
import { parseUtcDate, formatDateTime, formatDate, formatTime } from '../utils/dateUtils';
import { ExcelImportModal } from '../components/ExcelImportModal';
import { Customer360Modal } from '../components/Customer360Modal';

export interface CustomersEnquiriesViewProps {
  initialCustomerId?: string | null;
  onClearInitialCustomerId?: () => void;
  userRole?: string;
}

export const CustomersEnquiriesView: React.FC<CustomersEnquiriesViewProps> = ({
  initialCustomerId,
  onClearInitialCustomerId,
  userRole,
}) => {
  const isSuperAdmin = userRole === 'super_admin' || userRole === 'admin';
  const [enqMeetings, setEnqMeetings] = useState<any[]>([]);
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [meetingPropId, setMeetingPropId] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingNotes, setMeetingNotes] = useState('');
  const [conversionType, setConversionType] = useState<'direct_property' | 'broker_outer'>('direct_property');
  const [tokenAmount, setTokenAmount] = useState<number | ''>('');
  const [tokenReceived, setTokenReceived] = useState(false);
  const [tokenReceiptShared, setTokenReceiptShared] = useState(false);
  const [ownerAsk, setOwnerAsk] = useState<number | ''>('');
  const [customerSays, setCustomerSays] = useState('');
  const [finalPrice, setFinalPrice] = useState<number | ''>('');
  const [activeTab] = useState<'customers' | 'enquiries'>('enquiries');

  // Customer State & Filters
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerTotal, setCustomerTotal] = useState(0);
  const [customerSearch, setCustomerSearch] = useState('');
  const [custTypeFilter, setCustTypeFilter] = useState('all');
  const [custPriorityFilter, setCustPriorityFilter] = useState('all');
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customer360Id, setCustomer360Id] = useState<string | null>(null);

  useEffect(() => {
    if (initialCustomerId) {
      setCustomer360Id(initialCustomerId);
      if (onClearInitialCustomerId) onClearInitialCustomerId();
    }
  }, [initialCustomerId]);

  // Enquiry State & Filters
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [enquiryTotal, setEnquiryTotal] = useState(0);
  const [executivesList, setExecutivesList] = useState<any[]>([]);
  const [assignExecId, setAssignExecId] = useState('');
  const [enquirySearch, setEnquirySearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterTransaction, setFilterTransaction] = useState('all');
  const [activeOnly, setActiveOnly] = useState<boolean>(true);
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);

  // Enquiry Detail Drawer / Modal State
  const [selectedEnquiryDetail, setSelectedEnquiryDetail] = useState<any | null>(null);
  const [enquiryTimeline, setEnquiryTimeline] = useState<any[]>([]);
  const [loadingTimeline, setLoadingTimeline] = useState<boolean>(false);
  const [timelineNote, setTimelineNote] = useState('');
  const [submittingTimelineNote, setSubmittingTimelineNote] = useState(false);

  // Excel Import / Export State (Phase 13 / PRD 5.19)
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    try {
      setExporting(true);
      await api.downloadExcelExport('enquiries');
    } catch (err: any) {
      uiAlert(err.message || 'Export failed', 'Error', 'error');
    } finally {
      setExporting(false);
    }
  };

  // Add Customer Modal
  const [addCustModal, setAddCustModal] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAltPhone, setCustAltPhone] = useState('');
  const [custWaPhone, setCustWaPhone] = useState('');
  const [custType, setCustType] = useState('tenant');
  const [custPriority, setCustPriority] = useState('urgent');
  const [custNotes, setCustNotes] = useState('');
  const [sharedReason, setSharedReason] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState<any | null>(null);
  const [savingCust, setSavingCust] = useState(false);
  const [custError, setCustError] = useState<string | null>(null);

  // Add Enquiry Modal
  const [addEnqModal, setAddEnqModal] = useState(false);
  const [selectedCustId, setSelectedCustId] = useState('');
  const [selectedCustName, setSelectedCustName] = useState('');
  const [lookingFor, setLookingFor] = useState('2 BHK');
  const [configurationsMulti, setConfigurationsMulti] = useState<string[]>(['2 BHK']);
  const [furnishingPrefsMulti, setFurnishingPrefsMulti] = useState<string[]>(['Semi-Furnished']);
  const [enqFurnishing, setEnqFurnishing] = useState<'Semi' | 'Fully' | 'Raw'>('Semi');
  const [moveInDate, setMoveInDate] = useState('');
  const [enqLeadSource, setEnqLeadSource] = useState('Phone Call');
  const [enqLeadOtherName, setEnqLeadOtherName] = useState('');
  const [enqLeadOtherPhone, setEnqLeadOtherPhone] = useState('');
  const [enqLeadOtherDetails, setEnqLeadOtherDetails] = useState('');
  const [transactionType, setTransactionType] = useState<'rent' | 'sale'>('rent');
  const [budgetMin, setBudgetMin] = useState<number | ''>(20000);
  const [budgetMax, setBudgetMax] = useState<number | ''>(25000);
  const [locationPref, setLocationPref] = useState('Sector 4 Greater Noida');
  const [tenantType, setTenantType] = useState('Family');
  const [enqNotes, setEnqNotes] = useState('');
  const [savingEnq, setSavingEnq] = useState(false);
  const [enqError, setEnqError] = useState<string | null>(null);

  // Customer Detail Drawer / Modal
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<{ customer: any; enquiries: any[] } | null>(null);

  // Enquiry Status Modal
  const [statusModalEnquiry, setStatusModalEnquiry] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState('contacted');
  const [abortReason, setAbortReason] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [dealPropertyId, setDealPropertyId] = useState('');
  const [dealAmount, setDealAmount] = useState<number | ''>('');


  // Property Matches Modal
  const [matchesModalEnquiry, setMatchesModalEnquiry] = useState<any | null>(null);
  const [matchesList] = useState<any[]>([]);
  const [loadingMatches] = useState(false);

  // Schedule Showing from Matches Modal State
  const [scheduleShowingProp, setScheduleShowingProp] = useState<any | null>(null);
  const [showingDateTime, setShowingDateTime] = useState('');
  const [showingNotes, setShowingNotes] = useState('');
  const [schedulingVisit, setSchedulingVisit] = useState(false);

  const openScheduleFromMatch = (prop: any) => {
    setScheduleShowingProp(prop);
    const now = new Date();
    now.setHours(now.getHours() + 2);
    now.setMinutes(0);
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setShowingDateTime(localIso);
    setShowingNotes(`Site visit showing for #${prop.property_id} at ${prop.society_name || 'Society'}`);
  };

  const handleConfirmScheduleShowing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchesModalEnquiry || !scheduleShowingProp || !showingDateTime) return;
    setSchedulingVisit(true);
    try {
      await api.createVisit({
        enquiry_id: matchesModalEnquiry.enquiry_id,
        property_id: scheduleShowingProp.property_id,
        scheduled_at: new Date(showingDateTime).toISOString(),
        notes: showingNotes.trim() || undefined,
      });
      uiAlert(`Site showing scheduled for Unit #${scheduleShowingProp.property_id}!`, 'Visit Scheduled', 'success');
      setScheduleShowingProp(null);
      fetchEnquiries();
      if (selectedEnquiryDetail) {
        openEnquiryDetail(selectedEnquiryDetail);
      }
    } catch (err: any) {
      uiAlert(err.message || 'Could not schedule visit.', 'Error', 'error');
    } finally {
      setSchedulingVisit(false);
    }
  };

  /* Matches disabled per request
  const _openMatchesModal = async (enquiry: any) => {
    setMatchesModalEnquiry(enquiry);
    setLoadingMatches(true);
    setMatchesList([]);
    try {
      const res = await api.getEnquiryMatches(enquiry.enquiry_id);
      setMatchesList(res.matches);
    } catch (err: any) {
      uiAlert(`Could not retrieve matching properties: ${err.message}`, 'Error', 'error');
    } finally {
      setLoadingMatches(false);
    }
  };
  */

  const fetchCustomers = async () => {
    setLoadingCustomers(true);
    try {
      const res = await api.getCustomers(
        customerSearch.trim() || undefined,
        custTypeFilter !== 'all' ? custTypeFilter : undefined,
        custPriorityFilter !== 'all' ? custPriorityFilter : undefined
      );
      setCustomers(res.items);
      setCustomerTotal(res.total);
    } catch {
      // Handle error
    } finally {
      setLoadingCustomers(false);
    }
  };

  const fetchEnquiries = async () => {
    setLoadingEnquiries(true);
    try {
      const res = await api.getEnquiries({
        search: enquirySearch.trim() || undefined,
        status: filterStatus !== 'all' ? filterStatus : undefined,
        transaction_type: filterTransaction !== 'all' ? filterTransaction : undefined,
        active_only: activeOnly,
      });
      setEnquiries(res.items);
      setEnquiryTotal(res.total);
    } catch {
      // Handle error
    } finally {
      setLoadingEnquiries(false);
    }
  };

  const [otherActiveEnquiries, setOtherActiveEnquiries] = useState<any[]>([]);

  const openEnquiryDetail = async (enquiry: any) => {
    setSelectedEnquiryDetail(enquiry);
    setOtherActiveEnquiries([]);
    setLoadingTimeline(true);
    try {
      const dos = await api.getEnquiryDossier(enquiry.enquiry_id);
      setSelectedEnquiryDetail(dos.enquiry || enquiry);
      setOtherActiveEnquiries(dos.other_active_enquiries || []);
      setEnquiryTimeline(dos.timeline || []);
    } catch {
      try {
        const res = await api.getEnquiryTimeline(enquiry.enquiry_id);
        setEnquiryTimeline(res.events || []);
      } catch (err: any) {
        console.error('Failed to load timeline:', err);
        setEnquiryTimeline([]);
      }
    } finally {
      setLoadingTimeline(false);
    }
  };

  const handleAddTimelineNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiryDetail || !timelineNote.trim()) return;
    setSubmittingTimelineNote(true);
    try {
      await api.createFollowUp({
        enquiry_id: selectedEnquiryDetail.enquiry_id,
        scheduled_at: new Date().toISOString(),
        notes: timelineNote.trim(),
      });
      setTimelineNote('');
      const res = await api.getEnquiryTimeline(selectedEnquiryDetail.enquiry_id);
      setEnquiryTimeline(res.events || []);
    } catch (err: any) {
      uiAlert(`Could not log note: ${err.message}`, 'Error', 'error');
    } finally {
      setSubmittingTimelineNote(false);
    }
  };

  // Initial fetch of both counts so tabs display real counts immediately
  useEffect(() => {
    fetchEnquiries();
    fetchCustomers();
    if (isSuperAdmin) {
      api.getUsers()
        .then((users: any) => {
          const list = Array.isArray(users) ? users : (users?.items || []);
          setExecutivesList(
            list.filter((u: any) =>
              ['executive', 'admin', 'super_admin'].includes(String(u.role || '').toLowerCase()) &&
              String(u.account_status || 'active').toLowerCase() === 'active'
            )
          );
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'customers') fetchCustomers();
      else fetchEnquiries();
    }, 200);
    return () => clearTimeout(timer);
  }, [activeTab, filterStatus, filterTransaction, activeOnly, custTypeFilter, custPriorityFilter, customerSearch, enquirySearch]);

  // Non-blocking repeat-client phone checker on phone input blur
  const handleCheckPhone = async () => {
    if (!custPhone.trim() || custPhone.trim().length < 8) return;
    try {
      const res = await api.checkEnquiryPhone(custPhone.trim());
      if (res.has_existing && res.matches.length > 0) {
        setDuplicateWarning({ ...res.matches[0], active_count: res.active_count, total_count: res.total_count });
      } else {
        setDuplicateWarning(null);
      }
    } catch {
      // ignore
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCustName = custName.trim();
    const cleanCustPhone = custPhone.trim();

    if (!cleanCustName || cleanCustName.length < 2) {
      setCustError('Customer Name is compulsory (min 2 characters).');
      return;
    }

    const phoneVal = validateMobileNumber(cleanCustPhone, 'Customer Mobile Number');
    if (!phoneVal.valid) {
      setCustError(phoneVal.error || 'Please enter a valid customer mobile number.');
      return;
    }

    if (custAltPhone.trim()) {
      const altVal = validateMobileNumber(custAltPhone.trim(), 'Alternate Phone');
      if (!altVal.valid) {
        setCustError(altVal.error || 'Please enter a valid alternate phone.');
        return;
      }
    }

    setSavingCust(true);
    setCustError(null);
    try {
      const res = await api.createCustomer({
        name: cleanCustName,
        primary_phone: cleanCustPhone,
        alternate_phone: custAltPhone.trim() || undefined,
        whatsapp_phone: custWaPhone.trim() || undefined,
        customer_type: custType,
        priority: custPriority,
        notes: custNotes.trim() || undefined,
        shared_phone_reason: sharedReason.trim() || undefined,
      });
      setAddCustModal(false);
      resetCustomerForm();
      fetchCustomers();
      // Prompt to immediately add enquiry
      if (await uiConfirm(`Customer ${res.name} (${res.customer_id}) created. Add an enquiry now?`, 'Customer Created', false)) {
        openAddEnquiryForCustomer(res.customer_id, res.name);
      }
    } catch (err: any) {
      setCustError(err.message || 'Failed to create customer');
    } finally {
      setSavingCust(false);
    }
  };

  const openAddEnquiryForCustomer = (cid: string, cname: string) => {
    setSelectedCustId(cid);
    setSelectedCustName(cname);
    setAddEnqModal(true);
  };

  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedLookingFor = configurationsMulti.length > 0 ? configurationsMulti.join(', ') : lookingFor.trim();
    if (!resolvedLookingFor) {
      setEnqError('Please select or enter at least one property configuration (e.g. 2 BHK).');
      return;
    }
    if (!selectedCustId && (!custName.trim() || !custPhone.trim())) {
      setEnqError('Client name and phone number are required.');
      return;
    }
    if (!budgetMin || !budgetMax || Number(budgetMin) > Number(budgetMax)) {
      setEnqError('Please specify valid budget range (Min <= Max).');
      return;
    }
    setSavingEnq(true);
    setEnqError(null);
    try {
      await api.createEnquiry({
        ...(selectedCustId ? { customer_id: selectedCustId } : {}),
        customer_name: custName.trim() || selectedCustName || undefined,
        customer_phone: custPhone.trim() || undefined,
        alternate_phone: custAltPhone.trim() || undefined,
        whatsapp_phone: custWaPhone.trim() || undefined,
        customer_type: custType,
        priority: custPriority,
        transaction_type: transactionType,
        looking_for: resolvedLookingFor,
        configurations: configurationsMulti.length > 0 ? configurationsMulti : [resolvedLookingFor],
        furnishing: furnishingPrefsMulti[0] || enqFurnishing,
        furnishing_preferences: furnishingPrefsMulti.length > 0 ? furnishingPrefsMulti : [enqFurnishing],
        move_in_date: moveInDate || undefined,
        move_in_by: moveInDate || undefined,
        lead_source: enqLeadSource,
        lead_source_other: enqLeadSource === 'Other' ? {
          name: enqLeadOtherName.trim() || undefined,
          phone: enqLeadOtherPhone.trim() || undefined,
          details: enqLeadOtherDetails.trim() || undefined,
        } : undefined,
        preferred_locations: [locationPref],
        budget_min: Number(budgetMin),
        budget_max: Number(budgetMax),
        tenant_type: tenantType,
        responsible_employee_id: assignExecId || undefined,
        notes: enqNotes.trim() || undefined,
      });
      setAddEnqModal(false);
      setAssignExecId('');
      resetEnquiryForm();
      fetchEnquiries();
      if (selectedCustomerDetail) {
        // Refresh customer drawer
        openCustomerDetails(selectedCustId);
      }
    } catch (err: any) {
      setEnqError(err.message || 'Failed to save enquiry');
    } finally {
      setSavingEnq(false);
    }
  };

  const openCustomerDetails = async (cid: string) => {
    try {
      const res = await api.getCustomer(cid);
      setSelectedCustomerDetail(res);
    } catch (err: any) {
      uiAlert(`Could not load customer: ${err.message}`, 'Error', 'error');
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalEnquiry) return;
    try {
      if (newStatus === 'deal_closed') {
        if (!dealPropertyId.trim()) {
          uiAlert('Please enter or select the closed Property ID.', 'Validation', 'error');
          return;
        }
        await api.closeEnquiryDeal(statusModalEnquiry.enquiry_id, {
          property_id: dealPropertyId.trim().toUpperCase(),
          conversion_type: conversionType,
          deal_amount: finalPrice ? Number(finalPrice) : (dealAmount ? Number(dealAmount) : undefined),
          owner_ask: ownerAsk ? Number(ownerAsk) : undefined,
          customer_says: customerSays.trim() || undefined,
          final_price: finalPrice ? Number(finalPrice) : undefined,
          token_amount: tokenAmount ? Number(tokenAmount) : undefined,
          token_checklist: {
            token_received: tokenReceived,
            token_receipt_shared: tokenReceiptShared,
          },
          final_remarks: statusNotes.trim() || undefined,
        });
        uiAlert(`Deal moved to Closing Deals! Property '${dealPropertyId.trim().toUpperCase()}' updated.`, 'Deal Updated', 'success');
      } else if (newStatus === 'aborted') {
        if (!abortReason.trim()) {
          uiAlert('Please provide a mandatory abort reason.', 'Validation', 'error');
          return;
        }
        await api.abortEnquiry(statusModalEnquiry.enquiry_id, {
          reason: abortReason.trim(),
          final_remarks: statusNotes.trim() || undefined,
        });
        uiAlert(`Enquiry '${statusModalEnquiry.enquiry_id}' marked as aborted.`, 'Enquiry Aborted', 'info');
      } else {
        await api.changeEnquiryStatus(
          statusModalEnquiry.enquiry_id,
          newStatus,
          undefined,
          statusNotes.trim() || undefined
        );
      }
      const updatedEnqId = statusModalEnquiry.enquiry_id;
      setStatusModalEnquiry(null);
      setDealPropertyId('');
      setDealAmount('');
      setAbortReason('');
      if (selectedEnquiryDetail?.enquiry_id === updatedEnqId) {
        setSelectedEnquiryDetail((prev: any) => (prev ? { ...prev, status: newStatus } : null));
      }
      fetchEnquiries();
    } catch (err: any) {
      uiAlert(`Status update failed: ${err.message}`, 'Error', 'error');
    }
  };

  const handleDeleteEnquiry = async (enquiryId: string) => {
    if (!(await uiConfirm(`Permanently delete enquiry #${enquiryId}? This action cannot be undone.`, 'Delete Enquiry'))) return;
    try {
      await api.deleteEnquiry(enquiryId);
      if (selectedEnquiryDetail?.enquiry_id === enquiryId) {
        setSelectedEnquiryDetail(null);
      }
      if (statusModalEnquiry?.enquiry_id === enquiryId) {
        setStatusModalEnquiry(null);
      }
      fetchEnquiries();
    } catch (err: any) {
      uiAlert(`Delete failed: ${err.message}`, 'Error', 'error');
    }
  };

  const handleDeleteCustomer = async (customerId: string, customerName?: string) => {
    if (!(await uiConfirm(`Permanently delete customer ${customerName || customerId} and all linked enquiries/visits? This cannot be undone.`, 'Delete Customer'))) return;
    try {
      await api.deleteCustomer(customerId);
      if (customer360Id === customerId) {
        setCustomer360Id(null);
      }
      fetchCustomers();
      fetchEnquiries();
    } catch (err: any) {
      uiAlert(`Delete failed: ${err.message}`, 'Error', 'error');
    }
  };

  const resetCustomerForm = () => {
    setCustName('');
    setCustPhone('');
    setCustAltPhone('');
    setCustWaPhone('');
    setCustNotes('');
    setSharedReason('');
    setDuplicateWarning(null);
  };

  const resetEnquiryForm = () => {
    setEnqNotes('');
    setEnqError(null);
  };

  // Columns for Customer Table
  const customerColumns: Column<any>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (c) => (
        <span
          onClick={() => setCustomer360Id(c.customer_id)}
          style={{ fontWeight: 600, cursor: 'pointer', color: '#1E293B' }}
          title="Open Enquiry Details"
        >
          {c.name}
        </span>
      ),
    },
    { key: 'primary_phone', header: 'Primary Phone' },
    { key: 'customer_type', header: 'Type', render: (c) => <span style={{ textTransform: 'capitalize' }}>{c.customer_type}</span> },
    {
      key: 'priority',
      header: 'Priority',
      render: (c) => (
        <Badge
          label={
            c.priority === 'immediate' || c.priority === 'hot'
              ? 'Immediate'
              : c.priority === 'urgent' || c.priority === 'warm'
                ? 'Urgent'
                : 'Flexible'
          }
          variant={
            c.priority === 'immediate' || c.priority === 'hot'
              ? 'danger'
              : c.priority === 'urgent' || c.priority === 'warm'
                ? 'warning'
                : 'neutral'
          }
        />
      ),
    },
    {
      key: 'enquiries_count',
      header: 'Enquiries',
      render: (c) => <span style={{ fontWeight: 700 }}>{c.enquiries_count} enquiries</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div style={{ display: 'flex', gap: '6px' }} onClick={(ev) => ev.stopPropagation()}>
          <Button
            label="Details"
            icon={<Eye size={13} />}
            variant="outline"
            size="sm"
            onClick={() => setCustomer360Id(c.customer_id)}
          />
          <Button label="+ Enquiry" variant="primary" size="sm" onClick={() => openAddEnquiryForCustomer(c.customer_id, c.name)} />
          {isSuperAdmin && (
            <Button
              label=""
              icon={<Trash2 size={13} />}
              variant="danger"
              size="sm"
              title="Delete Customer"
              onClick={() => handleDeleteCustomer(c.customer_id, c.name)}
            />
          )}
        </div>
      ),
    },
  ];

  // Columns for Enquiry Table
  const enquiryColumns: Column<any>[] = [
    {
      key: 'enquiry_id',
      header: 'Enquiry ID',
      render: (e) => (
        <span
          onClick={(ev) => {
            ev.stopPropagation();
            openEnquiryDetail(e);
          }}
          style={{ fontWeight: 800, color: themeTokens.colors.primaryDark, cursor: 'pointer' }}
          title="Click to view full Enquiry Details & Timeline"
        >
          {e.enquiry_id}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Date & Time',
      render: (e) => {
        if (!e.created_at) return <span style={{ color: '#94A3B8' }}>—</span>;
        const d = parseUtcDate(e.created_at);
        return (
          <div style={{ fontSize: '11px', color: '#475569', minWidth: '105px' }}>
            <div style={{ fontWeight: 600 }}>{formatDate(d)}</div>
            <div style={{ color: '#94A3B8' }}>{formatTime(d)}</div>
          </div>
        );
      },
    },
    {
      key: 'customer_name',
      header: 'Customer',
      render: (e) => (
        <div
          onClick={(ev) => {
            ev.stopPropagation();
            const targetId = e.customer_id || e.customer_phone || e.customer_name;
            if (targetId) setCustomer360Id(targetId);
          }}
          style={{ cursor: 'pointer' }}
          title="Click to view Enquiry Details"
        >
          <div
            style={{
              fontWeight: 700,
              color: '#312E81',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span style={{ textDecoration: 'underline' }}>{e.customer_name}</span>
            <Eye size={13} color="#4F46E5" />
          </div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            {e.customer_phone}
          </div>
        </div>
      ),
    },
    {
      key: 'looking_for',
      header: 'Looking For',
      render: (e) => (
        <div>
          <span style={{ fontWeight: 600 }}>{e.looking_for}</span>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, textTransform: 'capitalize' }}>{e.transaction_type}</div>
        </div>
      ),
    },
    {
      key: 'budget',
      header: 'Budget Range',
      render: (e) => (
        <div>
          <span style={{ fontWeight: 700 }}>₹{(e.budget_min ?? 0).toLocaleString('en-IN')} - ₹{(e.budget_max ?? 0).toLocaleString('en-IN')}</span>
          <span style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>{e.transaction_type === 'rent' ? '/mo' : ''}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => {
        let variant: 'success' | 'primary' | 'warning' | 'danger' | 'neutral' = 'neutral';
        if (e.status === 'deal_closed') variant = 'success';
        else if (e.status === 'visit_scheduled' || e.status === 'negotiation') variant = 'primary';
        else if (e.status === 'follow_up' || e.status === 'contacted') variant = 'warning';
        else if (e.status === 'aborted') variant = 'danger';
        return <Badge label={e.status.replace('_', ' ')} variant={variant} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (e) => (
        <div style={{ display: 'flex', gap: '6px' }} onClick={(ev) => ev.stopPropagation()}>
          <Button
            label="Details"
            icon={<FileText size={12} />}
            variant="outline"
            size="sm"
            onClick={() => openEnquiryDetail(e)}
            title="Open Enquiry Details & Executive Timeline"
          />
          {/* Matches disabled per request
          <Button
            label="Matches"
            icon={<Sparkles size={13} />}
            variant="primary"
            size="sm"
            onClick={() => openMatchesModal(e)}
          />
          */}
          <Button
            label="Status"
            variant="outline"
            size="sm"
            onClick={() => {
              setStatusModalEnquiry(e);
              setNewStatus(e.status);
            }}
          />
          {isSuperAdmin && (
            <Button
              label=""
              icon={<Trash2 size={13} />}
              variant="danger"
              size="sm"
              title="Delete Enquiry"
              onClick={() => handleDeleteEnquiry(e.enquiry_id)}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: themeTokens.colors.textPrimary }}>
            Enquiries
          </h1>
          <p style={{ fontSize: '13px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            Unified customer profiles with multiple enquiries per client, duplicate phone detection, and lifecycle tracking.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            label="Import Excel"
            variant="outline"
            icon={<Upload size={14} />}
            onClick={() => setImportModalOpen(true)}
          />
          <Button
            label={exporting ? 'Exporting...' : 'Export Enquiries'}
            variant="outline"
            icon={<Download size={14} />}
            onClick={handleExport}
            disabled={exporting}
          />
          {isSuperAdmin && (
            <Button
              label="New Enquiry"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                setSelectedCustId('');
                setSelectedCustName('');
                resetCustomerForm();
                resetEnquiryForm();
                setAddEnqModal(true);
              }}
            />
          )}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card style={{ marginBottom: '20px', padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: themeTokens.colors.softSurface,
              borderRadius: '6px',
              padding: '6px 12px',
              flex: 1,
              minWidth: '240px',
            }}
          >
            <Search size={16} color={themeTokens.colors.textSecondary} style={{ marginRight: '8px' }} />
            <input
              type="text"
              placeholder={activeTab === 'enquiries' ? "Search enquiries by customer, ID, looking for..." : "Search customers by name, phone, ID..."}
              value={activeTab === 'enquiries' ? enquirySearch : customerSearch}
              onChange={(e) => {
                if (activeTab === 'enquiries') setEnquirySearch(e.target.value);
                else setCustomerSearch(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (activeTab === 'enquiries') fetchEnquiries();
                  else fetchCustomers();
                }
              }}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '13px', width: '100%' }}
            />
          </div>

          {activeTab === 'enquiries' ? (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', backgroundColor: '#E2E8F0', borderRadius: '6px', padding: '2px' }}>
                <button
                  type="button"
                  onClick={() => setActiveOnly(true)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '5px',
                    border: 'none',
                    backgroundColor: activeOnly ? '#4338CA' : 'transparent',
                    color: activeOnly ? '#FFFFFF' : '#475569',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Active Only
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOnly(false)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '5px',
                    border: 'none',
                    backgroundColor: !activeOnly ? '#4338CA' : 'transparent',
                    color: !activeOnly ? '#FFFFFF' : '#475569',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  All / History
                </button>
              </div>

              <select
                value={filterTransaction}
                onChange={(e) => setFilterTransaction(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${themeTokens.colors.border}`,
                  fontSize: '12px',
                  backgroundColor: '#FFFFFF',
                  fontWeight: 600,
                  outline: 'none',
                }}
              >
                <option value="all">All Transactions</option>
                <option value="rent">Rent Only</option>
                <option value="sale">Sale Only</option>
              </select>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['all', 'new', 'contacted', 'visit_scheduled', 'deal_closed', 'aborted'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStatus(st)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '20px',
                      border: `1px solid ${filterStatus === st ? themeTokens.colors.primaryDark : themeTokens.colors.border}`,
                      backgroundColor: filterStatus === st ? themeTokens.colors.primaryDark : themeTokens.colors.surface,
                      color: filterStatus === st ? '#FFFFFF' : themeTokens.colors.textSecondary,
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                    }}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={custTypeFilter}
                onChange={(e) => setCustTypeFilter(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${themeTokens.colors.border}`,
                  fontSize: '12px',
                  backgroundColor: '#FFFFFF',
                  fontWeight: 600,
                  outline: 'none',
                }}
              >
                <option value="all">All Customer Types</option>
                <option value="tenant">Tenant</option>
                <option value="buyer">Buyer</option>
                <option value="owner">Owner / Landlord</option>
                <option value="investor">Investor</option>
              </select>

              <div style={{ display: 'flex', gap: '6px' }}>
                {['all', 'immediate', 'urgent', 'flexible'].map((pri) => (
                  <button
                    key={pri}
                    type="button"
                    onClick={() => setCustPriorityFilter(pri)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '20px',
                      border: `1px solid ${custPriorityFilter === pri ? themeTokens.colors.primaryDark : themeTokens.colors.border}`,
                      backgroundColor: custPriorityFilter === pri ? themeTokens.colors.primaryDark : themeTokens.colors.surface,
                      color: custPriorityFilter === pri ? '#FFFFFF' : themeTokens.colors.textSecondary,
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                    }}
                  >
                    {pri === 'all' ? 'All Urgency' : pri.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Main Table */}
      <Card title={activeTab === 'enquiries' ? `Enquiries List (${enquiryTotal})` : `Customers List (${customerTotal})`}>
        {activeTab === 'enquiries' ? (
          loadingEnquiries ? (
            <div style={{ padding: '30px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>Loading enquiries...</div>
          ) : (
            <Table
              columns={enquiryColumns}
              data={enquiries}
              keyExtractor={(e) => e.enquiry_id}
              onRowClick={(e) => openEnquiryDetail(e)}
            />
          )
        ) : (
          loadingCustomers ? (
            <div style={{ padding: '30px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>Loading customers...</div>
          ) : (
            <Table
              columns={customerColumns}
              data={customers}
              keyExtractor={(c) => c.customer_id}
              onRowClick={(c) => setCustomer360Id(c.customer_id)}
            />
          )
        )}
      </Card>

      {/* Add Customer Modal with Duplicate Phone Check */}
      <Modal
        isOpen={addCustModal}
        onClose={() => { setAddCustModal(false); resetCustomerForm(); }}
        title="Create Customer Profile"
      >
        <form onSubmit={handleCreateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '75vh', overflowY: 'auto' }}>
          {custError && (
            <div style={{ padding: '8px 12px', backgroundColor: '#FEE2E2', color: '#991B1B', borderRadius: '6px', fontSize: '12px' }}>
              {custError}
            </div>
          )}

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Customer Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Rahul Verma"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Primary Phone Number *</label>
            <input
              type="tel"
              placeholder="e.g. +91 98765 43210"
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              onBlur={handleCheckPhone}
              required
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
            />
          </div>

          {/* Duplicate Phone Suggestion Banner (PRD Section 5.8) */}
          {duplicateWarning && (
            <div style={{ padding: '12px', backgroundColor: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#92400E', fontWeight: 700, fontSize: '12px' }}>
                <AlertTriangle size={15} />
                Existing Customer Found With This Phone
              </div>
              <p style={{ fontSize: '12px', color: '#78350F', margin: '4px 0 8px 0' }}>
                <strong>{duplicateWarning.name}</strong> ({duplicateWarning.customer_id}) has {duplicateWarning.enquiries_count} existing enquiry record(s).
              </p>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAddCustModal(false);
                    openCustomerDetails(duplicateWarning.customer_id);
                  }}
                  style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', backgroundColor: '#D97706', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                >
                  1. Open Existing Customer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddCustModal(false);
                    openAddEnquiryForCustomer(duplicateWarning.customer_id, duplicateWarning.name);
                  }}
                  style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', backgroundColor: '#2563EB', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                >
                  2. Add Enquiry to Existing
                </button>
              </div>
              <div style={{ marginTop: '8px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#78350F', display: 'block', marginBottom: '2px' }}>
                  Or 3. Create Separate Profile (Shared Phone Reason Required):
                </label>
                <input
                  type="text"
                  placeholder="e.g. Spouse/Family member sharing contact"
                  value={sharedReason}
                  onChange={(e) => setSharedReason(e.target.value)}
                  style={{ width: '100%', padding: '6px', fontSize: '11px', borderRadius: '4px', border: '1px solid #D97706' }}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Customer Type</label>
              <select
                value={custType}
                onChange={(e) => setCustType(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="tenant">Tenant</option>
                <option value="buyer">Buyer</option>
                <option value="agent">Agent</option>
                <option value="owner">Owner</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Urgency to Onboard</label>
              <select
                value={custPriority}
                onChange={(e) => setCustPriority(e.target.value as any)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="immediate">Immediate</option>
                <option value="urgent">Urgent</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
          </div>

          {isSuperAdmin && executivesList.length > 0 && (
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assign Lead To</label>
              <select
                value={assignExecId}
                onChange={(e) => setAssignExecId(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', backgroundColor: '#fff' }}
              >
                <option value="">Open Pool (Unclaimed)</option>
                {executivesList.map((u: any) => (
                  <option key={String(u.id || u._id)} value={String(u.id || u._id)}>
                    {u.full_name || u.email} ({String(u.role || '').replace('_', ' ').toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes</label>
            <textarea
              placeholder="Preferences, timeline, contact notes..."
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              rows={2}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
            <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setAddCustModal(false)} />
            <Button label={savingCust ? 'Creating Profile...' : 'Save Customer'} variant="primary" size="sm" disabled={savingCust} />
          </div>
        </form>
      </Modal>

      {/* Add Enquiry Modal */}
      <Modal
        isOpen={addEnqModal}
        onClose={() => { setAddEnqModal(false); resetEnquiryForm(); }}
        title={selectedCustId ? `New Enquiry: ${selectedCustName} (${selectedCustId})` : 'Register New Enquiry'}
      >
        <form onSubmit={handleCreateEnquiry} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!selectedCustId && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', padding: '10px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Client Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Verma"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Primary Phone *</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  onBlur={handleCheckPhone}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Client Type</label>
                <select
                  value={custType}
                  onChange={(e) => setCustType(e.target.value as any)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', backgroundColor: '#fff' }}
                >
                  <option value="tenant">Tenant</option>
                  <option value="buyer">Buyer</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Urgency</label>
                <select
                  value={custPriority}
                  onChange={(e) => setCustPriority(e.target.value as any)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', backgroundColor: '#fff' }}
                >
                  <option value="immediate">Immediate</option>
                  <option value="urgent">Urgent</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
              {duplicateWarning && (
                <div style={{ gridColumn: '1 / -1', padding: '8px 10px', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '6px', fontSize: '12px', color: '#1E40AF' }}>
                  Repeat client: {custPhone} already has {duplicateWarning.active_count ?? 1} active enquiry ({duplicateWarning.enquiry_id}). Saving will create a separate standalone enquiry.
                </div>
              )}
            </div>
          )}
          {enqError && (
            <div style={{ padding: '8px 12px', backgroundColor: '#FEE2E2', color: '#991B1B', borderRadius: '6px', fontSize: '12px' }}>
              {enqError}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Transaction Type</label>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value as any)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="rent">Rent</option>
                <option value="sale">Sale</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Configuration * (Multi-Select)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '4+ BHK', 'Villa', 'Commercial Space'].map((opt) => {
                  const sel = configurationsMulti.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setConfigurationsMulti((prev) => {
                          const next = sel ? prev.filter((x) => x !== opt) : [...prev, opt];
                          if (next.length > 0) setLookingFor(next.join(', '));
                          return next;
                        });
                      }}
                      style={{
                        padding: '4px 8px',
                        fontSize: '11px',
                        borderRadius: '6px',
                        border: `1px solid ${sel ? '#1D4ED8' : '#CBD5E1'}`,
                        background: sel ? '#1D4ED8' : '#FFFFFF',
                        color: sel ? '#FFFFFF' : '#334155',
                        cursor: 'pointer',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Furnishing * (Multi-Select)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {(['Raw', 'Furnished', 'Semi-Furnished'] as const).map((f) => {
                  const sel = furnishingPrefsMulti.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        setFurnishingPrefsMulti((prev) => sel ? prev.filter((x) => x !== f) : [...prev, f]);
                        setEnqFurnishing(f === 'Furnished' ? 'Fully' : f === 'Raw' ? 'Raw' : 'Semi');
                      }}
                      style={{
                        padding: '4px 8px',
                        fontSize: '11px',
                        borderRadius: '6px',
                        border: `1px solid ${sel ? '#0F766E' : '#CBD5E1'}`,
                        background: sel ? '#0F766E' : '#FFFFFF',
                        color: sel ? '#FFFFFF' : '#334155',
                        cursor: 'pointer',
                      }}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Last Move-In Date</label>
              <input
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Lead Source *</label>
              <select
                value={enqLeadSource}
                onChange={(e) => setEnqLeadSource(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                {['Facebook Marketplace', 'Facebook Page', 'Insta', 'Phone Call', 'WhatsApp', 'Forum NBH', 'Forum MyGate', 'Reference', 'Other'].map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>
          </div>
          {enqLeadSource === 'Other' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, padding: 10, background: '#F8FAFC', borderRadius: 8 }}>
              <input placeholder="Name *" value={enqLeadOtherName} onChange={(e) => setEnqLeadOtherName(e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }} />
              <input placeholder="Phone Number" value={enqLeadOtherPhone} onChange={(e) => setEnqLeadOtherPhone(e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }} />
              <input placeholder="Details" value={enqLeadOtherDetails} onChange={(e) => setEnqLeadOtherDetails(e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }} />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Min Budget (₹) *</label>
              <input
                type="number"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value ? Number(e.target.value) : '')}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Max Budget (₹) *</label>
              <input
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value ? Number(e.target.value) : '')}
                required
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Preferred Location</label>
              <input
                type="text"
                value={locationPref}
                onChange={(e) => setLocationPref(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Tenant Type</label>
              <select
                value={tenantType}
                onChange={(e) => setTenantType(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="Family">Family</option>
                <option value="Bachelor">Bachelor</option>
                <option value="Family + Bachelor">Family + Bachelor</option>
              </select>
            </div>
          </div>

          {isSuperAdmin && executivesList.length > 0 && (
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assign Lead To</label>
              <select
                value={assignExecId}
                onChange={(e) => setAssignExecId(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', backgroundColor: '#fff' }}
              >
                <option value="">Open Pool (Unclaimed)</option>
                {executivesList.map((u: any) => (
                  <option key={String(u.id || u._id)} value={String(u.id || u._id)}>
                    {u.full_name || u.email} ({String(u.role || '').replace('_', ' ').toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes</label>
            <input
              type="text"
              placeholder="e.g. Prefers high floor, park facing"
              value={enqNotes}
              onChange={(e) => setEnqNotes(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
            <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setAddEnqModal(false)} />
            <Button label={savingEnq ? 'Saving...' : 'Create Enquiry'} variant="primary" size="sm" disabled={savingEnq} />
          </div>
        </form>
      </Modal>

      {/* Customer Profile Details Drawer */}
      {selectedCustomerDetail && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedCustomerDetail(null)}
          title={`Customer: ${selectedCustomerDetail.customer.name}`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '70vh', overflowY: 'auto' }}>
            <div style={{ padding: '12px', backgroundColor: themeTokens.colors.softSurface, borderRadius: '6px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
              <div><strong>Primary Phone:</strong> {selectedCustomerDetail.customer.primary_phone}</div>
              <div><strong>Customer Type:</strong> {selectedCustomerDetail.customer.customer_type}</div>
              <div><strong>Priority:</strong> {selectedCustomerDetail.customer.priority}</div>
              <div>
                <strong>Lead Source:</strong> {selectedCustomerDetail.customer.lead_source || 'Walk-in'}
                {(() => {
                  const lso = (selectedCustomerDetail.customer as any).lead_source_other ||
                    (selectedCustomerDetail.enquiries || []).find((e: any) => e.lead_source_other)?.lead_source_other;
                  if (!lso || (!lso.source_name && !lso.name && !lso.phone && !lso.details)) return null;
                  return (
                    <div style={{ marginTop: 4, padding: '6px 8px', backgroundColor: '#F8FAFC', borderRadius: 6, border: '1px solid #E2E8F0', fontSize: 12 }}>
                      <div style={{ fontWeight: 600, color: '#475569' }}>Other Source Details</div>
                      {lso.source_name && <div>Source: {lso.source_name}</div>}
                      {lso.name && <div>Contact Person: {lso.name}</div>}
                      {lso.phone && <div>Contact Number: {lso.phone}</div>}
                      {lso.details && <div>Details: {lso.details}</div>}
                    </div>
                  );
                })()}
              </div>
              {selectedCustomerDetail.customer.notes && (
                <div style={{ gridColumn: 'span 2' }}><strong>Notes:</strong> {selectedCustomerDetail.customer.notes}</div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ fontSize: '13px', fontWeight: 700, margin: 0 }}>Linked Enquiries ({selectedCustomerDetail.enquiries.length})</h4>
              <Button
                label="+ Add Enquiry"
                variant="primary"
                size="sm"
                onClick={() => openAddEnquiryForCustomer(selectedCustomerDetail.customer.customer_id, selectedCustomerDetail.customer.name)}
              />
            </div>

            {selectedCustomerDetail.enquiries.length === 0 ? (
              <p style={{ fontSize: '12px', color: themeTokens.colors.textSecondary }}>No enquiries registered yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedCustomerDetail.enquiries.map((enq) => (
                  <div key={enq.enquiry_id} style={{ padding: '10px', border: `1px solid ${themeTokens.colors.border}`, borderRadius: '6px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 800, color: themeTokens.colors.primaryDark }}>{enq.enquiry_id}</span>
                      <Badge label={enq.status} variant={enq.status === 'deal_closed' ? 'success' : 'primary'} />
                    </div>
                    <div><strong>Requirement:</strong> {enq.looking_for} ({(enq.transaction_type || 'rent').toUpperCase()})</div>
                    <div><strong>Budget:</strong> ₹{(enq.budget_min ?? 0).toLocaleString('en-IN')} - ₹{(enq.budget_max ?? 0).toLocaleString('en-IN')}</div>
                    {enq.notes && <div style={{ color: themeTokens.colors.textSecondary, marginTop: '4px' }}>{enq.notes}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Excel Import Modal (PRD Section 5.19) */}
      <ExcelImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          fetchCustomers();
          fetchEnquiries();
        }}
        defaultSheetType="enquiries"
      />

      {/* Comprehensive Enquiry Detail & Action Modal */}
      {selectedEnquiryDetail && (
        <Modal
          isOpen={!!selectedEnquiryDetail}
          onClose={() => setSelectedEnquiryDetail(null)}
          title={`Enquiry Detail — #${selectedEnquiryDetail.enquiry_id}`}
          maxWidth="900px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '80vh', overflowY: 'auto' }}>
            {/* Top Bar with Status and Creation Date */}
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: '#F8FAFC',
                borderRadius: '8px',
                border: `1px solid ${themeTokens.colors.border}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontWeight: 800, fontSize: '16px', color: themeTokens.colors.primaryDark }}>
                  #{selectedEnquiryDetail.enquiry_id}
                </span>
                <Badge
                  label={selectedEnquiryDetail.status.replace('_', ' ').toUpperCase()}
                  variant={
                    selectedEnquiryDetail.status === 'deal_closed'
                      ? 'success'
                      : selectedEnquiryDetail.status === 'visit_scheduled'
                      ? 'primary'
                      : selectedEnquiryDetail.status === 'aborted'
                      ? 'danger'
                      : 'warning'
                  }
                />
                <Badge
                  label={selectedEnquiryDetail.transaction_type ? selectedEnquiryDetail.transaction_type.toUpperCase() : 'RENT'}
                  variant="neutral"
                />
              </div>

              <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={13} color="#64748B" />
                <span>
                  Created: {formatDateTime(selectedEnquiryDetail.created_at)}
                </span>
              </div>
            </div>

            {/* Main Content Grid: Left specs & client, Right timeline */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {/* Left Column: Customer & Enquiry Specs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Customer Details Box */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    border: `1px solid ${themeTokens.colors.border}`,
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#475569', letterSpacing: '0.04em', marginBottom: '8px' }}>
                    CLIENT CONTACT
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#1E293B' }}>
                        {selectedEnquiryDetail.customer_name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                        Phone: {selectedEnquiryDetail.customer_phone || 'Not available'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {selectedEnquiryDetail.customer_phone && (
                        <>
                          <Button
                            label="Call"
                            icon={<Phone size={12} />}
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              window.location.href = `tel:${selectedEnquiryDetail.customer_phone}`;
                            }}
                          />
                          <Button
                            label="WA"
                            icon={<MessageCircle size={12} color="#16A34A" />}
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const clean = selectedEnquiryDetail.customer_phone.replace(/[^0-9]/g, '');
                              window.open(`https://wa.me/${clean}`, '_blank');
                            }}
                          />
                        </>
                      )}
                      <Button
                        label="Details"
                        icon={<Eye size={12} />}
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          const target = selectedEnquiryDetail.customer_id || selectedEnquiryDetail.customer_phone;
                          if (target) setCustomer360Id(target);
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Requirement Specifications */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    border: `1px solid ${themeTokens.colors.border}`,
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#475569', letterSpacing: '0.04em' }}>
                    REQUIREMENT SPECIFICATIONS
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div style={{ padding: '8px 10px', backgroundColor: '#F8FAFC', borderRadius: '6px' }}>
                      <div style={{ fontSize: '10px', color: '#64748B' }}>LOOKING FOR</div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', marginTop: '2px' }}>
                        {Array.isArray(selectedEnquiryDetail.configurations) && selectedEnquiryDetail.configurations.length > 0
                          ? selectedEnquiryDetail.configurations.join(', ')
                          : selectedEnquiryDetail.looking_for}{' '}
                        {Array.isArray(selectedEnquiryDetail.furnishing_preferences) && selectedEnquiryDetail.furnishing_preferences.length > 0
                          ? `• ${selectedEnquiryDetail.furnishing_preferences.join(', ')}`
                          : (selectedEnquiryDetail.furnishing ? `• ${selectedEnquiryDetail.furnishing}` : '')}
                      </div>
                    </div>
                    <div style={{ padding: '8px 10px', backgroundColor: '#F8FAFC', borderRadius: '6px' }}>
                      <div style={{ fontSize: '10px', color: '#64748B' }}>LAST MOVE-IN DATE</div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A', marginTop: '2px' }}>
                        {(selectedEnquiryDetail as any).move_in_by || selectedEnquiryDetail.move_in_date || 'Flexible'}
                      </div>
                    </div>
                    {(selectedEnquiryDetail.lead_source || selectedEnquiryDetail.lead_source_other) && (
                      <div style={{ gridColumn: '1 / -1', padding: '8px 10px', backgroundColor: '#F8FAFC', borderRadius: '6px', fontSize: 12 }}>
                        {selectedEnquiryDetail.lead_source && (
                          <div><strong>Lead Source:</strong> {selectedEnquiryDetail.lead_source}</div>
                        )}
                        {selectedEnquiryDetail.lead_source_other && (selectedEnquiryDetail.lead_source_other.source_name || selectedEnquiryDetail.lead_source_other.name || selectedEnquiryDetail.lead_source_other.phone || selectedEnquiryDetail.lead_source_other.details) && (
                          <div style={{ marginTop: 4, paddingTop: 4, borderTop: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
                            {selectedEnquiryDetail.lead_source_other.source_name && <span><strong>Source:</strong> {selectedEnquiryDetail.lead_source_other.source_name}</span>}
                            {selectedEnquiryDetail.lead_source_other.name && <span><strong>Contact:</strong> {selectedEnquiryDetail.lead_source_other.name}</span>}
                            {selectedEnquiryDetail.lead_source_other.phone && <span><strong>Phone:</strong> {selectedEnquiryDetail.lead_source_other.phone}</span>}
                            {selectedEnquiryDetail.lead_source_other.details && <span><strong>Details:</strong> {selectedEnquiryDetail.lead_source_other.details}</span>}
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ padding: '8px 10px', backgroundColor: '#F8FAFC', borderRadius: '6px' }}>
                      <div style={{ fontSize: '10px', color: '#64748B' }}>BUDGET RANGE</div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', marginTop: '2px' }}>
                        ₹{(selectedEnquiryDetail.budget_min ?? 0).toLocaleString('en-IN')} - ₹{(selectedEnquiryDetail.budget_max ?? 0).toLocaleString('en-IN')}
                        <span style={{ fontSize: '10px', fontWeight: 500, color: '#64748B' }}>
                          {selectedEnquiryDetail.transaction_type === 'rent' ? '/mo' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {otherActiveEnquiries.length > 0 && (
                    <div style={{ padding: '10px', backgroundColor: '#EFF6FF', borderRadius: '8px', border: '1px solid #BFDBFE', fontSize: '12px' }}>
                      <div style={{ fontWeight: 700, color: '#1E40AF', marginBottom: '6px' }}>
                        Other Active Requirements for This Client ({otherActiveEnquiries.length})
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {otherActiveEnquiries.map((oe: any) => (
                          <button
                            key={oe.enquiry_id}
                            type="button"
                            disabled={!oe.can_open}
                            onClick={() => oe.can_open && openEnquiryDetail({ enquiry_id: oe.enquiry_id })}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '7px 10px',
                              borderRadius: '6px',
                              border: '1px solid #DBEAFE',
                              background: '#fff',
                              cursor: oe.can_open ? 'pointer' : 'not-allowed',
                              textAlign: 'left',
                            }}
                          >
                            <span>
                              <strong>#{oe.enquiry_id}</strong> • {oe.looking_for} ({String(oe.transaction_type || 'rent').toUpperCase()}) — ₹{(oe.budget_min || 0).toLocaleString('en-IN')} - ₹{(oe.budget_max || 0).toLocaleString('en-IN')}
                            </span>
                            <span style={{ color: '#2563EB', fontWeight: 600, fontSize: '11px' }}>
                              {oe.can_open ? 'Open →' : 'Locked'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedEnquiryDetail.preferred_locations?.length > 0 && (
                    <div style={{ fontSize: '12px', color: '#334155' }}>
                      <span style={{ fontWeight: 600 }}>Locations: </span>
                      {selectedEnquiryDetail.preferred_locations.join(', ')}
                    </div>
                  )}

                  {selectedEnquiryDetail.preferred_societies?.length > 0 && (
                    <div style={{ fontSize: '12px', color: '#334155' }}>
                      <span style={{ fontWeight: 600 }}>Societies: </span>
                      {selectedEnquiryDetail.preferred_societies.join(', ')}
                    </div>
                  )}

                  {selectedEnquiryDetail.tenant_type && (
                    <div style={{ fontSize: '12px', color: '#334155' }}>
                      <span style={{ fontWeight: 600 }}>Tenant Type: </span>
                      {selectedEnquiryDetail.tenant_type}
                    </div>
                  )}

                  {selectedEnquiryDetail.notes && (
                    <div style={{ padding: '8px 10px', backgroundColor: '#FFFBEB', borderRadius: '6px', border: '1px solid #FDE68A' }}>
                      <div style={{ fontSize: '10px', fontWeight: 700, color: '#B45309' }}>ENQUIRY NOTES</div>
                      <div style={{ fontSize: '12px', color: '#78350F', marginTop: '2px' }}>
                        {selectedEnquiryDetail.notes}
                      </div>
                    </div>
                  )}
                </div>

                {/* Single Enquiry Action Suite */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    border: `1px solid ${themeTokens.colors.border}`,
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#475569', letterSpacing: '0.04em', marginBottom: '10px' }}>
                    EXECUTIVE ACTIONS
                  </div>
                  {isSuperAdmin && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, padding: '6px 10px', borderRadius: 6, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={(selectedEnquiryDetail as any).allow_customer_mobile ?? true}
                        onChange={async (e) => {
                          try {
                            const updated = await api.updateEnquiryMobileVisibility(selectedEnquiryDetail.enquiry_id, e.target.checked);
                            setSelectedEnquiryDetail(updated);
                            fetchEnquiries();
                          } catch (err: any) {
                            uiAlert(err?.message || 'Could not update mobile visibility', 'Error', 'error');
                          }
                        }}
                      />
                      <span>Show Customer Mobile to Field Staff</span>
                    </label>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {/* Matches disabled per request
                    <Button
                      label="Smart Matches"
                      icon={<Sparkles size={13} />}
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const enq = selectedEnquiryDetail;
                        openMatchesModal(enq);
                      }}
                    />
                    */}
                    {!selectedEnquiryDetail.claimed_by && (
                      <Button
                        label="Claim Lead"
                        variant="primary"
                        size="sm"
                        onClick={async () => {
                          try {
                            await api.claimEnquiry(selectedEnquiryDetail.enquiry_id);
                            uiAlert('Lead claimed and locked to your profile!', 'Lead Claimed', 'success');
                            fetchEnquiries();
                          } catch (err: any) {
                            uiAlert(err.message || 'Could not claim lead', 'Error', 'error');
                          }
                        }}
                      />
                    )}
                    <Button
                      label="Schedule Meeting"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        setMeetingModalOpen(true);
                        const res = await api.getMeetings({ enquiry_id: selectedEnquiryDetail.enquiry_id }).catch(() => ({ items: [] }));
                        setEnqMeetings(res.items || []);
                      }}
                    />
                    <Button
                      label="Update Status"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setStatusModalEnquiry(selectedEnquiryDetail);
                        setNewStatus(selectedEnquiryDetail.status);
                      }}
                    />
                    {isSuperAdmin && (
                      <Button
                        label="Delete Enquiry"
                        icon={<Trash2 size={13} />}
                        variant="danger"
                        size="sm"
                        style={{ gridColumn: '1 / -1' }}
                        onClick={() => handleDeleteEnquiry(selectedEnquiryDetail.enquiry_id)}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Executive Action Timeline */}
              <div
                style={{
                  padding: '14px',
                  borderRadius: '8px',
                  border: `1px solid ${themeTokens.colors.border}`,
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#1E293B' }}>
                    EXECUTIVE ACTION TIMELINE
                  </div>
                  <span style={{ fontSize: '11px', color: '#64748B' }}>
                    {enquiryTimeline.length} events logged
                  </span>
                </div>

                {/* Log Quick Follow-up Note Form */}
                <form onSubmit={handleAddTimelineNote} style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    placeholder="Log executive follow-up, call note or action..."
                    value={timelineNote}
                    onChange={(e) => setTimelineNote(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '7px 10px',
                      borderRadius: '6px',
                      border: `1px solid ${themeTokens.colors.border}`,
                      fontSize: '12px',
                    }}
                  />
                  <Button
                    label={submittingTimelineNote ? '...' : '+ Note'}
                    size="sm"
                    variant="primary"
                    type="submit"
                    disabled={submittingTimelineNote || !timelineNote.trim()}
                  />
                </form>

                {/* Timeline Stream */}
                {loadingTimeline ? (
                  <div style={{ padding: '30px', textAlign: 'center', color: '#64748B', fontSize: '12px' }}>
                    Loading action timeline...
                  </div>
                ) : enquiryTimeline.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '12px' }}>
                    No activity logged yet for this enquiry.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '360px', overflowY: 'auto', paddingRight: '4px' }}>
                    {enquiryTimeline.map((item: any, idx: number) => {
                      const evType = String(item.event_type || item.type || '');
                      const isVisit = item.type === 'visit' || evType.startsWith('visit.');
                      const isFollowup = item.type === 'followup' || evType.startsWith('followup.');
                      const isMeeting = item.type === 'meeting' || evType.startsWith('meeting.');
                      const isDeal = item.type === 'deal' || evType.startsWith('deal.');
                      const isStatus = evType.includes('status') || item.type === 'status_change';
                      const isCreated = evType.includes('created');
                      const det = item.details || {};
                      const title = item.title || evType.replace(/[._]/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Activity';
                      const description = item.description || det.message || item.notes || item.remarks || det.notes || det.remarks || item.outcome || '';
                      const assignedTo = item.assigned_to_name || det.assigned_to_name || det.to;

                      return (
                        <div
                          key={item.id || idx}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '6px',
                            backgroundColor: isVisit ? '#F0FDF4' : isFollowup ? '#FFFBEB' : isMeeting ? '#EFF6FF' : isDeal ? '#F5F3FF' : '#F8FAFC',
                            border: `1px solid ${isVisit ? '#BBF7D0' : isFollowup ? '#FDE68A' : isMeeting ? '#BFDBFE' : isDeal ? '#DDD6FE' : '#E2E8F0'}`,
                            fontSize: '12px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#1E293B' }}>
                              {isVisit ? (
                                <Calendar size={13} color="#15803D" />
                              ) : isFollowup ? (
                                <Clock size={13} color="#B45309" />
                              ) : isMeeting ? (
                                <UserCheck size={13} color="#1D4ED8" />
                              ) : isCreated ? (
                                <CheckCircle2 size={13} color="#4338CA" />
                              ) : isStatus ? (
                                <UserCheck size={13} color="#4F46E5" />
                              ) : (
                                <FileText size={13} color="#475569" />
                              )}
                              <span>{title}</span>
                            </div>
                            <span style={{ fontSize: '10px', color: '#64748B', whiteSpace: 'nowrap' }}>
                              {item.created_at || item.timestamp || item.scheduled_at
                                ? formatDateTime(item.created_at || item.timestamp || item.scheduled_at)
                                : ''}
                            </span>
                          </div>

                          {description && (
                            <div style={{ marginTop: '4px', color: '#334155', whiteSpace: 'pre-wrap' }}>
                              {description}
                            </div>
                          )}

                          {assignedTo && (
                            <div style={{ marginTop: '4px', fontSize: '11px', color: '#1D4ED8', fontWeight: 600 }}>
                              Assigned to: {assignedTo}
                            </div>
                          )}

                          <div style={{ marginTop: '4px', fontSize: '10px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span>By:</span>
                            <strong style={{ color: '#0F172A' }}>
                              {item.actor_name || item.executive_name || item.created_by_name || 'System / Auto'}
                            </strong>
                            {item.actor_role && <span>({String(item.actor_role).replace(/_/g, ' ')})</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Bottom Close */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: `1px solid ${themeTokens.colors.border}`, paddingTop: '10px' }}>
              <Button label="Close" variant="outline" size="sm" onClick={() => setSelectedEnquiryDetail(null)} />
            </div>
          </div>
        </Modal>
      )}

      {/* Enquiry Status Transition Modal */}
      {statusModalEnquiry && (
        <Modal
          isOpen={true}
          onClose={() => setStatusModalEnquiry(null)}
          title={`Update Status: ${statusModalEnquiry.enquiry_id}`}
        >
          <form onSubmit={handleUpdateStatus} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Lifecycle Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="follow_up">Follow Up</option>
                <option value="visit_scheduled">Visit Scheduled</option>
                <option value="negotiation">Negotiation</option>
                <option value="on_hold">On Hold</option>
                <option value="not_connected">Not Connected</option>
                <option value="not_interested">Not Interested</option>
                <option value="deal_closed">Deal Closed</option>
                <option value="aborted">Aborted</option>
              </select>
            </div>

            {newStatus === 'deal_closed' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px', backgroundColor: '#ECFDF5', borderRadius: '6px', border: '1px solid #A7F3D0' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#065F46' }}>
                  ✓ Deal Closure Flow: Moves to Closing Deals tab & updates property to {statusModalEnquiry.transaction_type === 'rent' ? 'RENTED' : 'SOLD'}.
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Conversion Path</label>
                  <select
                    value={conversionType}
                    onChange={(e) => setConversionType(e.target.value as any)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px' }}
                  >
                    <option value="direct_property">Direct Inventory Property</option>
                    <option value="broker_outer">Via Outer Broker (Enter OTHER if external)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px', color: '#065F46' }}>
                    Closed Property ID * (e.g. ABCDE123 or OTHER)
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Property ID"
                    value={dealPropertyId}
                    onChange={(e) => setDealPropertyId(e.target.value.toUpperCase())}
                    required
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #059669', fontSize: '13px' }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Owner Ask (₹)</label>
                    <input
                      type="number"
                      placeholder="Auto-filled"
                      value={ownerAsk}
                      onChange={(e) => setOwnerAsk(e.target.value ? Number(e.target.value) : '')}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Customer Says</label>
                    <input
                      type="text"
                      placeholder="Client offer/note"
                      value={customerSays}
                      onChange={(e) => setCustomerSays(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Final Price (₹)</label>
                    <input
                      type="number"
                      placeholder="Final ₹"
                      value={finalPrice}
                      onChange={(e) => setFinalPrice(e.target.value ? Number(e.target.value) : '')}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                      Agreed Closing Amount (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="Property price"
                      value={dealAmount}
                      onChange={(e) => setDealAmount(e.target.value ? Number(e.target.value) : '')}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                      Token Amount (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="Token ₹"
                      value={tokenAmount}
                      onChange={(e) => setTokenAmount(e.target.value ? Number(e.target.value) : '')}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                    />
                  </div>
                </div>
                <div style={{ padding: 8, background: '#fff', borderRadius: 6, border: '1px dashed #059669', fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: '#065F46', marginBottom: 4 }}>Token Payment QR & 2-Step Checklist</div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', marginBottom: 4 }}>
                    <input type="checkbox" checked={tokenReceived} onChange={(e) => setTokenReceived(e.target.checked)} />
                    1. Token Payment Received via QR / UPI
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={tokenReceiptShared} onChange={(e) => setTokenReceiptShared(e.target.checked)} />
                    2. Token Receipt Shared with Client
                  </label>
                </div>
              </div>
            )}

            {newStatus === 'aborted' && (
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px', color: '#DC2626' }}>
                  Abort Reason *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Found property through another agent / out of budget"
                  value={abortReason}
                  onChange={(e) => setAbortReason(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid #DC2626`, fontSize: '13px' }}
                />
              </div>
            )}

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Status Notes</label>
              <textarea
                placeholder="Details of client conversation..."
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                rows={2}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setStatusModalEnquiry(null)} />
              <Button label="Update Status" variant="primary" size="sm" />
            </div>
          </form>
        </Modal>
      )}

      {/* Matching Properties Modal */}
      {matchesModalEnquiry && (
        <Modal
          isOpen={!!matchesModalEnquiry}
          onClose={() => setMatchesModalEnquiry(null)}
          title={`Deterministic Property Matches (${matchesList.length})`}
          maxWidth="850px"
        >
          <div>
            <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: themeTokens.colors.primarySoft, borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: themeTokens.colors.primaryDark }}>
                    {matchesModalEnquiry.enquiry_id} • {matchesModalEnquiry.customer_name}
                  </div>
                  <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
                    Criteria: <strong>{matchesModalEnquiry.transaction_type?.toUpperCase()}</strong> • Looking for: <strong>{matchesModalEnquiry.looking_for}</strong> • Budget: <strong>₹{matchesModalEnquiry.budget_min?.toLocaleString('en-IN')} - ₹{matchesModalEnquiry.budget_max?.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
                <Badge label="Advisory Only" variant="neutral" />
              </div>
            </div>

            {loadingMatches ? (
              <div style={{ padding: '40px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>
                Computing deterministic match scores...
              </div>
            ) : matchesList.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>
                No active available properties meet the matching criteria for this enquiry.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '460px', overflowY: 'auto' }}>
                {matchesList.map((m: any) => {
                  const prop = m.property;
                  const shareText = encodeURIComponent(
                    `*G² Brothers CRM Match Proposal*\nProperty ID: ${prop.property_id}\nType: ${prop.property_type}\nSociety: ${prop.society_name}\nLocation: ${prop.location}\nAmount: ₹${(prop.expected_amount ?? 0).toLocaleString('en-IN')}${prop.transaction_type === 'rent' ? '/month' : ''}\nStatus: Available`
                  );
                  const waUrl = `https://wa.me/?text=${shareText}`;
                  return (
                    <div
                      key={prop.property_id}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '8px',
                        border: `1px solid ${themeTokens.colors.border}`,
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ flex: 1, marginRight: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontWeight: 800, color: themeTokens.colors.primaryDark, fontSize: '13px' }}>
                            {prop.property_id}
                          </span>
                          <span style={{ fontWeight: 600, fontSize: '13px' }}>
                            {prop.property_type} • {prop.society_name}
                          </span>
                          <Badge
                            label={`${m.match_score}% MATCH`}
                            variant={m.match_score >= 80 ? 'success' : m.match_score >= 60 ? 'primary' : 'warning'}
                          />
                        </div>
                        <div style={{ fontSize: '12px', color: themeTokens.colors.textSecondary, marginTop: '3px' }}>
                          ₹{(prop.expected_amount ?? 0).toLocaleString('en-IN')} {prop.transaction_type === 'rent' ? '/mo' : ''} • {prop.location}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                          {m.match_reasons.map((r: string, idx: number) => (
                            <span
                              key={idx}
                              style={{
                                fontSize: '11px',
                                padding: '2px 8px',
                                borderRadius: '4px',
                                backgroundColor: themeTokens.colors.softSurface,
                                color: themeTokens.colors.textSecondary,
                              }}
                            >
                              ✓ {r}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {enquiryTimeline.some((ev: any) => {
                            const txt = String(ev?.details?.outcome || ev?.outcome || ev?.message || '').toLowerCase();
                            return (txt.includes('interested') || txt.includes('meeting')) && !txt.includes('not interested');
                          }) ? (
                            <Button
                              label="Schedule Meeting"
                              variant="primary"
                              size="sm"
                              icon={<Calendar size={12} />}
                              onClick={async () => {
                                if (!matchesModalEnquiry) return;
                                try {
                                  await api.scheduleMeeting({
                                    enquiry_id: matchesModalEnquiry.enquiry_id,
                                    property_id: prop.property_id,
                                    scheduled_at: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
                                    notes: `Meeting scheduled after interested visit`,
                                  });
                                  uiAlert(`Meeting scheduled for ${matchesModalEnquiry.enquiry_id} on ${prop.property_id}!`, 'Meeting Scheduled', 'success');
                                } catch (err: any) {
                                  uiAlert(err.message || 'Could not schedule meeting', 'Error', 'error');
                                }
                              }}
                            />
                          ) : (
                            <Button
                              label="Schedule Visit"
                              variant="primary"
                              size="sm"
                              icon={<Calendar size={12} />}
                              onClick={() => openScheduleFromMatch(prop)}
                            />
                          )}
                          <Button
                            label="Close Deal"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const enq = matchesModalEnquiry;
                              setMatchesModalEnquiry(null);
                              setStatusModalEnquiry(enq);
                              setNewStatus('deal_closed');
                              setDealPropertyId(prop.property_id);
                              setDealAmount(prop.expected_amount);
                            }}
                          />
                        </div>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#25D366',
                            color: '#FFFFFF',
                            textDecoration: 'none',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 600,
                          }}
                        >
                          <Share2 size={13} />
                          Share via WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: `1px solid ${themeTokens.colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
                Advisory only. Candidate properties are not reserved automatically until a Visit is scheduled or Deal is closed.
              </span>
              <Button label="Close" variant="outline" size="sm" onClick={() => setMatchesModalEnquiry(null)} />
            </div>
          </div>
        </Modal>
      )}

      {/* Schedule Showing Sub-Modal from Matches */}
      {scheduleShowingProp && matchesModalEnquiry && (
        <Modal
          isOpen={!!scheduleShowingProp}
          onClose={() => setScheduleShowingProp(null)}
          title={`Schedule Visit — Property #${scheduleShowingProp.property_id}`}
          maxWidth="480px"
        >
          <form onSubmit={handleConfirmScheduleShowing} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                backgroundColor: '#FAF5FF',
                border: '1px solid #DDD6FE',
                borderRadius: '8px',
                padding: '12px 14px',
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#4C1D95' }}>
                #{scheduleShowingProp.property_id} • {scheduleShowingProp.society_name}
              </div>
              <div style={{ fontSize: '12px', color: '#6B21A8', marginTop: '4px' }}>
                {scheduleShowingProp.property_type} • {scheduleShowingProp.location} • ₹{(scheduleShowingProp.expected_amount || 0).toLocaleString('en-IN')}{scheduleShowingProp.transaction_type === 'rent' ? '/mo' : ''}
              </div>
            </div>

            <div style={{ fontSize: '12px', color: '#475569', backgroundColor: '#F8FAFC', padding: '8px 12px', borderRadius: '6px' }}>
              Enquiry: <strong>#{matchesModalEnquiry.enquiry_id}</strong> — {matchesModalEnquiry.customer_name} ({matchesModalEnquiry.customer_phone})
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Showing Date & Time *
              </label>
              <input
                type="datetime-local"
                value={showingDateTime}
                onChange={(e) => setShowingDateTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Showing Instructions & Notes
              </label>
              <textarea
                value={showingNotes}
                onChange={(e) => setShowingNotes(e.target.value)}
                rows={2}
                placeholder="e.g. Client requested key from security desk"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                  resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
              <Button
                label="Cancel"
                variant="outline"
                size="sm"
                onClick={() => setScheduleShowingProp(null)}
                type="button"
              />
              <Button
                label={schedulingVisit ? 'Scheduling...' : 'Confirm Showing'}
                variant="primary"
                size="sm"
                disabled={schedulingVisit || !showingDateTime}
                type="submit"
              />
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule & Manage Meetings Modal */}
      {meetingModalOpen && selectedEnquiryDetail && (
        <Modal
          isOpen={meetingModalOpen}
          onClose={() => setMeetingModalOpen(false)}
          title={`Meetings — ${selectedEnquiryDetail.enquiry_id}`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!meetingPropId.trim() || !meetingDate) return;
                try {
                  await api.scheduleMeeting({
                    enquiry_id: selectedEnquiryDetail.enquiry_id,
                    property_id: meetingPropId.trim().toUpperCase(),
                    scheduled_at: new Date(meetingDate).toISOString(),
                    notes: meetingNotes.trim() || undefined,
                  });
                  setMeetingPropId('');
                  setMeetingDate('');
                  setMeetingNotes('');
                  const res = await api.getMeetings({ enquiry_id: selectedEnquiryDetail.enquiry_id });
                  setEnqMeetings(res.items || []);
                  fetchEnquiries();
                } catch (err: any) {
                  uiAlert(err.message || 'Could not schedule meeting', 'Error', 'error');
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}
            >
              <div style={{ fontSize: 12, fontWeight: 700 }}>Schedule New Meeting (1 active meeting per customer & property)</div>
              <input
                type="text"
                placeholder="Property ID (e.g. PROP00001)"
                value={meetingPropId}
                onChange={(e) => setMeetingPropId(e.target.value.toUpperCase())}
                required
                style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }}
              />
              <input
                type="datetime-local"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                required
                style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }}
              />
              <input
                type="text"
                placeholder="Meeting notes / location"
                value={meetingNotes}
                onChange={(e) => setMeetingNotes(e.target.value)}
                style={{ padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13 }}
              />
              <Button label="Schedule Meeting" variant="primary" size="sm" type="submit" />
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
              {enqMeetings.length === 0 ? (
                <div style={{ fontSize: 12, color: '#64748B' }}>No meetings scheduled yet.</div>
              ) : (
                enqMeetings.map((m) => (
                  <div key={m.id} style={{ padding: 10, borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                      <span>{m.id} • {m.property_label || m.property_id}</span>
                      <span style={{ textTransform: 'uppercase', color: m.status === 'deal_closed' ? '#16A34A' : m.status === 'meeting_fail' ? '#DC2626' : '#1D4ED8' }}>{m.status}</span>
                    </div>
                    <div style={{ color: '#475569', margin: '4px 0' }}>{new Date(m.scheduled_at).toLocaleString()}</div>
                    {(m.status === 'scheduled' || m.status === 'rescheduled') && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <Button
                          label="Deal Close"
                          variant="primary"
                          size="sm"
                          onClick={async () => {
                            await api.completeMeeting(m.id, { outcome: 'deal_closed' });
                            setMeetingModalOpen(false);
                            setStatusModalEnquiry(selectedEnquiryDetail);
                            setNewStatus('deal_closed');
                            setDealPropertyId(m.property_id);
                          }}
                        />
                        <Button
                          label="Meeting Fail"
                          variant="danger"
                          size="sm"
                          onClick={async () => {
                            const reason = prompt('Enter reason why meeting failed:');
                            if (!reason || !reason.trim()) return;
                            await api.completeMeeting(m.id, { outcome: 'meeting_fail', reason: reason.trim() });
                            const res = await api.getMeetings({ enquiry_id: selectedEnquiryDetail.enquiry_id });
                            setEnqMeetings(res.items || []);
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* 360 Degree Customer Modal */}
      <Customer360Modal
        customerId={customer360Id}
        isOpen={!!customer360Id}
        onClose={() => setCustomer360Id(null)}
      />
    </div>
  );
};
