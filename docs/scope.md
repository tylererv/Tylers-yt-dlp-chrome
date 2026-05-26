# Scope

## End Goal

Provide a small Chrome side panel extension that creates safe, copyable `yt-dlp` commands for supported YouTube and SoundCloud URLs without downloading files, running commands, or collecting user data inside the browser.

## Core Moving Parts

- Active tab detection: Read the current tab URL and only generate commands for supported YouTube and SoundCloud domains.
- Command template rendering: Replace supported placeholders with the current URL, download path, range command, and playlist/list handling command.
- User settings: Save the download path, platform-specific custom command templates, and playlist/list ignore preference in Chrome local extension storage.
- Session controls: Keep video range inputs local to the current side panel session.
- Clipboard action: Copy the generated command to the system clipboard when Chrome allows it.
- Documentation: Keep user usage guidance and architecture notes current as features change.

## Current Supported Placeholders

- `{url}`: Shell-quoted active YouTube URL.
- `{scurl}`: Active SoundCloud URL for SoundCloud templates.
- `{downloadPath}`: Configured local download path.
- `{range}`: Optional `--download-sections` argument for partial YouTube videos or SoundCloud tracks.
- `{playlist}`: Optional `--no-playlist` argument when playlist/list ignoring is enabled.

## Out Of Scope

- Running `yt-dlp` from the extension.
- Downloading media inside Chrome.
- Managing `yt-dlp`, Python, or `ffmpeg` installations.
- Uploading generated commands or browsing data to external services.
- Supporting media sites beyond YouTube and SoundCloud unless the project goal is deliberately expanded.
