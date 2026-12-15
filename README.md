# BakeryOS GNOME Extension

## Alt+F4 power dialog shortcut

Pressing Alt+F4 while an app window is focused keeps the built-in
behaviour: the app closes. Pressing Alt+F4 on the desktop (no window
focused) launches `bakeryos-power-dialog` when that binary is present in
PATH; when it is not installed, Alt+F4 does nothing extra. The
extension never changes the system close keybinding, and Ctrl+Alt+F4
(virtual terminal switch) is never intercepted.

## 📜 License

This project is licensed under the GPL-3.0
