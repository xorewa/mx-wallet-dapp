import { useEffect, useState } from 'react';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { DataTestIdsEnum } from 'localConstants';
import { Button } from '../Button';

export interface DropdownOption {
  label: string;
  value: string;
}

interface DropdownPropsType {
  initialOption: DropdownOption;
  onSelectOption: (option: DropdownOption) => void;
  options: DropdownOption[];
}

export const Dropdown = ({
  initialOption,
  onSelectOption,
  options
}: DropdownPropsType) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>();

  useEffect(() => {
    setSelectedOption(initialOption.label);
  }, [initialOption]);

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const handleSelectOption = (option: DropdownOption) => () => {
    setSelectedOption(option.label);
    onSelectOption(option);
    toggleDropdown();
  };

  return (
    <div className='relative inline-block text-left'>
      <Button
        aria-expanded='true'
        aria-haspopup='true'
        className='flex flex-row flex-nowrap items-center justify-center w-full rounded-low bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-200 hover:bg-neutral-700 focus:outline-none'
        data-testid={DataTestIdsEnum.activeNetwork}
        onClick={toggleDropdown}
      >
        {selectedOption}
        <FontAwesomeIcon className='-mr-1 ml-2' icon={faChevronDown} />
      </Button>

      {isOpen && (
        <div
          // z-50: this popup has no stacking priority of its own (z-index:
          // auto), so with no explicit value it loses to any later-painted,
          // positioned page content it happens to overlap -- e.g. the
          // Canopy Dashboard's balance hero (`relative z-10` internally),
          // which sits lower in the DOM but visually overlaps this menu's
          // position right under the topbar, painting over its lower rows.
          // Confirmed via elementFromPoint() live: without this, clicks on
          // "Testnet" etc. landed on the hero card underneath instead.
          className='origin-top-right absolute right-0 z-50 mt-2 w-56 rounded-medium bg-neutral-825 shadow-lg ring-1 ring-neutral-700 focus:outline-none'
          role='menu'
          aria-orientation='vertical'
          aria-labelledby='menu-button'
          tabIndex={-1}
        >
          <div className='py-1' role='none'>
            {options.map((option, index) => (
              <Button
                className='w-full text-left block px-4 py-2 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100'
                data-testid={option.value}
                key={`${option.value}-${index}`}
                onClick={handleSelectOption(option)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
