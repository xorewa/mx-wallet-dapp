import { FormEvent, useState } from 'react';
import { LoginModal } from 'components/LoginModal';

interface GuardianOtpModalContentProps {
  isOpen: boolean;
  onSubmit: (code: string) => void;
  onClose: () => void;
}

export const GuardianOtpModalContent = ({
  isOpen,
  onSubmit,
  onClose
}: GuardianOtpModalContentProps) => {
  const [code, setCode] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim().length > 0) {
      onSubmit(code.trim());
    }
  };

  return (
    <LoginModal isOpen={isOpen} title='Guardian confirmation' onClose={onClose}>
      <form onSubmit={handleSubmit} className='flex flex-col gap-4 p-6'>
        <p className='text-sm text-neutral-400'>
          This account is protected by a guardian. Enter the current code from
          your authenticator app to confirm this transaction.
        </p>
        <input
          autoFocus
          inputMode='numeric'
          placeholder='6-digit code'
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className='rounded-low border border-neutral-700 bg-neutral-900 px-4 py-3 text-center text-lg tracking-[0.3em] text-neutral-100 outline-none focus:border-brand'
        />
        <button
          type='submit'
          disabled={code.trim().length === 0}
          className='rounded-low bg-brand px-5 py-3 text-sm font-semibold text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60'
        >
          Confirm
        </button>
      </form>
    </LoginModal>
  );
};
