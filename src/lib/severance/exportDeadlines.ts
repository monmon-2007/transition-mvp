import type { DeadlineItem } from "@/lib/deadlines";

/** The deadline fields that go into deadlines.json: rule id, date, rule and citation. */
export function exportDeadline(d: DeadlineItem) {
  return {
    id: d.id,
    title: d.title,
    category: d.category,
    dueDate: d.dueDate,
    basis: d.basis,
    rule: d.ruleLabel ?? null,
    howCalculated: d.howCalculated,
    source: {
      label: d.source.label,
      url: d.source.url,
      citation: d.source.citation ?? null,
      tier: d.source.tier,
      verifiedOn: d.source.verifiedOn,
    },
  };
}
