import { useGetLoginInfo } from 'lib';
import { LoginMethodsEnum } from 'types';

export const useIsWebProvider = () => {
  const { providerType } = useGetLoginInfo();
  const isWebProvider = providerType === LoginMethodsEnum.wallet;

  return { isWebProvider };
};
