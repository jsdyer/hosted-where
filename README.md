# Hosted Where

[Open Hosted Where](https://coolcode.ca/hosted-where/)

Compare what Canadian institutions disclose about a service provider, mail gateway and storage location.

Choose a pair of services or pick a name in the directory for A and use the neighbouring button for B. The summary separates the institution, operator and disclosed storage. Swap the two columns or reopen the URL to revisit a pair. The full disclosure links stay below the summary.

<!-- coolcode:guide -->
Compare Dalhousie email with University of Victoria OneDrive. One guide identifies the mail provider, while the other explicitly locates stored files in Canada. The MX interpreter also accepts records pasted privately.
Try the public hostname investigator for A, AAAA, CNAME, MX and NS records, and RIPEstat routing prefixes and AS holders. Compare dated monthly DNS observations for known institutions. DNS and routing evidence never substitutes for a storage disclosure.
The provider comparison separates the operator’s registered office, disclosed storage countries and observed MX answers. Each field has its own dated source.
<!-- /coolcode:guide -->

## Interpreting the evidence

Choose two institutional services, compare their stated providers and storage locations, and open the institution’s own guide or policy. The browser also filters the source table by geography and whether the cited document gives a location. Download a filtered CSV or share the current comparison URL. Coverage includes documented services across eight Canadian provinces and federal services, with international email-provider comparisons. Individually reviewed additions carry their own source-review dates; the automated edition date is not advanced by a manual addition.

A provider name, a mail filtering service and a data location answer different questions. The two email services include a dated public MX observation in addition to the institution’s service description. A lower MX number is a higher delivery preference. A local interpreter reads DNS-over-HTTPS JSON, pasted answer-section text and priority/host pairs; no pasted input leaves the browser. The current guide and GC Notify’s archived July 2021 regional statement appear separately.

Where a provider page requires editorial review, the checked date in `sources/services.json` stays fixed until someone rereads the disclosure and updates the record. The mail exchanger carries its own retrieval date. The collector checks the other evidence terms monthly, verifies the Halifax guidebook PDF against its reviewed digest and updates the named mail observations through Google Public DNS. A missing required source, changed PDF or DNS error stops the refresh for review. Source checks confirm the reviewed material still exists; the index describes only the cited services.

### Public DNS and routing evidence

The browser sends hostname queries directly to Google Public DNS only after a visitor requests a lookup, and uses RIPEstat for up to four returned public IP addresses. No visitor queries are stored or added to the history. Results are resolver- and time-dependent; a DNS host, authoritative nameserver, mail gateway, routing ASN or CDN hint is not the physical data-storage location. CDN hostname and network hints are deliberately qualified. Related CoolCode tools provide deeper resolver and routing comparisons. The curated `network_domain` is a public domain for the institution or provider, not necessarily the service endpoint.

`scripts/network_refresh.py` collects A, AAAA, CNAME, MX and NS for the explicitly listed domains on the monthly schedule and on the first main-branch deployment. It retains up to 36 dated observations per domain, keeps the prior successful evidence when a query fails, and distinguishes no record/NXDOMAIN from unavailable. Historical MX evidence from the previous edition forms the initial partial baseline; other record history starts when collected. The browser compares only record types successfully observed at both dates. Source: Google Public DNS; live routing attribution: RIPE NCC RIPEstat. No contact details are collected. Manually reviewed disclosures are not silently rewritten based on network observations.

Run `python scripts/refresh.py` to update the public evidence, `node --test tests/*.test.mjs` and `python -m unittest discover -s tests` to test, and `python scripts/build.py` to produce the static site.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/hosted-where/actions) with the [published freshness data](https://coolcode.ca/hosted-where/data.json).
<!-- /schedule-reliability -->
