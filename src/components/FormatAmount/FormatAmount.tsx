import { MvxFormatAmount } from '@multiversx/sdk-dapp-ui/react';
import {
  DECIMALS,
  DIGITS,
  formatAmount,
  stringIsFloat,
  stringIsInteger
} from '@multiversx/sdk-dapp-utils/out';
import { WithClassnameType } from 'types';

/**
 * Local `FormatAmount` — v5-native replacement for the v4 `<FormatAmount>`.
 *
 * sdk-dapp v5 no longer ships a React `FormatAmount`; the official v5 template
 * implements it as a thin wrapper over the `MvxFormatAmount` webcomponent fed by
 * a `FormatAmountController`. Our fork is pinned to sdk-dapp 5.6.23 which does
 * NOT yet export that controller (it landed in 5.7.1), so the (tiny, readable)
 * controller logic is replicated here using `@multiversx/sdk-dapp-utils` helpers
 * (`formatAmount` / `stringIsInteger` / `stringIsFloat`) that 5.6.23 does ship.
 *
 * Mirrors the upstream 5.7.1 `FormatAmountController.getData` behaviour 1:1.
 */

export interface FormatAmountPropsType extends WithClassnameType {
  value: string;
  decimals?: number;
  digits?: number;
  egldLabel?: string;
  token?: string;
  showLabel?: boolean;
  showLastNonZeroDecimal?: boolean;
  'data-testid'?: string;
  decimalClass?: string;
  labelClass?: string;
}

const getLabel = ({
  token,
  egldLabel
}: Pick<FormatAmountPropsType, 'token' | 'egldLabel'>) =>
  ` ${token ?? egldLabel ?? ''}`.trimEnd();

const formatDecimalPart = (decimal = '', digits = DIGITS) =>
  `.${decimal.padEnd(digits, '0').slice(0, digits) || '0'.repeat(digits)}`;

export const FormatAmount = (props: FormatAmountPropsType) => {
  const {
    value,
    decimals = DECIMALS,
    digits = DIGITS,
    showLastNonZeroDecimal = false,
    className
  } = props;

  let isValid = false;
  let valueInteger = '0';
  let valueDecimal = formatDecimalPart('0', digits);

  if (value && stringIsInteger(value)) {
    const formatted = formatAmount({
      input: value,
      decimals,
      digits,
      showLastNonZeroDecimal,
      addCommas: false
    });
    isValid = stringIsFloat(formatted.replaceAll(',', ''));
    const [intPart, decPart] = formatted.split('.');
    valueInteger = intPart || '0';
    valueDecimal = formatDecimalPart(decPart, digits);
  }

  return (
    <MvxFormatAmount
      class={className}
      dataTestId={props['data-testid']}
      isValid={isValid}
      label={getLabel(props)}
      showLabel={props.showLabel}
      valueDecimal={valueDecimal}
      valueInteger={valueInteger}
      decimalClass={props.decimalClass}
      labelClass={props.labelClass}
    />
  );
};
