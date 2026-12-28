import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Download, FileText, Loader2, Search, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../../components/dashboard/DashboardShell';
import { DashboardPage } from '../../components/dashboard/ui/DashboardPage';
import { Input, Label } from '../../components/ui/Input';
import { calculateCommercialSupportTotal, calculateSupportTotal, createCommercialPricingEntry, formatSupportCurrency, type CommercialPricingEntry } from '../../lib/supportPricing';
import type { ExportSupport } from '../../lib/adminMediaKitExport';
import { apiFetch } from '../../lib/api';
import { formatProposalDuration, isProposalDurationValid, normalizeProposalDuration, proposalDurationFromOption, proposalDurationOption, ProposalDurationUnit } from '../../lib/mediakitDuration';

type Pricing = { exhibition_price?: number | string | null; installation_price?: number | string | null; printing_price?: number | string | null; currency?: string | null };
type Support = ExportSupport & { disponibilidad?: 'disponible' | 'reservado' | 'inactivo'; pricing?: Pricing | null; imageUrls?: string[]; media?: Array<{ url?: string; media_type?: string; active?: boolean }> };
type MediaKitStatus = 'draft' | 'ready' | 'sent' | 'archived';
type ProposalCurrency = 'ARS' | 'USD' | 'Por definir';
type ProposalPeriod = { fechaInicio: string; fechaFin: string; duracionValor: string; duracionUnidad: ProposalDurationUnit };

function isLedMobileSupport(support: Pick<Support, 'tipo_soporte' | 'name'>): boolean {
  return /led.?m[oó]vil/i.test(`${support.tipo_soporte} ${support.name}`);
}
type PersistedKit = {
  kitId: string;
  status: MediaKitStatus;
  clientName: string;
  clientEmail?: string | null;
  clientCompany?: string | null;
  clientPhone?: string | null;
  supportIds: string[];
  approvedPrices?: Record<string, string | number>;
  totalAmount?: number | string | null;
  currency?: string | null;
  metadata?: Record<string, unknown> | null;
};

const makeRequestId = () => `MK-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`;

function formatProposalPeriod(period: ProposalPeriod): string | undefined {
  const dates = period.fechaInicio || period.fechaFin
    ? [period.fechaInicio, period.fechaFin].filter(Boolean).join(' – ')
    : '';
  const duration = formatProposalDuration(period);
  return [dates, duration].filter(Boolean).join(' · ') || undefined;
}

