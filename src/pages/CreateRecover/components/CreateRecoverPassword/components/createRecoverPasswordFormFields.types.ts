import { MouseEventHandler } from 'react';
import { FormikProps } from 'formik';
import {
  CreateRecoverFieldNamesEnum,
  PasswordFormInitialValuesType
} from '../types';

export interface CreateRecoverPasswordFormFieldsPropsType {
  formikProps: FormikProps<PasswordFormInitialValuesType>;
  infoSection?: JSX.Element;
  onBack: MouseEventHandler;
}

export interface CreateRecoverPasswordFormFieldType {
  label: string;
  type: string;
  name: CreateRecoverFieldNamesEnum;
}
