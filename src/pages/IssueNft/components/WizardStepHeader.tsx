interface WizardStepHeaderProps {
  current: number;
  total: number;
  title: string;
}

export const WizardStepHeader = ({
  current,
  total,
  title
}: WizardStepHeaderProps) => (
  <div className='mb-4 flex flex-col gap-1'>
    <span className='text-xs font-semibold uppercase tracking-wide text-brand'>
      Step {current} of {total}
    </span>
    <h3 className='text-lg font-semibold text-neutral-100'>{title}</h3>
  </div>
);
