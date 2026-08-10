import { useRef } from 'react';

// Every full-screen modal in the app closes on a backdrop click, with the
// content panel calling stopPropagation() so clicks inside it don't bubble
// out. That alone isn't enough: a mousedown that starts inside the modal
// (e.g. drag-selecting an amount's text to edit it) and ends past the
// modal's edge produces a click whose *target* the browser resolves to the
// nearest common ancestor of the mousedown/mouseup targets -- the backdrop
// itself -- which is indistinguishable from a genuine backdrop click and
// closes the modal out from under the drag. stopPropagation() never runs in
// that case, because the click never targets the content panel at all.
//
// Tracking where the mousedown itself landed (not just the click) is what
// actually distinguishes "clicked the backdrop" from "drag-selected past
// it": only close when *both* the mousedown and the click targeted the
// backdrop element directly.
export const useBackdropClickToClose = (onClose: () => void) => {
  const mouseDownOnBackdrop = useRef(false);

  const onMouseDown = (event: React.MouseEvent<HTMLElement>) => {
    mouseDownOnBackdrop.current = event.target === event.currentTarget;
  };

  const onClick = (event: React.MouseEvent<HTMLElement>) => {
    if (mouseDownOnBackdrop.current && event.target === event.currentTarget) {
      onClose();
    }
    mouseDownOnBackdrop.current = false;
  };

  return { onMouseDown, onClick };
};
