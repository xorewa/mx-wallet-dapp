import { MouseEvent, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { CreateRecoverProviderTypeEnum } from '../types';

interface CreateRecoverState {
  title: string;
  sections: string[];
}

// Section I of the design handoff: the title used to change every step
// ('Create wallet' / 'Create wallet' / 'Surprise quiz' / 'Awesome, now
// create a password' / 'Wallet created!') and didn't read as a sequence.
// It's now one constant title per route, with `sections` driving a
// separate "Step X of Y · <section>" label instead.
const createRecoverDetails: Record<
  CreateRecoverProviderTypeEnum,
  CreateRecoverState
> = {
  [CreateRecoverProviderTypeEnum.create]: {
    title: 'Create a wallet',
    sections: [
      'Get started',
      'Secret phrase',
      'Confirm phrase',
      'Password',
      'Done'
    ]
  },
  [CreateRecoverProviderTypeEnum.recover]: {
    title: 'Recover a wallet',
    sections: ['Secret phrase', 'Password', 'Done']
  }
};

export const useCreateRecoverState = () => {
  const { pathname } = useLocation();
  const [mnemonic, setMnemonic] = useState('');
  const [createdAddress, setCreatedAddress] = useState('');
  const [keystoreString, setKeystoreString] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const isCreateRoute = matchPath(
    CreateRecoverProviderTypeEnum.create,
    pathname
  );

  const providerType = isCreateRoute
    ? CreateRecoverProviderTypeEnum.create
    : CreateRecoverProviderTypeEnum.recover;

  const { title, sections } = createRecoverDetails[providerType];
  const steps = sections.length - 1;

  const onBack = (event: MouseEvent) => {
    event.preventDefault();

    if (currentStep === 0) {
      return;
    }

    setCurrentStep(currentStep - 1);
  };

  const onNext = () => {
    if (currentStep === steps) {
      return;
    }

    setCurrentStep(currentStep + 1);
  };

  return {
    createdAddress,
    currentStep,
    currentTitle: title,
    currentSection: sections[currentStep],
    totalSteps: sections.length,
    isCreateRoute,
    keystoreString,
    mnemonic,
    providerType,
    steps,
    onBack,
    onNext,
    setMnemonic,
    setCreatedAddress,
    setKeystoreString,
    setCurrentStep
  };
};
