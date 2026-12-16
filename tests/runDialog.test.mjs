import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  RUN_DIALOG_COMMAND,
  RUN_DIALOG_KEYBINDING_KEY,
  shouldOpenRunDialog,
} from '../dist/runDialog.js';

describe('run dialog constants', () => {
  it('points at the BakeryOS binary and its settings key', () => {
    assert.equal(RUN_DIALOG_COMMAND, 'bakeryos-run-dialog');
    assert.equal(RUN_DIALOG_KEYBINDING_KEY, 'run-dialog-keybinding');
  });
});

describe('shouldOpenRunDialog', () => {
  it('opens when unlocked and the binary exists', () => {
    assert.equal(
      shouldOpenRunDialog({ locked: false, binaryFound: true }),
      true,
    );
  });

  it('stays quiet when the binary is missing', () => {
    assert.equal(
      shouldOpenRunDialog({ locked: false, binaryFound: false }),
      false,
    );
  });

  it('stays quiet on the lock screen', () => {
    assert.equal(
      shouldOpenRunDialog({ locked: true, binaryFound: true }),
      false,
    );
  });
});
