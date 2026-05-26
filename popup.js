const storageKeys = {
  commandTemplate: "commandTemplate",
  downloadPath: "downloadPath",
  ignorePlaylists: "ignorePlaylists",
  soundCloudCommandTemplate: "soundCloudCommandTemplate"
};

const defaultDownloadPath = "$HOME/Music";
const defaultIgnorePlaylists = true;
const supportedPlatforms = {
  soundCloud: "soundCloud",
  youTube: "youTube"
};

const defaultYouTubeCommandTemplate = `yt-dlp {url} \\
  {range} \\
  {playlist} \\
  -f "ba[ext=m4a]" \\
  --embed-metadata \\
  --embed-thumbnail \\
  -o "{downloadPath}/Jellyfin_YouTube/%(uploader)s/%(title)s.%(ext)s"`;

const defaultSoundCloudCommandTemplate = `yt-dlp '{scurl}' \\
  {range} \\
  -x \\
  --audio-format mp3 \\
  --audio-quality 0 \\
  --embed-metadata \\
  --embed-thumbnail \\
  -o "$HOME/Music/Jellyfin_SoundCloud/%(title)s.%(ext)s"`;

const currentUrlInput = document.getElementById("currentUrl");
const downloadPathInput = document.getElementById("downloadPath");
const rangeEnabledInput = document.getElementById("rangeEnabled");
const rangeGroup = document.querySelector(".rangeGroup");
const rangeInputs = document.getElementById("rangeInputs");
const rangeStartInput = document.getElementById("rangeStart");
const rangeEndInput = document.getElementById("rangeEnd");
const ignorePlaylistsInput = document.getElementById("ignorePlaylists");
const playlistGroup = document.querySelector(".optionGroup");
const commandTemplateInput = document.getElementById("commandTemplate");
const templateHint = document.getElementById("templateHint");
const generatedCommandInput = document.getElementById("generatedCommand");
const copyButton = document.getElementById("copyButton");
const resetButton = document.getElementById("resetButton");
const pageStatus = document.getElementById("pageStatus");
const messageText = document.getElementById("messageText");

let activeUrl = "";
let activePlatform = "";
let savedSettings = {};

document.addEventListener("DOMContentLoaded", initializePopup);
downloadPathInput.addEventListener("input", handleSettingsInput);
commandTemplateInput.addEventListener("input", handleSettingsInput);
rangeEnabledInput.addEventListener("change", handleRangeToggle);
rangeStartInput.addEventListener("input", renderGeneratedCommand);
rangeEndInput.addEventListener("input", renderGeneratedCommand);
ignorePlaylistsInput.addEventListener("change", handlePlaylistToggle);
copyButton.addEventListener("click", copyGeneratedCommand);
resetButton.addEventListener("click", resetSettings);

async function initializePopup() {
  savedSettings = await getSavedSettings();
  downloadPathInput.value = savedSettings.downloadPath;
  ignorePlaylistsInput.checked = savedSettings.ignorePlaylists;
  updateSwitchLabel(ignorePlaylistsInput);

  activeUrl = await getActiveTabUrl();
  activePlatform = getSupportedPlatform(activeUrl);
  commandTemplateInput.value = getCurrentCommandTemplate();

  updatePageState();
  renderGeneratedCommand();
  watchActiveTabChanges();
}

function getSavedSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      {
        [storageKeys.commandTemplate]: defaultYouTubeCommandTemplate,
        [storageKeys.downloadPath]: defaultDownloadPath,
        [storageKeys.ignorePlaylists]: defaultIgnorePlaylists,
        [storageKeys.soundCloudCommandTemplate]: defaultSoundCloudCommandTemplate
      },
      (items) => {
        resolve({
          commandTemplate: items[storageKeys.commandTemplate],
          downloadPath: items[storageKeys.downloadPath],
          ignorePlaylists: items[storageKeys.ignorePlaylists],
          soundCloudCommandTemplate: items[storageKeys.soundCloudCommandTemplate]
        });
      }
    );
  });
}

