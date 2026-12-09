// Report the approved ordinary-token regression scope independently of the
// aggregate feature-parity coverage. Jest's JSON counters are the source.
const fs = require('node:fs');
const path = require('node:path');
const scope = [
  'src/hooks/useSendTransactions/',
  'src/hooks/useSignWithRedirect/',
  'src/pages/Send/hooks/useSendForm.ts',
  'src/pages/Send/helpers/getDrwaSendState.ts',
  'src/hooks/useDrwaTokenCheck/useDrwaTokenCheck.ts',
  'src/utils/tokens/getSelectedTokenBalance.ts',
  'src/pages/SignMessage/helpers/signaturePayload.ts',
  'src/lib/sdkCoreValidators/index.ts'
];
const coverage = JSON.parse(
  fs.readFileSync('coverage/coverage-final.json', 'utf8')
);
const files = Object.entries(coverage).map(([name, value]) => [
  path.relative(process.cwd(), name).split(path.sep).join('/'),
  value
]);
for (const entry of scope) {
  if (
    !files.some(([name]) =>
      entry.endsWith('/') ? name.startsWith(entry) : name === entry
    )
  ) {
    throw new Error('Missing standard-token coverage input: ' + entry);
  }
}
const selected = files.filter(([name]) =>
  scope.some((entry) =>
    entry.endsWith('/') ? name.startsWith(entry) : name === entry
  )
);
const metrics = {};
for (const [label, key] of [
  ['statements', 's'],
  ['branches', 'b'],
  ['functions', 'f']
]) {
  const counts = selected.flatMap(([, value]) =>
    Object.values(value[key]).flat()
  );
  if (!counts.length) throw new Error('No coverage counters for ' + label);
  metrics[label] = (100 * counts.filter((n) => n > 0).length) / counts.length;
}
console.log(
  JSON.stringify(
    {
      scope,
      coverage: Object.fromEntries(
        Object.entries(metrics).map(([k, v]) => [k, Number(v.toFixed(2))])
      )
    },
    null,
    2
  )
);
if (Object.values(metrics).some((value) => value < 90)) process.exitCode = 1;
