'use strict';
const { reconcile, audit, duplicates } = require('./reconcile');

class AutomationGuard {
  description = {
    displayName: 'AutomationGuard',
    name: 'automationGuard',
    icon: 'file:automationguard.svg',
    group: ['transform'],
    version: 1,
    description: 'Verify supplied delivery IDs, detect duplicates and replay deadline evidence locally',
    defaults: { name: 'AutomationGuard' },
    inputs: ['main'],
    outputs: ['main'],
    properties: [{
      displayName: 'Operation',
      name: 'operation',
      type: 'options',
      noDataExpression: true,
      options: [
        { name: 'Audit Snapshot', value: 'audit', description: 'Compare expected and observed IDs', action: 'Audit a snapshot' },
        { name: 'Detect Duplicates', value: 'duplicates', description: 'Count repeated destination IDs', action: 'Detect duplicate deliveries' },
        { name: 'Replay Deadline Evidence', value: 'reconcile', description: 'Evaluate supplied chronological snapshots', action: 'Replay deadline evidence' }
      ],
      default: 'audit',
    }],
  };
  async execute() {
    const items = this.getInputData();
    const results = [];
    const operations = { audit, duplicates, reconcile };
    for (let i = 0; i < items.length; i++) {
      try {
        const operation = this.getNodeParameter('operation', i);
        if (!Object.hasOwn(operations, operation)) throw new Error('Invalid operation');
        results.push({ json: operations[operation](items[i].json), pairedItem: { item: i } });
      } catch (error) {
        if (!this.continueOnFail()) throw error;
        results.push({json:{error:error instanceof Error?error.message:'Invalid input',state:'unverified'},pairedItem:{item:i}});
      }
    }
    return [results];
  }
}
module.exports = { AutomationGuard };
