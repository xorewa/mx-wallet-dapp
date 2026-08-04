import {
  Message,
  MessageComputer,
  UserSecretKey,
  UserSigner
} from 'lib/sdkCore';
import {
  buildSignaturePayload,
  verifySignaturePayload
} from '../signaturePayload';

// Exercises the exact same signing mechanism FileProvider.signMessage() uses
// (computeBytesForSigning -> UserSigner.sign()) so these tests prove the real
// production sign+verify round trip -- not a mocked stand-in for it. A fresh
// keypair is generated per test run rather than a hardcoded one, so nothing
// that looks like a real private key ever lives in the repo.
const signRealMessage = async (text: string) => {
  const secretKey = UserSecretKey.generate();
  const signer = new UserSigner(secretKey);
  const address = secretKey.generatePublicKey().toAddress();
  const messageComputer = new MessageComputer();

  const message = new Message({
    address,
    data: new TextEncoder().encode(text)
  });

  const bytesToSign = messageComputer.computeBytesForSigning(message);
  const signature = await signer.sign(bytesToSign);

  return {
    data: message.data,
    signatureHex: Buffer.from(signature).toString('hex'),
    addressBech32: address.toBech32(),
    version: message.version,
    signer: message.signer
  };
};

describe('buildSignaturePayload + verifySignaturePayload (real crypto round trip)', () => {
  it('round-trips a real signed message as valid', async () => {
    const signed = await signRealMessage('dharitri wallet test message');

    const payload = buildSignaturePayload({
      data: signed.data,
      signature: signed.signatureHex,
      address: signed.addressBech32,
      version: signed.version,
      signer: signed.signer
    });

    const result = await verifySignaturePayload(payload);

    expect(result.status).toBe('valid');
    if (result.status === 'valid') {
      expect(result.address).toBe(signed.addressBech32);
      expect(result.text).toBe('dharitri wallet test message');
    }
  });

  it('produces a payload containing the real SDK pack fields', async () => {
    const signed = await signRealMessage('field shape check');

    const payload = buildSignaturePayload({
      data: signed.data,
      signature: signed.signatureHex,
      address: signed.addressBech32,
      version: signed.version,
      signer: signed.signer
    });

    const parsed = JSON.parse(payload);
    expect(parsed).toEqual({
      message: Buffer.from(signed.data).toString('hex'),
      signature: signed.signatureHex,
      address: signed.addressBech32,
      version: signed.version,
      signer: signed.signer
    });
  });

  it('rejects a tampered signature as invalid, not an error', async () => {
    const signed = await signRealMessage('do not tamper with me');

    // Flip a single hex digit -- structurally still a valid-looking
    // signature, just cryptographically wrong.
    const tamperedHex =
      signed.signatureHex[0] === '0'
        ? `1${signed.signatureHex.slice(1)}`
        : `0${signed.signatureHex.slice(1)}`;

    const payload = buildSignaturePayload({
      data: signed.data,
      signature: tamperedHex,
      address: signed.addressBech32,
      version: signed.version,
      signer: signed.signer
    });

    const result = await verifySignaturePayload(payload);
    expect(result.status).toBe('invalid');
  });

  it('rejects a genuine signature paired with the wrong address as invalid', async () => {
    const signed = await signRealMessage('signed by one address');
    const otherAddress = UserSecretKey.generate()
      .generatePublicKey()
      .toAddress()
      .toBech32();

    const payload = buildSignaturePayload({
      data: signed.data,
      signature: signed.signatureHex,
      address: otherAddress,
      version: signed.version,
      signer: signed.signer
    });

    const result = await verifySignaturePayload(payload);
    expect(result.status).toBe('invalid');
  });

  it('rejects tampered message data as invalid', async () => {
    const signed = await signRealMessage('original message');

    const payload = buildSignaturePayload({
      data: new TextEncoder().encode('a different message entirely'),
      signature: signed.signatureHex,
      address: signed.addressBech32,
      version: signed.version,
      signer: signed.signer
    });

    const result = await verifySignaturePayload(payload);
    expect(result.status).toBe('invalid');
  });

  it('reports an error for malformed JSON rather than throwing', async () => {
    const result = await verifySignaturePayload('not valid json at all {{{');

    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorMessage).toBeTruthy();
    }
  });

  it('reports an error when the payload has no address field', async () => {
    const signed = await signRealMessage('missing address field');
    const packedWithoutAddress = JSON.stringify({
      message: Buffer.from(signed.data).toString('hex'),
      signature: signed.signatureHex,
      version: signed.version,
      signer: signed.signer
    });

    const result = await verifySignaturePayload(packedWithoutAddress);

    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorMessage).toMatch(/address/i);
    }
  });

  it('reports an error for an empty string payload', async () => {
    const result = await verifySignaturePayload('');
    expect(result.status).toBe('error');
  });
});
