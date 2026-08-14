import { useState } from 'react';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { TokenOptionType } from 'types';

export interface TokenPickerButtonProps {
  options: TokenOptionType[];
  value?: TokenOptionType;
  isLoading?: boolean;
  onChange: (option: TokenOptionType) => void;
  onBlur: () => void;
  placeholder?: string;
  triggerTestId?: string;
  // Send keeps this fixed-width, sitting beside an amount field. RegisterToken
  // is the field on its own, full width -- both pass their own layout in
  // rather than the component guessing.
  triggerClassName?: string;
  listClassName?: string;
}

// Extracted from Send's own inline picker (Section B) at its first real
// second consumer (RegisterToken) -- a real button with an avatar rather
// than react-select styled with inline overrides, per the design bundle's
// own note that "the same pattern then applies to Register Token,
// Sovereign Transfer, Set Guardian and Add Nodes".
export const TokenPickerButton = ({
  options,
  value,
  isLoading,
  onChange,
  onBlur,
  placeholder = 'Select',
  triggerTestId,
  triggerClassName,
  listClassName
}: TokenPickerButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className={classNames(
        'relative',
        triggerClassName ?? 'w-[150px] shrink-0'
      )}
    >
      <button
        type='button'
        disabled={isLoading}
        data-testid={triggerTestId}
        onClick={() => setIsOpen((current) => !current)}
        onBlur={() => {
          // Deferred so a click on an option (which also blurs this button)
          // registers before the list unmounts.
          setTimeout(onBlur, 0);
        }}
        className='flex w-full items-center justify-between rounded-[8px] border border-neutral-700 bg-neutral-950 px-3.5 py-[11px] text-sm font-sans font-medium text-canopy-off disabled:cursor-not-allowed disabled:opacity-50'
        aria-haspopup='listbox'
        aria-expanded={isOpen}
      >
        <span className='flex min-w-0 items-center gap-2.5 truncate'>
          <span className='flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-canopy-bg3 text-[11px] font-medium text-canopy-offDim'>
            {value?.label?.charAt(0) ?? '?'}
          </span>
          <span className='truncate'>
            {isLoading ? 'Loading…' : value?.label ?? placeholder}
          </span>
          {value?.meta && (
            <span className='shrink-0 font-canopyMono text-xs text-canopy-offDim'>
              {value.meta}
            </span>
          )}
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className='h-2.5 w-2.5 shrink-0 text-canopy-offDim'
        />
      </button>
      {isOpen && (
        <div
          role='listbox'
          className={classNames(
            'absolute right-0 top-full z-10 mt-1.5 max-h-56 overflow-y-auto rounded-[8px] border border-canopy-lineStrong bg-canopy-bg3 py-1 shadow-lg',
            listClassName ?? 'w-48'
          )}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type='button'
              role='option'
              aria-selected={option.value === value?.value}
              data-testid={option.value}
              onMouseDown={(event) => {
                // Beats the button's own onBlur (which fires first on
                // mousedown) so the click still registers as a selection.
                event.preventDefault();
                onChange(option);
                setIsOpen(false);
              }}
              className='flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-canopy-off hover:bg-canopy-bg2'
            >
              <span className='flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-canopy-bg2 text-[11px] font-medium text-canopy-offDim'>
                {option.label.charAt(0)}
              </span>
              <span className='truncate flex-1'>{option.label}</span>
              {option.meta && (
                <span className='shrink-0 font-canopyMono text-[11px] text-canopy-offDim'>
                  {option.meta}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
