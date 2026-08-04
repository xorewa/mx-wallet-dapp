import { patchBlsWasmFetch } from 'lib/blsWasm/patchBlsWasmFetch';
import { ValidatorPEM, ValidatorSigner } from 'lib/sdkCore';
import { ValidatorsSigners } from 'lib/sdkCoreValidators';

// Browser-safe: ValidatorPEM.fromTextAll() only needs the file's raw text
// (unlike ValidatorsSigners.newFromPem(), which reads from a real filesystem
// path via Node's `fs` and would throw in a browser bundle). Reading the
// uploaded File as text ourselves and calling fromTextAll() directly is what
// keeps this working in Vite/the browser.
export const parseValidatorKeysFile = async (
  file: File
): Promise<ValidatorsSigners> => {
  patchBlsWasmFetch();
  const text = await file.text();
  const pemEntries = await ValidatorPEM.fromTextAll(text);

  if (pemEntries.length === 0) {
    throw new Error('No validator keys found in this file.');
  }

  const signers = pemEntries.map(
    (entry) => new ValidatorSigner(entry.secretKey)
  );
  return new ValidatorsSigners(signers);
};
