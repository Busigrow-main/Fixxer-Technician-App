/** Shared response types mirroring the fixxer-backend technician platform. */

export type OnboardingStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED';

export type VerificationStatus =
  | 'NOT_REQUESTED'
  | 'REQUESTED'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED';

export type JobStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'PAYMENT_COLLECTED'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'PENDING_ACCEPTANCE'
  | 'RESCHEDULED';

export interface TechnicianSummary {
  id: string;
  name?: string;
  phone: string;
  onboardingStatus: OnboardingStatus;
  verificationStatus: VerificationStatus;
  profileCompleted: boolean;
  joiningFeePaid: boolean;
  idVerified: boolean;
  isActive: boolean;
}

export interface AuthUser {
  _id: string;
  phone: string;
  email?: string;
  fullName?: string;
  role: string;
  createdAt?: string;
  updatedAt?: string;
  technician?: TechnicianSummary;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface VerifyOtpResponse extends AuthTokens {
  isNew: boolean;
  user: AuthUser;
}

export interface SendOtpResponse {
  sent: boolean;
  devOtp?: string;
}

export interface OnboardingProgress {
  step: number;
  completed: boolean;
  joiningFeePaid: boolean;
  profileCompleted: boolean;
  idVerified: boolean;
  verificationStatus: VerificationStatus;
  onboardingStatus: OnboardingStatus;
  percent?: number;
}

export interface BankDetails {
  accountName?: string;
  accountNumber?: string;
  ifsc?: string;
  bankName?: string;
}

export interface TechnicianProfile {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  skills: string[];
  serviceCategories: string[];
  isActive: boolean;
  availabilityStatus: 'AVAILABLE' | 'ON_JOB' | 'UNAVAILABLE';
  averageRating: number;
  totalCompletedJobs: number;
  onboardingStep: number;
  joiningFeePaid: boolean;
  profileCompleted: boolean;
  idVerified: boolean;
  onboardingStatus: OnboardingStatus;
  verificationStatus: VerificationStatus;
  profilePhotoUrl?: string;
  experienceYears: number;
  pincode?: string;
  address?: string;
  city?: string;
  bankDetails?: BankDetails;
  upiId?: string;
}

export interface DashboardSummary {
  todaysJobs: number;
  earnings: number;
  completedJobs: number;
  pendingJobs: number;
  rating: number;
  completionRate: number;
}

export interface JobPopulatedRef {
  _id?: string;
  fullName?: string;
  phone?: string;
  name?: string;
  icon?: string;
  slug?: string;
}

/** A booking as returned by GET /v1/jobs (list). */
export interface Job {
  _id: string;
  status: JobStatus;
  assignmentStatus?: string;
  dispatchStatus?: 'OPEN' | 'CLAIMED' | 'EXPIRED' | 'NEEDS_ADMIN' | 'ADMIN_ASSIGNED';
  description?: string;
  scheduledDate?: string;
  scheduledSlot?: string;
  assignedAt?: string;
  otpRequired?: boolean;
  estimatedAmount?: number;
  isAmc?: boolean;
  amcPlan?: string;
  userId?: JobPopulatedRef;
  serviceId?: JobPopulatedRef;
  addressData?: JobAddress;
  invoiceData?: InvoiceData;
  [key: string]: unknown;
}

export interface JobAddress {
  text?: string;
  zip?: string;
  line1?: string;
  city?: string;
}

export interface InvoiceData {
  labourCharge?: number;
  partsCharge?: number;
  totalAmount?: number;
  serviceTotal?: number;
  partsTotal?: number;
  additionalCharges?: { label: string; amount: number }[];
}

/** Technician vs Fixxer split of a collected job payment. */
export interface TechnicianSettlement {
  customerTotal: number;
  labour: number;
  additionalTotal: number;
  inventoryPartsTotal: number;
  inventoryCommission: number;
  inventoryCommissionRate: number;
  inventoryToFixxer: number;
  selfPartsTotal: number;
  selfPartCount: number;
  selfPartFee: number;
  technicianNet: number;
  fixxerNet: number;
}

/** A booking as returned by GET /v1/jobs/:id (detail, formatted). */
export interface JobDetail extends Job {
  customer?: JobPopulatedRef;
  address?: JobAddress;
  problem?: string;
  location?: { lat?: number; lng?: number; capturedAt?: string };
  completionData?: {
    labourCharge?: number;
    partsCharge?: number;
    remarks?: string;
    images?: string[];
  };
  completionOtpVerified?: boolean;
  customerSignatureUrl?: string;
  paymentStatus?: string;
  jobClosed?: boolean;
  productDetails?: ProductDetails;
  jobDetails?: JobDetailsFields;
  jobSheetRevision?: number;
  technicianSettlement?: TechnicianSettlement;
  isWarrantyClaim?: boolean;
  originalParts?: OriginalInstalledPart[];
  installedParts?: OriginalInstalledPart[];
  serviceType?: string;
  parentId?: string;
}

export interface ProductDetails {
  brand?: string;
  modelNumber?: string;
  serialNumber?: string;
}

export interface JobDetailsFields {
  diagnosis?: string;
  workDone?: string;
  recommendations?: string;
  warrantyPeriod?: string;
  asset?: string;
  warrantyCode?: string;
  warrantyDesc?: string;
  assetSaleDate?: string;
  assetExpiryDate?: string;
  contractCode?: string;
  contractDesc?: string;
  contractStartDate?: string;
  contractExpiryDate?: string;
  visitCategory?: string;
  invoiceNumber?: string;
}

export interface SparePartUsageLine {
  _id: string;
  visitId?: string;
  isThirdParty: boolean;
  sourcedBy?: 'INVENTORY' | 'SELF';
  sparePartId?: string | { _id: string; name?: string; price?: number };
  quantity?: number;
  partName?: string;
  cost?: number;
  vendor?: string;
  warrantyInfo?: string;
  platformFeeAmount?: number;
  platformFeeApplied?: boolean;
  serialNumber?: string;
  installedAt?: string;
  warrantyMonths?: number;
  warrantyCovered?: boolean;
  replacedUsageId?: string;
}

export interface OriginalInstalledPart {
  usageId: string;
  visitId?: string;
  partName: string;
  serialNumber?: string;
  sparePartId?: string;
  quantity: number;
  cost?: number;
  installedAt?: string;
  warrantyMonths?: number;
  warrantyEnd?: string;
  warrantyStatus: 'ACTIVE' | 'EXPIRED' | 'CLAIMED' | 'NONE';
  covered: boolean;
  warrantyCovered?: boolean;
  sourcedBy?: string;
  isThirdParty?: boolean;
}

export interface JobVisit {
  _id: string;
  bookingId?: string;
  visitOrder?: number;
  jobDescription?: string;
  timeIn?: string;
  timeOut?: string;
  scheduledDate?: string;
  status?: string;
  partsUsed?: SparePartUsageLine[];
}

export interface JobSheet {
  jobId: string;
  status: JobStatus;
  assignmentStatus?: string;
  isBilled?: boolean;
  jobClosed?: boolean;
  jobSheetRevision: number;
  jobSheetUpdatedAt?: string;
  jobSheetUpdatedBy?: string;
  productDetails: ProductDetails;
  jobDetails: JobDetailsFields;
  invoiceData: InvoiceData;
  completionData?: JobDetail['completionData'];
  visits: JobVisit[];
  selfPartFeePreview: {
    feePerLine: number;
    selfPartCount: number;
    totalFee: number;
  };
  technicianSettlement?: TechnicianSettlement;
  editable: boolean;
  serviceType?: string;
  parentId?: string;
  isWarrantyClaim?: boolean;
  originalParts?: OriginalInstalledPart[];
}

export interface SparePartInventoryItem {
  _id: string;
  sku?: string;
  name: string;
  price: number;
  stock: number;
  partNumber?: string;
  partCategory?: string;
  brandSlug?: string;
  applianceTypeSlug?: string;
  warrantyMonths?: number | null;
}

export interface Earning {
  _id: string;
  technicianId: string;
  bookingId?: string;
  amount: number;
  type: 'LABOUR' | 'PARTS' | 'BONUS' | 'JOINING_FEE_REFUND' | 'SELF_PART_FEE';
  label?: string;
  paymentMethod?: string;
  description?: string;
  earnedAt: string;
}

export interface EarningsSummary {
  period: 'daily' | 'weekly' | 'monthly';
  total: number;
  transactions: number;
  breakdown?: {
    labour: number;
    parts: number;
    fees: number;
    other: number;
  };
}

export interface AppNotification {
  _id: string;
  technicianId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface VerificationDocument {
  _id: string;
  technicianId: string;
  documentType: 'AADHAAR' | 'PAN' | 'DRIVING_LICENSE';
  fileUrl: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
}

export interface VerificationStatusResponse {
  status: VerificationStatus;
  documents: VerificationDocument[];
}
