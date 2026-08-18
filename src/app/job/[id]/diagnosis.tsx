import { useCallback, useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from 'expo-router';

import { Button, ErrorView, LoadingView, SectionHeader, TextField } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { ApiError } from '@/lib/api/client';
import * as jobsApi from '@/lib/api/jobs';
import { pickImage } from '@/lib/media';
import { inr } from '@/lib/format';
import { storage, StorageKeys } from '@/lib/storage';
import type {
  JobDetailsFields,
  JobSheet,
  ProductDetails,
  SparePartInventoryItem,
} from '@/lib/api/types';

type PartMode = 'inventory' | 'self';
type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

/** Format ISO/Date or HH:mm into HH:mm for the time fields. */
function formatVisitClock(value?: string | Date | null): string {
  if (value == null || value === '') return '';
  const raw = String(value).trim();
  if (/^\d{1,2}:\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const EMPTY_PRODUCT: ProductDetails = { brand: '', modelNumber: '', serialNumber: '' };
const EMPTY_JOB: JobDetailsFields = {
  diagnosis: '',
  workDone: '',
  recommendations: '',
  warrantyPeriod: '60 Days',
  asset: '',
  warrantyCode: '',
  warrantyDesc: '',
  assetSaleDate: '',
  assetExpiryDate: '',
  contractCode: '',
  contractDesc: '',
  contractStartDate: '',
  contractExpiryDate: '',
  visitCategory: '',
  invoiceNumber: '',
};

export default function JobSheetScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<JobSheet | null>(null);
  const [revision, setRevision] = useState(0);

  const [product, setProduct] = useState<ProductDetails>(EMPTY_PRODUCT);
  const [jobDetails, setJobDetails] = useState<JobDetailsFields>(EMPTY_JOB);
  const [serviceTotal, setServiceTotal] = useState('');
  const [chargeLabel, setChargeLabel] = useState('');
  const [chargeAmount, setChargeAmount] = useState('');
  const [additionalCharges, setAdditionalCharges] = useState<
    { label: string; amount: number }[]
  >([]);
  const [visitDesc, setVisitDesc] = useState('Service Visit');
  const [timeIn, setTimeIn] = useState('');
  const [timeOut, setTimeOut] = useState('');
  const [images, setImages] = useState<string[]>([]);

  const [partMode, setPartMode] = useState<PartMode>('inventory');
  const [partQuery, setPartQuery] = useState('');
  const [inventory, setInventory] = useState<SparePartInventoryItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedPart, setSelectedPart] = useState<SparePartInventoryItem | null>(null);
  const [qty, setQty] = useState('1');
  const [selfName, setSelfName] = useState('');
  const [selfCost, setSelfCost] = useState('');
  const [selfVendor, setSelfVendor] = useState('');
  const [selfWarranty, setSelfWarranty] = useState('');
  const [partSerial, setPartSerial] = useState('');
  const [partInstallDate, setPartInstallDate] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [selfWarrantyMonths, setSelfWarrantyMonths] = useState('');
  const [replacedUsageId, setReplacedUsageId] = useState<string | null>(null);
  const [usingLocalDraft, setUsingLocalDraft] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [readyToComplete, setReadyToComplete] = useState(false);

  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const revisionRef = useRef(0);
  const loadGenRef = useRef(0);
  const saveSheetRef = useRef<(force?: boolean) => Promise<void>>(async () => undefined);
  /** Sync mirrors — updated on every keystroke so blur/autosave never send stale React state. */
  const productRef = useRef<ProductDetails>(EMPTY_PRODUCT);
  const jobDetailsRef = useRef<JobDetailsFields>(EMPTY_JOB);
  const serviceTotalRef = useRef('');
  const additionalChargesRef = useRef<{ label: string; amount: number }[]>([]);
  const imagesRef = useRef<string[]>([]);
  const visitDescRef = useRef('Service Visit');
  const timeInRef = useRef('');
  const timeOutRef = useRef('');

  /** Update revision / visits / parts without wiping in-progress form text. */
  const applyServerMeta = useCallback((data: JobSheet) => {
    setSheet(data);
    setRevision(data.jobSheetRevision || 0);
    revisionRef.current = data.jobSheetRevision || 0;
  }, []);

  /** Full hydrate from server (initial open / focus reload only). */
  const applySheet = useCallback(
    (data: JobSheet) => {
      applyServerMeta(data);
      const nextProduct = { ...EMPTY_PRODUCT, ...(data.productDetails || {}) };
      const nextJob = { ...EMPTY_JOB, ...(data.jobDetails || {}) };
      const nextService =
        data.invoiceData?.serviceTotal != null ? String(data.invoiceData.serviceTotal) : '';
      const nextCharges = data.invoiceData?.additionalCharges || [];
      const nextImages = data.completionData?.images || [];
      productRef.current = nextProduct;
      jobDetailsRef.current = nextJob;
      serviceTotalRef.current = nextService;
      additionalChargesRef.current = nextCharges;
      imagesRef.current = nextImages;
      setProduct(nextProduct);
      setJobDetails(nextJob);
      setServiceTotal(nextService);
      setAdditionalCharges(nextCharges);
      setImages(nextImages);
      const visit = data.visits?.[0];
      if (visit) {
        const desc = visit.jobDescription || 'Service Visit';
        const tin = formatVisitClock(visit.timeIn);
        const tout = formatVisitClock(visit.timeOut);
        visitDescRef.current = desc;
        timeInRef.current = tin;
        timeOutRef.current = tout;
        setVisitDesc(desc);
        setTimeIn(tin);
        setTimeOut(tout);
      }
      dirtyRef.current = false;
      setSaveStatus('saved');
    },
    [applyServerMeta],
  );

  const jobId = Array.isArray(id) ? id[0] : id;

  const persistDraft = useCallback(
    (extra?: { revision?: number }) => {
      if (!jobId) return;
      void storage.set(
        StorageKeys.jobSheetDraft(jobId),
        JSON.stringify({
          revision: extra?.revision ?? revisionRef.current,
          productDetails: productRef.current,
          jobDetails: jobDetailsRef.current,
          serviceTotal: Number(serviceTotalRef.current) || 0,
          additionalCharges: additionalChargesRef.current,
          savedAt: Date.now(),
        }),
      );
    },
    [jobId],
  );

  const load = useCallback(
    async (opts?: { silent?: boolean; forceFields?: boolean }) => {
      if (!jobId) return;
      const gen = ++loadGenRef.current;
      if (!opts?.silent) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        const data = await jobsApi.getJobSheet(jobId);
        if (gen !== loadGenRef.current) return;

        if (dirtyRef.current || savingRef.current) {
          applyServerMeta(data);
          return;
        }

        // Poll: visits/parts only — never wipe text fields mid-session
        if (opts?.silent && !opts.forceFields) {
          applyServerMeta(data);
          return;
        }

        applySheet(data);
        setUsingLocalDraft(false);
        persistDraft({ revision: data.jobSheetRevision });
      } catch (err) {
        if (!opts?.silent) {
          try {
            const raw = await storage.get(StorageKeys.jobSheetDraft(jobId));
            if (raw) {
              const draft = JSON.parse(raw);
              applySheet({
                jobId,
                status: 'IN_PROGRESS',
                jobSheetRevision: draft.revision || 0,
                productDetails: { ...EMPTY_PRODUCT, ...(draft.productDetails || {}) },
                jobDetails: { ...EMPTY_JOB, ...(draft.jobDetails || {}) },
                invoiceData: {
                  serviceTotal: draft.serviceTotal || 0,
                  additionalCharges: draft.additionalCharges || [],
                },
                visits: [],
                selfPartFeePreview: { feePerLine: 100, selfPartCount: 0, totalFee: 0 },
                technicianSettlement: undefined,
                editable: true,
              } as JobSheet);
              setError('Showing locally saved draft — not synced to server yet.');
              setUsingLocalDraft(true);
              setLoadError(null);
              return;
            }
          } catch {
            /* ignore */
          }
          setLoadError(err instanceof ApiError ? err.message : 'Could not load job sheet.');
        }
      } finally {
        if (!opts?.silent && gen === loadGenRef.current) setLoading(false);
      }
    },
    [jobId, applySheet, applyServerMeta, persistDraft],
  );

  useEffect(() => {
    void load({ forceFields: true });
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (dirtyRef.current || savingRef.current) return;
      void load({ silent: true, forceFields: true });
    }, [load]),
  );

  useEffect(() => {
    const timer = setInterval(() => {
      if (dirtyRef.current || savingRef.current) return;
      void load({ silent: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next === 'background' || next === 'inactive') {
        if (dirtyRef.current) void saveSheetRef.current?.(true);
        else persistDraft();
      }
      if (next === 'active') {
        if (!dirtyRef.current && !savingRef.current) {
          void load({ silent: true, forceFields: true });
        }
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [load, persistDraft]);

  function markDirty() {
    dirtyRef.current = true;
    setSaveStatus('dirty');
  }

  function updateProduct(key: keyof ProductDetails, value: string) {
    const next = { ...productRef.current, [key]: value };
    productRef.current = next;
    setProduct(next);
    markDirty();
  }

  function updateJob(key: keyof JobDetailsFields, value: string) {
    const next = { ...jobDetailsRef.current, [key]: value };
    jobDetailsRef.current = next;
    setJobDetails(next);
    markDirty();
  }

  function buildPayload(): jobsApi.JobSheetSavePayload {
    const details = jobDetailsRef.current;
    return {
      productDetails: {
        brand: productRef.current.brand || '',
        modelNumber: productRef.current.modelNumber || '',
        serialNumber: productRef.current.serialNumber || '',
      },
      jobDetails: { ...(details as Record<string, string>) },
      invoice: {
        serviceTotal: Number(serviceTotalRef.current) || 0,
        additionalCharges: [...additionalChargesRef.current],
      },
      expectedRevision: revisionRef.current,
      images: [...imagesRef.current],
      remarks: details.diagnosis || '',
    };
  }

  const saveSheet = useCallback(
    async (force = false) => {
      if (!jobId) return;
      if (savingRef.current) return;
      if (!force && !dirtyRef.current) return;
      savingRef.current = true;
      dirtyRef.current = false;
      setSaveStatus('saving');
      setError(null);

      const payload = buildPayload();
      persistDraft({ revision: revisionRef.current });

      try {
        const data = await jobsApi.saveJobSheet(jobId, payload);
        // Keep typed fields; only sync revision / visits / parts from server
        applyServerMeta(data);
        if (dirtyRef.current) {
          setSaveStatus('dirty');
        } else {
          setSaveStatus('saved');
          setUsingLocalDraft(false);
          persistDraft({ revision: data.jobSheetRevision });
        }
      } catch (err) {
        dirtyRef.current = true;
        if (err instanceof ApiError && err.status === 403) {
          setSaveStatus('error');
          setError('Job sheet is locked — edits are no longer accepted.');
          dirtyRef.current = false;
        } else if (err instanceof ApiError && err.status === 409) {
          const body = err.body as { sheet?: JobSheet; message?: unknown };
          const nested =
            body?.message && typeof body.message === 'object'
              ? (body.message as { sheet?: JobSheet }).sheet
              : undefined;
          const sheet = body?.sheet || nested;
          if (sheet) {
            applySheet(sheet);
            setError('Updated from server — review and continue.');
          } else {
            setError('Sheet conflict — reloading.');
            await load({ forceFields: true });
          }
        } else {
          setSaveStatus('error');
          setError(
            err instanceof ApiError
              ? err.message
              : 'Autosave failed — will retry shortly.',
          );
        }
      } finally {
        savingRef.current = false;
      }
    },
    [jobId, applySheet, applyServerMeta, load, persistDraft],
  );

  saveSheetRef.current = saveSheet;

  useEffect(() => {
    if (saveStatus !== 'dirty') return;
    const debounce = setTimeout(() => {
      if (dirtyRef.current) void saveSheet();
    }, 1200);
    return () => clearTimeout(debounce);
  }, [saveStatus, product, jobDetails, serviceTotal, additionalCharges, images, saveSheet]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (dirtyRef.current) void saveSheet();
    }, 15_000);
    return () => clearInterval(timer);
  }, [saveSheet]);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      if (dirtyRef.current) void saveSheetRef.current?.(true);
    });
    return unsub;
  }, [navigation]);

  useEffect(() => {
    if (partMode !== 'inventory') return;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await jobsApi.searchSpareParts(partQuery.trim() || undefined);
        setInventory(res.data || []);
      } catch {
        setInventory([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [partQuery, partMode]);

  async function ensureVisitId(): Promise<string> {
    const existing = sheet?.visits?.[0]?._id;
    if (existing) {
      await jobsApi.addVisit(jobId, {
        visitId: existing,
        jobDescription: visitDescRef.current,
        timeIn: timeInRef.current,
        timeOut: timeOutRef.current,
      });
      return existing;
    }
    const visit = (await jobsApi.addVisit(jobId, {
      jobDescription: visitDescRef.current || 'Service Visit',
      timeIn: timeInRef.current,
      timeOut: timeOutRef.current,
    })) as { _id: string };
    const refreshed = await jobsApi.getJobSheet(jobId);
    applyServerMeta(refreshed);
    return visit._id || refreshed.visits[0]?._id;
  }

  async function handleAddInventoryPart() {
    if (!selectedPart || busy) return;
    const available = Math.max(0, Number(selectedPart.stock) || 0);
    let quantity = Math.floor(Number(qty));
    if (!Number.isFinite(quantity) || quantity < 1) quantity = 1;
    if (available < 1) {
      setError('This part is out of stock.');
      return;
    }
    if (quantity > available) {
      setError(`Quantity cannot exceed stock (${available}).`);
      setQty(String(available));
      return;
    }

    const months =
      selectedPart.warrantyMonths != null && selectedPart.warrantyMonths > 0
        ? selectedPart.warrantyMonths
        : selectedPart.warrantyMonths === 0
          ? 0
          : 6;
    if (months > 0 && !partSerial.trim()) {
      setError('Serial number is required for warranty-covered parts.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await saveSheet(true);
      const visitId = await ensureVisitId();
      await jobsApi.addPart(jobId, visitId, {
        isThirdParty: false,
        sparePartId: selectedPart._id,
        quantity,
        serialNumber: partSerial.trim() || undefined,
        installedAt: partInstallDate
          ? new Date(partInstallDate).toISOString()
          : undefined,
        warrantyMonths: months > 0 ? months : undefined,
        replacedUsageId: replacedUsageId || undefined,
      });
      const refreshed = await jobsApi.getJobSheet(jobId);
      applyServerMeta(refreshed);
      setSelectedPart(null);
      setQty('1');
      setPartSerial('');
      setPartInstallDate(new Date().toISOString().slice(0, 10));
      setReplacedUsageId(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add part.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSelfPart() {
    if (!selfName.trim() || busy) return;
    let quantity = Math.floor(Number(qty));
    if (!Number.isFinite(quantity) || quantity < 1) quantity = 1;

    const serial = partSerial.trim();
    const monthsRaw = selfWarrantyMonths.trim();
    const months = monthsRaw ? Math.floor(Number(monthsRaw)) : undefined;
    if (serial && (!months || months <= 0)) {
      setError('Enter warranty months when registering a serial for a self part.');
      return;
    }
    if (months && months > 0 && !serial) {
      setError('Enter a serial number when setting warranty months.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await saveSheet(true);
      const visitId = await ensureVisitId();
      await jobsApi.addPart(jobId, visitId, {
        isThirdParty: true,
        partName: selfName.trim(),
        cost: Number(selfCost) || 0,
        vendor: selfVendor.trim() || undefined,
        warrantyInfo: selfWarranty.trim() || undefined,
        quantity,
        serialNumber: serial || undefined,
        installedAt: serial
          ? new Date(partInstallDate || Date.now()).toISOString()
          : undefined,
        warrantyMonths: months && months > 0 ? months : undefined,
        replacedUsageId: replacedUsageId || undefined,
      });
      const refreshed = await jobsApi.getJobSheet(jobId);
      applyServerMeta(refreshed);
      setSelfName('');
      setSelfCost('');
      setSelfVendor('');
      setSelfWarranty('');
      setSelfWarrantyMonths('');
      setPartSerial('');
      setPartInstallDate(new Date().toISOString().slice(0, 10));
      setQty('1');
      setReplacedUsageId(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add self part.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemovePart(visitId: string, usageId: string) {
    setBusy(true);
    setError(null);
    try {
      await jobsApi.removePart(jobId, visitId, usageId);
      const refreshed = await jobsApi.getJobSheet(jobId);
      applyServerMeta(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove part.');
    } finally {
      setBusy(false);
    }
  }

  function addCharge() {
    if (!chargeLabel.trim()) return;
    const next = [
      ...additionalChargesRef.current,
      { label: chargeLabel.trim(), amount: Number(chargeAmount) || 0 },
    ];
    additionalChargesRef.current = next;
    setAdditionalCharges(next);
    setChargeLabel('');
    setChargeAmount('');
    markDirty();
  }

  async function addPhoto() {
    const uri = await pickImage();
    if (uri) {
      const next = [...imagesRef.current, uri];
      imagesRef.current = next;
      setImages(next);
      markDirty();
    }
  }

  async function finishAndComplete() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await saveSheet(true);
      const labour =
        Number(serviceTotalRef.current) || sheet?.invoiceData?.serviceTotal || 0;
      const parts = sheet?.invoiceData?.partsTotal || 0;
      await jobsApi.submitCompletion(jobId, {
        labourCharge: labour,
        partsCharge: parts,
        remarks: jobDetailsRef.current.diagnosis || '',
        images: imagesRef.current,
      });
      setReadyToComplete(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not finalize sheet.');
    } finally {
      setBusy(false);
    }
  }

  async function sendOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await jobsApi.generateCompletionOtp(jobId);
      setOtpSent(true);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      await jobsApi.verifyCompletionOtp(jobId, otp);
      router.replace(`/job/${jobId}/payment` as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function signInstead() {
    setBusy(true);
    setError(null);
    try {
      const uri = await pickImage();
      if (!uri) return;
      await jobsApi.submitSignature(jobId, uri);
      await jobsApi.updateStatus(jobId, 'COMPLETED');
      router.replace(`/job/${jobId}/payment` as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not capture signature.');
    } finally {
      setBusy(false);
    }
  }

  if (loading && !sheet) {
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  }
  if (loadError && !sheet) {
    return (
      <Screen>
        <ErrorView message={loadError} onRetry={load} />
      </Screen>
    );
  }

  const fee = sheet?.selfPartFeePreview;
  const parts = (sheet?.visits || []).flatMap((v) =>
    (v.partsUsed || []).map((p) => ({ ...p, visitId: v._id })),
  );
  const partsTotal = sheet?.invoiceData?.partsTotal || 0;
  const labourNum = Number(serviceTotal) || 0;
  const extra = additionalCharges.reduce((s, c) => s + (c.amount || 0), 0);
  const total = labourNum + partsTotal + extra;

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'dirty'
        ? 'Unsaved changes'
        : saveStatus === 'error'
          ? 'Save failed'
          : saveStatus === 'saved'
            ? 'Saved'
            : '';

  return (
    <Screen scroll>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Job Sheet</Text>
        {saveLabel ? (
          <Text
            style={[
              styles.saveBadge,
              saveStatus === 'dirty' && styles.saveDirty,
              saveStatus === 'error' && styles.saveErr,
            ]}>
            {saveLabel}
          </Text>
        ) : null}
      </View>
      {usingLocalDraft ? (
        <Text style={styles.error}>
          Unsaved changes — will sync automatically when connection resumes.
        </Text>
      ) : null}
      <Text style={styles.lead}>
        Fill product, findings, pricing and parts. Changes autosave every 15s for admin live view.
      </Text>

      <SectionHeader title="Product" icon="cube.box.fill" iconFallback="📦" />
      <Card style={styles.gap}>
        <TextField
          label="Brand"
          value={product.brand || ''}
          onChangeText={(t) => updateProduct('brand', t)}
          onBlur={() => void saveSheet()}
        />
        <TextField
          label="Model number"
          value={product.modelNumber || ''}
          onChangeText={(t) => updateProduct('modelNumber', t)}
          onBlur={() => void saveSheet()}
        />
        <TextField
          label="Serial number"
          value={product.serialNumber || ''}
          onChangeText={(t) => updateProduct('serialNumber', t)}
          onBlur={() => void saveSheet()}
        />
      </Card>

      <SectionHeader title="Findings" icon="doc.text.fill" iconFallback="📝" />
      <Card style={styles.gap}>
        <FieldArea
          label="Diagnosis"
          value={jobDetails.diagnosis || ''}
          onChangeText={(t) => updateJob('diagnosis', t)}
        />
        <FieldArea
          label="Work done"
          value={jobDetails.workDone || ''}
          onChangeText={(t) => updateJob('workDone', t)}
        />
        <FieldArea
          label="Recommendations"
          value={jobDetails.recommendations || ''}
          onChangeText={(t) => updateJob('recommendations', t)}
        />
        <TextField
          label="Warranty period"
          value={jobDetails.warrantyPeriod || ''}
          onChangeText={(t) => updateJob('warrantyPeriod', t)}
          onBlur={() => void saveSheet()}
        />
      </Card>

      <SectionHeader title="Asset / warranty / contract" icon="shield.fill" iconFallback="🛡" />
      <Card style={styles.gap}>
        {(
          [
            ['asset', 'Asset'],
            ['warrantyCode', 'Warranty code'],
            ['warrantyDesc', 'Warranty description'],
            ['assetSaleDate', 'Asset sale date'],
            ['assetExpiryDate', 'Asset expiry'],
            ['contractCode', 'Contract code'],
            ['contractDesc', 'Contract description'],
            ['contractStartDate', 'Contract start'],
            ['contractExpiryDate', 'Contract expiry'],
            ['visitCategory', 'Visit category'],
            ['invoiceNumber', 'Invoice number'],
          ] as const
        ).map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            value={jobDetails[key] || ''}
            onChangeText={(t) => updateJob(key, t)}
            onBlur={() => void saveSheet()}
          />
        ))}
      </Card>

      <SectionHeader title="Pricing" icon="indianrupeesign.circle" iconFallback="₹" />
      <Card style={styles.gap}>
        <TextField
          label="Service total (₹)"
          value={serviceTotal}
          onChangeText={(t) => {
            const next = t.replace(/[^0-9.]/g, '');
            serviceTotalRef.current = next;
            setServiceTotal(next);
            markDirty();
          }}
          keyboardType="decimal-pad"
          onBlur={() => void saveSheet()}
        />
        {additionalCharges.map((c, i) => (
          <View key={`${c.label}-${i}`} style={styles.chargeRow}>
            <Text style={styles.chargeText}>
              {c.label}: {inr(c.amount)}
            </Text>
            <Pressable
              onPress={() => {
                const next = additionalChargesRef.current.filter((_, idx) => idx !== i);
                additionalChargesRef.current = next;
                setAdditionalCharges(next);
                markDirty();
              }}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
        ))}
        <View style={styles.row}>
          <TextField
            label="Extra charge label"
            value={chargeLabel}
            onChangeText={setChargeLabel}
            containerStyle={styles.flex1}
          />
          <TextField
            label="Amount"
            value={chargeAmount}
            onChangeText={(t) => setChargeAmount(t.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
            containerStyle={styles.amountField}
          />
        </View>
        <Button label="Add charge" variant="outline" onPress={addCharge} />
      </Card>

      <SectionHeader title="Visit" icon="clock.fill" iconFallback="⏱" />
      <Card style={styles.gap}>
        <TextField
          label="Description"
          value={visitDesc}
          onChangeText={(t) => {
            visitDescRef.current = t;
            setVisitDesc(t);
          }}
          onBlur={() => void ensureVisitId().catch(() => undefined)}
        />
        <View style={styles.row}>
          <TextField
            label="Time in"
            value={timeIn}
            onChangeText={(t) => {
              timeInRef.current = t;
              setTimeIn(t);
            }}
            placeholder="10:00"
            containerStyle={styles.flex1}
          />
          <TextField
            label="Time out"
            value={timeOut}
            onChangeText={(t) => {
              timeOutRef.current = t;
              setTimeOut(t);
            }}
            placeholder="12:00"
            containerStyle={styles.flex1}
          />
        </View>
      </Card>

      <SectionHeader title="Spare parts" icon="wrench.fill" iconFallback="🔧" />
      {sheet?.isWarrantyClaim || sheet?.serviceType === 'WARRANTY_CHECK' || (sheet?.originalParts?.length ?? 0) > 0 ? (
        <Card style={styles.gap}>
          <Text style={styles.feeHint}>
            Warranty claim — previously installed parts. Replace a covered serial at no charge to
            the customer.
          </Text>
          {(sheet?.originalParts?.length ?? 0) > 0 ? (
            (sheet?.originalParts || []).map((p) => {
            const selected = replacedUsageId === p.usageId;
            const canReplaceFree = p.covered && !String(p.usageId).startsWith('invoice:');
            return (
              <View key={p.usageId} style={styles.partLine}>
                <View style={styles.flex1}>
                  <Text style={styles.invName}>
                    {p.partName} × {p.quantity}
                  </Text>
                  <Text style={styles.invMeta}>
                    {p.serialNumber ? `S/N ${p.serialNumber}` : 'No serial'}
                    {p.covered ? ' · under warranty' : ` · ${String(p.warrantyStatus || 'none').toLowerCase()}`}
                  </Text>
                </View>
                {canReplaceFree ? (
                  <Pressable
                    onPress={() => {
                      setReplacedUsageId(selected ? null : p.usageId);
                      if (!selected) {
                        if (p.isThirdParty || p.sourcedBy === 'SELF') {
                          setPartMode('self');
                          setSelfName(p.partName);
                          setSelfCost('0');
                        } else {
                          setPartMode('inventory');
                          if (p.sparePartId) {
                            const match = inventory.find((i) => i._id === p.sparePartId);
                            if (match) setSelectedPart(match);
                          }
                        }
                      }
                    }}>
                    <Text style={styles.replace}>
                      {selected ? 'Selected' : 'Replace free'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })
          ) : (
            <Text style={styles.invMeta}>No spare parts recorded on the original job.</Text>
          )}
        </Card>
      ) : null}
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, partMode === 'inventory' && styles.tabOn]}
          onPress={() => {
            setPartMode('inventory');
            setQty('1');
          }}>
          <Text style={[styles.tabText, partMode === 'inventory' && styles.tabTextOn]}>
            Fixxer inventory
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, partMode === 'self' && styles.tabOn]}
          onPress={() => {
            setPartMode('self');
            setQty('1');
          }}>
          <Text style={[styles.tabText, partMode === 'self' && styles.tabTextOn]}>
            Self / outside
          </Text>
        </Pressable>
      </View>

      {partMode === 'inventory' ? (
        <Card style={styles.gap}>
          {replacedUsageId ? (
            <Text style={styles.feeHint}>
              Warranty replacement selected — customer will not be charged for this part.
            </Text>
          ) : (
            <Text style={styles.feeHint}>
              You earn 10% commission on Fixxer inventory parts. The remaining 90% goes to Fixxer.
            </Text>
          )}
          <TextField
            label="Search inventory"
            value={partQuery}
            onChangeText={setPartQuery}
            placeholder="Name, SKU…"
          />
          {searching ? <ActivityIndicator color={Fixxer.color.brand} /> : null}
          {inventory.slice(0, 8).map((p) => (
            <Pressable
              key={p._id}
              style={[styles.invRow, selectedPart?._id === p._id && styles.invSelected]}
              onPress={() => {
                setSelectedPart(p);
                setQty('1');
                setError(null);
              }}>
              <View style={styles.flex1}>
                <Text style={styles.invName}>{p.name}</Text>
                <Text style={styles.invMeta}>
                  Available {p.stock} · Unit {inr(p.price)}
                </Text>
              </View>
            </Pressable>
          ))}
          {selectedPart ? (
            <View style={styles.qtyBlock}>
              <Text style={styles.qtyLabel}>
                Qty for this job (max {selectedPart.stock})
              </Text>
              <View style={styles.qtyRow}>
                <Pressable
                  style={styles.qtyBtn}
                  onPress={() => {
                    const n = Math.max(1, (Math.floor(Number(qty)) || 1) - 1);
                    setQty(String(n));
                  }}>
                  <Text style={styles.qtyBtnText}>−</Text>
                </Pressable>
                <TextInput
                  style={styles.qtyInput}
                  value={qty}
                  onChangeText={(t) => {
                    const digits = t.replace(/\D/g, '');
                    if (!digits) {
                      setQty('');
                      return;
                    }
                    const max = Math.max(1, Number(selectedPart.stock) || 1);
                    const n = Math.min(max, Math.max(1, parseInt(digits, 10)));
                    setQty(String(n));
                  }}
                  keyboardType="number-pad"
                  selectTextOnFocus
                />
                <Pressable
                  style={styles.qtyBtn}
                  onPress={() => {
                    const max = Math.max(1, Number(selectedPart.stock) || 1);
                    const n = Math.min(max, (Math.floor(Number(qty)) || 1) + 1);
                    setQty(String(n));
                  }}>
                  <Text style={styles.qtyBtnText}>+</Text>
                </Pressable>
              </View>
              <Text style={styles.qtyHint}>
                Line total:{' '}
                {inr(
                  (Number(selectedPart.price) || 0) *
                    Math.max(1, Math.floor(Number(qty)) || 1),
                )}{' '}
                · does not use remaining stock beyond this qty
              </Text>
              <TextField
                label={
                  (selectedPart.warrantyMonths ?? 6) > 0
                    ? 'Part serial (required for warranty)'
                    : 'Part serial (optional)'
                }
                value={partSerial}
                onChangeText={setPartSerial}
                autoCapitalize="characters"
              />
              <TextField
                label="Installation date (YYYY-MM-DD)"
                value={partInstallDate}
                onChangeText={setPartInstallDate}
                placeholder="2026-08-10"
              />
              {(selectedPart.warrantyMonths ?? 6) > 0 ? (
                <Text style={styles.qtyHint}>
                  Warranty: {selectedPart.warrantyMonths ?? 6} months from install date
                </Text>
              ) : null}
              <Button
                label={`Add ${Math.max(1, Math.floor(Number(qty)) || 1)} × ${selectedPart.name}`}
                onPress={handleAddInventoryPart}
                loading={busy}
                disabled={!qty || Number(qty) < 1}
              />
            </View>
          ) : null}
        </Card>
      ) : (
        <Card style={styles.gap}>
          <Text style={styles.feeHint}>
            Self-sourced parts incur ₹100 platform fee each (deducted from your earnings at
            payment).
          </Text>
          <TextField label="Part name" value={selfName} onChangeText={setSelfName} />
          <TextField
            label="Customer price each (₹)"
            value={selfCost}
            onChangeText={(t) => setSelfCost(t.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
          />
          <View style={styles.qtyBlock}>
            <Text style={styles.qtyLabel}>Quantity</Text>
            <View style={styles.qtyRow}>
              <Pressable
                style={styles.qtyBtn}
                onPress={() => setQty(String(Math.max(1, (Math.floor(Number(qty)) || 1) - 1)))}>
                <Text style={styles.qtyBtnText}>−</Text>
              </Pressable>
              <TextInput
                style={styles.qtyInput}
                value={qty}
                onChangeText={(t) => {
                  const digits = t.replace(/\D/g, '');
                  setQty(digits ? String(Math.max(1, parseInt(digits, 10))) : '');
                }}
                keyboardType="number-pad"
                selectTextOnFocus
              />
              <Pressable
                style={styles.qtyBtn}
                onPress={() => setQty(String((Math.floor(Number(qty)) || 1) + 1))}>
                <Text style={styles.qtyBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
          <TextField label="Vendor (optional)" value={selfVendor} onChangeText={setSelfVendor} />
          <TextField
            label="Warranty info (optional)"
            value={selfWarranty}
            onChangeText={setSelfWarranty}
          />
          <TextField
            label="Part serial (optional — for Fixxer warranty)"
            value={partSerial}
            onChangeText={setPartSerial}
            autoCapitalize="characters"
          />
          <TextField
            label="Warranty months (if serial entered)"
            value={selfWarrantyMonths}
            onChangeText={(t) => setSelfWarrantyMonths(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
          />
          <TextField
            label="Installation date (YYYY-MM-DD)"
            value={partInstallDate}
            onChangeText={setPartInstallDate}
          />
          <Button label="Add self part (+₹100 fee)" onPress={handleAddSelfPart} loading={busy} />
        </Card>
      )}

      {parts.length ? (
        <Card style={styles.gap}>
          {parts.map((p) => {
            const name =
              p.partName ||
              (typeof p.sparePartId === 'object' ? p.sparePartId?.name : undefined) ||
              'Part';
            const self = p.isThirdParty || p.sourcedBy === 'SELF';
            return (
              <View key={p._id} style={styles.partLine}>
                <View style={styles.flex1}>
                  <Text style={styles.invName}>
                    {name} × {p.quantity || 1}
                  </Text>
                  <Text style={styles.invMeta}>
                    {self ? 'Self / outside' : 'Fixxer inventory'}
                    {p.warrantyCovered
                      ? ' · warranty replacement (no charge)'
                      : p.cost != null
                        ? ` · ${inr(p.cost)} each · line ${inr((p.cost || 0) * (p.quantity || 1))}`
                        : ''}
                    {p.warrantyCovered
                      ? ''
                      : self
                        ? ' · ₹100 fee to Fixxer'
                        : p.cost != null
                          ? ` · you earn ${inr((p.cost || 0) * (p.quantity || 1) * 0.1)}`
                          : ''}
                  </Text>
                  {p.serialNumber ? (
                    <Text style={styles.invMeta}>
                      Serial {p.serialNumber}
                      {p.warrantyMonths ? ` · ${p.warrantyMonths} mo` : ''}
                      {p.installedAt
                        ? ` · installed ${new Date(p.installedAt).toLocaleDateString()}`
                        : ''}
                    </Text>
                  ) : null}
                </View>
                {!p.platformFeeApplied ? (
                  <Pressable onPress={() => handleRemovePart(p.visitId, p._id)}>
                    <Text style={styles.remove}>Remove</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </Card>
      ) : null}

      {fee && fee.selfPartCount > 0 ? (
        <Text style={styles.feeBanner}>
          Outside-parts fee: ₹{fee.feePerLine} × {fee.selfPartCount} = {inr(fee.totalFee)}{' '}
          (deducted from your earnings at payment)
        </Text>
      ) : null}

      <SectionHeader title="Photos" icon="camera.fill" iconFallback="📷" />
      <View style={styles.photoGrid}>
        {images.map((uri, i) => (
          <Image key={i} source={{ uri }} style={styles.photo} contentFit="cover" />
        ))}
        <Pressable style={styles.addPhoto} onPress={addPhoto}>
          <Text style={styles.addPhotoText}>＋</Text>
          <Text style={styles.addPhotoLabel}>Add</Text>
        </Pressable>
      </View>

      <Card style={styles.totalCard}>
        <View style={styles.flex1}>
          <Text style={styles.totalLabel}>CUSTOMER TOTAL</Text>
          <Text style={styles.totalValue}>{inr(total)}</Text>
          {sheet?.technicianSettlement ? (
            <Text style={styles.shareHint}>
              You keep {inr(sheet.technicianSettlement.technicianNet)} · Fixxer{' '}
              {inr(sheet.technicianSettlement.fixxerNet)}
            </Text>
          ) : null}
        </View>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button label="Save now" variant="outline" onPress={() => void saveSheet(true)} />

      {!readyToComplete ? (
        <Button label="Finalize & Confirm Completion" onPress={finishAndComplete} loading={busy} />
      ) : (
        <>
          <SectionHeader title="Confirm Completion" icon="checkmark.seal.fill" iconFallback="✅" />
          {!otpSent ? (
            <Button label="Send Completion OTP to Client" onPress={sendOtp} loading={busy} />
          ) : (
            <Card style={styles.gap}>
              {devOtp ? <Text style={styles.devHint}>Dev OTP: {devOtp}</Text> : null}
              <TextField
                label="Completion OTP"
                value={otp}
                onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                placeholder="6-digit code"
              />
              <Button
                label="Verify & Complete"
                onPress={verify}
                loading={busy}
                disabled={otp.length !== 6}
              />
            </Card>
          )}
          <Button label="Customer Signature Instead" variant="ghost" onPress={signInstead} />
        </>
      )}
    </Screen>
  );
}

function FieldArea({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
}) {
  return (
    <View>
      <Text style={styles.areaLabel}>{label}</Text>
      <TextInput
        style={styles.textarea}
        value={value}
        onChangeText={onChangeText}
        multiline
        placeholderTextColor={Fixxer.color.textFaint}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 26,
    color: Fixxer.color.text,
    flex: 1,
  },
  saveBadge: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 12,
    color: Fixxer.color.success,
  },
  saveDirty: { color: Fixxer.color.secondary },
  saveErr: { color: Fixxer.color.danger },
  lead: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Fixxer.color.textMuted,
  },
  gap: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
  amountField: { width: 100 },
  areaLabel: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Fixxer.color.textFaint,
    marginBottom: 6,
  },
  textarea: {
    minHeight: 72,
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    color: Fixxer.color.text,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    borderRadius: Fixxer.radius.md,
    padding: 12,
  },
  chargeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chargeText: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 14,
    color: Fixxer.color.text,
  },
  remove: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 13,
    color: Fixxer.color.danger,
  },
  replace: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 13,
    color: Fixxer.color.brand,
  },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    alignItems: 'center',
  },
  tabOn: {
    borderColor: Fixxer.color.brand,
    backgroundColor: '#C8102E12',
  },
  tabText: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 13,
    color: Fixxer.color.textMuted,
  },
  tabTextOn: { color: Fixxer.color.brand },
  invRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Fixxer.color.border,
  },
  invSelected: { backgroundColor: '#C8102E0D', paddingHorizontal: 8, borderRadius: 8 },
  invName: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 14,
    color: Fixxer.color.text,
  },
  invMeta: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 12,
    color: Fixxer.color.textMuted,
    marginTop: 2,
  },
  qtyBlock: { gap: 10, marginTop: 4 },
  qtyLabel: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Fixxer.color.textFaint,
  },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 44,
    height: 44,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1,
    borderColor: Fixxer.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Fixxer.color.surface,
  },
  qtyBtnText: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 22,
    color: Fixxer.color.text,
    lineHeight: 26,
  },
  qtyInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: Fixxer.color.borderStrong,
    borderRadius: Fixxer.radius.md,
    textAlign: 'center',
    fontFamily: FixxerFonts.body.bold,
    fontSize: 18,
    color: Fixxer.color.text,
  },
  qtyHint: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 12,
    color: Fixxer.color.textMuted,
    lineHeight: 18,
  },
  feeHint: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 13,
    color: Fixxer.color.textMuted,
    lineHeight: 18,
  },
  feeBanner: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 13,
    color: Fixxer.color.secondary,
  },
  partLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 88, height: 88, borderRadius: Fixxer.radius.md },
  addPhoto: {
    width: 88,
    height: 88,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Fixxer.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoText: { fontSize: 26, color: Fixxer.color.textFaint, lineHeight: 28 },
  addPhotoLabel: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 11,
    color: Fixxer.color.textFaint,
  },
  totalCard: {
    backgroundColor: Fixxer.color.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Fixxer.radius.xl,
  },
  totalLabel: {
    fontFamily: FixxerFonts.body.extrabold,
    color: '#c9c9cf',
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  totalValue: {
    fontFamily: FixxerFonts.headline.bold,
    color: '#fff',
    fontSize: 26,
  },
  shareHint: {
    fontFamily: FixxerFonts.body.semibold,
    color: '#c9c9cf',
    fontSize: 12,
    marginTop: 6,
  },
  devHint: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.info,
    fontSize: 13,
  },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    color: Fixxer.color.danger,
  },
});
