import * as Main from "resource:///org/gnome/shell/ui/main.js";
import Gio from "gi://Gio";
import GLib from "gi://GLib";
import Meta from "gi://Meta";
import Shell from "gi://Shell";
import St from "gi://St";
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";

import {
  POWER_DIALOG_COMMAND,
  POWER_DIALOG_KEYBINDING_KEY,
  arraysEqual,
  classifyFocus,
  overrideCloseBinding,
  shouldOpenPowerDialog,
  type FocusKind,
} from "./powerDialog.js";
import {
  RUN_DIALOG_COMMAND,
  RUN_DIALOG_KEYBINDING_KEY,
  shouldOpenRunDialog,
} from "./runDialog.js";

export default class BakeryOSExtension extends Extension {
  private _settings: any = null;
  private _nativeCloseSettings: any = null;
  private _savedClose: string[] | null = null;
  private _settingsChangedId = 0;
  private _keybindingAdded = false;
  private _runKeybindingAdded = false;
  private _theme: any = null;
  private _stylesheetFile: any = null;
  private _quickSettingsMenu: any = null;
  private _powerItem: any = null;
  private _powerItemParent: any = null;
  private _powerItemIndex = 0;

  enable() {
    Main.layoutManager.connectObject(
      "startup-complete",
      () => {
        Main.overview.hide();
        this._removeQuickSettingsPowerButton();
      },
      this,
    );

    this._settings = this.getSettings();
    this._nativeCloseSettings = new Gio.Settings({
      schema_id: "org.gnome.desktop.wm.keybindings",
    });
    this._savedClose = this._nativeCloseSettings.get_strv("close");
    this._applyCloseOverride();
    Main.wm.addKeybinding(
      POWER_DIALOG_KEYBINDING_KEY,
      this._settings,
      Meta.KeyBindingFlags.NONE,
      Shell.ActionMode.NORMAL,
      (_display: any, window: any, event: any) =>
        this._onPowerDialogKey(window, event),
    );
    this._keybindingAdded = true;
    Main.wm.addKeybinding(
      RUN_DIALOG_KEYBINDING_KEY,
      this._settings,
      Meta.KeyBindingFlags.NONE,
      Shell.ActionMode.NORMAL,
      () => this._onRunDialogKey(),
    );
    this._runKeybindingAdded = true;
    this._settingsChangedId = this._settings.connect(
      "changed::" + POWER_DIALOG_KEYBINDING_KEY,
      () => this._applyCloseOverride(),
    );

    this._stylesheetFile = this.dir.get_child("styles/stylesheet.css");
    this._theme = St.ThemeContext.get_for_stage(
      global.stage as any,
    ).get_theme();

    if (this._stylesheetFile.query_exists(null)) {
      this._theme.load_stylesheet(this._stylesheetFile);
      console.log("CSS file loaded!");
    } else {
      console.error(
        "CSS file not found at: " + this._stylesheetFile.get_path(),
      );
    }

    this._quickSettingsMenu = Main.panel.statusArea.quickSettings?.menu ?? null;
    this._quickSettingsMenu?.connectObject(
      "open-state-changed",
      () => this._removeQuickSettingsPowerButton(),
      this,
    );

    this._removeQuickSettingsPowerButton();
  }

  disable() {
    if (this._settings && this._settingsChangedId)
      this._settings.disconnect(this._settingsChangedId);
    this._settingsChangedId = 0;

    if (this._runKeybindingAdded) {
      Main.wm.removeKeybinding(RUN_DIALOG_KEYBINDING_KEY);
      this._runKeybindingAdded = false;
    }
    if (this._keybindingAdded) {
      Main.wm.removeKeybinding(POWER_DIALOG_KEYBINDING_KEY);
      this._keybindingAdded = false;
    }
    this._restoreCloseOverride();
    this._settings = null;
    this._nativeCloseSettings = null;
    this._savedClose = null;

    this._quickSettingsMenu?.disconnectObject(this);
    this._quickSettingsMenu = null;

    this._restoreQuickSettingsPowerButton();

    if (this._theme && this._stylesheetFile) {
      this._theme.unload_stylesheet(this._stylesheetFile);
    }
    this._theme = null;
    this._stylesheetFile = null;
    Main.layoutManager.disconnectObject(this);
  }

  private _findQuickSettingsPowerButton(
    actor: any = Main.panel.statusArea.quickSettings?.menu?.box,
  ): any {
    if (!actor) return null;

    if (
      actor.has_style_class_name?.("icon-button") &&
      (actor.icon_name === "system-shutdown-symbolic" || actor.hasMenu === true)
    ) {
      return actor;
    }

    for (const child of actor.get_children()) {
      const found = this._findQuickSettingsPowerButton(child);
      if (found) return found;
    }

    return null;
  }

