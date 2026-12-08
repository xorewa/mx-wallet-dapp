/**
 * @jest-environment node
 *
 * Forced to the Node environment (the project's default is jsdom) so
 * @multiversx/sdk-bls-wasm takes its real Node code path (plain `fs`-based
 * loading of the actual .wasm binary) instead of its browser code path
 * (page-relative `fetch()`, which is what patchBlsWasmFetch.ts exists to fix
 * for the real app -- jsdom has no dev server to fetch from, so this is the
 * correct way to exercise the *real* BLS parsing logic here, not a
 * workaround around it). This is the same real WASM crypto the browser uses,
 * just reached via Node's fs instead of a network fetch.
 */
import { File as NodeFile } from 'buffer';
import { BLS, ValidatorPEM, ValidatorSecretKey } from 'lib/sdkCore';
import { parseValidatorKeysFile } from '../parseValidatorKeysFile';

// jest-environment-node's globals predate Node 20's global File/Blob --
// available from Node's own `buffer` module regardless, so this polyfills
// the test environment (not production code, which runs in a real browser
// where `File` always exists natively).
if (typeof File === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (global as any).File = NodeFile;
}

// Builds real, validly-BLS-formatted PEM text using the actual SDK classes
// (ValidatorSecretKey + ValidatorPEM, the same ones the real app uses) from
// freshly-generated random key material -- structurally identical to a real
// validatorKey.pem file, but never a real devnet/mainnet key, so nothing
// resembling live key material ends up committed to the repo.
const createValidatorSecretKey = () => {
  const key = new BLS.bls.SecretKey();
  key.setByCSPRNG();
  return new ValidatorSecretKey(key.serialize());
};

const buildRealPemText = async (keyCount: number): Promise<string> => {
  await BLS.initIfNecessary();

  const entries: string[] = [];
  for (let i = 0; i < keyCount; i++) {
    const secretKey = createValidatorSecretKey();
    const label = secretKey.generatePublicKey().hex();
    entries.push(new ValidatorPEM(label, secretKey).toText());
  }
  return entries.join('\n');
};

describe('parseValidatorKeysFile (real BLS crypto, real PEM format)', () => {
  it('parses a single-key PEM file and returns one signer', async () => {
    const pemText = await buildRealPemText(1);
    const file = new File([pemText], 'validatorKey.pem');

    const signers = await parseValidatorKeysFile(file);

    expect(signers.getNumOfNodes()).toBe(1);
  });

  it('parses a multi-key PEM file (real production shape: 12 keys) and returns all of them', async () => {
    const pemText = await buildRealPemText(12);
    const file = new File([pemText], 'validatorKey.pem');

    const signers = await parseValidatorKeysFile(file);

    expect(signers.getNumOfNodes()).toBe(12);
  });

  it('recovers the exact same key material that was put in (real round trip via public-key derivation, not just a count check)', async () => {
    await BLS.initIfNecessary();
    const secretKey = createValidatorSecretKey();
    const expectedPubkeyHex = secretKey.generatePublicKey().hex();
    const pemText = new ValidatorPEM(expectedPubkeyHex, secretKey).toText();
    const file = new File([pemText], 'validatorKey.pem');

    const signers = await parseValidatorKeysFile(file);
    const [recoveredSigner] = signers.getSigners();

    // ValidatorSigner keeps its secretKey private -- comparing the derived
    // public key is the real, black-box-correct way to prove the parsed
    // signer holds the exact same secret key bytes that were serialized in,
    // since BLS public-key derivation is deterministic.
    expect(recoveredSigner.getPubkey().hex()).toBe(expectedPubkeyHex);
  });

  it('rejects a file with no valid PEM entries rather than silently returning nothing', async () => {
    const file = new File(['not a pem file at all'], 'garbage.txt');

    await expect(parseValidatorKeysFile(file)).rejects.toThrow();
  });

  it('rejects an empty file', async () => {
    const file = new File([''], 'empty.pem');

    await expect(parseValidatorKeysFile(file)).rejects.toThrow();
  });
});