export default function DashboardMediaKitBuilder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const kitIdParam = searchParams.get('kitId');
  const [allSupports, setAllSupports] = useState<Support[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [commercialPricingBySupport, setCommercialPricingBySupport] = useState<Record<string, CommercialPricingEntry>>({});
  const [query, setQuery] = useState('');
  const [client, setClient] = useState({ name: '', company: '', email: '', phone: '' });
  const [period, setPeriod] = useState<ProposalPeriod>({ fechaInicio: '', fechaFin: '', duracionValor: '', duracionUnidad: 'días' });
  const [proposalAmount, setProposalAmount] = useState('');
  const [proposalCurrency, setProposalCurrency] = useState<ProposalCurrency>('ARS');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [requestId, setRequestId] = useState<string>(() => kitIdParam || makeRequestId());
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3000); };

  useEffect(() => {
    if (kitIdParam) setRequestId(kitIdParam);

    (async () => {
      try {
        const [supportsResponse, pricingResponse] = await Promise.all([
          apiFetch('/api/admin/supports'),
          apiFetch('/api/admin/support-pricing'),
        ]);
        const [supportsJson, pricingJson] = await Promise.all([supportsResponse.json(), pricingResponse.json()]);
        if (!supportsResponse.ok || supportsJson.status !== 'success') throw new Error(supportsJson.message || 'No pudimos cargar el inventario.');
        if (!pricingResponse.ok || pricingJson.status !== 'success') throw new Error(pricingJson.message || 'No pudimos cargar las tarifas internas.');
        const pricingById = pricingJson.data || {};
        const inventory = Array.isArray(supportsJson.data) ? supportsJson.data : [];
        setAllSupports(inventory.map((support: Support) => ({
          ...support,
          pricing: pricingById[support.canonical_id] || null,
        })));

        if (kitIdParam) {
          const kitResponse = await apiFetch(`/api/admin/mediakits/${encodeURIComponent(kitIdParam)}`);
          const kitJson = await kitResponse.json();
          if (kitResponse.ok && kitJson.status === 'success' && kitJson.data) {
            const kit = kitJson.data as PersistedKit;
            setClient({
              name: kit.clientName || '',
              company: kit.clientCompany || '',
              email: kit.clientEmail || '',
              phone: kit.clientPhone || '',
            });
            setSelectedIds(Array.isArray(kit.supportIds) ? kit.supportIds : []);
            const savedAmount = kit.metadata?.proposalAmount;
            if (savedAmount && typeof savedAmount === 'object') {
              const amount = savedAmount as { amount?: unknown; currency?: unknown };
              setProposalAmount(amount.amount == null ? '' : String(amount.amount));
              setProposalCurrency(amount.currency === 'USD' || amount.currency === 'Por definir' ? amount.currency : 'ARS');
            } else {
              setProposalAmount(kit.totalAmount == null ? '' : String(kit.totalAmount));
              setProposalCurrency(kit.currency === 'USD' || kit.currency === 'Por definir' ? kit.currency : 'ARS');
            }
            if (kit.approvedPrices && typeof kit.approvedPrices === 'object') {
              setPrices(Object.fromEntries(Object.entries(kit.approvedPrices).map(([k, v]) => [k, String(v)])));
            }
            const savedCommercialPricing = kit.metadata?.commercialPricingBySupport;
            if (savedCommercialPricing && typeof savedCommercialPricing === 'object') {
              setCommercialPricingBySupport(savedCommercialPricing as Record<string, CommercialPricingEntry>);
            } else {
              setCommercialPricingBySupport(Object.fromEntries(inventory
                .filter((support: Support) => Array.isArray(kit.supportIds) && kit.supportIds.includes(support.canonical_id))
                .map((support: Support) => [support.canonical_id, createCommercialPricingEntry(pricingById[support.canonical_id] || null)])));
            }
            const savedPeriod = kit.metadata?.proposalPeriod;
            if (savedPeriod && typeof savedPeriod === 'object') {
              const p = savedPeriod as Partial<Record<keyof ProposalPeriod, unknown>>;
              setPeriod({
                fechaInicio: typeof p.fechaInicio === 'string' ? p.fechaInicio : '',
                fechaFin: typeof p.fechaFin === 'string' ? p.fechaFin : '',
                ...normalizeProposalDuration(p.duracionValor, p.duracionUnidad),
              });
            }
            setRequestId(kit.kitId || kitIdParam);
          }
        }
      } catch (e: any) {
        notify(e.message || 'No pudimos cargar el constructor de Media Kit.');
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate, kitIdParam]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allSupports;
    return allSupports.filter((s) =>
      [s.name, s.canonical_id, s.ciudad, s.tipo_soporte].some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [allSupports, query]);

  const selected = useMemo(() => allSupports.filter((s) => selectedIds.includes(s.canonical_id)), [allSupports, selectedIds]);
  const total = useMemo(() => selected.reduce((sum, s) => sum + (Number(prices[s.canonical_id]) || 0), 0), [selected, prices]);
  const internalCommercialTotal = useMemo(() => selected.reduce((sum, support) => {
    const entry = commercialPricingBySupport[support.canonical_id] || createCommercialPricingEntry(support.pricing);
    try { return sum + calculateCommercialSupportTotal(entry); } catch { return sum; }
  }, 0), [selected, commercialPricingBySupport]);
  const commercialPricingInvalid = selected.some((support) => {
    try { calculateCommercialSupportTotal(commercialPricingBySupport[support.canonical_id] || createCommercialPricingEntry(support.pricing)); return false; } catch { return true; }
  });
  const commercialOptionsInvalid = selected.some((support) => isLedMobileSupport(support) && !commercialPricingBySupport[support.canonical_id]?.ledMobileMode);
  const periodInvalid = Boolean(period.fechaInicio && period.fechaFin && period.fechaFin < period.fechaInicio);
  const durationInvalid = !isProposalDurationValid(period);
  const proposalAmountInvalid = proposalCurrency !== 'Por definir' && Boolean(proposalAmount.trim()) &&
    (!Number.isFinite(Number(proposalAmount)) || Number(proposalAmount) < 0);
  const formatPreviewDate = (value: string) => new Intl.DateTimeFormat('es-AR', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
  const proposalDateRange = [period.fechaInicio, period.fechaFin].filter(Boolean).map(formatPreviewDate).join(' – ');
  const proposalPeriodLabel = [proposalDateRange, formatProposalDuration(period)].filter(Boolean).join(' · ') || 'Período por definir';
  const proposalInvestmentLabel = proposalCurrency === 'Por definir' || !proposalAmount.trim()
    ? 'Inversión sujeta a cotización'
    : `${proposalCurrency} ${Number(proposalAmount).toLocaleString('es-AR')}`;
  const canExport = selected.length > 0 && client.name.trim().length > 0 && !periodInvalid && !durationInvalid && !proposalAmountInvalid && !commercialOptionsInvalid && !commercialPricingInvalid;
  const toggle = (support: Support) => {
    if (support.disponibilidad !== 'disponible' && !selectedIds.includes(support.canonical_id)) {
      notify('Solo se pueden agregar soportes disponibles al Media Kit.');
      return;
    }
    setSelectedIds(prev => prev.includes(support.canonical_id) ? prev.filter(id => id !== support.canonical_id) : [...prev, support.canonical_id]);
    setCommercialPricingBySupport((prev) => ({ ...prev, [support.canonical_id]: prev[support.canonical_id] || createCommercialPricingEntry(support.pricing) }));
    if (!prices[support.canonical_id]) {
      const base = calculateSupportTotal(support.pricing);
      if (base > 0) setPrices(prev => ({ ...prev, [support.canonical_id]: String(base) }));
    }
  };
  const updateCommercialPricing = (support: Support, patch: Partial<CommercialPricingEntry>) => {
    const next = { ...(commercialPricingBySupport[support.canonical_id] || createCommercialPricingEntry(support.pricing)), ...patch };
    setCommercialPricingBySupport((previous) => ({ ...previous, [support.canonical_id]: next }));
    try {
      const calculated = calculateCommercialSupportTotal(next);
      setPrices((previous) => ({ ...previous, [support.canonical_id]: String(calculated) }));
    } catch {
      // Keep the last valid approved amount while the operator completes the breakdown.
    }
  };
  const applyBasePrices = () => {
    const next = { ...prices };
    selected.forEach(s => {
      const entry = commercialPricingBySupport[s.canonical_id] || createCommercialPricingEntry(s.pricing);
      const base = calculateCommercialSupportTotal(entry);
      if (base > 0) next[s.canonical_id] = String(base);
    });
    setPrices(next);
    notify('Tarifas base aplicadas.');
  };
  // Public deliverables carry only the explicitly agreed global amount. Never
  // pass per-support internal/base prices into PDF or PPT generation.
  const exportSupports: ExportSupport[] = selected.map((support) => {
    const publicSupport = { ...support, ledMobileMode: commercialPricingBySupport[support.canonical_id]?.ledMobileMode || null };
    delete publicSupport.pricing;
    return publicSupport;
  });
  const lead = {
    name: client.name || 'Cliente',
    company: client.company,
    email: client.email,
    phone: client.phone,
    proposalPeriod: formatProposalPeriod(period),
    proposalAmount: proposalCurrency === 'Por definir' || !proposalAmount.trim() ? '' : `${proposalCurrency} ${Number(proposalAmount).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`,
  };

  const persist = async (status: MediaKitStatus = 'draft'): Promise<PersistedKit> => {
    if (periodInvalid) throw new Error('La fecha de finalización no puede ser anterior al inicio.');
    if (durationInvalid && status !== 'draft') throw new Error('Seleccioná una duración comercial estándar: 7, 15, 21 días o mensual.');
    if (proposalAmountInvalid) throw new Error('El monto global debe ser un número válido igual o mayor que cero.');
    if (commercialPricingInvalid) throw new Error('Revisá los importes y el porcentaje de descuento de agencia (0 a 100 %).');
    if (status !== 'draft' && commercialOptionsInvalid) throw new Error('Seleccioná Uso compartido o Uso exclusivo para cada soporte LED móvil.');
    const response = await apiFetch('/api/admin/mediakits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kitId: requestId,
        clientName: client.name,
        clientCompany: client.company || null,
        clientEmail: client.email || null,
        clientPhone: client.phone || null,
        supportIds: selectedIds,
        approvedPrices: prices,
        totalAmount: proposalCurrency === 'Por definir' || !proposalAmount.trim() ? null : Number(proposalAmount),
        currency: proposalCurrency,
        status,
        metadata: {
          proposalPeriod: {
            fechaInicio: period.fechaInicio || null,
            fechaFin: period.fechaFin || null,
            duracionValor: period.duracionValor ? Number(period.duracionValor) : null,
            duracionUnidad: period.duracionUnidad,
          },
          proposalAmount: {
            amount: proposalCurrency === 'Por definir' || !proposalAmount.trim() ? null : Number(proposalAmount),
            currency: proposalCurrency,
          },
          commercialPricingVersion: 1,
          commercialPricingBySupport: Object.fromEntries(selected.map((support) => [
            support.canonical_id,
            commercialPricingBySupport[support.canonical_id] || createCommercialPricingEntry(support.pricing),
          ])),
        },
      }),
    });
    const json = await response.json();
    if (!response.ok || json.status !== 'success') throw new Error(json.message || 'No pudimos guardar el Media Kit.');
    const kit = json.data as PersistedKit;
    setRequestId(kit.kitId);
    if (kit.kitId !== kitIdParam) navigate(`/dashboard/mediakits/nuevo?kitId=${encodeURIComponent(kit.kitId)}`, { replace: true });
    return kit;
  };

  const saveDraft = async () => {
    if (!client.name.trim()) { notify('Ingresá el nombre del cliente para guardar.'); return; }
    setSaving(true);
    try { const kit = await persist('draft'); notify(`Borrador ${kit.kitId} guardado.`); }
    catch (e: any) { notify(e.message || 'No pudimos guardar el borrador.'); }
    finally { setSaving(false); }
  };

  const exportPdf = async () => {
    if (!canExport) { notify('Completá el cliente, seleccioná al menos un soporte y revisá el monto global acordado.'); return; }
    setBusy(true);
    try {
      await persist('ready');
      const { downloadMediaKitPdf } = await import('../../lib/adminMediaKitExport');
      await downloadMediaKitPdf(lead, exportSupports, requestId);
      notify('PDF generado.');
    } catch (e: any) { notify(e.message || 'No pudimos exportar el PDF.'); }
    finally { setBusy(false); }
  };

  const exportPpt = async () => {
    if (!canExport) { notify('Completá cliente, soportes y precios.'); return; }
    setBusy(true);
    try {
      await persist('ready');
      const { downloadMediaKitPpt } = await import('../../lib/adminMediaKitExport');
      await downloadMediaKitPpt(lead, exportSupports, requestId);
      notify('PPT generado.');
    } catch (e: any) { notify(e.message || 'No pudimos exportar el PPT.'); }
    finally { setBusy(false); }
  };

  return (
    <DashboardShell>
      <DashboardPage className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button type="button" onClick={() => navigate('/dashboard/mediakits')} className="mb-2 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-gray-500 hover:text-[#173B57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]/20">
              <ArrowLeft className="h-3.5 w-3.5" /> Media Kits
            </button>
            <h1 className="text-page-title text-primary">Constructor de Media Kit</h1>
            <p className="mt-1 text-xs text-gray-500">ID: {requestId}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={saving} onClick={saveDraft} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]/20">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
              Guardar borrador
            </button>
            <button type="button" disabled={busy || !canExport} onClick={exportPdf} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]/20">
              <Download className="h-3.5 w-3.5" /> PDF
            </button>
            <button type="button" disabled={busy || !canExport} onClick={exportPpt} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#007D54] px-3 py-2 text-xs font-semibold text-white hover:bg-[#006B49] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]/20 focus-visible:ring-offset-2">
              <Download className="h-3.5 w-3.5" /> PPT
            </button>
          </div>
        </div>

        {toast && <div role="status" aria-live="polite" className="rounded-lg border border-[#ccebdd] bg-[#eaf7f0] px-3 py-2 text-xs font-medium text-[#087A52]">{toast}</div>}

        {loading ? (
          <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Cargando…</div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              <div className="rounded-xl border border-[#dce4e9] bg-white p-4">
                <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-primary">Datos del cliente</h2><span className="text-[11px] text-content-muted">Identificación de la propuesta</span></div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div><Label htmlFor="mediakit-client-name">Nombre *</Label><Input id="mediakit-client-name" className="h-11" autoComplete="name" value={client.name} onChange={(e) => setClient((c) => ({ ...c, name: e.target.value }))} placeholder="Nombre *" /></div>
                  <div><Label htmlFor="mediakit-client-company">Empresa</Label><Input id="mediakit-client-company" className="h-11" autoComplete="organization" value={client.company} onChange={(e) => setClient((c) => ({ ...c, company: e.target.value }))} placeholder="Empresa" /></div>
                  <div><Label htmlFor="mediakit-client-email">Email</Label><Input id="mediakit-client-email" className="h-11" type="email" autoComplete="email" value={client.email} onChange={(e) => setClient((c) => ({ ...c, email: e.target.value }))} placeholder="Email" /></div>
                  <div><Label htmlFor="mediakit-client-phone">Teléfono</Label><Input id="mediakit-client-phone" className="h-11" type="tel" autoComplete="tel" value={client.phone} onChange={(e) => setClient((c) => ({ ...c, phone: e.target.value }))} placeholder="Teléfono" /></div>
                </div>
              </div>

              <div className="rounded-xl border border-[#dce4e9] bg-white p-4">
                <h2 className="text-base font-semibold text-primary">Inversión global acordada</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-gray-600">Monto total
                    <input type="number" min={0} step="0.01" value={proposalAmount} disabled={proposalCurrency === 'Por definir'} onChange={(e) => setProposalAmount(e.target.value)} placeholder={proposalCurrency === 'Por definir' ? 'Por definir' : 'Ingresá el monto acordado'} className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm text-[#173B57] outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20 disabled:bg-gray-100" />
                  </label>
                  <label className="block text-xs font-medium text-gray-600">Moneda
                    <select value={proposalCurrency} onChange={(e) => { const value = e.target.value as ProposalCurrency; setProposalCurrency(value); if (value === 'Por definir') setProposalAmount(''); }} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-[#173B57] outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20">
                      <option value="ARS">ARS · Peso argentino</option><option value="USD">USD · Dólar estadounidense</option><option value="Por definir">Por definir</option>
                    </select>
                  </label>
                </div>
                {proposalAmountInvalid && <p role="alert" className="mt-2 text-xs font-medium text-red-700">El monto global debe ser un número válido igual o mayor que cero.</p>}
                <p className="mt-2 text-[11px] text-gray-500">El documento para el cliente muestra únicamente el monto global acordado. Si aún no está definido, se indicará “Inversión sujeta a cotización”; las tarifas por soporte son internas.</p>
              </div>

              <div className="rounded-xl border border-[#dce4e9] bg-white p-4">
                <h2 className="text-base font-semibold text-primary">Período de la propuesta</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-gray-600">
                    Fecha de inicio
                    <input type="date" value={period.fechaInicio} onChange={(e) => setPeriod((p) => ({ ...p, fechaInicio: e.target.value }))} className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm text-[#173B57] outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20" />
                  </label>
                  <label className="block text-xs font-medium text-gray-600">
                    Fecha de finalización
                    <input type="date" min={period.fechaInicio || undefined} value={period.fechaFin} onChange={(e) => setPeriod((p) => ({ ...p, fechaFin: e.target.value }))} className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm text-[#173B57] outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20" />
                  </label>
                  <label className="block text-xs font-medium text-gray-600 sm:col-span-2">
                    Duración contratada
                    <select value={proposalDurationOption(period)} onChange={(e) => setPeriod((p) => ({ ...p, ...proposalDurationFromOption(e.target.value) }))} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-[#173B57] outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20">
                      <option value="">Seleccionar duración</option>
                      <option value="7:días">7 días</option>
                      <option value="15:días">15 días</option>
                      <option value="21:días">21 días</option>
                      <option value="1:meses">Mensual</option>
                    </select>
                  </label>
                </div>
                {periodInvalid && <p role="alert" className="mt-2 text-xs font-medium text-red-700">La fecha de finalización no puede ser anterior al inicio.</p>}
                {durationInvalid && <p role="alert" className="mt-2 text-xs font-medium text-red-700">Seleccioná 7, 15, 21 días o mensual. Los períodos históricos no estándar requieren revisión.</p>}
                <p className="mt-2 text-[11px] text-gray-500">El período se guarda como metadato de la propuesta; no modifica reservas ni disponibilidad.</p>
              </div>

              <div className="rounded-xl border border-[#dce4e9] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-primary">Soportes del inventario</h2>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input type="search" aria-label="Buscar soportes del inventario" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar soporte" className="h-11 min-w-0 rounded-lg border border-gray-200 pl-8 pr-3 text-xs outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20" />
                  </div>
                </div>
                <div role="group" aria-label="Soportes del inventario" className="mt-3 max-h-80 space-y-2 overflow-y-auto">
                  {filtered.length === 0 && <p role="status" aria-live="polite" className="rounded-lg bg-gray-50 px-3 py-4 text-center text-xs text-gray-500">{allSupports.length === 0 ? "No hay soportes disponibles en el inventario." : "No encontramos soportes que coincidan con la búsqueda."}</p>}
                  {filtered.map((s) => {
                    const on = selectedIds.includes(s.canonical_id);
                    const available = s.disponibilidad === 'disponible';
                    return (
                      <button key={s.canonical_id} type="button" onClick={() => toggle(s)} disabled={!available && !on} aria-pressed={on} className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]/20 ${on ? 'border-emerald-300 bg-emerald-50' : available ? 'border-[#dce4e9] hover:bg-[#f5f7f8]' : 'border-amber-200 bg-amber-50/60 opacity-70 cursor-not-allowed'}`}>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[#173B57]">{s.name}</span>
                          <span className="text-gray-500">{s.ciudad} · {s.tipo_soporte}{available ? '' : ` · ${s.disponibilidad === 'reservado' ? 'Reservado' : 'Inactivo'}`}</span>
                        </span>
                        {on ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-600" /> : available ? <span aria-hidden="true" className="text-gray-400">+</span> : <span aria-hidden="true" className="text-amber-700">—</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <section aria-label="Resumen para el cliente" className="rounded-xl border border-gray-200 bg-[#f5f7f8] p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Resumen para el cliente</h2>
                <p data-testid="mediakit-preview-client" className="mt-3 text-sm font-semibold text-[#173B57]">{client.name.trim() || 'Cliente sin definir'}</p>
                <p className="mt-0.5 text-xs text-gray-600">{client.company.trim() || 'Empresa no informada'}</p>
                <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-gray-200 pt-3 text-xs">
                  <div><dt className="text-gray-500">Inversión global</dt><dd data-testid="mediakit-preview-investment" className="mt-0.5 font-semibold text-[#173B57]">{proposalInvestmentLabel}</dd></div>
                  <div><dt className="text-gray-500">Período</dt><dd data-testid="mediakit-preview-period" className="mt-0.5 font-semibold text-[#173B57]">{proposalPeriodLabel}</dd></div>
                  <div><dt className="text-gray-500">Soportes incluidos</dt><dd data-testid="mediakit-preview-support-count" className="mt-0.5 font-semibold text-[#173B57]">{selected.length}</dd></div>
                  <div><dt className="text-gray-500">Documento</dt><dd className="mt-0.5 font-semibold text-[#173B57]">PDF / PPT</dd></div>
                </dl>
                <p className="mt-3 text-[10px] leading-4 text-gray-500">Resumen de los datos que se incorporarán al documento. Las tarifas base y el desglose comercial por soporte son internos.</p>
              </section>
              <div className="rounded-xl border border-[#dce4e9] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Selección ({selected.length})</p>
                  <button type="button" onClick={applyBasePrices} className="inline-flex min-h-11 items-center rounded-md px-2 text-[11px] font-semibold text-gray-600 hover:text-[#173B57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]/20">Aplicar tarifas base</button>
                </div>
                <div className="mt-3 space-y-2">
                  {selected.length === 0 && <p className="text-xs text-gray-500">Elegí soportes del inventario.</p>}
                  {selected.map((s) => (
                    <div key={s.canonical_id} className="rounded-lg border border-gray-100 bg-gray-50/60 p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[#173B57]">{s.name}</p>
                        <button type="button" onClick={() => toggle(s)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500" aria-label={`Quitar ${s.name} del Media Kit`}><X className="h-3.5 w-3.5" /></button>
                      </div>
                      <details className="mt-2 rounded-md border border-gray-200 bg-white p-2">
                        <summary className="cursor-pointer text-[10px] font-semibold text-gray-600">Desglose económico interno</summary>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <label className="text-[10px] text-gray-600">Exhibición<input aria-label={`Exhibición ${s.name}`} type="number" min={0} step="0.01" value={commercialPricingBySupport[s.canonical_id]?.exhibitionAmount ?? String(s.pricing?.exhibition_price ?? 0)} onChange={(e) => updateCommercialPricing(s, { exhibitionAmount: e.target.value })} className="mt-1 h-9 w-full rounded border border-gray-200 px-2 text-xs" /></label>
                          <label className="text-[10px] text-gray-600">Instalación<input aria-label={`Instalación ${s.name}`} type="number" min={0} step="0.01" value={commercialPricingBySupport[s.canonical_id]?.installationAmount ?? String(s.pricing?.installation_price ?? 0)} onChange={(e) => updateCommercialPricing(s, { installationAmount: e.target.value })} className="mt-1 h-9 w-full rounded border border-gray-200 px-2 text-xs" /></label>
                          <label className="text-[10px] text-gray-600">Impresión<input aria-label={`Impresión ${s.name}`} type="number" min={0} step="0.01" value={commercialPricingBySupport[s.canonical_id]?.printingAmount ?? String(s.pricing?.printing_price ?? 0)} onChange={(e) => updateCommercialPricing(s, { printingAmount: e.target.value })} className="mt-1 h-9 w-full rounded border border-gray-200 px-2 text-xs" /></label>
                        </div>
                        <label className="mt-2 flex min-h-9 items-center gap-2 text-[10px] font-medium text-gray-700"><input type="checkbox" checked={commercialPricingBySupport[s.canonical_id]?.agencyDiscountEnabled ?? false} onChange={(e) => updateCommercialPricing(s, { agencyDiscountEnabled: e.target.checked })} />Aplicar descuento de agencia</label>
                        <label className="block text-[10px] text-gray-600">Descuento (%)<input aria-label={`Descuento de agencia ${s.name}`} type="number" min={0} max={100} step="0.01" disabled={!commercialPricingBySupport[s.canonical_id]?.agencyDiscountEnabled} value={commercialPricingBySupport[s.canonical_id]?.agencyDiscountPercent ?? ''} onChange={(e) => updateCommercialPricing(s, { agencyDiscountPercent: e.target.value })} placeholder="Ingresar porcentaje" className="mt-1 h-9 w-full rounded border border-gray-200 px-2 text-xs disabled:bg-gray-100" /></label>
                        {isLedMobileSupport(s) && <label className="mt-2 block text-[10px] text-gray-600">Modalidad de contratación LED móvil<select aria-label={`Modalidad LED móvil ${s.name}`} value={commercialPricingBySupport[s.canonical_id]?.ledMobileMode || ''} onChange={(e) => updateCommercialPricing(s, { ledMobileMode: (e.target.value || null) as CommercialPricingEntry['ledMobileMode'] })} className="mt-1 h-9 w-full rounded border border-gray-200 bg-white px-2 text-xs"><option value="">Seleccionar modalidad</option><option value="shared">Uso compartido</option><option value="exclusive">Uso exclusivo</option></select></label>}
                        <p className="mt-2 text-[10px] text-gray-500">Descuento aplicado únicamente sobre exhibición. El cálculo interno no modifica el precio de instalación ni impresión.</p>
                      </details>
                      <label htmlFor={`approved-price-${s.canonical_id}`} className="mt-2 block text-[10px] font-medium text-gray-500">Precio aprobado para {s.name}</label>
                      <input
                        id={`approved-price-${s.canonical_id}`}
                        type="number"
                        min={0}
                        value={prices[s.canonical_id] || ''}
                        onChange={(e) => setPrices((p) => ({ ...p, [s.canonical_id]: e.target.value }))}
                        className="mt-1 h-11 w-full rounded-md border border-gray-200 px-2 text-xs outline-none focus-visible:border-[#009966] focus-visible:ring-2 focus-visible:ring-[#009966]/20"
                      />
                      <p className="mt-1 text-[10px] text-gray-500">Base: {formatSupportCurrency(calculateSupportTotal(s.pricing))}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-gray-100 pt-3 text-sm font-semibold text-[#173B57]">
                  Total aprobado: {formatSupportCurrency(total)}
                  <p className="mt-1 text-[10px] font-normal text-gray-500">Base comercial interna (exhibición con descuento aplicable + instalación + impresión): {formatSupportCurrency(internalCommercialTotal)}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </DashboardPage>
    </DashboardShell>
  );
}
