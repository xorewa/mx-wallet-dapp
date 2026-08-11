import axios from 'axios';

// createNewDelegationContract's own return value never reaches the client --
// the delegation manager system SC computes the new contract's address
// on-chain (createNewAddress) and only surfaces it via the deploy
// transaction's own SCDeploy event (confirmed directly against
// vm/systemSmartContracts/delegationManager.go and a real deploy on
// LDevnet: sdk-core's DelegationTransactionsFactory has no client-side
// address-derivation helper for this, unlike a plain SC deploy). The most
// recent successful createNewDelegationContract call from this address is
// looked up by function name rather than trusting a client-held tx hash,
// since useSendTransactions never returns one (the signed copy that
// actually gets broadcast is an internal copy, not the caller's object).
//
// A short retry loop guards against the API's indexer lagging a beat behind
// the tracker that already told the caller this transaction succeeded --
// in practice this has resolved on the first attempt every time it's been
// exercised against this LDevnet, so the retries are a safety margin, not
// the expected path.
export const getDeployedContractAddress = async ({
  apiAddress,
  address
}: {
  apiAddress: string;
  address: string;
}): Promise<string> => {
  const attempts = 5;
  const delayMs = 2000;

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    const { data: recentTransactions } = await axios.get(
      `${apiAddress}/accounts/${address}/transactions`,
      {
        params: {
          size: 1,
          order: 'desc',
          function: 'createNewDelegationContract',
          status: 'success'
        }
      }
    );

    const latestDeployTxHash = recentTransactions?.[0]?.txHash;
    if (!latestDeployTxHash) {
      continue;
    }

    const { data: txDetail } = await axios.get(
      `${apiAddress}/transactions/${latestDeployTxHash}`,
      { params: { withResults: true } }
    );

    const deployEvent = txDetail?.logs?.events?.find(
      (event: { identifier?: string; address?: string }) =>
        event.identifier === 'SCDeploy'
    );

    if (deployEvent?.address) {
      return deployEvent.address as string;
    }
  }

  throw new Error(
    'Could not determine the deployed contract address from the deploy transaction.'
  );
};
