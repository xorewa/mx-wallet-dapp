import { FormatAmountController } from '@multiversx/sdk-dapp/out/controllers/FormatAmountController';
import { MvxFormatAmount } from '@multiversx/sdk-dapp-ui/react';
import type { MvxFormatAmount as MvxFormatAmountPropsType } from '@multiversx/sdk-dapp-ui/web-components/mvx-format-amount';
import { WithClassnameType } from 'types/withClassName.types';
import { DECIMALS, DIGITS } from '../../sdkDappUtils/sdkDappUtils.constants';
import { useGetNetworkConfig } from '../sdkDapp.hooks';

interface FormatAmountPropsType
  extends Partial<MvxFormatAmountPropsType>,
    WithClassnameType {
  egldLabel?: string;
  value: string;
  decimals?: number;
  digits?: number;
}

export const FormatAmount = (props: FormatAmountPropsType) => {
  const { network } = useGetNetworkConfig();

  const { isValid, valueDecimal, valueInteger, label } =
    FormatAmountController.getData({
      digits: DIGITS,
      decimals: DECIMALS,
      egldLabel: network.egldLabel,
      // sdk-dapp-utils' formatAmount defaults addCommas to false -- every
      // caller of this wrapper across the app (Dashboard hero, Tokens,
      // Transactions, ...) was silently getting ungrouped numbers as a
      // result (e.g. "1000000000" instead of "1,000,000,000"). Defaulting
      // true here fixes it everywhere at once; a caller can still pass
      // addCommas={false} to opt out.
      addCommas: true,
      ...props,
      input: props.value
    });

  return (
    <MvxFormatAmount
      class={props.className}
      dataTestId={props['data-testid']}
      isValid={isValid}
      label={label}
      valueDecimal={valueDecimal}
      valueInteger={valueInteger}
    />
  );
};
