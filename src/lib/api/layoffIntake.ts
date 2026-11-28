import { LayoffIntakeData } from "@/app/onboarding/layoff/page";

export interface LayoffIntakeApiResponse {
  id: number;
  userId: string;
  status: string;
  employer: string | null;
  jobTitle: string | null;
  employmentType: string | null;
  location: string | null;
  lastWorkingDay: string | null;
  terminationDate: string | null;
  severanceOffered: string | null;
  severanceDuration: string | null;
  severancePaymentType: string | null;
  finalPaycheckReceived: string | null;
  ptoPayoutExpected: string | null;
  healthActive: string | null;
  healthEndDate: string | null;
  hsaFsa: string | null;
  commuterBenefits: string | null;
  equityType: string | null;
  unvestedEquity: string | null;
  lastVestingDate: string | null;
  exerciseDeadline: string | null;
  tiedToVisa: string | null;
  visaType: string | null;
  visaDeadlines: string | null;
  activelyLooking: string | null;
  desiredUrgency: string | null;
  freeText: string | null;
  uploadedDocumentsSummary: string | null;
  // New fields
  separationType: string | null;
  rehireEligible: string | null;
  severanceAmount: string | null;
  severanceSignDeadline: string | null;
  releaseRequired: string | null;
  bonusOwed: string | null;
  commissionOwed: string | null;
  cobraMentioned: string | null;
  nonCompete: string | null;
  nonCompeteDuration: string | null;
  nonSolicit: string | null;
  returnEquipmentDeadline: string | null;
  outplacementProvided: string | null;
  outplacementDetails: string | null;
  nonDisparagement: string | null;
  confidentialityObligation: string | null;
  cobraContributionDetails: string | null;
  proRatedBonus: string | null;
  proRatedBonusAmount: string | null;
  hasEmergencyFund: string | null;
  emergencyFundAmount: string | null;
  governingLaw: string | null;
  documentSummary: string | null;
  monthlyExpenses: number | null;
  /** "yes" when the user consented to storing health coverage details. */
  healthDataConsent: string | null;
  quickStartPath: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Fetch the current user's layoff intake from the backend.
 * User identity is determined server-side from the NextAuth session.
 * No user ID is sent from the browser.
 */
export async function fetchLayoffIntake(): Promise<LayoffIntakeApiResponse | null> {
  const url = "/api/layoff-intake";

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      // No X-User-Id header - server extracts from session
    });

    if (response.status === 204 || response.status === 404) {
      // No intake exists yet for this user
      return null;
    }

    if (response.status === 401) {
      // User not authenticated
      throw new Error("Please log in to access your layoff intake");
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Fetch failed:", response.status, errorText);
      throw new Error(`Failed to fetch layoff intake: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error("Error fetching layoff intake:", error.message);
    throw error;
  }
}

/**
 * Save the current user's layoff intake to the backend.
 * User identity is determined server-side from the NextAuth session.
 * No user ID is sent from the browser.
 */
export type IntakeStatus = "draft" | "quick-start" | "completed";

/**
 * Map a form value to the backend's merge contract:
 * undefined → omitted (unchanged), null/"" → "" (clear), otherwise the value.
 */
function field<T>(value: T | null | undefined): T | "" | undefined {
  if (value === undefined) return undefined;
  if (value === null || (value as unknown) === "") return "";
  return value;
}

export async function saveLayoffIntake(
  data: LayoffIntakeData,
  status: IntakeStatus
): Promise<LayoffIntakeApiResponse> {
  const url = "/api/layoff-intake";

  try {
    console.log("Saving layoff intake, status:", status);

    // Backend merge contract: missing/undefined = leave unchanged, "" = clear.
    // JSON.stringify drops undefined keys.
    const payload = {
      status,
      employer: field(data.employer),
      jobTitle: field(data.jobTitle),
      employmentType: field(data.employmentType),
      location: field(data.location),
      lastWorkingDay: field(data.lastWorkingDay),
      terminationDate: field(data.terminationDate),
      severanceOffered: field(data.severanceOffered),
      severanceDuration:
        data.severanceDuration === undefined
          ? undefined
          : data.severanceDuration
            ? JSON.stringify(data.severanceDuration)
            : "",
      severancePaymentType: field(data.severancePaymentType),
      finalPaycheckReceived: field(data.finalPaycheckReceived),
      ptoPayoutExpected: field(data.ptoPayoutExpected),
      healthActive: field(data.healthActive),
      healthEndDate: field(data.healthEndDate),
      hsaFsa: field(data.hsaFsa),
      commuterBenefits: field(data.commuterBenefits),
      equityType: field(data.equityType),
      unvestedEquity: field(data.unvestedEquity),
      lastVestingDate: field(data.lastVestingDate),
      exerciseDeadline: field(data.exerciseDeadline),
      tiedToVisa: field(data.tiedToVisa),
      visaType: field(data.visaType),
      visaDeadlines: field(data.visaDeadlines),
      activelyLooking: field(data.activelyLooking),
      desiredUrgency: field(data.desiredUrgency),
      freeText: field(data.freeText),
      uploadedDocumentsSummary: data.uploadedFiles ? JSON.stringify(data.uploadedFiles) : undefined,
      // New fields
      separationType: field(data.separationType),
      rehireEligible: field(data.rehireEligible),
      severanceAmount: field(data.severanceAmount),
      severanceSignDeadline: field(data.severanceSignDeadline),
      releaseRequired: field(data.releaseRequired),
      bonusOwed: field(data.bonusOwed),
      commissionOwed: field(data.commissionOwed),
      cobraMentioned: field(data.cobraMentioned),
      nonCompete: field(data.nonCompete),
      nonCompeteDuration: field(data.nonCompeteDuration),
      nonSolicit: field(data.nonSolicit),
      returnEquipmentDeadline: field(data.returnEquipmentDeadline),
      outplacementProvided: field(data.outplacementProvided),
      outplacementDetails: field(data.outplacementDetails),
      nonDisparagement: field(data.nonDisparagement),
      confidentialityObligation: field(data.confidentialityObligation),
      cobraContributionDetails: field(data.cobraContributionDetails),
      proRatedBonus: field(data.proRatedBonus),
      proRatedBonusAmount: field(data.proRatedBonusAmount),
      hasEmergencyFund: field(data.hasEmergencyFund),
      emergencyFundAmount: field(data.emergencyFundAmount),
      governingLaw: field(data.governingLaw),
      healthDataConsent: field(data.healthDataConsent),
      // AI-generated and not editable in the form: only ever set, never cleared here.
      documentSummary: data.documentSummary || undefined,
    // monthlyExpenses is not part of the intake form — saved separately
    };


    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      // No X-User-Id header - server extracts from session
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      throw new Error("Please log in to save your layoff intake");
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Save failed:", response.status, errorText);
      throw new Error(`Failed to save layoff intake: ${response.statusText}`);
    }

    const result = await response.json();
    return result;
  } catch (error: any) {
    console.error("Error saving layoff intake:", error.message);
    throw error;
  }
}

/**
 * Convert API response to frontend LayoffIntakeData format.
 */
export function apiResponseToIntakeData(apiData: LayoffIntakeApiResponse): LayoffIntakeData {
  return {
    uploadedFiles: apiData.uploadedDocumentsSummary
      ? JSON.parse(apiData.uploadedDocumentsSummary)
      : [],
    employer: apiData.employer,
    jobTitle: apiData.jobTitle,
    employmentType: apiData.employmentType as any,
    location: apiData.location,
    lastWorkingDay: apiData.lastWorkingDay,
    terminationDate: apiData.terminationDate,
    severanceOffered: apiData.severanceOffered as any,
    severanceDuration: apiData.severanceDuration
      ? JSON.parse(apiData.severanceDuration)
      : null,
    severancePaymentType: apiData.severancePaymentType as any,
    finalPaycheckReceived: apiData.finalPaycheckReceived as any,
    ptoPayoutExpected: apiData.ptoPayoutExpected as any,
    healthActive: apiData.healthActive as any,
    healthEndDate: apiData.healthEndDate,
    hsaFsa: apiData.hsaFsa as any,
    commuterBenefits: apiData.commuterBenefits as any,
    equityType: apiData.equityType as any,
    unvestedEquity: apiData.unvestedEquity as any,
    lastVestingDate: apiData.lastVestingDate,
    exerciseDeadline: apiData.exerciseDeadline,
    tiedToVisa: apiData.tiedToVisa as any,
    visaType: apiData.visaType,
    visaDeadlines: apiData.visaDeadlines,
    activelyLooking: apiData.activelyLooking as any,
    desiredUrgency: apiData.desiredUrgency as any,
    freeText: apiData.freeText,
    // New fields
    separationType: apiData.separationType,
    rehireEligible: apiData.rehireEligible as any,
    severanceAmount: apiData.severanceAmount,
    severanceSignDeadline: apiData.severanceSignDeadline,
    releaseRequired: apiData.releaseRequired as any,
    bonusOwed: apiData.bonusOwed as any,
    commissionOwed: apiData.commissionOwed as any,
    cobraMentioned: apiData.cobraMentioned as any,
    nonCompete: apiData.nonCompete as any,
    nonCompeteDuration: apiData.nonCompeteDuration,
    nonSolicit: apiData.nonSolicit as any,
    returnEquipmentDeadline: apiData.returnEquipmentDeadline,
    outplacementProvided: apiData.outplacementProvided as any,
    outplacementDetails: apiData.outplacementDetails,
    nonDisparagement: apiData.nonDisparagement as any,
    confidentialityObligation: apiData.confidentialityObligation as any,
    cobraContributionDetails: apiData.cobraContributionDetails,
    proRatedBonus: apiData.proRatedBonus as any,
    proRatedBonusAmount: apiData.proRatedBonusAmount,
    hasEmergencyFund: apiData.hasEmergencyFund as any,
    emergencyFundAmount: apiData.emergencyFundAmount,
    governingLaw: apiData.governingLaw,
    healthDataConsent: apiData.healthDataConsent,
    documentSummary: apiData.documentSummary,
    createdAt: apiData.createdAt,
    updatedAt: apiData.updatedAt,
  };
}

/**
 * Save a quick-start intake with minimal fields.
 * Creates or updates the intake with status "quick-start".
 */
export async function saveQuickStartIntake(
  fields: Partial<Record<string, string | number | null>>,
  quickStartPath: "severance" | "finances" | "job-search" | "explore" | "general-search"
): Promise<LayoffIntakeApiResponse> {
  // Never downgrade a completed intake to "quick-start". fetchLayoffIntake
  // throws on real failures, so we never save blind after a failed load.
  const existing = await fetchLayoffIntake();
  const isCompleted = existing?.status === "completed";

  // Under the backend merge contract null means "unchanged"; drop nulls so a
  // quick-start never clears fields the user filled in elsewhere.
  const cleanFields: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v !== null && v !== undefined && k !== "status") cleanFields[k] = v;
  }

  const payload: Record<string, string | number> = isCompleted
    ? cleanFields
    : { ...cleanFields, status: "quick-start", quickStartPath };

  if (isCompleted && Object.keys(payload).length === 0) {
    return existing!;
  }

  const response = await fetch("/api/layoff-intake", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (response.status === 401) {
    throw new Error("Please log in to save your intake");
  }
  if (!response.ok) {
    throw new Error(`Failed to save quick-start intake: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Patch specific intake fields without overwriting others.
 */
export async function patchIntakeFields(
  fields: Partial<Record<string, string | number | null>>
): Promise<void> {
  const res = await fetch("/api/layoff-intake/patch", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  if (!res.ok) throw new Error("Failed to patch intake fields");
}

/**
 * Save the user's monthly expenses without touching any other intake data.
 */
export async function saveMonthlyExpenses(amount: number): Promise<void> {
  const res = await fetch("/api/layoff-intake/monthly-expenses", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ monthlyExpenses: amount }),
  });
  if (!res.ok) throw new Error("Failed to save monthly expenses");
}
