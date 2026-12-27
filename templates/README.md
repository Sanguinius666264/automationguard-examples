# Free AutomationGuard n8n workflows

Import the JSON files individually into an isolated n8n test project, leave inactive and run manually. Each uses only built-in n8n nodes, fictional IDs and local code. No credentials, paid service or external requests. The templates do not fetch data, monitor in the background or repair deliveries. Replace the supplied snapshots with evidence from your own independent destination reads only after evaluating the examples.

- [Find missing orders by reconciling destination IDs](missing-orders.json): ORDER-101 is missing; ORDER-100 and ORDER-102 match. Set complete to false or remove the control to see why absence is unverified instead.
- [Detect duplicate invoice deliveries in destination records](duplicate-invoices.json): INV-101 occurs twice; INV-102 occurs three times. Three extra occurrences are observed. An incomplete read still proves observed duplicates, but cannot prove their absence.
- [Trace missing and late CRM lead deliveries against a deadline](late-crm-leads.json): LEAD-101 is confirmed on time, LEAD-102 is recovered after a missing incident and LEAD-103 remains missing. Historical proof is not a guarantee of current destination state.

[Existing general delivery-check demo](../delivery-check.json) · [Community node preview](../community-node) · [AutomationGuard](https://automationguard.james-lewis5.chatgpt.site/)
