const appDownloads = {
  jenoMusic: null,
  swara: "https://www.mediafire.com/file/iluu2s9w0e1mobe/Swara+0.9.9+(Beta).apk/file"
};

window.JENO_APPS = {
  "jeno-music": {
    name: "Jeno Music",
    slug: "jeno-music",
    packageName: "com.jeno.jenomusic",
    version: "1.0",
    platform: "Android",
    category: "Music Player",
    status: "Coming Soon",
    description: "A personalized Android music player planned for version 1.0, with a browsable local library, online song listening and flexible playback.",
    iconImage: "/assets/images/app-icons/jeno-music.jpeg",
    iconAlt: "Jeno Music original app icon",
    icon: "♫",
    iconClass: "jeno",
    iconLabel: "Original app icon",
    downloadUrl: appDownloads.jenoMusic,
    apkSize: null,
    releaseDate: null,
    releaseType: "Coming Soon",
    releaseNotes: null,
    screenshotAlt: {
      "Screenshot_20261209-171822.png": "Jeno Music home screen showing recently played tracks and favorites.",
      "Screenshot_20261209-171828.png": "Jeno Music Now Playing screen with album artwork, playback controls and queue or lyrics options.",
      "Screenshot_20261209-171855.png": "Jeno Music online music screen showing Jamendo and YouTube Music source tabs and trending tracks."
    },
    featureHighlights: [
      { icon: "library", title: "Personal Music Library" },
      { icon: "stream", title: "Online Song Listening" },
      { icon: "queue", title: "Personalized Playback" },
      { icon: "theme", title: "Custom Themes" },
      { icon: "lyrics", title: "Lyrics & Equalizer" }
    ],
    features: [
      {
        category: "Online Music",
        icon: "stream",
        items: [
          { icon: "stream", title: "Online song listening", description: "Listen to songs online." }
        ]
      },
      {
        category: "Music Library",
        icon: "library",
        items: [
          { icon: "scan", title: "Automatic local scanning", description: "Scan music stored on your Android device." },
          { icon: "browse", title: "Songs, albums, artists & folders", description: "Browse your collection in the way that suits you." },
          { icon: "search", title: "Search and sort", description: "Find tracks and sort your local library." },
          { icon: "playlist", title: "Favorites and playlists", description: "Keep favorite tracks close and build playlists." },
          { icon: "artwork", title: "Dynamic album artwork", description: "Bring album art into the library and listening view." }
        ]
      },
      {
        category: "Playback",
        icon: "play",
        items: [
          { icon: "media", title: "Android Media3 playback", description: "A smooth playback experience powered by Android Media3." },
          { icon: "background", title: "Background listening", description: "Keep music playing while using other apps." },
          { icon: "queue", title: "Queue, shuffle and repeat", description: "Manage what plays next and choose shuffle or repeat." },
          { icon: "notification", title: "System playback controls", description: "Use notification and lock-screen controls with audio focus handling." }
        ]
      },
      {
        category: "Personalization",
        icon: "theme",
        items: [
          { icon: "theme", title: "Four theme options", description: "Choose Light, Dark, AMOLED Black or System theme." },
          { icon: "palette", title: "Accent colors and player styles", description: "Adjust accent colors and choose from multiple player styles." },
          { icon: "artwork", title: "Artwork-focused Now Playing", description: "Make album artwork the focus of the Now Playing screen." }
        ]
      },
      {
        category: "Audio, Lyrics & Backup",
        icon: "equalizer",
        items: [
          { icon: "equalizer", title: "Built-in equalizer", description: "Shape your listening sound with the built-in equalizer." },
          { icon: "timer", title: "Sleep timer", description: "Set a timer for your listening session." },
          { icon: "lyrics", title: "Synchronized lyrics", description: "Follow synchronized lyrics while listening." },
          { icon: "backup", title: "Manual app-data backup and restore", description: "Use Android's Storage Access Framework to back up and restore app data. Music files themselves are not included." }
        ]
      }
    ],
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
    description: "A beta Android music experience combining YouTube Music / InnerTube-based online listening with music stored on your device, synchronized lyrics and customizable audio.",
    iconImage: "/assets/images/app-icons/swara.jpeg",
    iconAlt: "Swara original golden emblem",
    icon: "♫",
    iconClass: "swara",
    iconLabel: "Original golden emblem",
    downloadUrl: appDownloads.swara,
    apkSize: null,
    releaseDate: null,
    releaseType: "Beta",
    releaseNotes: null,
    screenshotAlt: {
      "Screenshot_20261209-165721.png": "Swara home screen showing Daily Mixes and recently played music.",
      "Screenshot_20261209-165729.png": "Swara Friends screen showing a chat and a friend's recent listening activity.",
      "Screenshot_20261209-170033.png": "Swara Now Playing screen showing synchronized Sinhala lyrics and playback controls."
    },
    featureHighlights: [
      { icon: "stream", title: "Online + Offline Music" },
      { icon: "lyrics", title: "Synchronized Lyrics" },
      { icon: "equalizer", title: "10-Band Audio EQ" },
      { icon: "mix", title: "Daily & Mood Mixes" }
    ],
    features: [
      {
        category: "Online Music",
        icon: "stream",
        items: [
          { icon: "stream", title: "YouTube Music / InnerTube-based listening", description: "Online streaming functionality based on YouTube Music / InnerTube. Swara is not an official YouTube Music application." },
          { icon: "search", title: "Music discovery", description: "Discover music for online listening." },
          { icon: "link", title: "YouTube URL deep links", description: "Open supported YouTube URLs in Swara." }
        ]
      },
      {
        category: "Local Music",
        icon: "device",
        items: [
          { icon: "scan", title: "Scan music on your device", description: "Scan and index music stored locally on your Android device." },
          { icon: "library", title: "Local playback and library", description: "Play and manage your on-device music library." }
        ]
      },
      {
        category: "Lyrics",
        icon: "lyrics",
        items: [
          { icon: "lyrics", title: "Multi-provider synchronized lyrics", description: "View synchronized lyrics sourced through multiple lyrics providers." },
          { icon: "now-playing", title: "Lyrics in Now Playing", description: "Follow lyrics in Now Playing or switch to the dedicated Lyrics mode." }
        ]
      },
      {
        category: "Advanced Audio",
        icon: "equalizer",
        items: [
          { icon: "equalizer", title: "Custom 10-band DSP equalizer", description: "Adjust sound with Swara's custom 10-band DSP equalizer." },
          { icon: "tune", title: "Audio customization", description: "Customize the listening experience with audio controls." }
        ]
      },
      {
        category: "Downloads & Mixes",
        icon: "mix",
        items: [
          { icon: "download", title: "Offline music downloads", description: "Download music for offline listening." },
          { icon: "mix", title: "Daily and mood-based mixes", description: "Explore Daily Mixes and mixes organized around moods." }
        ]
      },
      {
        category: "Personalization & Settings",
        icon: "settings",
        items: [
          { icon: "performance", title: "Lite Mode", description: "Choose Lite Mode for performance-conscious devices." },
          { icon: "theme", title: "Pure Black theme", description: "Use the Pure Black display mode." },
          { icon: "now-playing", title: "Cover, Lyrics and Queue modes", description: "Choose a Now Playing view for cover art, lyrics or the playback queue." },
          { icon: "timer", title: "Sleep timer", description: "Set a timer for your listening session." }
        ]
      },
      {
        category: "Account & Imports",
        icon: "cloud",
        items: [
          { icon: "cloud", title: "Cloud account synchronization", description: "Synchronize your account through Swara's cloud sync feature." },
          { icon: "playlist-import", title: "Spotify playlist import", description: "Import playlists using Swara's Spotify playlist import dialog; this does not provide direct Spotify playback." }
        ]
      }
    ],
    screenshots: (window.JENO_SCREENSHOTS && window.JENO_SCREENSHOTS.swara) || []
  }
};
