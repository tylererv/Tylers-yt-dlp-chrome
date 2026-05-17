const storageKeys = {
  commandTemplate: "commandTemplate",
  downloadPath: "downloadPath"
};

const defaultDownloadPath = "$HOME/Music";

const defaultCommandTemplate = `yt-dlp {url} \\
  {range} \\
  -f "ba[ext=m4a]" \\
  --embed-metadata \\
  --embed-thumbnail \\
  -o "{downloadPath}/Jellyfin_YouTube/%(uploader)s/%(title)s.%(ext)s"`;

const currentUrlInput = document.getElementById("currentUrl");
const downloadPathInput = document.getElementById("downloadPath");
const rangeEnabledInput = document.getElementById("rangeEnabled");
const rangeInputs = document.getElementById("rangeInputs");
const rangeStartInput = document.getElementById("rangeStart");
const rangeEndInput = document.getElementById("rangeEnd");
const commandTemplateInput = document.getElementById("commandTemplate");
const generatedCommandInput = document.getElementById("generatedCommand");
const copyButton = document.getElementById("copyButton");
const resetButton = document.getElementById("resetButton");
const pageStatus = document.getElementById("pageStatus");
const messageText = document.getElementById("messageText");

let activeUrl = "";
let isYouTubePage = false;

document.addEventListener("DOMContentLoaded", initializePopup);
downloadPathInput.addEventListener("input", handleSettingsInput);
commandTemplateInput.addEventListener("input", handleSettingsInput);
rangeEnabledInput.addEventListener("change", handleRangeToggle);
rangeStartInput.addEventListener("input", renderGeneratedCommand);
rangeEndInput.addEventListener("input", renderGeneratedCommand);
copyButton.addEventListener("click", copyGeneratedCommand);
resetButton.addEventListener("click", resetSettings);

async function initializePopup() {
  const savedSettings = await getSavedSettings();
  downloadPathInput.value = savedSettings.downloadPath;
  commandTemplateInput.value = savedSettings.commandTemplate;

  activeUrl = await getActiveTabUrl();
  isYouTubePage = isAllowedYouTubeUrl(activeUrl);
  currentUrlInput.value = isYouTubePage ? activeUrl : "Not a YouTube page";

  updatePageState();
  renderGeneratedCommand();
  watchActiveTabChanges();
}

function getSavedSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      {
        [storageKeys.commandTemplate]: defaultCommandTemplate,
        [storageKeys.downloadPath]: defaultDownloadPath
      },
      (items) => {
        resolve({
          commandTemplate: items[storageKeys.commandTemplate],
          downloadPath: items[storageKeys.downloadPath]
        });
      }
    );
  });
}

async function getActiveTabUrl() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.url || "";
}

function isAllowedYouTubeUrl(url) {
  try {
    const parsedUrl = new URL(url);
    const hostName = parsedUrl.hostname.toLowerCase();
    return hostName === "youtu.be" || hostName === "youtube.com" || hostName.endsWith(".youtube.com");
  } catch {
    return false;
  }
}

function updatePageState() {
  pageStatus.classList.toggle("isReady", isYouTubePage);
  pageStatus.classList.toggle("isBlocked", !isYouTubePage);
  pageStatus.textContent = isYouTubePage ? "YouTube" : "Not YouTube";
  copyButton.disabled = !isYouTubePage;

  if (!isYouTubePage) {
    setMessage("Open a YouTube page to generate a command.");
    return;
  }

  setMessage("Settings save automatically.");
}

function handleSettingsInput() {
  renderGeneratedCommand();
  saveSettings();
}

function handleRangeToggle() {
  rangeInputs.hidden = !rangeEnabledInput.checked;
  rangeEnabledInput.nextElementSibling.textContent = rangeEnabledInput.checked ? "On" : "Off";

  if (rangeEnabledInput.checked) {
    rangeStartInput.value = rangeStartInput.value || "0:00";
    rangeEndInput.value = "";
  }

  renderGeneratedCommand();
}

function renderGeneratedCommand() {
  if (!isYouTubePage) {
    generatedCommandInput.value = "";
    return;
  }

  const commandTemplate = commandTemplateInput.value || defaultCommandTemplate;
  const downloadPath = downloadPathInput.value || defaultDownloadPath;
  const rangeCommand = getRangeCommand();
  const commandWithPlaceholders = commandTemplate
    .replaceAll("{url}", shellQuote(activeUrl))
    .replaceAll("{downloadPath}", downloadPath)
    .replaceAll("{range}", rangeCommand);

  generatedCommandInput.value = cleanCommand(
    commandTemplate.includes("{range}") || !rangeCommand
      ? commandWithPlaceholders
      : `${commandWithPlaceholders} ${rangeCommand}`
  );
}

function saveSettings() {
  chrome.storage.local.set(
    {
      [storageKeys.commandTemplate]: commandTemplateInput.value,
      [storageKeys.downloadPath]: downloadPathInput.value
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
  downloadPathInput.value = defaultDownloadPath;
  commandTemplateInput.value = defaultCommandTemplate;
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
  activeUrl = await getActiveTabUrl();
  isYouTubePage = isAllowedYouTubeUrl(activeUrl);
  currentUrlInput.value = isYouTubePage ? activeUrl : "Not a YouTube page";
  updatePageState();
  renderGeneratedCommand();
}
