const appDownloads = {
  jenoMusic: null,
  swara: "https://www.mediafire.com/file/iluu2s9w0e1mobe/Swara+0.9.9+(Beta).apk/file"
};

window.JENO_APPS = {
  "jeno-music": {
    name: "Jeno Music",
    slug: "jeno-music",
    version: "1.0",
    platform: "Android",
    category: "Music Player",
    status: "Coming Soon",
    description: "Jeno Music is an Android music player released under the Jeno Apps name. More details will be added as confirmed app information becomes available.",
    icon: "♫",
    iconClass: "jeno",
    iconLabel: "App icon pending",
    downloadUrl: appDownloads.jenoMusic,
    apkSize: null,
    releaseDate: null,
    releaseType: "Release",
    releaseNotes: null,
    features: [],
    screenshots: (window.JENO_SCREENSHOTS && window.JENO_SCREENSHOTS["jeno-music"]) || []
  },
  swara: {
    name: "Swara",
    slug: "swara",
    packageName: "com.swara.jenomusic",
    version: "0.9.9 Beta",
    platform: "Android",
    category: "Music Player",
    status: "Beta",
    description: "Swara is a separate Android music player currently in beta. Further product details will be published as they are confirmed.",
    icon: "♫",
    iconClass: "swara",
    iconLabel: "Golden emblem pending",
    downloadUrl: appDownloads.swara,
    apkSize: null,
    releaseDate: null,
    releaseType: "Beta",
    releaseNotes: null,
    features: [],
    screenshots: (window.JENO_SCREENSHOTS && window.JENO_SCREENSHOTS.swara) || []
  }
};
