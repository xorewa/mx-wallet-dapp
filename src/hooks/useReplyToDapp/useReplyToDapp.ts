import { ReplyWithPostMessageType } from '@multiversx/sdk-web-wallet-cross-window-provider/out/types';
import { useSelector } from 'react-redux';
import { replyToDapp } from 'lib';
import { hookSelector } from 'redux/selectors/hook';
import { ExtendedReplyWithPostMessageType } from 'types';

export const useReplyToDapp = () => {
  const { callbackUrl } = useSelector(hookSelector);

  return (props: ExtendedReplyWithPostMessageType) =>
    replyToDapp({
      callbackUrl,
      // The wallet's Extended type deliberately loosens the cross-window
      // contract (e.g. optional `loginResponse.signature`, extension `name`) for
      // hook replies that omit those fields. v5 `replyToDapp` is typed to the
      // strict `ReplyWithPostMessageType` but forwards the payload as-is, so the
      // wider object is safe at runtime; localize the assertion here.
      postMessageData: props as unknown as ReplyWithPostMessageType
    });
};
