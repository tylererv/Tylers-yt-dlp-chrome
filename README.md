# Tyler's yt-dlp Command Builder Chrome Extension (Custom)

This is a small Chrome extension that creates a copyable `yt-dlp` command from the active YouTube or SoundCloud tab. It does not download media inside Chrome and it does not run `yt-dlp`; it only builds the command for your terminal.

## Install The Chrome Extension

1. Download or clone this repository to your computer.
2. Open Google Chrome.
3. In the address bar, open:

   ```text
   chrome://extensions
   ```

4. Turn on **Developer mode** in the top-right corner.
5. Click **Load unpacked**.
6. Select the project folder that contains `manifest.json`.
7. Pin the extension if you want quick access:
   - Click the puzzle-piece icon in Chrome.
   - Find **yt-dlp Command Builder**.
   - Click the pin icon.
8. Open a YouTube or SoundCloud page.
9. Click the extension icon. The extension opens in Chrome's side panel.
10. Review the generated command and click **Copy**.
11. Paste the command into your terminal.

Chrome side panels stay open while you change tabs. This is intentional so you can keep the command builder visible.

## Extension Usage

The extension only generates commands on supported media URLs.

YouTube:

- `youtube.com`
- subdomains such as `www.youtube.com`, `music.youtube.com`, and `m.youtube.com`
- `youtu.be`

SoundCloud:

- `soundcloud.com`
- subdomains such as `m.soundcloud.com`

The YouTube custom command template supports these placeholders:

```text
{url}
{downloadPath}
{range}
{playlist}
```

The SoundCloud custom command template supports these placeholders:

```text
{scurl}
{range}
```

Default YouTube command:

```bash
yt-dlp {url} \
  {range} \
  {playlist} \
  -f "ba[ext=m4a]" \
  --embed-metadata \
  --embed-thumbnail \
  -o "{downloadPath}/Jellyfin_YouTube/%(uploader)s/%(title)s.%(ext)s"
```

Default SoundCloud command:

```bash
yt-dlp '{scurl}' \
  {range} \
  -x \
  --audio-format mp3 \
  --audio-quality 0 \
  --embed-metadata \
  --embed-thumbnail \
  -o "$HOME/Music/Jellyfin_SoundCloud/%(title)s.%(ext)s"
```

Default download path:

```bash
$HOME/Music
```

The download path, custom commands, and playlist/list ignore setting are saved in Chrome local extension storage. YouTube and SoundCloud templates are saved separately. The video range is not saved between sessions.

When **Ignore playlists/lists** is on, the generated command includes:

```bash
--no-playlist
```

This tells `yt-dlp` to download the current video instead of expanding a playlist or list URL.
Custom templates can place this option with `{playlist}`; older templates without `{playlist}` get the option appended automatically when the toggle is on.

## Install Command-Line Tools

You need command-line tools installed on your computer before the copied command can run.

Required:

- `yt-dlp`
- `ffmpeg` and `ffprobe`

Why `ffmpeg` matters: the default command embeds metadata and thumbnails. `yt-dlp` also uses `ffmpeg`/`ffprobe` for many post-processing tasks.

Recommended:

- A current version of Python if you install `yt-dlp` with `pip`.
- `yt-dlp[default]` when using `pip`, because the official project recommends the default extra dependencies.

Official references:

- [yt-dlp installation guide](https://github.com/yt-dlp/yt-dlp/wiki/Installation)
- [yt-dlp dependencies](https://github.com/yt-dlp/yt-dlp/blob/master/README.md#dependencies)
- [FFmpeg downloads](https://www.ffmpeg.org/download.html)
- [Chrome side panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel)

## macOS Setup

Recommended method: Homebrew.

1. Install Homebrew from [brew.sh](https://brew.sh/) if it is not already installed.
2. Open Terminal.
3. Install `yt-dlp` and `ffmpeg`:

   ```bash
   brew install yt-dlp ffmpeg
   ```

4. Verify both tools are available:

   ```bash
   yt-dlp --version
   ffmpeg -version
   ffprobe -version
   ```

5. To update later:

   ```bash
   brew upgrade yt-dlp ffmpeg
   ```

## Windows Setup

Recommended method: Windows Package Manager.

1. Open **PowerShell**.
2. Install `yt-dlp`:

   ```powershell
   winget install yt-dlp.yt-dlp
   ```

3. Install `ffmpeg`:

   ```powershell
   winget install Gyan.FFmpeg
   ```

4. Close PowerShell and open a new PowerShell window so the PATH changes are loaded.
5. Verify both tools are available:

   ```powershell
   yt-dlp --version
   ffmpeg -version
   ffprobe -version
   ```

6. To update later:

   ```powershell
   winget upgrade yt-dlp.yt-dlp
   winget upgrade Gyan.FFmpeg
   ```

Windows path note:

- The default extension path is `$HOME/Music`, which works in bash-like shells.
- In PowerShell, set the extension's download path to a Windows path such as:

  ```text
  C:\Users\YOUR_WINDOWS_USERNAME\Music
  ```

Replace `YOUR_WINDOWS_USERNAME` with your actual Windows account folder name.

## Linux Setup

Install commands depend on your distribution.

Debian or Ubuntu:

```bash
sudo apt update
sudo apt install ffmpeg python3 python3-pip
python3 -m pip install -U "yt-dlp[default]"
```

Fedora:

```bash
sudo dnf install ffmpeg python3 python3-pip
python3 -m pip install -U "yt-dlp[default]"
```

Arch Linux:

```bash
sudo pacman -Syu yt-dlp ffmpeg
```

Verify the tools:

```bash
yt-dlp --version
ffmpeg -version
ffprobe -version
```

Linux path note:

- `$HOME/Music` usually points to the current user's Music folder.
- If that folder does not exist, create it:

  ```bash
  mkdir -p "$HOME/Music"
  ```

## Alternative Python Install

This works on macOS, Windows, and Linux if Python and `pip` are installed:

```bash
python3 -m pip install -U "yt-dlp[default]"
```

On Windows, the Python command may be:

```powershell
py -m pip install -U "yt-dlp[default]"
```

You still need to install `ffmpeg` separately unless your package manager installed it with `yt-dlp`.

## Test A Generated Command

1. Open a YouTube video or SoundCloud track in Chrome.
2. Open the extension side panel.
3. Confirm the generated command includes the current media URL.
4. Click **Copy**.
5. Paste into your terminal.
6. Run it.

If you enabled a range from `0:31` to `2:00`, the command should include:

```bash
--download-sections '*0:31-2:00'
```

The same range control is available for SoundCloud commands.

If **Ignore playlists/lists** is enabled, the command should include:

```bash
--no-playlist
```

If you open a SoundCloud track, the command should use the SoundCloud default template and place the current SoundCloud URL into `{scurl}`.

## Privacy And Repository Safety

This repository should not contain secrets, tokens, API keys, cookies, browser profiles, download history, or personal absolute paths.

Current privacy notes:

- The extension reads the active tab URL only when its side panel is open.
- The extension only generates commands for supported YouTube and SoundCloud URLs.
- Saved settings are stored locally in Chrome extension storage.
- The extension does not upload data.
- The extension does not run `yt-dlp`.