async function getActiveTabUrl() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.url || "";
}

function getSupportedPlatform(url) {
  try {
    const parsedUrl = new URL(url);
    const hostName = parsedUrl.hostname.toLowerCase();

    if (hostName === "youtu.be" || hostName === "youtube.com" || hostName.endsWith(".youtube.com")) {
      return supportedPlatforms.youTube;
    }

    if (hostName === "soundcloud.com" || hostName.endsWith(".soundcloud.com")) {
      return supportedPlatforms.soundCloud;
    }

    return "";
  } catch {
    return "";
  }
}

function updatePageState() {
  const hasSupportedPlatform = Boolean(activePlatform);

  pageStatus.classList.toggle("isReady", hasSupportedPlatform);
  pageStatus.classList.toggle("isBlocked", !hasSupportedPlatform);
  pageStatus.textContent = getPlatformLabel();
  copyButton.disabled = !hasSupportedPlatform;
  currentUrlInput.value = hasSupportedPlatform ? activeUrl : "Not a supported page";
  rangeGroup.hidden = !hasSupportedPlatform;
  playlistGroup.hidden = activePlatform !== supportedPlatforms.youTube;
  downloadPathInput.disabled = activePlatform === supportedPlatforms.soundCloud;
  templateHint.textContent = activePlatform === supportedPlatforms.soundCloud
    ? "{scurl} {range}"
    : "{url} {downloadPath} {range} {playlist}";

  if (!hasSupportedPlatform) {
    setMessage("Open a YouTube or SoundCloud page to generate a command.");
    return;
  }

  setMessage("Settings save automatically.");
}

function handleSettingsInput() {
  updateSavedCommandTemplate();
  renderGeneratedCommand();
  saveSettings();
}

function handleRangeToggle() {
  rangeInputs.hidden = !rangeEnabledInput.checked;
  updateSwitchLabel(rangeEnabledInput);

  if (rangeEnabledInput.checked) {
    rangeStartInput.value = rangeStartInput.value || "0:00";
    rangeEndInput.value = "";
  }

  renderGeneratedCommand();
}

function handlePlaylistToggle() {
  updateSwitchLabel(ignorePlaylistsInput);
  renderGeneratedCommand();
  saveSettings();
}

function renderGeneratedCommand() {
  if (!activePlatform) {
    generatedCommandInput.value = "";
    return;
  }

  const commandTemplate = commandTemplateInput.value || getDefaultCommandTemplate();
  const downloadPath = downloadPathInput.value || defaultDownloadPath;
  const rangeCommand = getRangeCommand();
  const playlistCommand = getPlaylistCommand();
  const commandWithPlaceholders = commandTemplate
    .replaceAll("{url}", shellQuote(activeUrl))
    .replaceAll("{scurl}", activeUrl)
    .replaceAll("{downloadPath}", downloadPath)
    .replaceAll("{range}", rangeCommand)
    .replaceAll("{playlist}", playlistCommand);

  if (activePlatform !== supportedPlatforms.soundCloud) {
    generatedCommandInput.value = cleanCommand(
      appendMissingOptionalCommands(commandTemplate, commandWithPlaceholders, {
        range: rangeCommand,
        playlist: playlistCommand
      })
    );
    return;
  }

  generatedCommandInput.value = cleanCommand(
    appendMissingOptionalCommands(commandTemplate, commandWithPlaceholders, {
      range: rangeCommand
    })
  );
}

function saveSettings() {
  chrome.storage.local.set(
    {
      [storageKeys.commandTemplate]: savedSettings.commandTemplate || defaultYouTubeCommandTemplate,
      [storageKeys.downloadPath]: downloadPathInput.value,
      [storageKeys.ignorePlaylists]: ignorePlaylistsInput.checked,
      [storageKeys.soundCloudCommandTemplate]: savedSettings.soundCloudCommandTemplate || defaultSoundCloudCommandTemplate
    },
    () => {
      setMessage("Saved.");
    }
  );
}

