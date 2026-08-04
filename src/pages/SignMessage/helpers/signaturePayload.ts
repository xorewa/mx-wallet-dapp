import { Address, Message, MessageComputer, UserVerifier } from 'lib/sdkCore';

const messageComputer = new MessageComputer();

export interface BuildSignaturePayloadParams {
  data: Uint8Array;
  signature: string; // hex, no 0x prefix
  address: string;
  version: number;
  signer: string;
}

// The SDK's own pack format (message/signature/address/version/signer, all
// hex/bech32-encoded) -- not an ad-hoc {message, signature} shape. Using the
// real packMessage() output means this payload is both a complete, portable
// record of who signed what, and exactly what verifySignaturePayload()'s
// unpackMessage() call below expects back.
export const buildSignaturePayload = ({
  data,
  signature,
  address,
  version,
  signer
}: BuildSignaturePayloadParams): string =>
  JSON.stringify(
    messageComputer.packMessage(
      new Message({
        data,
        signature: Buffer.from(signature, 'hex'),
        address: new Address(address),
        version,
        signer
      })
    )
  );

export type VerifySignatureResult =
  | { status: 'valid'; address: string; text: string }
  | { status: 'invalid' }
  | { status: 'error'; errorMessage: string };

export const verifySignaturePayload = async (
  payload: string
): Promise<VerifySignatureResult> => {
  try {
    const packed = JSON.parse(payload);
    const message = messageComputer.unpackMessage(packed);

    if (!message.address) {
      return {
        status: 'error',
        errorMessage: 'The pasted signature has no address to verify against.'
      };
    }

    const isValid = await UserVerifier.fromAddress(message.address).verify(
      messageComputer.computeBytesForVerifying(message),
      message.signature ?? new Uint8Array()
    );

    if (!isValid) {
      return { status: 'invalid' };
    }

    return {
      status: 'valid',
      address: message.address.toBech32(),
      text: Buffer.from(message.data).toString()
    };
  } catch (error) {
    return {
      status: 'error',
      errorMessage:
        error instanceof Error
          ? error.message
          : 'Could not parse the pasted signature.'
    };
  }
};
