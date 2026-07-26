import { MouseEventHandler, useEffect, useState } from 'react';
import uniq from 'lodash/uniq';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useReplyWithCancelled } from 'hooks';
import { useAbortAndRemoveAllTxs } from 'hooks/useAbortAndRemoveAllTx';
import {
  useGetAccount,
  useGetLoginInfo,
  useGetNetworkConfig,
  getAccountFromApi,
  checkIsValidSender
} from 'lib';
import { hookSelector } from 'redux/selectors';
import { resetHook } from 'redux/slices';
import { routeNames } from 'routes';
import { LoginMethodsEnum } from 'types';
import { AccountType } from 'types/sdkDapp.types';
import { useValidateAndSignTxs } from './hooks';

/*
  The Sign page does not render any UI elements except for the error messages.
  The signing process takes place in sdk-dapp and sdk-dapp opens the necessary modals.

  DEFERRED (§5.1): the v4 sign+send step is not yet rewired to v5's manager-driven
  flow (useSignHookTransactions returns validation-only with a null sessionId), so
  this page currently surfaces hook validation errors only.
*/
export const Sign = () => {
  const { hookUrl } = useSelector(hookSelector);
  const { providerType: loginMethod } = useGetLoginInfo();
  const replyWithCancelled = useReplyWithCancelled({
    caller: 'Sign'
  });

  const { address } = useGetAccount();
  const {
    network: { apiAddress }
  } = useGetNetworkConfig();
  const removeAllTransactions = useAbortAndRemoveAllTxs();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // The useValidateAndSignTxs hook validates and (in v5, will) sign + reply; we use
  // the rawTxs and txErrors objects to show errors on this page.
  const { rawTxs, txErrors } = useValidateAndSignTxs();

  const hasErrors = Object.keys(txErrors).length > 0;

  const senderAddresses = uniq(
    rawTxs.map((tx) => tx.sender).filter((sender) => sender)
  );

  const sender = senderAddresses?.[0];

  // Fetch the sender account only if the sender differs from the current account.
  const [senderAccount, setSenderAccount] = useState<AccountType | null>(null);

  useEffect(() => {
    if (!sender || sender === address) {
      setSenderAccount(null);
      return;
    }

    let isMounted = true;
    getAccountFromApi({ address: sender, baseURL: apiAddress }).then(
      (account) => {
        if (isMounted) {
          setSenderAccount(account);
        }
      }
    );

    return () => {
      isMounted = false;
    };
  }, [sender, address, apiAddress]);

  const validateHook = async () => {
    const hasNoTransactions = rawTxs.length === 0;

    if (hasNoTransactions) {
      return;
    }

    const redirectPathname = routeNames.dashboard;
    const invalidHook = !hookUrl || hasErrors;
    const isValidSender = checkIsValidSender(senderAccount, [address]);

    if (invalidHook) {
      console.error('Invalid hook');
    }

    if (senderAddresses.length > 1) {
      console.error('Multiple senders are not allowed');
    }

    if (!isValidSender) {
      console.error(`Sender not allowed: ${sender}`);
    }

    if (invalidHook || senderAddresses.length > 1 || !isValidSender) {
      removeAllTransactions();
      dispatch(resetHook());
      navigate(redirectPathname);
    }
  };

  useEffect(() => {
    if (!hookUrl) {
      navigate(routeNames.dashboard);
      return;
    }

    validateHook();
  }, [rawTxs, senderAccount]);

  const handleClose: MouseEventHandler<HTMLElement> = (event) => {
    event.preventDefault();
    replyWithCancelled();
  };

  if (hasErrors) {
    // TODO: Add a modal container
    return (
      <div className='sign w-100 px-4 pb-4 d-flex align-items-center flex-column gap-4 justify-content-center'>
        <>
          {Object.entries(txErrors).map(([field, value], i) => (
            <div
              key={i}
              className='text-danger h4'
              data-testid={`${field}-error`}
            >
              {value}
            </div>
          ))}
        </>

        <button
          onClick={handleClose}
          className='btn btn-primary m-0 align-self-center w-auto px-4'
        >
          Close
        </button>
      </div>
    );
  }

  const noSpinner = (
    [LoginMethodsEnum.extension, LoginMethodsEnum.walletconnectv2] as string[]
  ).includes(String(loginMethod));

  if (noSpinner) {
    return null;
  }

  return null;
};