async function copyGeneratedCommand() {
  if (!generatedCommandInput.value) {
    setMessage("No command to copy.");
    return;
  }

  try {
    await navigator.clipboard.writeText(generatedCommandInput.value);
    setMessage("Copied to clipboard.");
  } catch {
    setMessage("Copy failed. Select the command and copy it manually.");
  }
}

function resetSettings() {
  if (activePlatform === supportedPlatforms.soundCloud) {
    savedSettings.soundCloudCommandTemplate = defaultSoundCloudCommandTemplate;
    commandTemplateInput.value = defaultSoundCloudCommandTemplate;
  } else {
    downloadPathInput.value = defaultDownloadPath;
    savedSettings.commandTemplate = defaultYouTubeCommandTemplate;
    commandTemplateInput.value = defaultYouTubeCommandTemplate;
    ignorePlaylistsInput.checked = defaultIgnorePlaylists;
    updateSwitchLabel(ignorePlaylistsInput);
  }

  renderGeneratedCommand();
  saveSettings();
  setMessage("Defaults restored.");
}

function shellQuote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function setMessage(message) {
  messageText.textContent = message;
}

function getRangeCommand() {
  if (!rangeEnabledInput.checked) {
    return "";
  }

  const startTime = normalizeRangeTime(rangeStartInput.value) || "0:00";
  const endTime = normalizeRangeTime(rangeEndInput.value);
  return `--download-sections ${shellQuote(`*${startTime}-${endTime}`)}`;
}

function getPlaylistCommand() {
  return activePlatform === supportedPlatforms.youTube && ignorePlaylistsInput.checked ? "--no-playlist" : "";
}

function appendMissingOptionalCommands(commandTemplate, command, optionalCommands) {
  return Object.entries(optionalCommands).reduce(
    (currentCommand, [placeholderName, optionalCommand]) => {
      if (commandTemplate.includes(`{${placeholderName}}`) || !optionalCommand) {
        return currentCommand;
      }

      return `${currentCommand} ${optionalCommand}`;
    },
    command
  );
}

function updateSwitchLabel(input) {
  input.nextElementSibling.textContent = input.checked ? "On" : "Off";
}

function normalizeRangeTime(value) {
  return value.trim();
}

function cleanCommand(command) {
  return command
    .split("\n")
    .filter((line) => line.trim() !== "\\")
    .join("\n");
}

function watchActiveTabChanges() {
  chrome.tabs.onActivated.addListener(refreshActiveTabUrl);
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.url || changeInfo.status === "complete") {
      refreshActiveTabUrl();
    }
  });
}

async function refreshActiveTabUrl() {
  const previousPlatform = activePlatform;

  activeUrl = await getActiveTabUrl();
  activePlatform = getSupportedPlatform(activeUrl);

  if (activePlatform !== previousPlatform) {
    commandTemplateInput.value = getCurrentCommandTemplate();
  }

  updatePageState();
  renderGeneratedCommand();
}

function getCurrentCommandTemplate() {
  if (activePlatform === supportedPlatforms.soundCloud) {
    return savedSettings.soundCloudCommandTemplate || defaultSoundCloudCommandTemplate;
  }

  return savedSettings.commandTemplate || defaultYouTubeCommandTemplate;
}

function getDefaultCommandTemplate() {
  return activePlatform === supportedPlatforms.soundCloud
    ? defaultSoundCloudCommandTemplate
    : defaultYouTubeCommandTemplate;
}

function getPlatformLabel() {
  if (activePlatform === supportedPlatforms.youTube) {
    return "YouTube";
  }

  if (activePlatform === supportedPlatforms.soundCloud) {
    return "SoundCloud";
  }

  return "Unsupported";
}

function updateSavedCommandTemplate() {
  if (activePlatform === supportedPlatforms.soundCloud) {
    savedSettings.soundCloudCommandTemplate = commandTemplateInput.value;
    return;
  }

  savedSettings.commandTemplate = commandTemplateInput.value;
}
