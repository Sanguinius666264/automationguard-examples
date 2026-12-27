# AutomationGuard community node (preview)

Independent delivery evidence checks for self-hosted n8n. This initial package operates on the JSON input already supplied by your workflow. It does not contact AutomationGuard, make network requests, use credentials, persist anything, send alerts or perform recovery. No subscription needed. It is not n8n-verified.

## Local installation for evaluation

[Download the tested 0.1.0 tarball](https://github.com/Sanguinius666264/automationguard-examples/raw/main/community-node/releases/n8n-nodes-automationguard-0.1.0.tgz). Install the downloaded file from the isolated n8n user nodes folder with `npm install /absolute/path/to/n8n-nodes-automationguard-0.1.0.tgz`, then restart n8n. The package has no external runtime dependencies.

Alternatively, clone the public repository and change to `community-node`. Run `npm test`, then `npm pack`. In an isolated self-hosted n8n development environment, install the resulting tarball into its user nodes folder (typically `~/.n8n/nodes`, or the equivalent persisted directory inside the container), restart your test instance and locate AutomationGuard. Do not install unverified code in production without reviewing it. Registry installation is only available after a successful npm release.

## Operations

### Audit Snapshot

Compare expected order IDs with a separate destination snapshot. A complete read with exactly one known control record is required to declare an order missing. Replace the fictional IDs with opaque test identifiers only. Keep duplicates; do not deduplicate the destination.

Example JSON item:
```json
{
  "expectedIds": [
    "ORDER-100",
    "ORDER-101",
    "ORDER-102"
  ],
  "destinationIds": [
    "CONTROL-ORDER",
    "ORDER-100",
    "ORDER-102"
  ],
  "controlId": "CONTROL-ORDER",
  "complete": true
}
```

ORDER-101 is missing; ORDER-100 and ORDER-102 match. Set complete to false or remove the control to see why absence is unverified instead.

### Detect Duplicates

Supply a destination snapshot containing stable invoice delivery IDs (one ID per destination record). Do not deduplicate before this step. Set complete to false if pagination or retrieval was incomplete. This workflow does not fetch or change invoices.

Example JSON item:
```json
{
  "destinationIds": [
    "INV-101",
    "INV-102",
    "INV-101",
    "INV-103",
    "INV-102",
    "INV-102"
  ],
  "complete": true
}
```

INV-101 occurs twice; INV-102 occurs three times. Three extra occurrences are observed. An incomplete read still proves observed duplicates, but cannot prove their absence.

### Replay Deadline Evidence

Supply expected lead IDs and UTC acceptance timestamps, SLA/grace minutes, a known destination control and chronological destination snapshots. Use fictional or opaque identifiers. The workflow replays supplied history, not live CRM data.

Example JSON item:
```json
{
  "asOf": "2026-01-06T09:15:00.000Z",
  "slaMinutes": 5,
  "graceMinutes": 1,
  "controlId": "CONTROL-CRM",
  "expected": [
    {
      "id": "LEAD-101",
      "acceptedAt": "2026-01-06T09:00:00.000Z"
    },
    {
      "id": "LEAD-102",
      "acceptedAt": "2026-01-06T09:00:00.000Z"
    },
    {
      "id": "LEAD-103",
      "acceptedAt": "2026-01-06T09:00:00.000Z"
    }
  ],
  "snapshots": [
    {
      "readAt": "2026-01-06T09:03:00.000Z",
      "complete": true,
      "ids": [
        "CONTROL-CRM",
        "LEAD-101"
      ]
    },
    {
      "readAt": "2026-01-06T09:06:00.000Z",
      "complete": true,
      "ids": [
        "CONTROL-CRM",
        "LEAD-101"
      ]
    },
    {
      "readAt": "2026-01-06T09:08:00.000Z",
      "complete": true,
      "ids": [
        "CONTROL-CRM",
        "LEAD-101",
        "LEAD-102"
      ]
    }
  ]
}
```

LEAD-101 is confirmed on time, LEAD-102 is recovered after a missing incident and LEAD-103 remains missing. Historical proof is not a guarantee of current destination state.

Pass one configuration per input item. The node returns a report for each item with paired-item metadata. Invalid inputs error rather than claiming success; continue-on-fail returns an explicit unverified error item. Keep credentials and sensitive IDs out of test data and consider disabling execution-data storage. All evidence must be independently collected and supplied by the calling workflow; the node cannot tell whether a caller's completeness flag is accurate. This is not unattended monitoring.

[Free workflow examples](https://github.com/Sanguinius666264/automationguard-examples/tree/main/templates) | [AutomationGuard website](https://automationguard.james-lewis5.chatgpt.site/) | [Feedback](https://github.com/Sanguinius666264/automationguard-examples/issues)
