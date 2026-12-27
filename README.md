# AutomationGuard — free n8n delivery checks

An automation can report success even though the expected order or lead never arrived. This example checks **which delivery IDs actually appear in independently collected destination snapshots**, rather than trusting the sender's status or a row count.

[Try AutomationGuard](https://automationguard.james-lewis5.chatgpt.site/pilot) · [Setup guide](https://automationguard.james-lewis5.chatgpt.site/setup) · [Silent failure guide](https://automationguard.james-lewis5.chatgpt.site/guides/silent-failures)

## Try the free example

1. In your own isolated n8n project, import [delivery-check.json](delivery-check.json). Leave it unpublished.
2. Run it manually and inspect **Report outcomes**.
3. Compare the result with [sample-output.json](sample-output.json).
4. Change the fictional snapshot inputs to explore duplicates, missing deliveries, late proof and incomplete reads.

The sample needs no credentials or external service and was tested with n8n 2.50.20. It reconciles supplied snapshots only; it doesn't independently fetch those snapshots, schedule checks, or repair anything. A historical match is not proof of current state. Use opaque identifiers; don't include real customer data, credentials, or sensitive execution logs.

## More free templates and the community node preview

- [Missing order reconciliation](templates/missing-orders.json)
- [Duplicate invoice detection](templates/duplicate-invoices.json)
- [Late CRM lead delivery replay](templates/late-crm-leads.json)
- [Template instructions](templates/README.md)
- [AutomationGuard community node](community-node/README.md) — tested self-hosted preview with [downloadable package](community-node/releases/n8n-nodes-automationguard-0.1.0.tgz); not n8n-verified, npm registry release pending.

## Example results

| ID | Historical result |
| --- | --- |
| DEMO-A | Confirmed on time |
| DEMO-B | Recovered after a missing incident |
| DEMO-C | Unverified (duplicate destination ID) |
| DEMO-D | Missing |
| DEMO-E | Unverified (incomplete evidence) |

The final read is incomplete for all five IDs; none of their current states is established by the history.

## Feedback

Try the fictional pilot from the website and share what was unclear or useful. This is a free evaluation example, not a production monitoring service. AI assisted in building and testing the workflow; there are no AI service calls at runtime.

AutomationGuard is independent of n8n, Google and HubSpot.
