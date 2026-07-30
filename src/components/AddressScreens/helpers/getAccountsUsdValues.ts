import axios from 'axios';
import BigNumber from 'bignumber.js';
import { getAxiosConfig } from 'utils';

const EGLD_DECIMALS = 18;

interface AccountUsdValue {
  balance: string;
  usdValue: string;
}

const fetchEgldPrice = async (): Promise<number> => {
  try {
    const { data } = await axios(getAxiosConfig('/economics'));
    return Number(data?.price) || 0;
  } catch {
    return 0;
  }
};

const fetchAccountBalance = async (address: string): Promise<string> => {
  try {
    const { data } = await axios(getAxiosConfig(`/accounts/${address}`));
    return data?.balance ?? '0';
  } catch {
    return '0';
  }
};

export const getAccountsUsdValues = async (
  addresses: string[]
): Promise<Record<string, AccountUsdValue>> => {
  const [egldPrice, balances] = await Promise.all([
    fetchEgldPrice(),
    Promise.all(addresses.map(fetchAccountBalance))
  ]);

  return addresses.reduce<Record<string, AccountUsdValue>>(
    (result, address, index) => {
      const egldAmount = new BigNumber(balances[index]).dividedBy(
        new BigNumber(10).pow(EGLD_DECIMALS)
      );

      result[address] = {
        balance: egldAmount.toFixed(4),
        usdValue: `$${egldAmount.multipliedBy(egldPrice).toFixed(2)}`
      };

      return result;
    },
    {}
  );
};
