import type { LayoffIntakeApiResponse } from "@/lib/api/layoffIntake";
import type { DeadlineInput } from "./index";

/** "yes" / "Yes, ..." / "true" → true, "no" / "false" → false, anything else → null. */
export function yesNo(value: string | null | undefined): boolean | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (/^(y|yes|true)\b/.test(v)) return true;
  if (/^(n|no|false|none)\b/.test(v)) return false;
  return null;
}

/**
 * Maps a saved intake to deadline-engine input. Answers the intake doesn't ask yet
 * (age 40+, group layoff, date the agreement was received) can be passed in `extra`;
 * otherwise they stay unknown and the engine flags the items they affect.
 */
export function deadlineInputFromIntake(
  intake: Partial<LayoffIntakeApiResponse> | null | undefined,
  extra: Partial<DeadlineInput> = {},
): DeadlineInput {
  if (!intake) return { ...extra };
  const hsaFsa = intake.hsaFsa ?? "";
  return {
    terminationDate: intake.terminationDate,
    lastWorkingDay: intake.lastWorkingDay,
    severanceSignDeadline: intake.severanceSignDeadline,
    releaseRequired: yesNo(intake.releaseRequired),
    healthCoverageEnds: yesNo(intake.healthActive) === false ? (intake.healthEndDate ?? intake.terminationDate) : intake.healthEndDate,
    hasFsa: /fsa|both/i.test(hsaFsa) ? true : yesNo(hsaFsa) === false ? false : null,
    equityType: intake.equityType,
    exerciseDeadline: intake.exerciseDeadline,
    visaType: intake.visaType,
    onWorkVisa: yesNo(intake.tiedToVisa),
    returnEquipmentDeadline: intake.returnEquipmentDeadline,
    age40Plus: null,
    groupLayoff: null,
    ...extra,
  };
}
