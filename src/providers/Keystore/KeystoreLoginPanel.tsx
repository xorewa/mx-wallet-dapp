import { ReactElement } from 'react';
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

  protected renderPanelContent({
    isOpen,
    onSubmit,
    onClose,
    options
  }: IRenderPanelContentProps): ReactElement {
    return (
      <LoginModal isOpen={isOpen} title='Keystore Login' onClose={onClose}>
        <KeystorePanel
          onSubmit={onSubmit}
          onClose={onClose}
          needsAddress={options?.needsAddress}
          savedKeystoreFile={options?.savedKeystoreFile}
          keystoreFileName={options?.keystoreFileName}
        />
      </LoginModal>
    );
  }

  protected getDefaultCloseValues(): IKeystorePanelReturn {
    return { privateKey: '', address: '' };
  }
}
