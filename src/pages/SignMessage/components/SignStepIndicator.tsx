import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';

interface SignStepIndicatorProps {
  step: 1 | 2;
  labels?: [string, string];
}

const DEFAULT_LABELS: [string, string] = ['Input Message', 'View Signature'];

export const SignStepIndicator = ({
  step,
  labels = DEFAULT_LABELS
}: SignStepIndicatorProps) => {
  const steps = [
    { number: 1, label: labels[0] },
    { number: 2, label: labels[1] }
  ];

  return (
    <div className='flex items-center justify-center gap-4'>
      {steps.map((s, index) => {
        const isDone = step > s.number;
        const isActive = step === s.number;

        return (
          <div key={s.number} className='flex items-center gap-4'>
            {index > 0 && <div className='h-px w-10 bg-neutral-700' />}
            <div className='flex flex-col items-center gap-1'>
              <span
                className={classNames(
                  'flex h-6 w-6 items-center justify-center rounded-full text-xs',
                  isDone || isActive
                    ? 'bg-neutral-200 text-neutral-900'
                    : 'bg-neutral-800 text-neutral-500'
                )}
              >
                {isDone ? (
                  <FontAwesomeIcon icon={faCheck} className='h-3 w-3' />
                ) : (
                  s.number
                )}
              </span>
              <span
                className={classNames(
                  'text-xs',
                  isActive ? 'text-neutral-200' : 'text-neutral-500'
                )}
              >
                {s.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
