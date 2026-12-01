# Monthly WARN data post

Approved title (report edge 28):

```text
WARN notices filed in {month}: by state, with the deadlines they trigger
```

## Make the numbers

After the month ends and the daily pipeline has run (fixture data refuses to produce a post):

```bash
python3 scripts/warn/monthly_report.py --month 2027-01 > /tmp/warn-2027-01.md
```

It prints the title, a table of notices, employees listed and closures for CA, NY, TX, WA, NJ
and IL, the range of effective dates and the federal deadlines those dates start. Check every
figure against `src/data/warn/notices.json` and spot-check a few notices against the state's
own list before publishing.

## Template

```markdown
# WARN notices filed in {month}: by state, with the deadlines they trigger

{one-paragraph summary: total notices and employees listed across the six states, the
largest month-over-month change, and any closures. Facts only, no forecasts.}

{table from monthly_report.py}

## The deadlines these notices start

For someone whose job ends on a notice's effective date:
- COBRA election: at least 60 days, counted from the later of losing coverage or receiving the election notice (29 U.S.C. 1165).
- Marketplace special enrollment: 60 days after coverage ends (45 CFR 155.420).
- Workers 40 and older in a group program: at least 45 days to consider a release of age claims, then 7 days to revoke (29 U.S.C. 626(f)).
- H-1B, L-1, O-1, TN and similar workers: up to 60 days under the current rule, which DHS has proposed to end (8 CFR 214.1(l)(2); FR 2026-18631).

Each company's notice page lists these dates with sources: https://www.novapivots.com/layoffs

Source: WARN notices published by each state agency, collected daily by NovaPivots, and WARN Feed (CC BY 4.0) where noted. Notices can be amended or withdrawn.
```

## Who gets it

- Reporters who maintain layoff trackers, and newsletters that cover laid-off workers ("Laid Off" and similar): offer the data, not the product.
- Layoffs.fyi through its "Have Info?" form or press page, offering a free "what to do next" page per company (acceptance unverified; WARNTracker is a competitor, never a source).
- No paid sponsorships.

## Rules

- Counts only from our own pipeline data. Never cite WARNTracker or LaborCurrent numbers.
- Credit WARN Feed (CC BY 4.0) whenever any of the month's rows came from it (check `origin` in the data).
- No predictions ("layoffs will rise"), no verdicts about employers.
