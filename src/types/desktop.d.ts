export type DesktopLayoutAnchor = 'stay' | 'bottom-left' | 'center';

export interface StealthDesktopBridge {
  isDesktop: boolean;
  startDrag: (screenX: number, screenY: number) => void;
  dragTo: (screenX: number, screenY: number) => void;
  endDrag: () => void;
  setLayout: (width: number, height: number, anchor?: DesktopLayoutAnchor) => void;
  close: () => void;
}

declare global {
  interface Window {
    stealthDesktop?: StealthDesktopBridge;
  }
}
