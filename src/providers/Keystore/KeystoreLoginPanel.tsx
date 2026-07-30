import { ReactElement, useState } from 'react';
import { KeystorePanel } from 'components/KeystorePanel';
import { LoginModal } from 'components/LoginModal';
import { BaseFileLoginPanel, BaseFileLoginReturn } from '../BaseFileLoginPanel';

interface IKeystorePanelReturn extends BaseFileLoginReturn {
  privateKey: string;
  address: string;
  keystoreFile?: string;
  keystoreFileName?: string;
  addressIndex?: number;
}

interface IKeystoreLoginOptions {
  needsAddress?: boolean;
  anchor?: HTMLElement;
  savedKeystoreFile?: string;
  keystoreFileName?: string;
}

interface IRenderPanelContentProps {
  isOpen: boolean;
  onSubmit: (values: IKeystorePanelReturn) => void;
  onClose: () => void;
  anchor: HTMLElement | undefined;
  options?: IKeystoreLoginOptions;
}

const DEFAULT_TITLE = 'Login using Keystore';
const ADDRESS_SELECTION_TITLE = 'Access your wallet';

const KeystoreLoginModalContent = ({
  isOpen,
  onSubmit,
  onClose,
  options
}: IRenderPanelContentProps) => {
  const [title, setTitle] = useState(DEFAULT_TITLE);

  return (
    <LoginModal isOpen={isOpen} title={title} onClose={onClose}>
      <KeystorePanel
        onSubmit={onSubmit}
        needsAddress={options?.needsAddress}
        savedKeystoreFile={options?.savedKeystoreFile}
        keystoreFileName={options?.keystoreFileName}
        onShowAddressSelectionChange={(showAddressSelection) =>
          setTitle(
            showAddressSelection ? ADDRESS_SELECTION_TITLE : DEFAULT_TITLE
          )
        }
      />
    </LoginModal>
  );
};

export class KeystoreLoginPanel extends BaseFileLoginPanel<
  IKeystorePanelReturn,
  IKeystoreLoginOptions
> {
  private static instance: KeystoreLoginPanel;

  public static getInstance(): KeystoreLoginPanel {
    if (!KeystoreLoginPanel.instance) {
      KeystoreLoginPanel.instance = new KeystoreLoginPanel();
    }

    return KeystoreLoginPanel.instance;
  }

  protected renderPanelContent(props: IRenderPanelContentProps): ReactElement {
    return <KeystoreLoginModalContent {...props} />;
  }

  protected getDefaultCloseValues(): IKeystorePanelReturn {
    return { privateKey: '', address: '' };
  }
}
