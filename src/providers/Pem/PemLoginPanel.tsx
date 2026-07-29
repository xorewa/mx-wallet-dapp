import { ReactElement } from 'react';
import { LoginModal } from 'components/LoginModal';
import { PemPanel } from 'components/PemPanel';
import { BaseFileLoginPanel, BaseFileLoginReturn } from '../BaseFileLoginPanel';

interface IPemPanelReturn extends BaseFileLoginReturn {
  privateKey: string;
  address: string;
}

interface IPemLoginOptions {
  needsAddress?: boolean;
  anchor?: HTMLElement;
}

interface IRenderPanelContentProps {
  isOpen: boolean;
  onSubmit: (values: IPemPanelReturn) => void;
  onClose: () => void;
  anchor: HTMLElement | undefined;
}

export class PemLoginPanel extends BaseFileLoginPanel<
  IPemPanelReturn,
  IPemLoginOptions
> {
  private static instance: PemLoginPanel;

  public static getInstance(): PemLoginPanel {
    if (!PemLoginPanel.instance) {
      PemLoginPanel.instance = new PemLoginPanel();
    }

    return PemLoginPanel.instance;
  }

  protected renderPanelContent({
    isOpen,
    onSubmit,
    onClose
  }: IRenderPanelContentProps): ReactElement {
    return (
      <LoginModal isOpen={isOpen} title='PEM Login' onClose={onClose}>
        <PemPanel onSubmit={onSubmit} onClose={onClose} />
      </LoginModal>
    );
  }

  protected getDefaultCloseValues(): IPemPanelReturn {
    return { privateKey: '', address: '' };
  }
}
