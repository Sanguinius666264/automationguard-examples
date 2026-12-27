# Validation of 0.1.0

2026-12-27, isolated local n8n 2.50.20, Node.js 24.24.0. No credentials or customer data. Six automated JavaScript test cases passed. The package was packed and installed from its tarball into the separate test instance. Six workflows (three built-in Code node templates, three corresponding installed AutomationGuard node workflows) were imported and executed via n8n CLI, all with success status. Reports matched exactly for each pair.

| Operation | Validated result |
| --- | --- |
| Audit Snapshot | 2 matched, 1 missing |
| Detect Duplicates | 2 repeated IDs, 3 extra occurrences |
| Replay Deadline Evidence | 1 confirmed on time, 1 recovered, 1 missing |

Unit tests also validate incomplete evidence, invalid input, missing control, ordering, paired items, and continue-on-fail. This validates synthetic local evaluation, not live provider integrations, registry verification or production monitoring.