  private _removeQuickSettingsPowerButton() {
    if (this._powerItem || !this._quickSettingsMenu) return;

    const item = this._findQuickSettingsPowerButton();
    const parent = item?.get_parent();
    if (!item || !parent) return;

    this._powerItem = item;
    this._powerItemParent = parent;
    this._powerItemIndex = parent.get_children().indexOf(item);
    parent.remove_child(item);
  }

  private _restoreQuickSettingsPowerButton() {
    const item = this._powerItem;
    const parent = this._powerItemParent;

    this._powerItem = null;
    this._powerItemParent = null;

    if (!item || !parent || item.get_parent()) return;

    const index = Math.min(this._powerItemIndex, parent.get_children().length);
    parent.insert_child_at_index(item, index);
  }

  // Our binding owns the accelerator, so the same accelerators are
  // removed from the native close binding while the extension is on.
  private _applyCloseOverride() {
    if (!this._settings || !this._nativeCloseSettings || !this._savedClose)
      return;

    const keys = this._settings.get_strv(POWER_DIALOG_KEYBINDING_KEY);
    const target = overrideCloseBinding(this._savedClose, keys);
    const current = this._nativeCloseSettings.get_strv("close");
    if (!arraysEqual(current, target))
      this._nativeCloseSettings.set_strv("close", target);
  }

  private _restoreCloseOverride() {
    if (!this._nativeCloseSettings || !this._savedClose) return;

    const keys =
      this._settings?.get_strv(POWER_DIALOG_KEYBINDING_KEY) ?? [];
    const current = this._nativeCloseSettings.get_strv("close");
    const overridden = overrideCloseBinding(this._savedClose, keys);
    if (arraysEqual(current, overridden))
      this._nativeCloseSettings.set_strv("close", this._savedClose);
  }

  private _onPowerDialogKey(window: any, event: any) {
    const win = window ?? (global as any).display?.focus_window ?? null;
    const focus = this._focusKind(win);
    const binaryFound =
      GLib.find_program_in_path(POWER_DIALOG_COMMAND) !== null;
    console.log(
      "BakeryOS power dialog shortcut: focus=" +
        focus +
        " binary=" +
        binaryFound,
    );

    if (
      shouldOpenPowerDialog({
        focus,
        overviewVisible: Main.overview?.visible ?? false,
        locked: this._isLocked(),
        binaryFound,
      })
    ) {
      this._openPowerDialog();
      return;
    }

    if (win && (focus === "window" || focus === "power-dialog")) {
      const time =
        event?.get_time?.() ?? (global as any).get_current_time?.() ?? 0;
      win.delete(time);
    }
  }

  private _focusKind(givenWin?: any): FocusKind {
    const win = givenWin ?? (global as any).display?.focus_window ?? null;
    if (!win) return classifyFocus(null);

    const type = win.get_window_type?.();
    return classifyFocus({
      wmClass: win.get_wm_class?.() ?? "",
      metaWindowType:
        type === Meta.WindowType.DESKTOP
          ? "desktop"
          : type === Meta.WindowType.DOCK
            ? "dock"
            : "normal",
      canClose: win.can_close?.() ?? true,
      decorated: win.decorated ?? true,
    });
  }

  private _isLocked(): boolean {
    const shield: any = (Main as any).screenShield;
    if (shield?.locked) return true;
    return (Main as any).sessionMode?.isLocked ?? false;
  }

  private _onRunDialogKey() {
    const binaryFound =
      GLib.find_program_in_path(RUN_DIALOG_COMMAND) !== null;
    console.log(
      "BakeryOS run dialog shortcut: binary=" + binaryFound,
    );
    if (shouldOpenRunDialog({ locked: this._isLocked(), binaryFound }))
      this._launch(RUN_DIALOG_COMMAND);
  }

  private _openPowerDialog(): boolean {
    return this._launch(POWER_DIALOG_COMMAND);
  }

  private _launch(command: string): boolean {
    const binary = GLib.find_program_in_path(command);
    if (!binary) return false;

    try {
      const launcher = new Gio.SubprocessLauncher({
        flags: Gio.SubprocessFlags.NONE,
      });
      launcher.spawnv([binary]);
      return true;
    } catch (e) {
      console.error("Failed to launch " + command + ": " + e);
      return false;
    }
  }
}
