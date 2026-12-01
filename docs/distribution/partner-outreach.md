# Partner outreach

The ask (approved copy, report edge 17). Fill in the state only:

```text
Would a free, printable, source-cited deadline checklist be useful in your Rapid Response packet or webinar resource slide? It covers COBRA, unemployment filing, Marketplace enrollment and final-pay dates for {state}, links only to official sources, and has no sales pitch.
```

Attach or link the state's checklist: `https://www.novapivots.com/free-plan/{state}`
(california, new-york, texas, washington, new-jersey, illinois). It prints cleanly
("Print / Save as PDF" on the page), shows each official link's address on paper, and has
no pass, pricing or sign-up prompt.

## Who, in order

| Partner | Contact | Notes |
|---|---|---|
| NOVAworks (Santa Clara and San Mateo counties) | Business-services contact | First. Receives California WARN notices and runs free webinars with EDD on unemployment and Covered California. |
| New York State DOL Rapid Response | https://dol.ny.gov/rapid-response-services-jobseekers | |
| Texas: local Workforce Solutions boards | via https://www.twc.texas.gov/employer-resources/rapid-response | |
| Washington ESD and local workforce councils | https://esd.wa.gov/employer-requirements/layoffs-and-employee-notifications/get-help-layoffs | |
| New Jersey Rapid Response | RapidResponse@dol.nj.gov · 1-800-343-3919 | |
| Illinois workNet / DCEO Rapid Response | https://www.illinoisworknet.com/LayoffRecovery/Pages/LayoffAssistanceforWorkers.aspx | |
| Unions and organizer groups (AWU-CWA, CODE-CWA, Tech Workers Coalition chapters) | Organizers you already know | A free co-branded "know your deadlines" handout and the visa calculator. Optional free passes for members the union designates, only through the hardship grant path. Never sell to members through the union or look employer-aligned. |
| Alumni Slacks and Discords | Only your own networks | Share a notice page or the checklist where the channel's rules allow; no pitch. |
| University alumni offices, bootcamps, coaches | Later, opportunistically | The free checklist only. Any coach affiliate deal needs an FTC material-connection disclosure. |

Public bodies rarely link commercial sites (DOL links to non-government sites only "in rare
instances"; CareerOneStop's Business Center excludes fee-based links), so expect the
checklist, not the site, to be what they share. No acceptance rates were found; track replies.

## Follow-up note (if they say yes)

```text
Thanks. The {state} checklist is at https://www.novapivots.com/free-plan/{state-slug}. It's free to print and hand out, links only to official sources, and we update the rules when they change. If anything on it is out of date for your area, reply and we'll fix it.
```

## Calculators for resource pages

Career centers, union pages, immigration-law blogs (the H-1B calculator) and HR or payroll
blogs can embed the calculators. The embed code is on each calculator page, under "Add this
calculator to your site". The frame shows the plain-text credit "Calculator by NovaPivots".

Embeds need two integration changes before they work on other sites: `/embed` must be a
public path, and the middleware must allow framing for `/embed/*` (today it sends
`X-Frame-Options: DENY` and `frame-ancestors 'none'` on every route).
