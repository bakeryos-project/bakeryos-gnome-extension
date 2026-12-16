export const RUN_DIALOG_COMMAND = 'bakeryos-run-dialog';
export const RUN_DIALOG_KEYBINDING_KEY = 'run-dialog-keybinding';

export interface RunDialogDecisionInput {
  locked: boolean;
  binaryFound: boolean;
}

export function shouldOpenRunDialog(input: RunDialogDecisionInput): boolean {
  return !input.locked && input.binaryFound;
}
