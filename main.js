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
    return app.status === "Beta" ? " beta" : "";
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
        const alt = app.name + " screenshot " + (index + 1) + " of " + screenshots.length;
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

  function renderDownloadAction(app) {
    const download = getDownloadState(app);
    const icon = '<svg class="download-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
      '<path d="M8 1.5v8m-3-3 3 3 3-3M2.5 10.5v3h11v-3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"/>' +
      '</svg>';

    if (!download.url) {
      return '<button class="download-button" type="button" disabled>' + icon + '<span>' + download.label + '</span></button>';
    }
    return '<a class="download-button" href="' + escapeAttribute(download.url) +
      '" target="_blank" rel="noopener noreferrer" aria-label="Download ' + escapeAttribute(app.name) +
      ' from MediaFire (opens in a new tab)">' + icon + '<span>Download</span>' +
      '<span class="download-external" aria-hidden="true">↗</span></a>';
  }

  function renderCatalog() {
    const catalog = document.querySelector("#app-catalog");
    if (!catalog) return;
    catalog.innerHTML = Object.keys(apps).map((key) => {
      const app = apps[key];
      const releaseNotes = app.releaseNotes || "Release notes to be added.";
      return '<article class="app-card">' +
        '<div class="app-card-top">' +
          '<span class="app-card-icon ' + app.iconClass + '" aria-hidden="true">' + app.icon + '</span>' +
          '<div class="app-card-heading"><h3>' + app.name + '</h3><p>' + app.category + '</p></div>' +
          '<span class="status-badge' + getStatusClass(app) + '">' + app.status + '</span>' +
        '</div>' +
        '<p class="app-description">' + app.description + '</p>' +
        '<div class="app-meta"><span class="meta-chip">Version ' + app.version + '</span><span class="meta-chip">' + app.platform + '</span><span class="meta-chip">' + app.iconLabel + '</span>' +
          (app.packageName ? '<span class="meta-chip">Package ' + app.packageName + '</span>' : '') +
        '</div>' +
        '<h4 class="gallery-title">Screenshots</h4>' +
        renderScreenshots(app, false) +
        '<div class="feature-block"><h4 class="feature-title">Features</h4><p class="feature-placeholder">Feature details to be added.</p></div>' +
        '<div class="card-bottom"><span class="release-note">' + releaseNotes + '</span>' +
          renderDownloadAction(app) +
        '</div>' +
      '</article>';
    }).join("");
  }

  function renderTimeline() {
    const timeline = document.querySelector("#release-timeline");
    if (!timeline) return;
    const sortedApps = Object.keys(apps).map((key) => apps[key]).sort((a, b) => {
      if (!a.releaseDate && !b.releaseDate) return 0;
      if (!a.releaseDate) return 1;
      if (!b.releaseDate) return -1;
      return new Date(b.releaseDate) - new Date(a.releaseDate);
    });
    timeline.innerHTML = sortedApps.map((app) =>
      '<article class="timeline-item">' +
        '<span class="timeline-date">' + (app.releaseDate || "Release date to be added") + '</span>' +
        '<div><div class="timeline-app">' + app.name + '</div><span class="timeline-version">Version ' + app.version +
          ' · ' + (app.releaseNotes || "Update notes to be added.") + '</span></div>' +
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
    if (icon) {
      icon.textContent = app.icon;
      icon.classList.add(app.iconClass);
    }
    const category = document.querySelector("#detail-category");
    if (category) category.textContent = app.platform + " · " + app.category;
    const description = document.querySelector("#detail-description");
    if (description) description.textContent = app.description;
    const status = document.querySelector("#detail-status");
    if (status) {
      status.textContent = app.status;
      if (app.status === "Beta") status.classList.add("beta");
    }

    const meta = document.querySelector("#detail-meta");
    if (meta) {
      meta.innerHTML = '<span class="meta-chip">Version ' + app.version + '</span>' +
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
    }
    if (downloadNote) {
      if (downloadState.url) downloadNote.textContent = "Official APK download.";
      else if (downloadState.label === "Download unavailable") downloadNote.textContent = "The download link is currently unavailable.";
      else downloadNote.textContent = "APK file and download link will be added when available.";
    }

    const gallery = document.querySelector("#detail-gallery");
    if (gallery) gallery.innerHTML = renderScreenshots(app, true);
    const features = document.querySelector("#detail-features");
    if (features) features.textContent = app.features.length ? app.features.join(" · ") : "Feature details will be added when confirmed.";
    const notes = document.querySelector("#detail-notes");
    if (notes) notes.textContent = app.releaseNotes || "Release notes have not been provided yet.";
    const asideVersion = document.querySelector("#aside-version");
    if (asideVersion) asideVersion.textContent = app.version;
    const asideDate = document.querySelector("#aside-date");
    if (asideDate) asideDate.textContent = app.releaseDate || "Not provided";
    const asideSize = document.querySelector("#aside-size");
    if (asideSize) {
      const sizeRow = asideSize.closest("div");
      if (app.apkSize) asideSize.textContent = app.apkSize;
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

  renderCatalog();
  renderTimeline();
  renderDetails();
  initializeScreenshotGalleries();
}());
