(function () {
  "use strict";

  const apps = window.JENO_APPS || {};
  const yearNodes = document.querySelectorAll("[data-current-year]");
  yearNodes.forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  const menuToggle = document.querySelector(".menu-toggle");
  const primaryNav = document.querySelector("#primary-navigation");
  if (menuToggle && primaryNav) {
    function setMenuOpen(isOpen) {
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.querySelector(".sr-only").textContent = isOpen ? "Close navigation menu" : "Open navigation menu";
      primaryNav.classList.toggle("is-open", isOpen);
    }

    menuToggle.addEventListener("click", function () {
      setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
    });
    primaryNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenuOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 700) setMenuOpen(false);
    });
  }

  function getStatusClass(app) {
    if (app.status === "Beta") return " beta";
    if (app.status === "Coming Soon") return " coming-soon";
    return "";
  }

  function renderScreenshots(app, detail) {
    const screenshots = Array.isArray(app.screenshots) ? app.screenshots : [];
    const galleryId = "screenshot-track-" + app.slug + (detail ? "-detail" : "-card");
    const controls = screenshots.length > 1
      ? '<div class="screenshot-controls">' +
        '<button class="gallery-control" type="button" data-gallery-prev aria-label="Previous ' + escapeAttribute(app.name) +
        ' screenshots" aria-controls="' + galleryId + '" disabled><span aria-hidden="true">←</span></button>' +
        '<button class="gallery-control" type="button" data-gallery-next aria-label="Next ' + escapeAttribute(app.name) +
        ' screenshots" aria-controls="' + galleryId + '"><span aria-hidden="true">→</span></button>' +
        '</div>'
      : "";
    const content = screenshots.length
      ? '<ul class="screenshot-track" id="' + galleryId + '">' + screenshots.map((image, index) => {
        const description = app.screenshotAlt && app.screenshotAlt[image.filename];
        const alt = description || (app.name + " screenshot " + (index + 1) + " of " + screenshots.length);
        return '<li class="screenshot-slide"><button class="screenshot-preview" type="button" aria-label="Enlarge ' +
          escapeAttribute(alt) + '"><img src="' + escapeAttribute(image.src) + '" alt="' + escapeAttribute(alt) +
          '" loading="lazy" decoding="async"></button></li>';
      }).join("") + '</ul>'
      : '<p class="screenshot-empty">Screenshots will appear here when available.</p>';

    return '<div class="screenshot-gallery' + (detail ? " screenshot-gallery-detail" : "") +
      '" role="group" aria-label="' + escapeAttribute(app.name) + ' screenshot gallery" data-screenshot-gallery>' +
      '<div class="screenshot-gallery-head"><span class="screenshot-count">' + screenshots.length +
      (screenshots.length === 1 ? " screenshot" : " screenshots") + '</span>' + controls + '</div>' +
      content + '</div>';
  }

  function escapeAttribute(value) {
    return String(value).replace(/[&"<>']/g, function (character) {
      return { "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;", "'": "&#39;" }[character];
    });
  }

  function renderAppIcon(app, detail) {
    const size = detail ? 72 : 56;
    const className = detail ? "detail-icon" : "app-card-icon";
    if (!app.iconImage) {
      return '<span class="' + className + ' ' + escapeAttribute(app.iconClass) +
        '" aria-hidden="true">' + escapeAttribute(app.icon) + '</span>';
    }

    const image = '<img src="' + escapeAttribute(app.iconImage) + '" alt="' +
      escapeAttribute(app.iconAlt || (app.name + " app icon")) + '" width="' + size +
      '" height="' + size + '" decoding="async"' + (detail ? "" : ' loading="lazy"') + '>';
    if (app.slug === "swara") {
      return '<span class="' + className + ' swara app-icon-frame">' +
        image.replace("<img ", '<img class="app-icon-art" ') + '</span>';
    }
    return image.replace("<img ", '<img class="' + className + ' app-icon-complete" ');
  }

  const featureIconPaths = {
    library: '<path d="M3 4.5h10M3 8h10M3 11.5h6"/><path d="M12.5 10.5v4l3-2z"/>',
    scan: '<path d="M5 3.5H3.5V6M11 3.5h1.5V6M5 12.5H3.5V10M11 12.5h1.5V10"/><circle cx="8" cy="8" r="2"/>',
    browse: '<rect x="3" y="3" width="4" height="4" rx="1"/><rect x="9" y="3" width="4" height="4" rx="1"/><rect x="3" y="9" width="4" height="4" rx="1"/><rect x="9" y="9" width="4" height="4" rx="1"/>',
    search: '<circle cx="7" cy="7" r="4"/><path d="m10 10 3 3"/>',
    playlist: '<path d="M4 4h8M4 7h8M4 10h5"/><path d="M11 10.5v3l2.5-1.5z"/>',
    artwork: '<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1"/><path d="m3.5 11 3-3 2 2 1.5-1.5 3 3"/>',
    play: '<path d="M5 3.5v9l7-4.5z"/>',
    media: '<path d="M4 3.5v9l7-4.5z"/><path d="M13 4v8"/>',
    background: '<path d="M4 6a4 4 0 0 1 8 0c0 4 1.5 4 1.5 5h-11C2.5 11 4 10 4 6z"/><path d="M6.5 13h3"/>',
    queue: '<path d="M3 4h8M3 7h8M3 10h5"/><path d="M11 9.5v4l3-2z"/>',
    notification: '<path d="M4 6a4 4 0 0 1 8 0c0 4 1.5 4 1.5 5h-11C2.5 11 4 10 4 6z"/><path d="M6.5 13h3"/>',
    theme: '<circle cx="8" cy="8" r="5"/><path d="M8 3v10M8 3a5 5 0 0 1 0 10"/>',
    palette: '<path d="M8 2.5a5.5 5.5 0 1 0 0 11h1a1.5 1.5 0 0 0 1.1-2.5l-.5-.5a1 1 0 0 1 .7-1.7H12A2.5 2.5 0 0 0 14.5 6C14.5 4 11.6 2.5 8 2.5Z"/><circle cx="5.5" cy="6" r=".6"/><circle cx="8" cy="4.8" r=".6"/><circle cx="10.5" cy="6" r=".6"/>',
    lyrics: '<path d="M4 3.5v7.2a2 2 0 1 1-1.5-1.9V5l8-2v5.7a2 2 0 1 1-1.5-1.9V3.8z"/>',
    equalizer: '<path d="M4 3v10M8 3v10M12 3v10"/><path d="M2.5 6h3M6.5 10h3M10.5 5h3"/>',
    timer: '<circle cx="8" cy="8.5" r="5"/><path d="M8 5.5v3l2 1M6.5 2h3"/>',
    backup: '<path d="M4 11.5h8a2 2 0 0 0 .2-4A4.2 4.2 0 0 0 4.5 6a2.8 2.8 0 0 0-.5 5.5Z"/><path d="M8 8v5m-2-2 2 2 2-2"/>',
    stream: '<path d="M3 8h2l1.5-4 3 8L11 8h2"/>',
    link: '<path d="m6.5 10 4-4M5.5 6.5l-1 1a2.5 2.5 0 0 0 3.5 3.5l1-1m1.5-2.5 1-1A2.5 2.5 0 0 0 8 4l-1 1"/>',
    device: '<rect x="4" y="2.5" width="8" height="11" rx="1.5"/><path d="M7 11h2"/>',
    "now-playing": '<rect x="3" y="3" width="10" height="10" rx="1.5"/><path d="M6 10V6l4-1v4a1.5 1.5 0 1 1-1-1.4"/>',
    tune: '<path d="M3 4h10M3 8h10M3 12h10"/><circle cx="6" cy="4" r="1.2"/><circle cx="10" cy="8" r="1.2"/><circle cx="7" cy="12" r="1.2"/>',
    mix: '<path d="M3 4h1.5c2.5 0 3 8 5.5 8H13"/><path d="m10.5 9.5 2.5 2.5-2.5 2.5M3 12h1.5c.8 0 1.4-.8 2-1.8M9 5.8c.4-1 1-1.8 2-1.8H13"/><path d="m10.5 1.5 2.5 2.5-2.5 2.5"/>',
    download: '<path d="M8 2.5v7m-2.5-2.5L8 9.5l2.5-2.5M3 10.5v3h10v-3"/>',
    settings: '<path d="M3 4h10M3 8h10M3 12h10"/><circle cx="6" cy="4" r="1.2"/><circle cx="10" cy="8" r="1.2"/><circle cx="7" cy="12" r="1.2"/>',
    performance: '<path d="M3 11a5 5 0 1 1 10 0"/><path d="m8 8 2.5-2M5 11h6"/>',
    cloud: '<path d="M4 11.5h8a2 2 0 0 0 .2-4A4.2 4.2 0 0 0 4.5 6a2.8 2.8 0 0 0-.5 5.5Z"/>',
    "playlist-import": '<path d="M3 4h7M3 7h7M3 10h4"/><path d="M10 10v4m-2-2 2 2 2-2"/>'
  };

  function renderFeatureIcon(name) {
    const paths = featureIconPaths[name] || featureIconPaths.library;
    return '<span class="feature-icon" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
      paths + '</svg></span>';
  }

  function renderFeatureHighlights(app, detail) {
    const highlights = Array.isArray(app.featureHighlights) ? app.featureHighlights : [];
    if (!highlights.length) return "";
    const items = highlights.map((highlight) =>
      '<li class="feature-highlight">' + renderFeatureIcon(highlight.icon) +
        '<span>' + escapeAttribute(highlight.title) + '</span></li>'
    ).join("");

    if (!detail) return '<ul class="feature-highlights feature-highlights-compact">' + items + '</ul>';
    const planned = app.status === "Coming Soon";
    return '<section class="feature-highlight-section" aria-labelledby="detail-highlights-title">' +
      '<div class="feature-highlight-heading"><div><p class="feature-overline">' +
        (planned ? "Planned for version " + escapeAttribute(app.version) : "Version " + escapeAttribute(app.version)) +
        '</p><h2 id="detail-highlights-title">' + (planned ? "Planned highlights" : "Feature highlights") + '</h2></div>' +
        '<p>' + (planned
          ? "These capabilities are planned for Jeno Music's upcoming release."
          : "A quick look at what makes Swara's beta music experience distinct.") + '</p></div>' +
      '<ul class="feature-highlights">' + items + '</ul></section>';
  }

  function renderFeatureCategories(app) {
    const categories = Array.isArray(app.features) ? app.features : [];
    if (!categories.length) return '<p class="feature-empty">Feature details will be added when confirmed.</p>';
    return '<div class="feature-categories">' + categories.map((category) =>
      '<article class="feature-category" aria-labelledby="feature-category-' + escapeAttribute(app.slug) + '-' +
        escapeAttribute(category.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")) + '">' +
        '<h3 class="feature-category-heading" id="feature-category-' + escapeAttribute(app.slug) + '-' +
          escapeAttribute(category.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")) + '">' +
          renderFeatureIcon(category.icon) + '<span>' + escapeAttribute(category.category) + '</span></h3>' +
        '<ul class="feature-items">' + category.items.map((item) =>
          '<li class="feature-item">' + renderFeatureIcon(item.icon) +
            '<div><h4>' + escapeAttribute(item.title) + '</h4><p>' + escapeAttribute(item.description) + '</p></div></li>'
        ).join("") +         '</ul></article>'
    ).join("") + '</div>';
  }

  function getDownloadState(app) {
    const url = app.downloadUrl;
    if (!url) return { label: "Coming Soon" };
    if (!/^https:\/\/(?:www\.)?mediafire\.com\/[^\s]+$/i.test(url)) {
      console.error("Invalid MediaFire download URL configured for " + app.name + ".");
      return { label: "Download unavailable" };
    }
    if (Object.keys(apps).some((key) => apps[key] !== app && apps[key].downloadUrl === url)) {
      console.error("Duplicate MediaFire download URL configured for " + app.name + ".");
      return { label: "Download unavailable" };
    }
    return { url: url };
  }

  function renderCatalog() {
    const catalog = document.querySelector("#app-catalog");
    if (!catalog) return;
    catalog.innerHTML = Object.keys(apps).map((key) => {
      const app = apps[key];
      const releaseNotes = app.releaseNotes ||
        (app.status === "Coming Soon" ? "Planned for a future release." : "Release notes not provided.");
      return '<article class="app-card">' +
        '<div class="app-card-top">' +
          renderAppIcon(app, false) +
          '<div class="app-card-heading"><h3>' + app.name + '</h3><p>' + app.category + '</p></div>' +
          '<span class="status-badge' + getStatusClass(app) + '">' + app.status + '</span>' +
        '</div>' +
        '<p class="app-description">' + app.description + '</p>' +
        '<div class="app-meta"><span class="meta-chip">' + (app.status === "Coming Soon" ? "Planned version " : "Version ") + app.version + '</span><span class="meta-chip">' + app.platform + '</span><span class="meta-chip">' + app.iconLabel + '</span>' +
          (app.packageName ? '<span class="meta-chip">Package ' + app.packageName + '</span>' : '') +
        '</div>' +
        '<h4 class="gallery-title">Screenshots</h4>' +
        renderScreenshots(app, false) +
        '<div class="feature-block"><h4 class="feature-title">' + (app.status === "Coming Soon" ? "Planned highlights" : "Highlights") + '</h4>' +
          renderFeatureHighlights(app, false) + '</div>' +
        '<div class="card-bottom"><span class="release-note">' + escapeAttribute(releaseNotes) + '</span>' +
          '<div class="card-actions"><a class="app-details-link" href="/apps/' + escapeAttribute(app.slug) + '/">Explore App <span aria-hidden="true">↗</span></a>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  function renderTimeline() {
    const timeline = document.querySelector("#release-timeline");
    if (!timeline) return;
    const sortedApps = Object.keys(apps).map((key) => apps[key])
      .filter((app) => app.releaseDate || app.releaseNotes)
      .sort((a, b) => {
      if (!a.releaseDate && !b.releaseDate) return 0;
      if (!a.releaseDate) return 1;
      if (!b.releaseDate) return -1;
      return new Date(b.releaseDate) - new Date(a.releaseDate);
    });
    if (!sortedApps.length) {
      timeline.innerHTML =
        '<div class="updates-empty">' +
          '<span class="updates-empty-mark" aria-hidden="true">↗</span>' +
          '<div><h3>Updates coming soon</h3>' +
          '<p>Confirmed release notes will appear here when available.</p></div>' +
        '</div>';
      return;
    }
    timeline.innerHTML = sortedApps.map((app) =>
      '<article class="timeline-item">' +
        '<span class="timeline-date">' + (app.releaseDate || "Date not provided") + '</span>' +
        '<div><div class="timeline-app">' + app.name + '</div><span class="timeline-version">Version ' + app.version +
          ' · ' + (app.releaseNotes || "Release notes not provided.") + '</span></div>' +
        '<span class="timeline-type' + getStatusClass(app) + '">' + app.releaseType + '</span>' +
      '</article>'
    ).join("");
  }

  function renderDetails() {
    const page = document.querySelector("[data-app-detail]");
    if (!page) return;
    const app = apps[page.dataset.appDetail];
    if (!app) {
      document.title = "App not found — Jeno Apps";
      return;
    }

    document.title = app.name + " — Jeno Apps";
    const title = document.querySelector("#detail-title");
    if (title) title.textContent = app.name;
    const icon = document.querySelector("#detail-icon");
    if (icon) icon.outerHTML = renderAppIcon(app, true);
    const category = document.querySelector("#detail-category");
    if (category) category.textContent = app.platform + " · " + app.category;
    const description = document.querySelector("#detail-description");
    if (description) description.textContent = app.description;
    const status = document.querySelector("#detail-status");
    if (status) {
      status.textContent = app.status;
      status.classList.toggle("beta", app.status === "Beta");
      status.classList.toggle("coming-soon", app.status === "Coming Soon");
    }

    const meta = document.querySelector("#detail-meta");
    if (meta) {
      meta.innerHTML = '<span class="meta-chip">' + (app.status === "Coming Soon" ? "Planned version " : "Version ") + app.version + '</span>' +
        '<span class="meta-chip">' + app.platform + '</span>' +
        '<span class="meta-chip">' + app.iconLabel + '</span>' +
        (app.packageName ? '<span class="meta-chip">Package ' + app.packageName + '</span>' : '');
    }

    const download = document.querySelector("#download-apk");
    const downloadNote = document.querySelector("#download-note");
    const downloadState = getDownloadState(app);
    if (download && downloadState.url) {
      const link = document.createElement("a");
      link.className = download.className;
      link.id = download.id;
      link.href = downloadState.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.innerHTML = download.innerHTML;
      link.setAttribute("aria-describedby", "download-note");
      link.setAttribute("aria-label", "Download " + app.name + " APK from MediaFire (opens in a new tab)");
      download.replaceWith(link);
    } else if (download) {
      download.disabled = true;
      download.setAttribute("aria-describedby", "download-note");
      const comingSoon = app.status === "Coming Soon";
      download.innerHTML = (comingSoon ? "Coming Soon" : downloadState.label) +
        ' <span aria-hidden="true">↓</span>';
    }
    if (downloadNote) {
      if (downloadState.url) downloadNote.textContent = "Official APK download.";
      else if (downloadState.label === "Download unavailable") downloadNote.textContent = "The download link is currently unavailable.";
      else if (app.status === "Coming Soon") downloadNote.textContent = "Jeno Music is planned for a future release. Download details will be shared when available.";
      else downloadNote.textContent = "APK file and download link will be added when available.";
    }

    const gallery = document.querySelector("#detail-gallery");
    if (gallery) gallery.innerHTML = renderScreenshots(app, true);
    const highlights = document.querySelector("#detail-highlights");
    if (highlights) highlights.innerHTML = renderFeatureHighlights(app, true);
    const features = document.querySelector("#detail-features");
    if (features) features.innerHTML = renderFeatureCategories(app);
    const notes = document.querySelector("#detail-notes");
    if (notes) notes.textContent = app.releaseNotes || "Release notes have not been provided yet.";
    const asideVersion = document.querySelector("#aside-version");
    if (asideVersion) asideVersion.textContent = app.status === "Coming Soon" ? "Planned " + app.version : app.version;
    const asideDate = document.querySelector("#aside-date");
    if (asideDate) {
      const dateRow = asideDate.closest("div");
      if (app.releaseDate) {
        asideDate.textContent = app.releaseDate;
        if (dateRow) dateRow.hidden = false;
      }
      else if (dateRow) dateRow.hidden = true;
    }
    const asideSize = document.querySelector("#aside-size");
    if (asideSize) {
      const sizeRow = asideSize.closest("div");
      if (app.apkSize) {
        asideSize.textContent = app.apkSize;
        if (sizeRow) sizeRow.hidden = false;
      }
      else if (sizeRow) sizeRow.hidden = true;
    }
    const asidePackage = document.querySelector("#aside-package");
    if (asidePackage) {
      const packageRow = asidePackage.closest("div");
      if (app.packageName) asidePackage.textContent = app.packageName;
      else if (packageRow) packageRow.hidden = true;
    }
  }

  function createScreenshotLightbox() {
    const dialog = document.createElement("dialog");
    dialog.className = "screenshot-lightbox";
    dialog.setAttribute("aria-label", "Application screenshot preview");
    dialog.innerHTML =
      '<div class="lightbox-header">' +
        '<p class="lightbox-caption" id="lightbox-caption"></p>' +
        '<button class="lightbox-close" type="button" aria-label="Close screenshot preview"><span aria-hidden="true">×</span></button>' +
      '</div>' +
      '<div class="lightbox-stage">' +
        '<button class="lightbox-control" type="button" data-lightbox-prev aria-label="Previous screenshot"><span aria-hidden="true">←</span></button>' +
        '<img class="lightbox-image" alt="" hidden>' +
        '<button class="lightbox-control" type="button" data-lightbox-next aria-label="Next screenshot"><span aria-hidden="true">→</span></button>' +
      '</div>' +
      '<p class="lightbox-error" hidden>Screenshot unavailable.</p>';
    document.body.appendChild(dialog);
    return dialog;
  }

  function initializeScreenshotGalleries() {
    const galleries = document.querySelectorAll("[data-screenshot-gallery]");
    if (!galleries.length) return;

    const dialog = createScreenshotLightbox();
    const dialogImage = dialog.querySelector(".lightbox-image");
    const dialogCaption = dialog.querySelector(".lightbox-caption");
    const dialogError = dialog.querySelector(".lightbox-error");
    const closeButton = dialog.querySelector(".lightbox-close");
    const previousButton = dialog.querySelector("[data-lightbox-prev]");
    const nextButton = dialog.querySelector("[data-lightbox-next]");
    let activeSlides = [];
    let activeIndex = 0;
    let returnFocus = null;

    function updateGalleryControls(gallery) {
      const track = gallery.querySelector(".screenshot-track");
      if (!track) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      const previous = gallery.querySelector("[data-gallery-prev]");
      const next = gallery.querySelector("[data-gallery-next]");
      const controls = gallery.querySelector(".screenshot-controls");
      if (controls) controls.hidden = maxScroll <= 1;
      if (previous) previous.disabled = maxScroll <= 1 || track.scrollLeft <= 1;
      if (next) next.disabled = maxScroll <= 1 || track.scrollLeft >= maxScroll - 1;
    }

    function moveGallery(gallery, direction) {
      const track = gallery.querySelector(".screenshot-track");
      if (!track) return;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollBy({
        left: direction * Math.max(track.clientWidth * 0.8, 120),
        behavior: reducedMotion ? "instant" : "smooth"
      });
    }

    function updateLightbox() {
      const slide = activeSlides[activeIndex];
      if (!slide) return;
      const image = slide.querySelector("img");
      dialogImage.src = image.currentSrc || image.src;
      dialogImage.alt = image.alt;
      dialogImage.hidden = false;
      dialogError.hidden = true;
      dialogCaption.textContent = image.alt;
      previousButton.disabled = activeIndex <= 0;
      nextButton.disabled = activeIndex >= activeSlides.length - 1;
    }

    galleries.forEach((gallery) => {
      const track = gallery.querySelector(".screenshot-track");
      const previous = gallery.querySelector("[data-gallery-prev]");
      const next = gallery.querySelector("[data-gallery-next]");
      if (!track) return;

      if (previous) previous.addEventListener("click", () => moveGallery(gallery, -1));
      if (next) next.addEventListener("click", () => moveGallery(gallery, 1));
      track.addEventListener("scroll", () => updateGalleryControls(gallery), { passive: true });
      track.addEventListener("keydown", (event) => {
        if (!event.target.closest(".screenshot-preview")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          moveGallery(gallery, event.key === "ArrowRight" ? 1 : -1);
        }
      });
      track.querySelectorAll("img").forEach((image) => {
        image.addEventListener("error", () => {
          const slide = image.closest(".screenshot-slide");
          if (slide) slide.remove();
          const count = track.querySelectorAll(".screenshot-slide").length;
          const countLabel = gallery.querySelector(".screenshot-count");
          countLabel.textContent = count + (count === 1 ? " screenshot" : " screenshots");
          if (!count) {
            const empty = document.createElement("p");
            empty.className = "screenshot-empty";
            empty.textContent = "Screenshots will appear here when available.";
            track.replaceWith(empty);
            const controls = gallery.querySelector(".screenshot-controls");
            if (controls) controls.remove();
          } else {
            updateGalleryControls(gallery);
          }
        }, { once: true });
      });
      updateGalleryControls(gallery);
    });
    window.addEventListener("resize", () => {
      galleries.forEach(updateGalleryControls);
    });

    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dialog.close();
      } else if (event.key === "ArrowLeft" && activeIndex > 0) {
        event.preventDefault();
        activeIndex -= 1;
        updateLightbox();
      } else if (event.key === "ArrowRight" && activeIndex < activeSlides.length - 1) {
        event.preventDefault();
        activeIndex += 1;
        updateLightbox();
      }
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (returnFocus && returnFocus.isConnected) returnFocus.focus();
      activeSlides = [];
      returnFocus = null;
    });
    dialogImage.addEventListener("error", () => {
      dialogImage.hidden = true;
      dialogError.hidden = false;
    });
    closeButton.addEventListener("click", () => dialog.close());
    previousButton.addEventListener("click", () => {
      if (activeIndex > 0) {
        activeIndex -= 1;
        updateLightbox();
      }
    });
    nextButton.addEventListener("click", () => {
      if (activeIndex < activeSlides.length - 1) {
        activeIndex += 1;
        updateLightbox();
      }
    });
    document.addEventListener("click", (event) => {
      const preview = event.target.closest(".screenshot-preview");
      if (!preview || preview.disabled) return;
      const gallery = preview.closest("[data-screenshot-gallery]");
      if (!gallery) return;
      activeSlides = Array.from(gallery.querySelectorAll(".screenshot-slide"));
      activeIndex = activeSlides.findIndex((slide) => slide.contains(preview));
      if (activeIndex < 0) return;
      returnFocus = preview;
      updateLightbox();
      if (!dialog.open) dialog.showModal();
      closeButton.focus();
    });
  }

  function initializeMotionAndNavigation() {
    if (!("IntersectionObserver" in window)) return;

    const revealTargets = document.querySelectorAll(
      ".section-heading h2, .about-copy h2, .contact-inner h2, .detail-section h2, .detail-aside h2, .signature-block"
    );
    const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isReducedMotion && revealTargets.length) {
      document.documentElement.classList.add("has-motion-reveal");
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          const typewriter = entry.target.querySelector("[data-typewriter]");
          if (typewriter) {
            const output = typewriter.querySelector(".about-name-output");
            const characters = Array.from(typewriter.dataset.typewriter || "");
            if (output && characters.length) {
              typewriter.classList.add("is-typing");
              let index = 0;
              const typeNextCharacter = () => {
                output.textContent = characters.slice(0, ++index).join("");
                if (index < characters.length) {
                  window.setTimeout(typeNextCharacter, 72);
                  return;
                }
                typewriter.classList.remove("is-typing");
                typewriter.classList.add("is-typed");
                window.setTimeout(() => typewriter.classList.remove("is-typed"), 1600);
              };
              typeNextCharacter();
            }
          }
          observer.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
      revealTargets.forEach((target) => {
        target.classList.add(target.classList.contains("signature-block") ? "reveal-signature" : "reveal-heading");
        revealObserver.observe(target);
      });
    }

    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll('.primary-nav a[href^="#"]');
    if (!sections.length || !navLinks.length) return;
    const linksById = new Map(Array.from(navLinks, (link) => [link.hash.slice(1), link]));
    const sectionObserver = new IntersectionObserver((entries) => {
      const active = entries.filter((entry) => entry.isIntersecting)
        .sort((left, right) => left.boundingClientRect.top - right.boundingClientRect.top)[0];
      if (!active) return;
      navLinks.forEach((link) => {
        const isCurrent = link === linksById.get(active.target.id);
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-25% 0px -65% 0px", threshold: 0 });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  renderCatalog();
  renderTimeline();
  renderDetails();
  initializeScreenshotGalleries();
  initializeMotionAndNavigation();
}());
