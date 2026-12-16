# BakeryOS GNOME Extension

## Alt+F4 power dialog shortcut

Pressing Alt+F4 while an app window is focused keeps the built-in
behaviour: the app closes. Pressing Alt+F4 on the desktop (no window
focused) launches `bakeryos-power-dialog` when that binary is present in
PATH; when it is not installed, Alt+F4 does nothing extra. While the
extension is enabled it temporarily removes Alt+F4 from the native
`close` binding so its own handler can run, and restores the original
binding when disabled. Ctrl+Alt+F4 (virtual terminal switch) is never
intercepted.

## Super+R run dialog shortcut

Pressing Super+R anywhere launches `bakeryos-run-dialog` when that
binary is present in PATH. The binding lives in the
`run-dialog-keybinding` setting (default Super+R) and can be changed
there; Super+R has no default GNOME binding, so nothing else is
overridden.

## 📜 License

This project is licensed under the GPL-3.0
