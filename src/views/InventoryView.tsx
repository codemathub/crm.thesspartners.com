import React, { useState, useEffect } from 'react';
import { formatDateTime } from '../utils/dateUtils';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Table, Column } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { uiConfirm, uiPrompt, uiAlert } from '../components/ui/GlobalDialog';
import { themeTokens } from '../theme/tokens';
import {
  Plus,
  Search,
  Archive,
  Eye,
  Trash2,
  AlertCircle,
  RefreshCw,
  Download,
  Upload,
  Phone,
  MessageSquare,
  Copy,
  Check,
  Share2,
  Key,
  MapPin,
  Building,
  CheckCircle2,
  RotateCcw,
  Clock,
  UserCheck,
  FileText,
  Calendar,
} from 'lucide-react';
import { api, Property, Society, MasterDataOption, AdditionalCharge, validateMobileNumber } from '../services/api';
import { ExcelImportModal } from '../components/ExcelImportModal';
import { Customer360Modal } from '../components/Customer360Modal';

export interface InventoryViewProps {
  initialPropertyId?: string | null;
  onClearInitialPropertyId?: () => void;
  onOpenCustomer360?: (customerId: string) => void;
  userRole?: string;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  initialPropertyId,
  onClearInitialPropertyId,
  onOpenCustomer360: _onOpenCustomer360,
  userRole,
}) => {
  const isAdminOrSuper = ['super_admin', 'admin'].includes((userRole || '').toLowerCase());
  const canUpdateChecklist = ['super_admin', 'admin', 'executive'].includes((userRole || '').toLowerCase());
  const isSuperAdmin = isAdminOrSuper;
  const [propTimeline, setPropTimeline] = useState<any[]>([]);
  const [policyOnly, setPolicyOnly] = useState(false);
  const [areaSqft, setAreaSqft] = useState('');
  const [editingProperty, setEditingProperty] = useState<any | null>(null);
  const [floor, setFloor] = useState('');
  const [furnishingOptionsMulti, setFurnishingOptionsMulti] = useState<string[]>(['Semi-Furnished']);
  const [furnishing, setFurnishing] = useState<'Semi' | 'Fully' | 'Raw'>('Semi');
  const [generatedVia, setGeneratedVia] = useState('Phone Call');
  const [generatedViaOtherName, setGeneratedViaOtherName] = useState('');
  const [generatedViaOtherPhone, setGeneratedViaOtherPhone] = useState('');
  const [generatedViaOtherDetails, setGeneratedViaOtherDetails] = useState('');
  const [ownerGivingBrokerage, setOwnerGivingBrokerage] = useState(true);
  const [is15DayPolicy, setIs15DayPolicy] = useState(false);
  const [policyAgreementSigned, setPolicyAgreementSigned] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterTransaction, setFilterTransaction] = useState<'all' | 'rent' | 'sale'>('all');
  const [filterSociety, setFilterSociety] = useState<string>('all');
  const [filterPropertyType, setFilterPropertyType] = useState<string>('all');
  const [includeArchived, setIncludeArchived] = useState(false);

  // Customer 360 State
  const [customer360Id, setCustomer360Id] = useState<string | null>(null);

  // Master Data state for forms & filters
  const [societies, setSocieties] = useState<Society[]>([]);
  const [propertyTypes, setPropertyTypes] = useState<MasterDataOption[]>([]);
  const [locations, setLocations] = useState<MasterDataOption[]>([]);
  const [tenantTypes, setTenantTypes] = useState<MasterDataOption[]>([]);

  // Add Property Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [transactionType, setTransactionType] = useState<'rent' | 'sale'>('rent');
  const [propertyType, setPropertyType] = useState('');
  const [societyId, setSocietyId] = useState('');
  const [location, setLocation] = useState('');
  const [expectedAmount, setExpectedAmount] = useState<number | ''>('');
  const [negotiable, setNegotiable] = useState(false);
  const [securityDeposit, setSecurityDeposit] = useState<number | ''>('');
  const [maintenanceMode, setMaintenanceMode] = useState<'included' | 'extra'>('included');
  const [maintenanceAmount, setMaintenanceAmount] = useState<number | ''>('');
  const [additionalCharges, setAdditionalCharges] = useState<AdditionalCharge[]>([]);
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [agentName, setAgentName] = useState('');
  const [agentPhone, setAgentPhone] = useState('');
  const [tenantType, setTenantType] = useState('');
  const [notes, setNotes] = useState('');

  // Property Details Modal State
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  useEffect(() => {
    if (initialPropertyId) {
      const found = properties.find((p) => p.property_id === initialPropertyId);
      if (found) {
        setSelectedProperty(found);
      } else {
        api.getProperty(initialPropertyId).then((p) => {
          if (p) setSelectedProperty(p);
        }).catch(() => { });
      }
      if (onClearInitialPropertyId) onClearInitialPropertyId();
    }
  }, [initialPropertyId, properties]);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Excel Import / Export State (Phase 13 / PRD 5.19)
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    try {
      setExporting(true);
      await api.downloadExcelExport('properties');
    } catch (err: any) {
      uiAlert(err.message || 'Export failed', 'Error', 'error');
    } finally {
      setExporting(false);
    }
  };

  const fetchInventory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getProperties({
        search: search.trim() || undefined,
        transaction_type: filterTransaction !== 'all' ? filterTransaction : undefined,
        status: filterStatus !== 'all' ? filterStatus : undefined,
        society_id: filterSociety !== 'all' ? filterSociety : undefined,
        property_type: filterPropertyType !== 'all' ? filterPropertyType : undefined,
        include_archived: includeArchived,
      });
      setProperties(res.items);
      setTotal(res.total);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch inventory from server');
    } finally {
      setLoading(false);
    }
  };

  const fetchMasterData = async () => {
    try {
      const [socRes, mstrRes] = await Promise.all([
        api.getSocieties(true),
        api.getMasterData(undefined, true),
      ]);
      setSocieties(socRes);
      if (socRes.length > 0 && !societyId) {
        setSocietyId(socRes[0].society_id || socRes[0].id);
      }

      const pts = mstrRes.filter((m) => m.category === 'property_type');
      setPropertyTypes(pts);
      if (pts.length > 0 && !propertyType) setPropertyType(pts[0].value);

      const locs = mstrRes.filter((m) => m.category === 'location');
      setLocations(locs);
      if (locs.length > 0 && !location) setLocation(locs[0].value);

      const tts = mstrRes.filter((m) => m.category === 'tenant_type');
      setTenantTypes(tts);
      if (tts.length > 0 && !tenantType) setTenantType(tts[0].value);
    } catch {
      // master data error fallback
    }
  };

  useEffect(() => {
    fetchMasterData();
  }, []);

  // Live filter auto-fetch on changes or search typing
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInventory();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, filterStatus, filterTransaction, filterSociety, filterPropertyType, includeArchived]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInventory();
  };

  const handleAddChargeRow = () => {
    setAdditionalCharges([...additionalCharges, { name: '', amount: 0, frequency: 'monthly' }]);
  };

  const handleRemoveChargeRow = (index: number) => {
    setAdditionalCharges(additionalCharges.filter((_, i) => i !== index));
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expectedAmount || Number(expectedAmount) <= 0) {
      setFormError('Please provide a valid expected price/rent amount.');
      return;
    }
    const cleanOwnerName = ownerName.trim();
    const cleanOwnerPhone = ownerPhone.trim();

    if (!cleanOwnerName || cleanOwnerName.length < 2) {
      setFormError('Property Owner Name is compulsory (min 2 characters).');
      return;
    }

    const ownerPhoneVal = validateMobileNumber(cleanOwnerPhone, 'Property Owner Mobile Number');
    if (!ownerPhoneVal.valid) {
      setFormError(ownerPhoneVal.error || 'Please enter a valid owner mobile number.');
      return;
    }

    if (agentPhone.trim()) {
      const agentPhoneVal = validateMobileNumber(agentPhone.trim(), 'Agent Mobile Number');
      if (!agentPhoneVal.valid) {
        setFormError(agentPhoneVal.error || 'Please enter a valid agent mobile number.');
        return;
      }
    }

    setCreating(true);
    setFormError(null);
    try {
      const payload = {
        transaction_type: transactionType,
        property_type: propertyType,
        floor: floor.trim() || undefined,
        society_id: societyId,
        location: location,
        expected_amount: Number(expectedAmount),
        negotiable,
        security_deposit: securityDeposit ? Number(securityDeposit) : undefined,
        maintenance_mode: maintenanceMode,
        maintenance_amount: maintenanceMode === 'extra' && maintenanceAmount ? Number(maintenanceAmount) : undefined,
        additional_charges: additionalCharges.filter((c) => c.name.trim() && c.amount > 0),
        owner_name: cleanOwnerName,
        owner_phone: cleanOwnerPhone,
        agent_name: agentName.trim() || undefined,
        agent_phone: agentPhone.trim() || undefined,
        tenant_type: tenantType || undefined,
        area_sqft: areaSqft ? Number(areaSqft) : undefined,
        furnishing: furnishingOptionsMulti[0] || furnishing,
        furnishing_options: furnishingOptionsMulti.length > 0 ? furnishingOptionsMulti : [furnishing],
        generated_via: generatedVia,
        generated_via_other: generatedVia === 'Other' ? {
          name: generatedViaOtherName.trim() || undefined,
          phone: generatedViaOtherPhone.trim() || undefined,
          details: generatedViaOtherDetails.trim() || undefined,
        } : undefined,
        owner_giving_brokerage: ownerGivingBrokerage,
        policy_plan: is15DayPolicy ? '15_days' : 'none',
        policy_agreement_signed: is15DayPolicy ? policyAgreementSigned : false,
        priority_status: is15DayPolicy && policyAgreementSigned ? 'top_priority' : 'normal',
        notes: notes.trim() || undefined,
      };

      await api.createProperty(payload);
      setAddModalOpen(false);
      resetForm();
      fetchInventory();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create property on server');
    } finally {
      setCreating(false);
    }
  };

  const resetForm = () => {
    setExpectedAmount('');
    setSecurityDeposit('');
    setMaintenanceAmount('');
    setAdditionalCharges([]);
    setOwnerName('');
    setOwnerPhone('');
    setAgentName('');
    setAgentPhone('');
    setNotes('');
  };

  const copyPropertyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleStatusChange = async (propertyId: string, newStatus: string) => {
    try {
      setUpdatingStatus(true);
      setStatusMessage(null);
      const updated = await api.updateProperty(propertyId, { status: newStatus as any });
      setSelectedProperty(updated);
      setStatusMessage(`Property status updated to "${newStatus.replace('_', ' ').toUpperCase()}"`);
      fetchInventory();
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (err: any) {
      uiAlert(err.message || 'Failed to update property status', 'Error', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleUnarchive = async (propertyId: string) => {
    try {
      await api.unarchiveProperty(propertyId);
      fetchInventory();
      if (selectedProperty && selectedProperty.property_id === propertyId) {
        setSelectedProperty({ ...selectedProperty, status: 'available' });
        setStatusMessage('Property restored to "AVAILABLE" status');
        setTimeout(() => setStatusMessage(null), 3500);
      }
    } catch (err: any) {
      uiAlert(`Unarchive failed: ${err.message}`, 'Error', 'error');
    }
  };

  const handleShareWhatsApp = (p: Property) => {
    const formattedPrice = `₹${(p.expected_amount ?? 0).toLocaleString('en-IN')}${p.transaction_type === 'rent' ? '/month' : ''}`;
    const text = `🏡 *Property Listing: ${p.property_id}*\n` +
      `• *Type:* ${p.property_type} (${p.transaction_type.toUpperCase()})\n` +
      `• *Society:* ${p.society_name}\n` +
      `• *Location:* ${p.location}\n` +
      `• *Price/Rent:* ${formattedPrice} (${p.negotiable ? 'Negotiable' : 'Fixed'})\n` +
      `• *Maintenance:* ${p.maintenance_mode === 'included' ? 'Included' : `₹${p.maintenance_amount || 0}/mo extra`}\n` +
      (p.security_deposit ? `• *Deposit:* ₹${p.security_deposit.toLocaleString('en-IN')}\n` : '') +
      (p.tenant_type ? `• *Tenant Preference:* ${p.tenant_type}\n` : '') +
      `\nContact G² Brothers CRM for immediate showing or keys custody verification.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleArchive = async (propertyId: string) => {
    if (!(await uiConfirm(`Are you sure you want to archive property ${propertyId}? It will remain searchable in archives.`, 'Archive Property', false))) return;
    try {
      await api.archiveProperty(propertyId);
      fetchInventory();
      if (selectedProperty && selectedProperty.property_id === propertyId) {
        setSelectedProperty({ ...selectedProperty, status: 'archived' });
        setStatusMessage('Property moved to "ARCHIVED"');
        setTimeout(() => setStatusMessage(null), 3500);
      }
    } catch (err: any) {
      uiAlert(`Archive failed: ${err.message}`, 'Error', 'error');
    }
  };

  const handleDelete = async (propertyId: string) => {
    if (!(await uiConfirm(`Permanently delete property ${propertyId}? This cannot be undone.`, 'Delete Property'))) return;
    try {
      await api.deleteProperty(propertyId);
      fetchInventory();
      if (selectedProperty?.property_id === propertyId) setSelectedProperty(null);
    } catch (err: any) {
      uiAlert(`Delete failed: ${err.message}`, 'Error', 'error');
    }
  };

  const columns: Column<Property>[] = [
    {
      key: 'property_id',
      header: 'Property ID',
      render: (p) => (
        <span
          onClick={() => setSelectedProperty(p)}
          style={{
            fontWeight: 800,
            letterSpacing: '0.04em',
            color: themeTokens.colors.primaryDark,
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
          title="Click to view full property detail and change status"
        >
          {p.property_id}
        </span>
      ),
    },
    {
      key: 'property_type',
      header: 'Type / BHK',
      render: (p) => (
        <div>
          <span style={{ fontWeight: 600 }}>{p.property_type}</span>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary, textTransform: 'capitalize' }}>
            {p.transaction_type}
          </div>
        </div>
      ),
    },
    {
      key: 'society',
      header: 'Society & Location',
      render: (p) => (
        <div>
          <div style={{ fontWeight: 600 }}>{p.society_name}</div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>{p.location}</div>
        </div>
      ),
    },
    {
      key: 'expected_amount',
      header: 'Expected Price',
      render: (p) => (
        <div>
          <span style={{ fontWeight: 700 }}>₹{(p.expected_amount ?? 0).toLocaleString('en-IN')}</span>
          <span style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>
            {p.transaction_type === 'rent' ? ' / mo' : ''}
          </span>
          {p.negotiable && (
            <span style={{ display: 'block', fontSize: '10px', color: '#16A34A', fontWeight: 600 }}>
              Negotiable
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'maintenance_mode',
      header: 'Maintenance',
      render: (p) => (
        <span style={{ fontSize: '12px', textTransform: 'capitalize' }}>
          {p.maintenance_mode}
          {p.maintenance_mode === 'extra' && p.maintenance_amount ? ` (₹${p.maintenance_amount})` : ''}
        </span>
      ),
    },
    {
      key: 'owner_name',
      header: 'Owner Details',
      render: (p) => (
        <div>
          <div style={{ fontWeight: 600 }}>{p.owner_name}</div>
          <div style={{ fontSize: '11px', color: themeTokens.colors.textSecondary }}>{p.owner_phone}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => {
        let variant: 'success' | 'primary' | 'warning' | 'neutral' = 'success';
        if (p.status === 'rented' || p.status === 'sold') variant = 'primary';
        else if (p.status === 'under_negotiation' || p.status === 'reserved') variant = 'warning';
        else if (p.status === 'archived') variant = 'neutral';
        return <Badge label={p.status.replace('_', ' ')} variant={variant} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <Button
            label="View Detail"
            icon={<Eye size={13} />}
            variant="outline"
            size="sm"
            onClick={() => setSelectedProperty(p)}
          />
          {p.status !== 'archived' && (
            <Button
              label=""
              icon={<Archive size={13} />}
              variant="outline"
              size="sm"
              onClick={() => handleArchive(p.property_id)}
            />
          )}
          {isSuperAdmin && (
            <Button
              label=""
              icon={<Trash2 size={13} />}
              variant="danger"
              size="sm"
              onClick={() => handleDelete(p.property_id)}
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
            Inventory
          </h1>
          <p style={{ fontSize: '13px', color: themeTokens.colors.textSecondary, marginTop: '2px' }}>
            All company properties with server-generated 5-letter + 3-digit Property IDs, society references, and pricing.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          {isAdminOrSuper && (
            <Button
              label="Import Excel"
              variant="outline"
              icon={<Upload size={14} />}
              onClick={() => setImportModalOpen(true)}
            />
          )}
          <Button
            label={exporting ? 'Exporting...' : 'Export Excel'}
            variant="outline"
            icon={<Download size={14} />}
            onClick={handleExport}
            disabled={exporting}
          />
          <Button
            label="Refresh"
            variant="outline"
            icon={<RefreshCw size={14} />}
            onClick={() => fetchInventory()}
          />
          {isAdminOrSuper && (
            <Button
              label="Add Inventory"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => setAddModalOpen(true)}
            />
          )}
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', backgroundColor: '#FEE2E2', color: '#991B1B', borderRadius: '8px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={16} />
          <span style={{ fontSize: '13px' }}>{error}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <Card style={{ marginBottom: '20px', padding: '14px 20px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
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
              placeholder="Search by Property ID, society, location, owner name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '13px',
                width: '100%',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {isAdminOrSuper && (
              <button
                type="button"
                onClick={() => setPolicyOnly(!policyOnly)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${policyOnly ? '#1D4ED8' : themeTokens.colors.border}`,
                  backgroundColor: policyOnly ? '#1D4ED8' : themeTokens.colors.surface,
                  color: policyOnly ? '#FFFFFF' : themeTokens.colors.textPrimary,
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                15-Day Policy & Top Priority
              </button>
            )}
            {/* Rent/Sale filter */}
            <select
              value={filterTransaction}
              onChange={(e) => setFilterTransaction(e.target.value as any)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: `1px solid ${themeTokens.colors.border}`,
                fontSize: '12px',
                backgroundColor: themeTokens.colors.surface,
              }}
            >
              <option value="all">All Deals (Rent + Sale)</option>
              <option value="rent">Rent Only</option>
              <option value="sale">Sale Only</option>
            </select>

            {/* Society Filter */}
            <select
              value={filterSociety}
              onChange={(e) => setFilterSociety(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: `1px solid ${themeTokens.colors.border}`,
                fontSize: '12px',
                backgroundColor: themeTokens.colors.surface,
              }}
            >
              <option value="all">All Societies</option>
              {societies.map((s) => (
                <option key={s.id || s.society_id} value={s.society_id}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Configuration / Type Filter */}
            <select
              value={filterPropertyType}
              onChange={(e) => setFilterPropertyType(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: `1px solid ${themeTokens.colors.border}`,
                fontSize: '12px',
                backgroundColor: themeTokens.colors.surface,
              }}
            >
              <option value="all">All Configurations</option>
              {propertyTypes.map((pt) => (
                <option key={pt.id} value={pt.value}>
                  {pt.value}
                </option>
              ))}
            </select>

            {/* Status pills */}
            {['all', 'available', 'rented', 'sold', 'under_negotiation'].map((st) => (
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

            <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', marginLeft: '6px' }}>
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
              />
              Show Archived
            </label>
          </div>
        </form>
      </Card>

      <Card title={`Properties Found (${total})`} subtitle="Server-side searchable inventory">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: themeTokens.colors.textSecondary }}>
            Loading properties...
          </div>
        ) : (
          <Table columns={columns} data={policyOnly ? properties.filter((p: any) => p.policy_plan === '15_days' || p.priority_status === 'top_priority') : properties} keyExtractor={(p) => p.property_id} />
        )}
      </Card>

      {/* Add Property Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Inventory"
      >
        <form onSubmit={handleCreateProperty} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '75vh', overflowY: 'auto', paddingRight: '6px' }}>
          {formError && (
            <div style={{ padding: '8px 12px', backgroundColor: '#FEE2E2', color: '#991B1B', borderRadius: '6px', fontSize: '12px' }}>
              {formError}
            </div>
          )}

          <div style={{ borderBottom: `1px solid ${themeTokens.colors.border}`, paddingBottom: '10px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: themeTokens.colors.primaryDark, marginBottom: '8px' }}>
              1. Identification & Classification
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Transaction Type *</label>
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
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Property Type / Configuration *</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  {(propertyTypes.length > 0 ? propertyTypes.map((pt) => pt.value) : ['1 RK', '1 BHK', '2 BHK', '2 BHK + Study', '3 BHK', '3 BHK + 3T', '3 BHK + Study/Store', '4 BHK', '4+ BHK', 'Villa', 'Studio', 'Commercial Space']).map((val) => (
                    <option key={val} value={val}>{val}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Floor</label>
                <input
                  type="text"
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  placeholder="e.g., 4th Floor, Ground"
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px', marginBottom: '8px' }}
                />
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Furnishing * (Multi-Select)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {(['Raw', 'Furnished', 'Semi-Furnished'] as const).map((f) => {
                    const sel = furnishingOptionsMulti.includes(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setFurnishingOptionsMulti((prev) => sel ? prev.filter((x) => x !== f) : [...prev, f]);
                          setFurnishing(f === 'Furnished' ? 'Fully' : f === 'Raw' ? 'Raw' : 'Semi');
                        }}
                        style={{
                          padding: '6px 10px',
                          fontSize: '12px',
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
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Society *</label>
                <select
                  value={societyId}
                  onChange={(e) => setSocietyId(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  {societies.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                  ))}
                  {societies.length === 0 && <option value="SOC0001">Ajnara Homes</option>}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Area / Location *</label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.value}>{loc.value}</option>
                  ))}
                  {locations.length === 0 && <option value="Sector 4 Greater Noida">Sector 4 Greater Noida</option>}
                </select>
              </div>
            </div>
          </div>

          <div style={{ borderBottom: `1px solid ${themeTokens.colors.border}`, paddingBottom: '10px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: themeTokens.colors.primaryDark, marginBottom: '8px' }}>
              2. Pricing & Maintenance
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Expected {transactionType === 'rent' ? 'Rent (Monthly)' : 'Sale Price'} (₹) *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 22000"
                  value={expectedAmount}
                  onChange={(e) => setExpectedAmount(e.target.value ? Number(e.target.value) : '')}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Security Deposit (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 44000"
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(e.target.value ? Number(e.target.value) : '')}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Maintenance *</label>
                <select
                  value={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.value as any)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  <option value="included">Included in Rent</option>
                  <option value="extra">Extra / Additional</option>
                </select>
              </div>

              {maintenanceMode === 'extra' && (
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Maintenance Amount (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 2500"
                    value={maintenanceAmount}
                    onChange={(e) => setMaintenanceAmount(e.target.value ? Number(e.target.value) : '')}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                  />
                </div>
              )}
            </div>

            <div style={{ marginTop: '10px' }}>
              <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                />
                Price is Negotiable
              </label>
            </div>

            {/* Additional Charges Rows */}
            <div style={{ marginTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600 }}>Additional Charges (Optional)</span>
                <Button label="+ Add Charge" variant="outline" size="sm" type="button" onClick={handleAddChargeRow} />
              </div>
              {additionalCharges.map((chg, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '6px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Charge Name (e.g. Club)"
                    value={chg.name}
                    onChange={(e) => {
                      const updated = [...additionalCharges];
                      updated[idx].name = e.target.value;
                      setAdditionalCharges(updated);
                    }}
                    style={{ flex: 2, padding: '6px', fontSize: '12px', border: `1px solid ${themeTokens.colors.border}`, borderRadius: '4px' }}
                  />
                  <input
                    type="number"
                    placeholder="Amount"
                    value={chg.amount || ''}
                    onChange={(e) => {
                      const updated = [...additionalCharges];
                      updated[idx].amount = Number(e.target.value);
                      setAdditionalCharges(updated);
                    }}
                    style={{ flex: 1, padding: '6px', fontSize: '12px', border: `1px solid ${themeTokens.colors.border}`, borderRadius: '4px' }}
                  />
                  <select
                    value={chg.frequency}
                    onChange={(e) => {
                      const updated = [...additionalCharges];
                      updated[idx].frequency = e.target.value as any;
                      setAdditionalCharges(updated);
                    }}
                    style={{ flex: 1, padding: '6px', fontSize: '12px', border: `1px solid ${themeTokens.colors.border}`, borderRadius: '4px' }}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="one_time">One-time</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveChargeRow(idx)}
                    style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', fontSize: '14px' }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderBottom: `1px solid ${themeTokens.colors.border}`, paddingBottom: '10px' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: themeTokens.colors.primaryDark, marginBottom: '8px' }}>
              3. Owner & Contact Details
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Owner Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Rajesh Sharma"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Owner Phone *</label>
                <input
                  type="tel"
                  placeholder="e.g. +91 98765 43210"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Agent Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Sunil Broker"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Agent Phone (Optional)</label>
                <input
                  type="tel"
                  placeholder="Optional broker / agent phone"
                  value={agentPhone}
                  onChange={(e) => setAgentPhone(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Tenant Preference</label>
                <select
                  value={tenantType}
                  onChange={(e) => setTenantType(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  <option value="">Any</option>
                  {tenantTypes.map((tt) => (
                    <option key={tt.id} value={tt.value}>{tt.value}</option>
                  ))}
                  {tenantTypes.length === 0 && (
                    <>
                      <option value="Family">Family</option>
                      <option value="Family + Bachelor">Family + Bachelor</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Park facing, immediate possession"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Built-up Area (Sq.ft)</label>
                <input
                  type="number"
                  placeholder="e.g. 1450"
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Generated Via (Lead Source)</label>
                <select
                  value={generatedVia}
                  onChange={(e) => setGeneratedVia(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}`, fontSize: '13px' }}
                >
                  {['Facebook Marketplace', 'Facebook Page', 'Insta', 'Phone Call', 'WhatsApp', 'Forum NBH', 'Forum MyGate', 'Reference', 'Other'].map((src) => (
                    <option key={src} value={src}>{src}</option>
                  ))}
                </select>
              </div>
            </div>
            {generatedVia === 'Other' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 10, padding: 10, background: '#F8FAFC', borderRadius: 8 }}>
                <input placeholder="Source / Person Name" value={generatedViaOtherName} onChange={(e) => setGeneratedViaOtherName(e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }} />
                <input placeholder="Phone Number" value={generatedViaOtherPhone} onChange={(e) => setGeneratedViaOtherPhone(e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }} />
                <input placeholder="Full Details" value={generatedViaOtherDetails} onChange={(e) => setGeneratedViaOtherDetails(e.target.value)} style={{ padding: 7, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 12 }} />
              </div>
            )}
            <div style={{ marginTop: 12, padding: 10, borderRadius: 8, border: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                <input type="checkbox" checked={is15DayPolicy} onChange={(e) => { setIs15DayPolicy(e.target.checked); if (!e.target.checked) setPolicyAgreementSigned(false); }} />
                15-Day Guarantee Policy
              </label>
              {is15DayPolicy && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#1D4ED8', cursor: 'pointer', marginLeft: 18 }}>
                  <input type="checkbox" checked={policyAgreementSigned} onChange={(e) => setPolicyAgreementSigned(e.target.checked)} />
                  Agreement Signed (Auto-marks Top Priority)
                </label>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                <input type="checkbox" checked={ownerGivingBrokerage} onChange={(e) => setOwnerGivingBrokerage(e.target.checked)} />
                Owner Giving Brokerage
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
            <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setAddModalOpen(false)} />
            <Button label={creating ? 'Generating ID & Saving...' : 'Save Property'} variant="primary" size="sm" disabled={creating} />
          </div>
        </form>
      </Modal>

      {/* Property Details Modal */}
      {selectedProperty && (
        <Modal
          isOpen={true}
          onClose={() => {
            setSelectedProperty(null);
            setStatusMessage(null);
          }}
          title=""
          maxWidth="720px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '82vh', overflowY: 'auto', paddingRight: '4px' }}>
            {/* Header & Status Control Bar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              paddingBottom: '14px',
              borderBottom: `1px solid ${themeTokens.colors.border}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '18px',
                    fontWeight: 800,
                    color: themeTokens.colors.primaryDark,
                    letterSpacing: '0.05em',
                    backgroundColor: themeTokens.colors.softSurface,
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: `1px solid ${themeTokens.colors.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {selectedProperty.property_id}
                  <button
                    type="button"
                    onClick={() => copyPropertyId(selectedProperty.property_id)}
                    title="Copy Property ID"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', display: 'flex', color: themeTokens.colors.textSecondary }}
                  >
                    {copiedId ? <Check size={14} color="#16A34A" /> : <Copy size={14} />}
                  </button>
                </span>

                <Badge
                  label={selectedProperty.transaction_type.toUpperCase()}
                  variant={selectedProperty.transaction_type === 'rent' ? 'primary' : 'warning'}
                />
                {(selectedProperty as any).is_verified ? (
                  <Badge label="VERIFIED" variant="success" />
                ) : (
                  <Badge label="UNVERIFIED" variant="neutral" />
                )}
                {isAdminOrSuper && (
                  <button
                    type="button"
                    onClick={() => setEditingProperty({ ...selectedProperty })}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid #BFDBFE',
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Edit Property
                  </button>
                )}
                {isAdminOrSuper && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={(selectedProperty as any).allow_owner_mobile ?? true}
                      onChange={async (e) => {
                        try {
                          const updated = await api.updatePropertyMobileVisibility(selectedProperty.property_id, e.target.checked);
                          setSelectedProperty(updated);
                          fetchInventory();
                        } catch (err: any) {
                          uiAlert(err?.message || 'Could not update mobile visibility', 'Error', 'error');
                        }
                      }}
                    />
                    <span>Show Owner Mobile to Field Staff</span>
                  </label>
                )}
                {isAdminOrSuper && (
                  <button
                    type="button"
                    onClick={() => setEditingProperty({ ...selectedProperty })}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid #BFDBFE',
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Edit Property
                  </button>
                )}
                {isAdminOrSuper && (
                  <button
                    onClick={async () => {
                      try {
                        if ((selectedProperty as any).is_verified) {
                          const reason = await uiPrompt('Enter mandatory reason to revert verification:', '', 'Revert Verification');
                          if (!reason || reason.trim().length < 3) return;
                          const updated = await api.revertPropertyVerification(selectedProperty.property_id, reason.trim());
                          setSelectedProperty(updated);
                        } else {
                          const updated = await api.verifyProperty(selectedProperty.property_id, true);
                          setSelectedProperty(updated);
                        }
                        const tl = await api.getPropertyTimeline(selectedProperty.property_id).catch(() => ({ items: [] }));
                        setPropTimeline(tl.items || []);
                        fetchInventory();
                      } catch (err: any) {
                        uiAlert(err?.message || 'Verification action failed', 'Error', 'error');
                      }
                    }}
                    style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: (selectedProperty as any).is_verified ? '#FEE2E2' : '#fff', color: (selectedProperty as any).is_verified ? '#DC2626' : '#0F172A', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                  >
                    {(selectedProperty as any).is_verified ? 'Revert Verification' : 'Mark Verified'}
                  </button>
                )}
                <button
                  onClick={async () => {
                    const tl = await api.getPropertyTimeline(selectedProperty.property_id).catch(() => ({ items: [] }));
                    setPropTimeline(tl.items || []);
                  }}
                  style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                >
                  Load Activity Log
                </button>
              </div>

              {/* Status Selector Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, color: themeTokens.colors.textSecondary }}>
                  Status:
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    value={selectedProperty.status}
                    disabled={updatingStatus || !isAdminOrSuper}
                    onChange={(e) => handleStatusChange(selectedProperty.property_id, e.target.value)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '12px',
                      border: `1.5px solid ${themeTokens.colors.border}`,
                      backgroundColor:
                        selectedProperty.status === 'available' ? '#DCFCE7' :
                          selectedProperty.status === 'rented' ? '#DBEAFE' :
                            selectedProperty.status === 'sold' ? '#E0E7FF' :
                              selectedProperty.status === 'under_negotiation' ? '#FEF3C7' :
                                selectedProperty.status === 'reserved' ? '#F3E8FF' : '#F3F4F6',
                      color:
                        selectedProperty.status === 'available' ? '#166534' :
                          selectedProperty.status === 'rented' ? '#1E40AF' :
                            selectedProperty.status === 'sold' ? '#3730A3' :
                              selectedProperty.status === 'under_negotiation' ? '#92400E' :
                                selectedProperty.status === 'reserved' ? '#6B21A8' : '#374151',
                      cursor: updatingStatus ? 'wait' : 'pointer',
                      outline: 'none',
                    }}
                  >
                    <option value="available">🟢 Available (Live in Inventory)</option>
                    <option value="under_negotiation">🟠 Under Negotiation</option>
                    <option value="reserved">🟣 Reserved (Token Paid)</option>
                    <option value="rented">🔵 Rented Out</option>
                    <option value="sold">🔴 Closed / Sold</option>
                    <option value="archived">⚪ Archived (Withdrawn)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Status Update Feedback Banner */}
            {statusMessage && (
              <div style={{
                padding: '8px 12px',
                backgroundColor: '#DCFCE7',
                border: '1px solid #86EFAC',
                color: '#166534',
                borderRadius: '6px',
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 600,
              }}>
                <CheckCircle2 size={16} color="#16A34A" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Hero Highlights & Key Financials */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: themeTokens.colors.softSurface,
              padding: '16px',
              borderRadius: '10px',
              border: `1px solid ${themeTokens.colors.border}`,
              flexWrap: 'wrap',
              gap: '12px',
            }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: themeTokens.colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {selectedProperty.transaction_type === 'rent' ? 'Monthly Asking Rent' : 'Expected Sale Price'}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px' }}>
                  <span style={{ fontSize: '26px', fontWeight: 800, color: themeTokens.colors.primaryDark }}>
                    ₹{(selectedProperty.expected_amount ?? 0).toLocaleString('en-IN')}
                  </span>
                  <span style={{ fontSize: '13px', color: themeTokens.colors.textSecondary, fontWeight: 500 }}>
                    {selectedProperty.transaction_type === 'rent' ? '/ month' : ''}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    backgroundColor: selectedProperty.negotiable ? '#FEF3C7' : '#F3F4F6',
                    color: selectedProperty.negotiable ? '#92400E' : '#4B5563',
                    marginLeft: '6px',
                  }}>
                    {selectedProperty.negotiable ? 'Negotiable' : 'Fixed Price'}
                  </span>
                </div>
              </div>

              {/* Action Buttons in Header */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button
                  label="Share via WhatsApp"
                  icon={<Share2 size={14} />}
                  variant="outline"
                  size="sm"
                  onClick={() => handleShareWhatsApp(selectedProperty)}
                />
              </div>
            </div>

            {/* 2-Column Details Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
              {/* Financial Terms Card */}
              <div style={{
                padding: '14px',
                border: `1px solid ${themeTokens.colors.border}`,
                borderRadius: '8px',
                backgroundColor: themeTokens.colors.surface,
              }}>
                <h4 style={{ fontSize: '13px', fontWeight: 700, color: themeTokens.colors.primaryDark, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Building size={15} color={themeTokens.colors.primary} />
                  Financial Terms & Outgo
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Security Deposit:</span>
                    <span style={{ fontWeight: 600 }}>
                      {selectedProperty.security_deposit
                        ? `₹${(selectedProperty.security_deposit ?? 0).toLocaleString('en-IN')}`
                        : 'Not specified'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Society Maintenance:</span>
                    <span style={{ fontWeight: 600 }}>
                      {selectedProperty.maintenance_mode === 'included'
                        ? 'Included in Rent'
                        : `₹${(selectedProperty.maintenance_amount || 0).toLocaleString('en-IN')}/mo Extra`}
                    </span>
                  </div>

                  {selectedProperty.additional_charges && selectedProperty.additional_charges.length > 0 ? (
                    <div>
                      <div style={{ color: themeTokens.colors.textSecondary, marginBottom: '4px', fontSize: '11px', fontWeight: 600 }}>
                        Additional Charges Breakdown:
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {selectedProperty.additional_charges.map((chg, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', backgroundColor: themeTokens.colors.softSurface, padding: '4px 8px', borderRadius: '4px' }}>
                            <span>{chg.name} ({chg.frequency})</span>
                            <span style={{ fontWeight: 700 }}>₹{(chg.amount ?? 0).toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span style={{ color: themeTokens.colors.textSecondary }}>Additional Charges:</span>
                      <span style={{ color: themeTokens.colors.textSecondary }}>None</span>
                    </div>
                  )}

                  {selectedProperty.transaction_type === 'rent' && (
                    <div style={{
                      marginTop: '6px',
                      padding: '8px 10px',
                      backgroundColor: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      borderRadius: '6px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#166534' }}>Estimated Monthly Outgo:</span>
                      <span style={{ fontSize: '13px', fontWeight: 800, color: '#15803D' }}>
                        ₹{(
                          (selectedProperty.expected_amount || 0) +
                          (selectedProperty.maintenance_mode === 'extra' ? (selectedProperty.maintenance_amount || 0) : 0) +
                          (selectedProperty.additional_charges || []).filter(c => c.frequency === 'monthly').reduce((acc, c) => acc + (c.amount || 0), 0)
                        ).toLocaleString('en-IN')}/mo
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Property & Society Specifications */}
              <div style={{
                padding: '14px',
                border: `1px solid ${themeTokens.colors.border}`,
                borderRadius: '8px',
                backgroundColor: themeTokens.colors.surface,
              }}>
                <h4 style={{ fontSize: '13px', fontWeight: 700, color: themeTokens.colors.primaryDark, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={15} color={themeTokens.colors.primary} />
                  Unit Specifications & Society
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Society Name:</span>
                    <span style={{ fontWeight: 600 }}>{selectedProperty.society_name}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Society Code:</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{selectedProperty.society_id}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Micro-Market / Sector:</span>
                    <span style={{ fontWeight: 600 }}>{selectedProperty.location}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Configuration:</span>
                    <span style={{ fontWeight: 600 }}>{selectedProperty.property_type}</span>
                  </div>

                  {selectedProperty.additional_rooms && selectedProperty.additional_rooms.length > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: `1px dashed ${themeTokens.colors.border}` }}>
                      <span style={{ color: themeTokens.colors.textSecondary }}>Additional Rooms:</span>
                      <span style={{ fontWeight: 600 }}>{selectedProperty.additional_rooms.join(', ')}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: themeTokens.colors.textSecondary }}>Tenant Preference:</span>
                    <span style={{ fontWeight: 600, color: selectedProperty.tenant_type ? themeTokens.colors.primaryDark : themeTokens.colors.textSecondary }}>
                      {selectedProperty.tenant_type || 'All Eligible Tenants'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stakeholder Contacts & Key Custody Card */}
            <div style={{
              padding: '14px',
              border: `1px solid ${themeTokens.colors.border}`,
              borderRadius: '8px',
              backgroundColor: themeTokens.colors.surface,
            }}>
              <h4 style={{ fontSize: '13px', fontWeight: 700, color: themeTokens.colors.primaryDark, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={15} color={themeTokens.colors.primary} />
                Stakeholder Contacts & Inspection Custody
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                {/* Owner Card */}
                <div style={{ padding: '10px', backgroundColor: themeTokens.colors.softSurface, borderRadius: '6px', fontSize: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: themeTokens.colors.textSecondary, textTransform: 'uppercase', marginBottom: '4px' }}>
                    Property Owner
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '13px', color: themeTokens.colors.textPrimary }}>
                    {selectedProperty.owner_name}
                  </div>
                  <div style={{ color: themeTokens.colors.textSecondary, marginBottom: '8px' }}>
                    {selectedProperty.owner_phone}
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <a
                      href={`tel:${selectedProperty.owner_phone}`}
                      style={{
                        padding: '4px 8px',
                        backgroundColor: '#FFFFFF',
                        border: `1px solid ${themeTokens.colors.border}`,
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: themeTokens.colors.textPrimary,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        textDecoration: 'none',
                      }}
                    >
                      <Phone size={11} color="#16A34A" /> Call
                    </a>
                    <a
                      href={`https://wa.me/${selectedProperty.owner_phone_normalized || selectedProperty.owner_phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        padding: '4px 8px',
                        backgroundColor: '#25D366',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        textDecoration: 'none',
                      }}
                    >
                      <MessageSquare size={11} color="#FFFFFF" /> WhatsApp
                    </a>
                  </div>
                </div>

                {/* Agent Card */}
                <div style={{ padding: '10px', backgroundColor: themeTokens.colors.softSurface, borderRadius: '6px', fontSize: '12px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: themeTokens.colors.textSecondary, textTransform: 'uppercase', marginBottom: '4px' }}>
                    Channel Partner / Sourcing Broker
                  </div>
                  {selectedProperty.agent_name ? (
                    <>
                      <div style={{ fontWeight: 700, fontSize: '13px', color: themeTokens.colors.textPrimary }}>
                        {selectedProperty.agent_name}
                      </div>
                      <div style={{ color: themeTokens.colors.textSecondary, marginBottom: '8px' }}>
                        {selectedProperty.agent_phone || 'No phone recorded'}
                      </div>
                      {selectedProperty.agent_phone && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <a
                            href={`tel:${selectedProperty.agent_phone}`}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#FFFFFF',
                              border: `1px solid ${themeTokens.colors.border}`,
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: themeTokens.colors.textPrimary,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'none',
                            }}
                          >
                            <Phone size={11} color="#16A34A" /> Call
                          </a>
                          <a
                            href={`https://wa.me/${selectedProperty.agent_phone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#25D366',
                              border: 'none',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              textDecoration: 'none',
                            }}
                          >
                            <MessageSquare size={11} color="#FFFFFF" /> WhatsApp
                          </a>
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ color: themeTokens.colors.textSecondary, fontStyle: 'italic', marginTop: '6px' }}>
                      Direct Owner Listing (No Channel Partner Broker attached)
                    </div>
                  )}
                </div>
              </div>

              {/* Verification Checklist */}
              <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#F0FDF4', border: '1px solid #BBF7D0', fontSize: 12 }}>
                <div style={{ fontWeight: 700, color: '#166534', marginBottom: 8 }}>
                  {isAdminOrSuper && (
                    <button
                      type="button"
                      onClick={() => setEditingProperty({ ...selectedProperty })}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        border: '1px solid #BFDBFE',
                        background: '#EFF6FF',
                        color: '#1D4ED8',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Edit Property
                    </button>
                  )}
                  {isAdminOrSuper && (selectedProperty as any).policy_plan === '15_days'
                    ? '15-Day Urgent Policy & Verification Checklist'
                    : 'Verification Checklist (Photos & Live Video)'}
                </div>
                {canUpdateChecklist && (
                  <div key={selectedProperty.property_id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
                    <input
                      id="verify-drive-link"
                      type="url"
                      defaultValue={(selectedProperty as any).verification_links?.drive_link || ''}
                      placeholder="Google Drive link (optional)"
                      style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 11 }}
                    />
                    <input
                      id="verify-youtube-link"
                      type="url"
                      defaultValue={(selectedProperty as any).verification_links?.youtube_link || ''}
                      placeholder="YouTube link (optional)"
                      style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 11 }}
                    />
                    <input
                      id="verify-instagram-link"
                      type="url"
                      defaultValue={(selectedProperty as any).verification_links?.instagram_link || ''}
                      placeholder="Instagram video link (optional)"
                      style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 11 }}
                    />
                  </div>
                )}
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  {[
                    { key: 'photos_collected', label: 'Photos Collected' },
                    { key: 'video_collected', label: 'Live Video Collected' },
                    ...(isAdminOrSuper && (selectedProperty as any).policy_plan === '15_days' ? [{ key: 'posted_listed', label: 'Posted / Listed (15-Day Urgent)' }] : []),
                  ].map((item) => {
                    const entry = ((selectedProperty as any).verification_checklist || {})[item.key] || {};
                    return (
                      <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: canUpdateChecklist ? 'pointer' : 'default' }}>
                        <input
                          type="checkbox"
                          disabled={!canUpdateChecklist}
                          checked={!!entry.checked}
                          onChange={async (e) => {
                            try {
                              const driveVal = (document.getElementById('verify-drive-link') as HTMLInputElement | null)?.value?.trim() || '';
                              const ytVal = (document.getElementById('verify-youtube-link') as HTMLInputElement | null)?.value?.trim() || '';
                              const igVal = (document.getElementById('verify-instagram-link') as HTMLInputElement | null)?.value?.trim() || '';
                              const updated = await api.updatePropertyVerificationChecklist(selectedProperty.property_id, {
                                [item.key]: e.target.checked,
                                drive_link: driveVal,
                                youtube_link: ytVal,
                                instagram_link: igVal,
                              });
                              setSelectedProperty(updated);
                              const tl: any = await api.getPropertyTimeline(selectedProperty.property_id).catch(() => ({ events: [] }));
                              setPropTimeline(tl.events || tl.items || []);
                              fetchInventory();
                            } catch (err: any) {
                              uiAlert(err?.message || 'Could not update verification checklist', 'Error', 'error');
                            }
                          }}
                        />
                        <span>{item.label}{entry.by_name ? ` (${entry.by_name})` : ''}</span>
                      </label>
                    );
                  })}
                </div>
                <div style={{ marginTop: 8, fontSize: 11, color: '#475569' }}>
                  Owner Giving Brokerage: <strong>{(selectedProperty as any).owner_giving_brokerage !== false ? 'Yes' : 'No'}</strong>
                  {(selectedProperty as any).floor ? ` • Floor: ${(selectedProperty as any).floor}` : ''}
                  {Array.isArray((selectedProperty as any).property_types) && (selectedProperty as any).property_types.length > 0 ? ` • Config: ${(selectedProperty as any).property_types.join(', ')}` : ''}
                  {(selectedProperty as any).area_sqft ? ` • Built-up: ${(selectedProperty as any).area_sqft} sq.ft` : ''}
                  {Array.isArray((selectedProperty as any).furnishing_options) && (selectedProperty as any).furnishing_options.length > 0 ? ` • ${(selectedProperty as any).furnishing_options.join(', ')}` : ((selectedProperty as any).furnishing ? ` • ${(selectedProperty as any).furnishing}` : '')}
                  {(selectedProperty as any).generated_via ? ` • Source: ${(selectedProperty as any).generated_via}` : ''}
                </div>
                {(selectedProperty as any).generated_via === 'Other' && (selectedProperty as any).generated_via_other && (
                  <div style={{ marginTop: 6, fontSize: 11, color: '#0F172A' }}>
                    <strong>Other Source:</strong> {(selectedProperty as any).generated_via_other.name || '—'} {(selectedProperty as any).generated_via_other.phone ? `(${(selectedProperty as any).generated_via_other.phone})` : ''} — {(selectedProperty as any).generated_via_other.details || ''}
                  </div>
                )}
              </div>

              {isAdminOrSuper && (selectedProperty as any).policy_plan && (selectedProperty as any).policy_plan !== 'none' && (
                <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: '#EFF6FF', border: '1px solid #BFDBFE', fontSize: 12 }}>
                  <strong>7/15-Day Policy:</strong> {(selectedProperty as any).policy_plan} • Agreement: {(selectedProperty as any).policy_agreement_signed ? 'Signed' : 'Pending'} • Token: ₹{(selectedProperty as any).policy_token_amount || 0} ({(selectedProperty as any).policy_token_status || 'pending'})
                </div>
              )}

              <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', letterSpacing: '0.04em' }}>
                    PROPERTY ACTIVITY LOG
                  </div>
                  <span style={{ fontSize: 11, color: '#64748B' }}>{propTimeline.length} events logged</span>
                </div>

                {propTimeline.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: 12 }}>
                    No activity logged yet for this property.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
                    {propTimeline.map((ev: any, idx: number) => {
                      const type = String(ev.event_type || ev.type || '');
                      const isVisit = type.startsWith('visit.') || ev.type === 'visit';
                      const isFollowup = type.startsWith('followup.') || ev.type === 'followup';
                      const isMeeting = type.startsWith('meeting.') || ev.type === 'meeting';
                      const isCreated = type.includes('created');
                      const isStatus = type.includes('status') || type.includes('archived') || type.includes('restored') || type.includes('verification');
                      const title = ev.title || type.replace(/[._]/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Activity';
                      const detObj = ev.details && typeof ev.details === 'object' ? ev.details : null;
                      const formattedDet = detObj
                        ? Object.entries(detObj)
                            .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
                            .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v !== null && typeof v === 'object' ? Object.values(v).filter(Boolean).join(', ') : String(v)}`)
                            .join(' • ')
                        : '';
                      const description = ev.description || ev.details?.message || ev.details?.notes || ev.remarks || ev.notes || formattedDet;
                      const actor = ev.actor_name || ev.executive_name || ev.created_by_name || 'System / Auto';
                      const when = ev.timestamp || ev.created_at || ev.scheduled_at;

                      return (
                        <div
                          key={ev.id || idx}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 6,
                            backgroundColor: isVisit ? '#F0FDF4' : isFollowup ? '#FFFBEB' : isMeeting ? '#EFF6FF' : '#F8FAFC',
                            border: `1px solid ${isVisit ? '#BBF7D0' : isFollowup ? '#FDE68A' : isMeeting ? '#BFDBFE' : '#E2E8F0'}`,
                            fontSize: 12,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#1E293B' }}>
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
                            <span style={{ fontSize: 10, color: '#64748B', whiteSpace: 'nowrap' }}>
                              {when ? formatDateTime(when) : ''}
                            </span>
                          </div>

                          {description && (
                            <div style={{ marginTop: 4, color: '#334155', whiteSpace: 'pre-wrap' }}>
                              {description}
                            </div>
                          )}

                          <div style={{ marginTop: 4, fontSize: 10, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span>By:</span>
                            <strong style={{ color: '#0F172A' }}>{actor}</strong>
                            {ev.actor_role ? <span style={{ color: '#94A3B8' }}>({String(ev.actor_role).replace('_', ' ')})</span> : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Custody & Showing Instructions Notes */}
              <div style={{ marginTop: '12px', padding: '10px', backgroundColor: '#F8FAFC', borderRadius: '6px', border: `1px solid ${themeTokens.colors.border}` }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: themeTokens.colors.textSecondary, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <Key size={12} color="#D97706" />
                  Key Custody, Lockbox Protocol & Showing Guidelines:
                </div>
                <p style={{ fontSize: '12px', color: themeTokens.colors.textPrimary, margin: 0, whiteSpace: 'pre-line' }}>
                  {selectedProperty.notes || 'No special showing or key custody restrictions specified. Contact owner prior to scheduling site visits.'}
                </p>
              </div>
            </div>

            {/* Audit Trail & Footer Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              paddingTop: '12px',
              borderTop: `1px solid ${themeTokens.colors.border}`,
              fontSize: '11px',
              color: themeTokens.colors.textSecondary,
            }}>
              <div>
                <span>Created: {formatDateTime(selectedProperty.created_at)}</span>
                {selectedProperty.created_by_name && <span> by <strong>{selectedProperty.created_by_name}</strong></span>}
                {selectedProperty.updated_at && (
                  <span style={{ marginLeft: '10px' }}>
                    • Updated: {formatDateTime(selectedProperty.updated_at)}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {selectedProperty.status !== 'archived' ? (
                  <Button
                    label="Archive Property"
                    icon={<Archive size={12} />}
                    variant="outline"
                    size="sm"
                    onClick={() => handleArchive(selectedProperty.property_id)}
                  />
                ) : (
                  <Button
                    label="Restore / Unarchive"
                    icon={<RotateCcw size={12} />}
                    variant="outline"
                    size="sm"
                    onClick={() => handleUnarchive(selectedProperty.property_id)}
                  />
                )}
                {isSuperAdmin && (
                  <Button
                    label="Delete"
                    icon={<Trash2 size={12} />}
                    variant="danger"
                    size="sm"
                    onClick={() => handleDelete(selectedProperty.property_id)}
                  />
                )}
                <Button
                  label="Close"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedProperty(null);
                    setStatusMessage(null);
                  }}
                />
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Excel Import Modal (PRD Section 5.19) */}
      <ExcelImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          fetchInventory();
        }}
        defaultSheetType="properties"
      />

      {/* 360 Degree Customer Modal */}
      <Customer360Modal
        customerId={customer360Id}
        isOpen={!!customer360Id}
        onClose={() => setCustomer360Id(null)}
      />

      {/* Edit Property Modal (Admin / Super Admin) */}
      {editingProperty && (
        <Modal
          isOpen={true}
          onClose={() => setEditingProperty(null)}
          title={`Edit Property #${editingProperty.property_id}`}
          maxWidth="560px"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const updated = await api.updateProperty(editingProperty.property_id, {
                  transaction_type: editingProperty.transaction_type,
                  property_type: editingProperty.property_type,
                  floor: editingProperty.floor || undefined,
                  location: editingProperty.location,
                  expected_amount: Number(editingProperty.expected_amount),
                  security_deposit: editingProperty.security_deposit ? Number(editingProperty.security_deposit) : undefined,
                  owner_name: editingProperty.owner_name,
                  owner_phone: editingProperty.owner_phone,
                  agent_name: editingProperty.agent_name || undefined,
                  agent_phone: editingProperty.agent_phone || undefined,
                  notes: editingProperty.notes || undefined,
                });
                setSelectedProperty(updated);
                setEditingProperty(null);
                fetchInventory();
              } catch (err: any) {
                uiAlert(err?.message || 'Could not update property', 'Error', 'error');
              }
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Configuration *</label>
                <input
                  value={editingProperty.property_type || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, property_type: e.target.value })}
                  style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Floor</label>
                <input
                  value={editingProperty.floor || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, floor: e.target.value })}
                  placeholder="e.g. 4th Floor"
                  style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Location *</label>
                <input
                  value={editingProperty.location || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, location: e.target.value })}
                  style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Expected Amount (₹) *</label>
                <input
                  type="number"
                  value={editingProperty.expected_amount || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, expected_amount: e.target.value })}
                  style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Owner Name *</label>
                <input
                  value={editingProperty.owner_name || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, owner_name: e.target.value })}
                  style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600 }}>Owner Phone *</label>
                <input
                  value={editingProperty.owner_phone || ''}
                  onChange={(e) => setEditingProperty({ ...editingProperty, owner_phone: e.target.value })}
                  style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                  required
                />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '11px', fontWeight: 600 }}>Notes</label>
              <textarea
                rows={3}
                value={editingProperty.notes || ''}
                onChange={(e) => setEditingProperty({ ...editingProperty, notes: e.target.value })}
                style={{ width: '100%', padding: '7px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <Button label="Cancel" variant="outline" size="sm" type="button" onClick={() => setEditingProperty(null)} />
              <Button label="Save Changes" variant="primary" size="sm" type="submit" />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
