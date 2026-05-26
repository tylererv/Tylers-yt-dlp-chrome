# Project Structure

This Chrome extension builds copyable `yt-dlp` commands from the active YouTube or SoundCloud tab. It does not download media or execute shell commands.

## Root Files

- `manifest.json`: Chrome Manifest V3 configuration. It declares the extension metadata, side panel entry point, service worker, permissions, and supported media host permissions.
- `background.js`: Extension service worker. It configures the side panel to open when the extension action is clicked, including after installation.
- `popup.html`: Side panel markup. It contains the current URL field, download path input, YouTube video range controls, YouTube playlist/list ignore toggle, custom command template, generated command output, and action buttons.
- `popup.css`: Side panel styling. It defines the compact popup layout, form controls, switch rows, status badge, buttons, and responsive-safe text sizing for the extension panel.
- `popup.js`: Side panel behavior. It reads the active tab URL, validates supported media domains, loads and saves Chrome local storage settings, renders platform-specific command placeholders, handles toggles, and copies the generated command.
- `README.md`: User-facing installation, usage, command-line dependency, and privacy documentation.

## Docs

- `docs/scope.md`: Tracks the project goal, active moving parts, and boundaries that should prevent scope creep.
- `docs/structure.md`: Maintains the purpose and responsibilities of the project folders and major files.

## Architectural Notes

The project is intentionally dependency-free and uses plain HTML, CSS, and JavaScript because the extension surface is small. Persistent user preferences belong in `chrome.storage.local`; transient controls, such as video range start and end times, can remain in the current side panel session unless a feature explicitly requires persistence.
