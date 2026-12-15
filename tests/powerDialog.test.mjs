import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  POWER_DIALOG_COMMAND,
  POWER_DIALOG_KEYBINDING_KEY,
  arraysEqual,
  classifyFocus,
  overrideCloseBinding,
  shouldOpenPowerDialog,
} from '../dist/powerDialog.js';

function input(overrides = {}) {
  return {
    focus: 'none',
    overviewVisible: false,
    locked: false,
    binaryFound: true,
    ...overrides,
  };
}

describe('power dialog constants', () => {
  it('points at the BakeryOS binary and its settings key', () => {
    assert.equal(POWER_DIALOG_COMMAND, 'bakeryos-power-dialog');
    assert.equal(POWER_DIALOG_KEYBINDING_KEY, 'power-dialog-keybinding');
  });
});

describe('shouldOpenPowerDialog', () => {
  it('opens on the desktop', () => {
    for (const focus of ['none', 'desktop', 'dock'])
      assert.equal(shouldOpenPowerDialog(input({ focus })), true, focus);
  });

  it('leaves the press to closing a focused app window', () => {
    assert.equal(shouldOpenPowerDialog(input({ focus: 'window' })), false);
  });

  it('leaves the press to closing the power dialog itself', () => {
    assert.equal(shouldOpenPowerDialog(input({ focus: 'power-dialog' })), false);
  });

  it('stays quiet in the overview and on the lock screen', () => {
    assert.equal(shouldOpenPowerDialog(input({ overviewVisible: true })), false);
    assert.equal(shouldOpenPowerDialog(input({ locked: true })), false);
  });

  it('stays quiet when bakeryos-power-dialog is not installed', () => {
    assert.equal(shouldOpenPowerDialog(input({ binaryFound: false })), false);
  });
});

describe('classifyFocus', () => {
  function win(overrides = {}) {
    return {
      wmClass: 'org.gnome.TextEditor',
      metaWindowType: 'normal',
      canClose: true,
      decorated: true,
      ...overrides,
    };
  }

  it('treats no focused window as desktop', () => {
    assert.equal(classifyFocus(null), 'none');
  });

  it('keeps regular app windows as windows', () => {
    assert.equal(classifyFocus(win()), 'window');
    assert.equal(
      classifyFocus(win({ wmClass: 'com.desktop.ding', canClose: true })),
      'window',
    );
  });

  it('treats DING undeletable desktop grid as desktop', () => {
    assert.equal(
      classifyFocus(win({ wmClass: 'com.desktop.ding', canClose: false })),
      'desktop',
    );
    assert.equal(
      classifyFocus(win({ wmClass: 'com.desktop.ding', decorated: false })),
      'desktop',
    );
  });

  it('recognises the power dialog and desktop-typed windows', () => {
    assert.equal(
      classifyFocus(win({ wmClass: 'org.bakeryos.powerdialog' })),
      'power-dialog',
    );
    assert.equal(
      classifyFocus(win({ metaWindowType: 'desktop' })),
      'desktop',
    );
  });

  it('opens the dialog when DING desktop grid is focused', () => {
    const focus = classifyFocus(
      win({ wmClass: 'com.desktop.ding', canClose: false }),
    );
    assert.equal(shouldOpenPowerDialog(input({ focus })), true);
  });
});

describe('overrideCloseBinding', () => {
  it('removes only our accelerators from the saved close list', () => {
    assert.deepEqual(overrideCloseBinding(['<Alt>F4'], ['<Alt>F4']), []);
    assert.deepEqual(
      overrideCloseBinding(['<Alt>F4', '<Super>q'], ['<Alt>F4']),
      ['<Super>q'],
    );
  });

  it('leaves the close list alone when our binding is empty', () => {
    assert.deepEqual(overrideCloseBinding(['<Alt>F4'], []), ['<Alt>F4']);
  });

  it('compares lists by value', () => {
    assert.equal(arraysEqual(['<Alt>F4'], ['<Alt>F4']), true);
    assert.equal(arraysEqual(['<Alt>F4'], []), false);
  });
});
