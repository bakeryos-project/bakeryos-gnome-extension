export const POWER_DIALOG_COMMAND = 'bakeryos-power-dialog';
export const POWER_DIALOG_KEYBINDING_KEY = 'power-dialog-keybinding';

export type FocusKind = 'none' | 'desktop' | 'dock' | 'power-dialog' | 'window';

export interface FocusWindowInfo {
  wmClass: string;
  metaWindowType: 'desktop' | 'dock' | 'normal';
  canClose: boolean;
  decorated: boolean;
}

export interface PowerDialogDecisionInput {
  focus: FocusKind;
  overviewVisible: boolean;
  locked: boolean;
  binaryFound: boolean;
}

export function classifyFocus(info: FocusWindowInfo | null): FocusKind {
  if (!info)
    return 'none';

  const wmClass = info.wmClass.toLowerCase();
  if (wmClass.includes('powerdialog'))
    return 'power-dialog';
  if (info.metaWindowType === 'desktop')
    return 'desktop';
  if (info.metaWindowType === 'dock')
    return 'dock';
  // DING's desktop grid is a normal undecorated, undeletable window; its
  // preferences window (decorated and closable) keeps regular behaviour.
  if (wmClass === 'com.desktop.ding' && (!info.canClose || !info.decorated))
    return 'desktop';
  return 'window';
}

export function shouldOpenPowerDialog(input: PowerDialogDecisionInput): boolean {
  if (input.overviewVisible || input.locked || !input.binaryFound)
    return false;
  return input.focus === 'none' || input.focus === 'desktop' || input.focus === 'dock';
}

export function arraysEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

// Remove only the accelerators our binding owns from the native close list.
export function overrideCloseBinding(
  savedClose: string[],
  powerDialogKeys: string[],
): string[] {
  return savedClose.filter((key) => !powerDialogKeys.includes(key));
}
