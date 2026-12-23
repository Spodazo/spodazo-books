/**
 * Be Thou My Vision flipbook engine, parameterized for any uploaded PDF.
 * Reads window.FACSIMILE_FLIPBOOK = { title, pages, spreads, ratio, libraryUrl }.
 */
(function () {
  var cfg = window.FACSIMILE_FLIPBOOK || {};
  var PAGES = Array.isArray(cfg.pages) ? cfg.pages : [];
  var IMAGES = PAGES.length;
  var TOTAL = IMAGES;
  var RATIO = Number(cfg.ratio) > 0 ? Number(cfg.ratio) : 842.16 / 595.44;
  var SP = Array.isArray(cfg.spreads) && cfg.spreads.length ? cfg.spreads : [[0, 1]];
  var LAST = SP.length - 1;
  var LIBRARY = cfg.libraryUrl || "/";
  var PAGE_LINKS = cfg.pageLinks && typeof cfg.pageLinks === "object" ? cfg.pageLinks : {};
  var DESKTOP_PAGES = PAGES;
  var DESKTOP_SPREADS = SP;
  var DESKTOP_LINKS = PAGE_LINKS;
  var MOBILE_PAGES = Array.isArray(cfg.mobilePages) ? cfg.mobilePages : [];
  var MOBILE_SPREADS = Array.isArray(cfg.mobileSpreads) && cfg.mobileSpreads.length ? cfg.mobileSpreads : [[0, 1]];
  var MOBILE_LINKS = cfg.mobilePageLinks && typeof cfg.mobilePageLinks === "object" ? cfg.mobilePageLinks : {};
  var phoneEdition = false;

  function wantPhoneEdition(W, H) {
    return MOBILE_PAGES.length > 0 && Math.min(W, H) > 0 && Math.min(W, H) <= 520;
  }

  function usePhoneEdition(phone) {
    if (phone === phoneEdition) return;
    phoneEdition = phone;
    PAGES = phone ? MOBILE_PAGES : DESKTOP_PAGES;
    IMAGES = PAGES.length;
    TOTAL = IMAGES;
    SP = phone ? MOBILE_SPREADS : DESKTOP_SPREADS;
    LAST = SP.length - 1;
    PAGE_LINKS = phone ? MOBILE_LINKS : DESKTOP_LINKS;
    idx = 0;
    pg = 0;
  }
  var SING = cfg.singAlong && typeof cfg.singAlong === "object" ? cfg.singAlong : null;
  var VIDEO = cfg.video === true;

  var stage = document.getElementById("stage");
  var book = document.getElementById("book");
  var slotL = document.getElementById("slotL");
  var slotR = document.getElementById("slotR");
  var leaf = document.getElementById("leaf");
  var front = leaf.querySelector(".face.front");
  var back = leaf.querySelector(".face.back");
  var stackL = document.getElementById("stackL");
  var stackR = document.getElementById("stackR");
  var arrL = document.getElementById("arrL");
  var arrR = document.getElementById("arrR");
  var closeBtn = document.getElementById("closeBtn");

  Array.prototype.forEach.call(document.querySelectorAll(".page"), function (p) {
    var s = document.createElement("span");
    s.className = "again-label";
    s.textContent = "Read again";
    p.appendChild(s);
  });

  var single = false;
  var idx = 0;
  var pg = 0;
  var busy = false;
  var pw = 0;
  var ph = 0;
  var jumpPage = 0;
  // A song-list tap must stay on the cover leaf. Mobile Safari then synthesizes
  // a mouse click that was turning forward onto the lyrics leaf.
  var suppressTurns = false;
  var suppressTurnsUntil = 0;
  var landPage = 0;

  function turnsSuppressed() {
    return suppressTurns || Date.now() < suppressTurnsUntil;
  }
  var turnGen = 0;
  var turnAnims = [];
  var turnHalfTimer = 0;
  var held = false;

  var song = null;
  var songMuted = true;
  var songStarted = false;
  var songFollowTurn = false;
  var verselessSpreadKey = "";
  var verselessSpreadAt = 0;
  var songFollowPoll = null;
  var outroFollowPoll = null;
  var songEndedAt = 0;
  var soundBtn = document.getElementById("soundBtn");
  var videoClockMs = 0;
  var videoHoldUntil = 0;
  if (VIDEO) {
    document.documentElement.classList.add("rudolph-video");
    window.__rudolphVideoPhase = "loading";
    if (closeBtn) closeBtn.hidden = true;
    if (soundBtn) soundBtn.hidden = true;
  }

  function startRudolphSnow() {
    if (!SING || !stage || !book) return;
    var canvas = document.createElement("canvas");
    canvas.id = "rudolph-snow";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.zIndex = "1";
    stage.insertBefore(canvas, book);
    book.style.zIndex = "2";
    var ctx = canvas.getContext("2d");
    var flakes = [];
    var width = 0;
    var height = 0;
    function resize() {
      var rect = stage.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    var count = Math.max(36, Math.min(80, Math.round((width * height) / 14000) || 48));
    var i;
    for (i = 0; i < count; i++) {
      flakes.push({
        x: Math.random(),
        y: Math.random(),
        radius: 1.6 + Math.random() * 2.8,
        speed: 0.03 + Math.random() * 0.05,
        sway: 0.006 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.4,
      });
    }
    var last = performance.now();
    function fall(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!width || !height) resize();
      ctx.clearRect(0, 0, width, height);
      for (i = 0; i < flakes.length; i++) {
        var flake = flakes[i];
        flake.y += flake.speed * dt;
        flake.x += Math.sin(now / 1600 + flake.phase) * flake.sway * dt;
        if (flake.y > 1.04) {
          flake.y = -0.04;
          flake.x = Math.random();
        }
        if (flake.x < -0.04) flake.x = 1.04;
        if (flake.x > 1.04) flake.x = -0.04;
        ctx.beginPath();
        ctx.fillStyle = "rgba(255,255,255," + flake.alpha + ")";
        ctx.shadowColor = "rgba(255,255,255,0.85)";
        ctx.shadowBlur = flake.radius * 2.2;
        ctx.arc(flake.x * width, flake.y * height, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      requestAnimationFrame(fall);
    }
    requestAnimationFrame(fall);
  }
  startRudolphSnow();

  function songTimingSeconds(audio) {
    if (VIDEO) return videoClockMs / 1000;
    if (!audio) return 0;
    if (!audio.ended) return audio.currentTime;
    var frozen = audio.currentTime || 0;
    if (!songEndedAt) return frozen;
    return frozen + (Date.now() - songEndedAt) / 1000;
  }

  function disarmOutroFollowPoll() {
    if (!outroFollowPoll) return;
    clearInterval(outroFollowPoll);
    outroFollowPoll = null;
  }

  function armOutroFollowPoll() {
    if (VIDEO || outroFollowPoll || !SING || !song || !song.ended) return;
    outroFollowPoll = setInterval(function () {
      if (!song || !song.ended) {
        disarmOutroFollowPoll();
        return;
      }
      followSong();
      maybeFinishVideo();
      if (pdfPageForTime(songTimingSeconds(song)) >= TOTAL) disarmOutroFollowPoll();
    }, 350);
  }

  function maybeFinishVideo() {
    if (!VIDEO || videoHoldUntil || busy) return;
    if (!songStarted || !atLastPage()) return;
    videoHoldUntil = videoClockMs + 2500;
  }

  var videoMotions = [];

  function videoCurve(x1, y1, x2, y2, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var t = x;
    var i;
    for (i = 0; i < 8; i++) {
      var mt = 1 - t;
      var xEst = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t;
      var dx = 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
      if (Math.abs(dx) < 1e-6) break;
      t = Math.min(1, Math.max(0, t - (xEst - x) / dx));
    }
    var mt2 = 1 - t;
    return 3 * mt2 * mt2 * t * y1 + 3 * mt2 * t * t * y2 + t * t * t;
  }

  function videoSample(frames, u) {
    var i;
    var o0 = 0;
    var o1 = 1;
    var a = frames[0];
    var b = frames[frames.length - 1];
    function offsetOf(frame, index) {
      if (typeof frame.offset === "number") return frame.offset;
      if (frames.length < 2) return 0;
      return index / (frames.length - 1);
    }
    for (i = 0; i < frames.length - 1; i++) {
      o0 = offsetOf(frames[i], i);
      o1 = offsetOf(frames[i + 1], i + 1);
      if (u >= o0 && u <= o1) {
        a = frames[i];
        b = frames[i + 1];
        break;
      }
    }
    var span = o1 - o0;
    var t = span ? (u - o0) / span : 1;
    var out = {};
    if (a.transform || b.transform) {
      var angleA = /rotateY\(([-\d.]+)deg\)/.exec(a.transform || "");
      var angleB = /rotateY\(([-\d.]+)deg\)/.exec(b.transform || "");
      if (angleA && angleB) out.transform = rot(Number(angleA[1]) + (Number(angleB[1]) - Number(angleA[1])) * t);
      else out.transform = t < 1 ? a.transform : b.transform;
    }
    if (a.opacity != null || b.opacity != null) {
      var oa = a.opacity == null ? b.opacity : a.opacity;
      var ob = b.opacity == null ? a.opacity : b.opacity;
      if (span < 0.02 && Math.abs(oa - ob) > 0.5) out.opacity = t < 1 ? oa : ob;
      else out.opacity = oa + (ob - oa) * t;
    }
    if (a.width || b.width) {
      var wa = /([\d.]+)px/.exec(a.width || "");
      var wb = /([\d.]+)px/.exec(b.width || "");
      if (wa && wb) out.width = (Number(wa[1]) + (Number(wb[1]) - Number(wa[1])) * t) + "px";
    }
    return out;
  }

  function applyVideoMotion(motion) {
    var t = Math.min(1, Math.max(0, motion.elapsed / motion.duration));
    if (motion.reverse) t = 1 - t;
    var u = motion.curve ? motion.curve(t) : t;
    var sample = videoSample(motion.frames, u);
    if (sample.transform) motion.el.style.transform = sample.transform;
    if (sample.opacity != null) {
      motion.el.style.opacity = String(sample.opacity);
      motion.el.style.visibility = sample.opacity < 0.02 ? "hidden" : "visible";
    }
    if (sample.width) motion.el.style.width = sample.width;
  }

  function stepVideoMotions(ms) {
    var done = [];
    var i;
    for (i = 0; i < videoMotions.length; i++) {
      var motion = videoMotions[i];
      motion.elapsed += ms;
      if (motion.elapsed >= motion.duration) {
        motion.elapsed = motion.duration;
        applyVideoMotion(motion);
        done.push(motion);
      } else applyVideoMotion(motion);
    }
    for (i = 0; i < done.length; i++) {
      videoMotions = videoMotions.filter(function (motion) { return motion !== done[i]; });
      done[i].resolve();
    }
  }

  function videoAnimsPending() {
    return busy && !videoMotions.length;
  }

  function afterVideoPaint(value) {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () { resolve(value); });
    });
  }

  function waitForVideoStill() {
    return new Promise(function (resolve) {
      var spins = 0;
      function check() {
        spins += 1;
        if (videoHoldUntil && videoClockMs >= videoHoldUntil) window.__rudolphVideoPhase = "done";
        if (videoAnimsPending() && spins < 400) {
          setTimeout(check, 10);
          return;
        }
        afterVideoPaint(window.__rudolphVideoPhase).then(resolve);
      }
      setTimeout(check, 0);
    });
  }

  window.__rudolphVideoWarm = function () {
    var jobs = [];
    var n;
    for (n = 1; n <= IMAGES; n++) jobs.push(warm(n));
    return Promise.all(jobs);
  };

  window.__rudolphVideoAdvance = function (ms) {
    videoClockMs += ms;
    if (song) {
      song.currentTime = videoClockMs / 1000;
      if (!song.ended && SING && song.currentTime >= SING.duration) {
        song.ended = true;
        song.paused = false;
      }
    }
    stepVideoMotions(ms);
    followSong();
    maybeFinishVideo();
    return waitForVideoStill();
  };

  function songAudioUrl() {
    if (!SING) return "";
    var src = SING.audio;
    if (/^https?:\/\//i.test(src)) return src;
    try {
      return new URL(src, window.location.href).href;
    } catch (e) {
      return src;
    }
  }

  function cueForPdfPage(n) {
    if (!SING || n < SING.firstPage || n > SING.endPage) return NaN;
    return SING.cues[n - SING.firstPage];
  }

  function visiblePdfPages() {
    if (single) return [jumpPage || landPage || pg + 1];
    var pair = SP[idx] || [0, 0];
    return [pair[0], pair[1]].filter(function (n) { return n > 0 && n <= TOTAL; });
  }

  function maxVisiblePdfPage() {
    var pages = visiblePdfPages();
    return pages.length ? Math.max.apply(null, pages) : 0;
  }

  /** Left / earliest story leaf on a spread — used so audio does not jump to verse 2. */
  function storySyncPdfPage() {
    if (!SING) return 0;
    var story = visiblePdfPages().filter(function (n) { return n >= SING.firstPage; });
    return story.length ? Math.min.apply(null, story) : 0;
  }

  function storyMaxVisiblePdfPage() {
    if (!SING) return 0;
    var story = visiblePdfPages().filter(function (n) { return n >= SING.firstPage; });
    return story.length ? Math.max.apply(null, story) : 0;
  }

  /** Rewind anchor: left page until the right-hand verse has started (e.g. page 13 then page 14). */
  function storySyncAnchorPdfPage() {
    if (!SING) return 0;
    var story = visiblePdfPages().filter(function (n) { return n >= SING.firstPage; });
    if (!story.length) return 0;
    var minP = Math.min.apply(null, story);
    var maxP = Math.max.apply(null, story);
    if (minP === maxP) return minP;
    var cMax = cueForPdfPage(maxP);
    var t = song ? song.currentTime : 0;
    if (!isNaN(cMax) && t + 0.05 >= cMax) return maxP;
    return minP;
  }

  function pdfPageForTime(t) {
    if (!SING) return 0;
    var best = 0;
    var page;
    var c;
    var lead;
    for (page = SING.firstPage; page <= SING.endPage; page++) {
      c = cueForPdfPage(page);
      lead = Number(SING.turnLead) > 0 ? Number(SING.turnLead) : (page === SING.endPage ? 0 : 0.35);
      if (t + lead >= c) best = page;
    }
    var outro = SING.outroCues || [];
    for (var i = 0; i < outro.length; i++) {
      if (t >= outro[i][0]) best = Math.max(best, outro[i][1]);
    }
    return best;
  }

  function ensureSong() {
    if (!SING) return null;
    if (song) return song;
    if (VIDEO) {
      song = {
        currentTime: 0,
        paused: true,
        ended: false,
        muted: true,
        duration: SING.duration,
        readyState: 4,
        preload: "auto",
        play: function () {
          this.paused = false;
          return Promise.resolve();
        },
        pause: function () { this.paused = true; },
        addEventListener: function () {},
        setAttribute: function () {},
      };
      return song;
    }
    song = new Audio(songAudioUrl());
    song.preload = "auto";
    song.muted = songMuted;
    song.setAttribute("playsinline", "");
    song.addEventListener("timeupdate", followSong);
    song.addEventListener("ended", function () {
      songEndedAt = Date.now();
      disarmSongFollowPoll();
      syncSoundButton();
      followSong();
      armOutroFollowPoll();
    });
    song.addEventListener("play", function () {
      songEndedAt = 0;
      disarmOutroFollowPoll();
      armSongFollowPoll();
      syncSoundButton();
    });
    song.addEventListener("pause", function () {
      disarmSongFollowPoll();
      syncSoundButton();
    });
    return song;
  }

  function armSongFollowPoll() {
    if (VIDEO || songFollowPoll || !SING) return;
    songFollowPoll = setInterval(function () {
      if (songPlaybackActive()) followSong();
    }, 350);
  }

  function disarmSongFollowPoll() {
    if (!songFollowPoll) return;
    clearInterval(songFollowPoll);
    songFollowPoll = null;
  }

  function musicAudible() {
    return !!(song && !songMuted && !song.paused && !song.ended);
  }

  function soundButtonLabel() {
    if (musicAudible()) return "Pause";
    if (songStarted && song && song.paused && !song.ended) return "Proceed";
    return "Start Music";
  }

  function syncSoundButton() {
    if (!soundBtn) return;
    var audible = musicAudible();
    var label = soundButtonLabel();
    soundBtn.textContent = label;
    soundBtn.classList.toggle("is-playing", audible);
    soundBtn.setAttribute("aria-pressed", audible ? "true" : "false");
    soundBtn.setAttribute("aria-label", label);
    placeSoundButton();
  }

  function placeSoundButton() {
    if (!soundBtn) return;
    var r = book.getBoundingClientRect();
    var sr = stage.getBoundingClientRect();
    var gapAbove = 14;
    var sideGap = Math.max(10, Math.round(pw * 0.035));
    var compactLandscape = sr.width > sr.height && Math.min(sr.width, sr.height) < 520;
    var w = soundBtn.offsetWidth || 106;
    var h = soundBtn.offsetHeight || 29;
    var x;
    var y;
    if (compactLandscape) {
      x = sr.width - w - Math.max(12, sideGap);
      y = sr.height / 3 - h / 2;
    } else {
      x = r.left - sr.left + r.width / 2 - w / 2;
      y = r.top - sr.top - h - gapAbove;
    }
    soundBtn.style.left = Math.round(x) + "px";
    soundBtn.style.top = Math.round(Math.max(0, y)) + "px";
  }

  function updateSoundButton() {
    if (!SING || !soundBtn) return;
    var pages = visiblePdfPages();
    var maxPage = pages.length ? Math.max.apply(null, pages) : 0;
    var minPage = pages.length ? Math.min.apply(null, pages) : 0;
    var theEnd = Number(SING.outroFirstPage) || (Number(SING.endPage) + 1);
    var show = maxPage >= SING.firstPage && minPage < theEnd;
    soundBtn.hidden = false;
    soundBtn.classList.toggle("is-visible", show);
    soundBtn.setAttribute("aria-hidden", show ? "false" : "true");
    syncSoundButton();
    placeSoundButton();
  }

  function syncSongTimeToView() {
    if (!SING) return;
    var page = storySyncAnchorPdfPage();
    var c;
    if (page < SING.firstPage) return;
    c = cueForPdfPage(page);
    if (isNaN(c)) return;
    ensureSong();
    if (song.currentTime < c - 0.5) song.currentTime = c;
  }

  function songPlaybackActive() {
    return !!(songStarted && song && !song.paused);
  }

  /** Snap playback to the visible story page after a manual page turn (keeps playing). */
  function syncSongToManualPage() {
    if (!SING || !songPlaybackActive()) return;
    ensureSong();
    var page = manualSyncPdfPage();
    var c;
    if (page < SING.firstPage) return;
    c = cueForPdfPage(page);
    if (isNaN(c)) return;
    if (page === SING.firstPage && c < 0.5) {
      song.currentTime = 0;
      return;
    }
    // A forward jump of more than a few seconds was landing in the finale.
    if (c > song.currentTime + 4) return;
    song.currentTime = c;
  }

  function startSongFromBeginning() {
    if (!SING || songStarted) return;
    ensureSong();
    songMuted = false;
    song.muted = false;
    if (song.ended || song.currentTime > 0.2) {
      try { song.currentTime = 0; } catch (e) {}
    }
    var playAttempt = playBookSong(song);
    if (!playAttempt || !playAttempt.then) return;
    playAttempt.then(function () {
      songStarted = true;
      syncSoundButton();
      placeSoundButton();
      if (VIDEO) {
        window.__rudolphVideoPhase = "playing";
        window.__rudolphVideoAudioAt = Date.now();
        followSong();
      }
    }).catch(function () {
      if (VIDEO) window.__rudolphVideoPhase = "error";
    });
  }

  window.__rudolphVideoStart = function () {
    if (!VIDEO || !SING) return Promise.reject(new Error("video playback is off"));
    startSongFromBeginning();
    return waitForVideoStill();
  };

  function maybeStartSongOnFirstPage() {
    if (!SING || songStarted || songFollowTurn) return;
    var pages = visiblePdfPages();
    for (var i = 0; i < pages.length; i++) {
      if (pages[i] === SING.firstPage) {
        startSongFromBeginning();
        return;
      }
    }
  }

  function afterTurnSongSync() {
    if (songFollowTurn) {
      songFollowTurn = false;
      followSong();
      return;
    }
    maybeStartSongOnFirstPage();
    syncSongToManualPage();
    maybeFinishVideo();
  }

  function primeSongTime() {
    if (storySyncPdfPage() === SING.firstPage && (!songStarted || song.currentTime < 0.25)) {
      if (song && (song.ended || song.currentTime > 0.25)) {
        try { song.currentTime = 0; } catch (e) {}
      }
    } else syncSongTimeToView();
  }

  function toggleMusicButton() {
    if (!SING) return;
    ensureSong();
    if (musicAudible()) {
      song.pause();
      syncSoundButton();
      return;
    }
    songMuted = false;
    song.muted = false;
    if (maxVisiblePdfPage() < SING.firstPage) {
      syncSoundButton();
      return;
    }
    primeSongTime();
    if (song.paused || song.ended) {
      var playAttempt = playBookSong(song);
      if (!playAttempt || !playAttempt.then) return;
      playAttempt.then(function () {
        songStarted = true;
        syncSoundButton();
        placeSoundButton();
      }).catch(function () {});
      return;
    }
    syncSoundButton();
    placeSoundButton();
  }

  function isPdfPageShown(n) {
    if (!n) return true;
    var pages = visiblePdfPages();
    for (var i = 0; i < pages.length; i++) {
      if (pages[i] === n) return true;
    }
    return false;
  }

  function manualSyncPdfPage() {
    if (single) return pg + 1;
    var pair = SP[idx] || [0, 0];
    if (pair[0] >= SING.firstPage) return pair[0];
    if (pair[1] >= SING.firstPage) return pair[1];
    return 0;
  }

  function verselessBriefSpreads() {
    if (!SING) return [];
    if (Array.isArray(SING.verselessBriefSpreads) && SING.verselessBriefSpreads.length) {
      return SING.verselessBriefSpreads;
    }
    if (SING.verselessBriefSpread) return [SING.verselessBriefSpread];
    return [];
  }

  function verselessBriefForSpread(pair) {
    var list = verselessBriefSpreads();
    var i;
    var b;
    for (i = 0; i < list.length; i++) {
      b = list[i];
      if (pair[0] === b.left && pair[1] === b.right) return b;
    }
    return null;
  }

  function checkVerselessBriefAdvance() {
    var brief;
    var pair;
    var key;
    var cue;
    if (!SING || busy || !songPlaybackActive()) {
      if (!SING || !verselessBriefSpreads().length) verselessSpreadKey = "";
      return;
    }
    pair = SP[idx] || [0, 0];
    brief = verselessBriefForSpread(pair);
    if (!brief) {
      verselessSpreadKey = "";
      return;
    }
    if (brief.startAfterPdfPage) {
      cue = cueForPdfPage(brief.startAfterPdfPage);
      if (isNaN(cue) || song.currentTime < cue) {
        verselessSpreadKey = "";
        return;
      }
    }
    key = brief.left + "," + brief.right + "," + (brief.startAfterPdfPage || 0);
    if (verselessSpreadKey !== key) {
      verselessSpreadKey = key;
      verselessSpreadAt = Date.now();
      return;
    }
    if (Date.now() - verselessSpreadAt >= brief.dwellMs) {
      verselessSpreadKey = "";
      go(1, true);
    }
  }

  function pageHoldBlocksTurn(audio) {
    var holds = [];
    var pages;
    var i;
    var h;
    if (!SING || !audio) return false;
    if (SING.pageHold) holds.push(SING.pageHold);
    if (Array.isArray(SING.pageHolds)) {
      for (h = 0; h < SING.pageHolds.length; h++) holds.push(SING.pageHolds[h]);
    }
    if (!holds.length) return false;
    pages = visiblePdfPages();
    for (i = 0; i < pages.length; i++) {
      for (h = 0; h < holds.length; h++) {
        var lead = Number(SING.turnLead) > 0 ? Number(SING.turnLead) : 0;
        if (pages[i] === holds[h].pdfPage && audio.currentTime + lead < holds[h].until) return true;
      }
    }
    return false;
  }

  function followSong() {
    var target;
    var needIdx;
    var pair;
    if (!SING || busy) return;
    var audio = ensureSong();
    if (!audio || (audio.paused && !audio.ended)) return;
    if (pageHoldBlocksTurn(audio)) return;
    checkVerselessBriefAdvance();
    if (busy) return;
    target = pdfPageForTime(songTimingSeconds(audio));
    if (target < SING.firstPage) return;
    if (target > TOTAL) target = TOTAL;
    if (single) {
      if (pg + 1 < target) go(1, true);
      return;
    }
    needIdx = spreadIndexForTargetPage(target);
    if (needIdx < 0) return;
    if (needIdx > idx) {
      go(1, true);
      return;
    }
    if (needIdx === idx) {
      pair = SP[idx] || [0, 0];
      if (pair[1] > 0 && pair[1] < target) go(1, true);
    }
    maybeFinishVideo();
  }

  function stopSong() {
    songStarted = false;
    songEndedAt = 0;
    disarmSongFollowPoll();
    disarmOutroFollowPoll();
    verselessSpreadKey = "";
    if (!song) {
      syncSoundButton();
      return;
    }
    song.pause();
    try { song.currentTime = 0; } catch (e) {}
    songMuted = true;
    song.muted = true;
    syncSoundButton();
  }

  if (soundBtn && SING) {
    soundBtn.addEventListener("pointerup", function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleMusicButton();
    });
    soundBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  function exitToLibrary() {
    try {
      if (window.top && window.top !== window) {
        window.top.postMessage({ type: "spodazo-book-close", href: LIBRARY }, window.top.location.origin);
        return;
      }
    } catch (e) {}
    window.top.location.href = LIBRARY;
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", function (e) {
      e.preventDefault();
      exitToLibrary();
    });
  }

  function abortTurn() {
    turnGen++;
    if (turnHalfTimer) { clearTimeout(turnHalfTimer); turnHalfTimer = 0; }
    turnAnims.forEach(function (x) { try { x.cancel(); } catch (e) {} });
    turnAnims = [];
    hideLeaf();
    stackL.style.transition = stackR.style.transition = "";
    busy = false;
  }

  function src(n) {
    if (!n || n > IMAGES) return "";
    return PAGES[n - 1] || "";
  }

  function pageEl(host) { return host.querySelector(".page"); }

  function linksFor(n) {
    return PAGE_LINKS[n] || PAGE_LINKS[String(n)] || [];
  }

  function isSectionStart(n) {
    var keys = Object.keys(PAGE_LINKS);
    for (var i = 0; i < keys.length; i++) {
      var list = PAGE_LINKS[keys[i]] || [];
      for (var j = 0; j < list.length; j++) if (Number(list[j].page) === n) return true;
    }
    return false;
  }

  function sectionPagePair(n) {
    if (n >= IMAGES) return [0, n];
    var right = n + 1;
    if (right > IMAGES || isSectionStart(right)) return [n, 0];
    return [n, right];
  }

  function goToPageNumber(n) {
    if (!n || n < 1 || n > IMAGES) return;
    abortTurn();
    resetViewZoom();
    hideLeaf();
    jumpPage = n;
    landPage = n;
    pg = n - 1;
    idx = spreadIndexForPage(n);
    suppressTurns = true;
    suppressTurnsUntil = Date.now() + 900;
    applyState().then(settleView).then(afterTurnSongSync);
  }

  function clearIndexHots(page) {
    page.classList.remove("index");
    page.removeAttribute("data-index-hots");
    Array.prototype.slice.call(page.querySelectorAll(".hot-index")).forEach(function (el) { el.remove(); });
  }

  function imageContentBox(page) {
    var img = page.querySelector("img");
    var pw = page.clientWidth || 1;
    var ph = page.clientHeight || 1;
    if (!img || !img.naturalWidth || !img.naturalHeight) {
      return { top: 0, left: 0, width: 100, height: 100 };
    }
    var ir = img.naturalWidth / img.naturalHeight;
    var pr = pw / ph;
    if (ir > pr) {
      var h = ((pw / ir) / ph) * 100;
      return { top: (100 - h) / 2, left: 0, width: 100, height: h };
    }
    var w = ((ph * ir) / pw) * 100;
    return { top: 0, left: (100 - w) / 2, width: w, height: 100 };
  }

  function rudolphSingalongNoteMetrics(imageWidth, imageHeight) {
    var ratio = imageWidth / imageHeight;
    if (ratio < 0.75) {
      return { topPct: 91.1, fontSizePct: 1.182, color: "#6b0f28" };
    }
    return { topPct: 43.52, fontSizePct: 1.481, color: "#6a111f" };
  }

  function placeRudolphSingalongNote(page) {
    var el = page.querySelector(".rudolph-singalong-note");
    if (!el || !SING) return;
    var img = page.querySelector("img");
    var box = imageContentBox(page);
    var ph = page.clientHeight || 1;
    var iw = img && img.naturalWidth ? img.naturalWidth : 900;
    var ih = img && img.naturalHeight ? img.naturalHeight : 1080;
    var metrics = rudolphSingalongNoteMetrics(iw, ih);
    var imgDisplayH = (box.height / 100) * ph;
    el.style.color = metrics.color;
    el.style.fontSize = imgDisplayH * metrics.fontSizePct / 100 + "px";
    el.style.top = box.top + metrics.topPct * box.height / 100 + "%";
    el.style.left = box.left + box.width / 2 + "%";
    el.style.transform = "translateX(-50%)";
  }

  function syncRudolphSingalongNote(host, n) {
    if (!SING) return;
    var notePage = Number(SING.singalongNotePage) || 0;
    var noteText = String(SING.singalongNoteText || "").trim();
    var p = pageEl(host);
    var el = p.querySelector(".rudolph-singalong-note");
    if (!noteText || n !== notePage) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("p");
      el.className = "rudolph-singalong-note";
      p.appendChild(el);
    }
    el.textContent = noteText;
    placeRudolphSingalongNote(p);
  }

  function repositionRudolphSingalongNotes() {
    if (!SING) return;
    var notes = document.querySelectorAll(".rudolph-singalong-note");
    for (var i = 0; i < notes.length; i++) {
      placeRudolphSingalongNote(notes[i].parentElement);
    }
    var agains = document.querySelectorAll(".rudolph-read-again");
    for (var j = 0; j < agains.length; j++) {
      placeRudolphReadAgain(agains[j].parentElement);
    }
  }

  function placeRudolphReadAgain(page) {
    var el = page.querySelector(".rudolph-read-again");
    if (!el) return;
    var img = page.querySelector("img");
    var box = imageContentBox(page);
    var ph = page.clientHeight || 1;
    var iw = img && img.naturalWidth ? img.naturalWidth : 900;
    var ih = img && img.naturalHeight ? img.naturalHeight : 1080;
    var metrics = rudolphSingalongNoteMetrics(iw, ih);
    var imgDisplayH = (box.height / 100) * ph;
    el.style.fontSize = imgDisplayH * metrics.fontSizePct / 100 + "px";
    el.style.top = box.top + 61 * box.height / 100 + "%";
    el.style.left = box.left + box.width / 2 + "%";
  }

  function syncRudolphReadAgain(host, n) {
    if (!SING) return;
    var p = pageEl(host);
    var el = p.querySelector(".rudolph-read-again");
    if (n !== TOTAL || VIDEO) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("button");
      el.type = "button";
      el.className = "rudolph-read-again";
      el.textContent = "Read Again";
      el.addEventListener("pointerdown", function (e) {
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        e.preventDefault();
      });
      el.addEventListener("pointerup", function (e) {
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        e.preventDefault();
        restart();
      });
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        e.preventDefault();
      });
      p.appendChild(el);
    }
    placeRudolphReadAgain(p);
  }

  var COVER_LINKS = [
    { kind: "again", label: "Read Again", top: 40.3, left: 36, width: 28, height: 5.2 },
    { kind: "close", label: "Close", top: 46.9, left: 40.5, width: 19, height: 5.2 },
  ];

  function placeCoverLinks(page) {
    var box = imageContentBox(page);
    Array.prototype.forEach.call(page.querySelectorAll(".hot-again, .hot-close"), function (b) {
      b.style.top = (box.top + Number(b.dataset.top) * box.height / 100) + "%";
      b.style.left = (box.left + Number(b.dataset.left) * box.width / 100) + "%";
      b.style.width = (Number(b.dataset.width) * box.width / 100) + "%";
      b.style.height = (Number(b.dataset.height) * box.height / 100) + "%";
    });
  }

  function mountCoverLinks(page) {
    if (page.getAttribute("data-cover-links") !== "1") {
      page.setAttribute("data-cover-links", "1");
      COVER_LINKS.forEach(function (link) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "hot hot-" + link.kind;
        b.dataset.top = link.top;
        b.dataset.left = link.left;
        b.dataset.width = link.width;
        b.dataset.height = link.height;
        b.setAttribute("aria-label", link.label);
        function activate(e) {
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          e.preventDefault();
          if (link.kind === "again") restart();
          else exitToLibrary();
        }
        b.addEventListener("pointerdown", function (e) {
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          e.preventDefault();
        });
        b.addEventListener("pointerup", activate);
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          e.preventDefault();
          if (e.detail === 0) activate(e);
        });
        page.appendChild(b);
      });
    }
    placeCoverLinks(page);
  }

  function mountIndexHots(page, n) {
    var links = linksFor(n);
    clearIndexHots(page);
    if (!links.length) return;
    page.classList.add("index");
    page.setAttribute("data-index-hots", String(n));
    var box = imageContentBox(page);
    links.forEach(function (link) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hot hot-index";
      b.style.top = (box.top + Number(link.top) * box.height / 100) + "%";
      b.style.left = (box.left + Number(link.left) * box.width / 100) + "%";
      b.style.width = (Number(link.width) * box.width / 100) + "%";
      b.style.height = (Number(link.height) * box.height / 100) + "%";
      b.setAttribute("aria-label", link.label || ("Go to page " + link.page));
      function activate(e) {
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        e.preventDefault();
        goToPageNumber(Number(link.page));
      }
      b.addEventListener("pointerdown", function (e) {
        suppressTurns = true;
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        e.preventDefault();
      });
      b.addEventListener("pointerup", activate);
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        e.preventDefault();
        if (e.detail === 0) activate(e);
      });
      page.appendChild(b);
    });
  }

  function setPage(host, n, blankPaper) {
    var p = pageEl(host);
    var img = p.querySelector("img");
    p.classList.remove("empty", "blank", "again", "link", "index");
    clearIndexHots(p);
    if (n === TOTAL) {
      if (SING) syncRudolphReadAgain(host, n);
      else {
        p.classList.add("link");
        mountCoverLinks(p);
      }
    }
    if (n && linksFor(n).length) {
      p.classList.add("index");
      mountIndexHots(p, n);
    }
    if (!n) {
      img.removeAttribute("src");
      p.classList.add(blankPaper ? "blank" : "empty");
      syncRudolphSingalongNote(host, n);
      syncRudolphReadAgain(host, n);
      return Promise.resolve();
    }
    var s = src(n);
    if (img.getAttribute("src") !== s) img.setAttribute("src", s);
    syncRudolphSingalongNote(host, n);
    syncRudolphReadAgain(host, n);
    return (img.decode ? img.decode().catch(function () {}) : Promise.resolve()).then(function () {
      if (n === TOTAL && !SING) placeCoverLinks(p);
      if (n && linksFor(n).length) mountIndexHots(p, n);
      syncRudolphSingalongNote(host, n);
      syncRudolphReadAgain(host, n);
    });
  }

  function warm(n) {
    var s = src(n);
    if (!s) return Promise.resolve();
    var im = new Image();
    im.src = s;
    return im.decode ? im.decode().catch(function () {}) : Promise.resolve();
  }

  function decideMode(W, H) {
    return decideFlipbookSingle(W, H);
  }

  function spreadIndexForPage(n) {
    for (var i = 0; i <= LAST; i++) {
      if (SP[i][0] === n || SP[i][1] === n) return i;
    }
    return -1;
  }

  /** Spread that should be visible for this PDF page (story or outro leaf). */
  function spreadIndexForTargetPage(target) {
    var ti;
    var i;
    var pair;
    var maxP;
    if (!target || target < 1) return -1;
    ti = spreadIndexForPage(target);
    if (ti >= 0) return ti;
    for (i = 0; i <= LAST; i++) {
      pair = SP[i];
      maxP = Math.max(pair[0], pair[1]);
      if (maxP >= target) return i;
    }
    return LAST;
  }

  function layout() {
    if (busy) return;
    var r = stage.getBoundingClientRect();
    var W = r.width;
    var H = r.height;
    var wasSingle = single;
    single = decideMode(W, H);
    if (single !== wasSingle) {
      resetViewZoom();
      if (single) {
        // Open on the cover/title leaf (left), never the lyrics leaf (right).
        if (jumpPage || landPage) pg = (jumpPage || landPage) - 1;
        else pg = Math.max(0, (SP[idx][0] || SP[idx][1]) - 1);
      }
      else { idx = spreadIndexForPage(pg + 1); }
    }
    usePhoneEdition(wantPhoneEdition(W, H));
    var m = VIDEO ? Math.round(H * 0.055) : (single ? Math.max(12, Math.round(H * 0.03)) : 2);
    var avail = H - 2 * m;
    if (single) {
      pw = Math.floor(Math.min(W, avail / RATIO));
      ph = Math.floor(pw * RATIO);
    } else {
      // The arrow sits 26px outside the page and is at most 44px wide. Keep the full height when that gutter already fits; otherwise scale the spread down.
      var btn = Math.min(44, Math.max(28, 0.075 * (avail / RATIO)));
      var sideRoom = VIDEO ? m : Math.round(btn + 40);
      var fitPw = avail / RATIO;
      if (fitPw * 2 <= W - 2 * sideRoom) {
        ph = avail;
        pw = fitPw;
      } else if ((W - 2 * sideRoom) / 2 >= 200) {
        pw = (W - 2 * sideRoom) / 2;
        ph = pw * RATIO;
      } else {
        pw = Math.min(W / 2, fitPw);
        ph = pw * RATIO;
      }
    }
    var bw = single ? pw : pw * 2;
    book.style.width = bw + "px";
    book.style.height = ph + "px";
    book.style.left = Math.round((W - bw) / 2) + "px";
    book.style.top = Math.round((H - ph) / 2) + "px";
    book.style.setProperty("--pw", pw + "px");
    book.classList.toggle("single", single);
    slotL.classList.toggle("hide", single);
    slotR.style.left = single ? "0" : "50%";
    slotR.style.width = single ? "100%" : "50%";
    render();
    updateSoundButton();
    repositionRudolphSingalongNotes();
  }

  function stackWidths(i) {
    var pair = SP[i] || [0, 0];
    if (!pair[0] && pair[1] === TOTAL) return [0, 0];
    var u = Math.max(0.9, pw / 520) * 8 / Math.max(1, LAST);
    return [pair[0] ? i * u : 0, pair[1] ? (LAST - i) * u + u * 1.5 : 0];
  }

  function updateArrows() {
    var atStart = single ? pg === 0 : idx === 0;
    var atEnd = single ? pg === TOTAL - 1 : idx === LAST;
    arrL.classList.toggle("off", atStart);
    arrR.classList.toggle("off", atEnd);
    if (closeBtn) {
      closeBtn.hidden = false;
      closeBtn.className = "flipbook-close left";
    }
  }

  function applyState() {
    var jobs = [];
    if (single) {
      var show = jumpPage || landPage || (pg + 1);
      jobs.push(setPage(slotR, show));
    } else if (jumpPage) {
      var pair = sectionPagePair(jumpPage);
      jobs.push(setPage(slotL, pair[0]));
      jobs.push(setPage(slotR, pair[1]));
      var wj = stackWidths(idx);
      stackL.style.width = wj[0] + "px";
      stackR.style.width = wj[1] + "px";
    } else {
      jobs.push(setPage(slotL, SP[idx][0]));
      jobs.push(setPage(slotR, SP[idx][1]));
      var w = stackWidths(idx);
      stackL.style.width = w[0] + "px";
      stackR.style.width = w[1] + "px";
    }
    updateArrows();
    updateSoundButton();
    return Promise.all(jobs);
  }

  function clearTurnShade() {
    var shades = [front.querySelector(".sh"), back.querySelector(".sh"), slotL.querySelector(".cast"), slotR.querySelector(".cast")];
    shades.forEach(function (el) {
      if (!el) return;
      el.style.opacity = "0";
    });
  }

  function hideLeaf() {
    held = false;
    slotL.style.opacity = "";
    slotR.style.opacity = "";
    leaf.classList.remove("hold");
    leaf.style.display = "none";
    front.style.cssText = "";
    back.style.cssText = "";
    clearTurnShade();
  }

  function shownPair() {
    if (single) return [0, jumpPage || landPage || (pg + 1)];
    if (jumpPage) return sectionPagePair(jumpPage);
    return SP[idx] || [0, 0];
  }

  function holdLeaf() {
    var pair = shownPair();
    var jobs = [];
    held = true;
    leaf.style.display = "block";
    leaf.classList.add("hold");
    front.style.cssText = "";
    back.style.cssText = "";
    clearTurnShade();
    if (single) {
      jobs.push(setPage(front, pair[1]));
      front.style.transform = rot(0);
      front.style.opacity = "1";
      slotR.style.opacity = "0";
    } else {
      jobs.push(setPage(back, pair[0], !pair[0]));
      jobs.push(setPage(front, pair[1], !pair[1]));
      back.style.transform = rot(0);
      back.style.opacity = pair[0] ? "1" : "0";
      front.style.transform = rot(0);
      front.style.opacity = pair[1] ? "1" : "0";
      slotL.style.opacity = pair[0] ? "0" : "";
      slotR.style.opacity = pair[1] ? "0" : "";
    }
    return Promise.all(jobs);
  }

  function settleView() {
    if (VIDEO) {
      hideLeaf();
      return Promise.resolve();
    }
    return holdLeaf();
  }

  function raf2() {
    if (VIDEO) return Promise.resolve();
    return new Promise(function (res) {
      var done = false;
      var fin = function () { if (!done) { done = true; res(); } };
      requestAnimationFrame(function () { requestAnimationFrame(fin); });
      setTimeout(fin, 120);
    });
  }

  function render() { return applyState().then(settleView); }

  function rot(a) { return "perspective(" + Math.round(pw * 3.4) + "px) rotateY(" + a + "deg)"; }

  function startTurnAnim(el, frames, opts) {
    if (!el || !frames || !frames.length) return { finished: Promise.resolve(), cancel: function () {} };
    if (!VIDEO) return el.animate(frames, opts);
    var motion = {
      el: el,
      frames: frames,
      duration: opts.duration,
      reverse: opts.direction === "reverse",
      elapsed: 0,
      curve: opts.easing === "linear" ? null : (opts.easing === "ease" ? function (t) { return videoCurve(0.25, 0.1, 0.25, 1, t); } : function (t) { return videoCurve(0.62, 0.04, 0.3, 1, t); }),
    };
    var resolve;
    motion.finished = new Promise(function (res) { resolve = res; });
    motion.resolve = resolve;
    applyVideoMotion(motion);
    videoMotions.push(motion);
    return {
      finished: motion.finished,
      cancel: function () {
        videoMotions = videoMotions.filter(function (item) { return item !== motion; });
        resolve();
      },
    };
  }

  function faceFrames(isSingle) {
    if (isSingle) {
      return {
        front: [{ transform: rot(0), opacity: 1 }, { transform: rot(-82), opacity: 1, offset: 0.86 }, { transform: rot(-90), opacity: 0 }],
        back: [],
      };
    }
    return {
      front: [
        { transform: rot(0), opacity: 1, offset: 0 },
        { transform: rot(-90), opacity: 1, offset: 0.5 },
        { transform: rot(-90), opacity: 0, offset: 0.5001 },
        { transform: rot(-90), opacity: 0, offset: 1 },
      ],
      back: [
        { transform: rot(90), opacity: 0, offset: 0 },
        { transform: rot(90), opacity: 0, offset: 0.4999 },
        { transform: rot(90), opacity: 1, offset: 0.5 },
        { transform: rot(0), opacity: 1, offset: 1 },
      ],
    };
  }

  var FRAMES = {
    front: [{ opacity: 0 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0.55 }],
    back: [{ opacity: 0.55 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0 }],
    castR: [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }],
    castL: [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }],
  };

  function run(dir, from, to) {
    if (busy) return;
    busy = true;
    var gen = turnGen;
    var dur = single ? 820 : 1000;
    var jobs = [];
    var slotPlan = [];
    if (single) {
      if (dir > 0) { jobs.push(setPage(front, from + 1)); slotPlan.push([slotR, to + 1]); }
      else { jobs.push(setPage(front, to + 1)); }
      jobs.push(setPage(back, 0, true));
      if (dir > 0) jobs.push(warm(to + 1));
    } else {
      var a = SP[from];
      var b = SP[to];
      if (!VIDEO && held) {
        // Keep the resting pages on the leaf. Safari paints that leaf a few pixels
        // away from the flat slot, so swapping them is what makes the page jump.
        if (dir > 0) {
          jobs.push(setPage(front, a[1]), setPage(back, a[0], !a[0]), setPage(slotL, a[0], !a[0]), setPage(slotR, b[1], !b[1]), warm(b[0]), warm(b[1]));
          slotPlan.push([slotR, b[1]]);
        } else {
          jobs.push(setPage(back, a[0], !a[0]), setPage(front, a[1], !a[1]), setPage(slotL, b[0], !b[0]), setPage(slotR, a[1], !a[1]), warm(b[0]), warm(b[1]));
          slotPlan.push([slotL, b[0]]);
        }
      } else if (dir > 0) {
        jobs.push(setPage(front, a[1]), setPage(back, b[0], true), warm(b[0]), warm(b[1]));
        slotPlan.push([slotR, b[1]]);
      } else {
        jobs.push(setPage(front, b[1]), setPage(back, a[0], true), warm(b[0]));
        slotPlan.push([slotL, b[0]]);
      }
    }
    Promise.all(jobs).then(function () {
      if (gen !== turnGen) return;
      leaf.style.display = "block";
      leaf.classList.remove("hold");
      if (!VIDEO && held && !single) {
        if (dir > 0) {
          front.style.transform = rot(0); front.style.opacity = "1";
          back.style.transform = rot(0); back.style.opacity = a[0] ? "1" : "0";
          slotL.style.opacity = "";
          slotR.style.opacity = "";
        } else {
          back.style.transform = rot(0); back.style.opacity = a[0] ? "1" : "0";
          front.style.transform = rot(0); front.style.opacity = a[1] ? "1" : "0";
          slotR.style.opacity = "";
          slotL.style.opacity = "";
        }
      } else if (dir > 0) {
        front.style.transform = rot(0); front.style.opacity = "1"; back.style.opacity = "0"; back.style.transform = rot(90);
        slotR.style.opacity = "";
      } else {
        front.style.opacity = "0"; front.style.transform = rot(-90); back.style.opacity = "1"; back.style.transform = rot(0);
        slotL.style.opacity = "";
      }
      return raf2();
    }).then(function () {
      if (gen !== turnGen) return;
      var opts = { duration: dur, easing: "cubic-bezier(.62,.04,.3,1)", fill: "both", direction: dir > 0 ? "normal" : "reverse" };
      var anims = [];
      var heldTurn = !VIDEO && held && !single;
      var incomingDone = Promise.resolve();
      if (heldTurn) {
        if (dir > 0) {
          anims.push(startTurnAnim(front, [
            { transform: rot(0), opacity: 1, offset: 0 },
            { transform: rot(-90), opacity: 1, offset: 0.5 },
            { transform: rot(-90), opacity: 0, offset: 0.5001 },
            { transform: rot(-90), opacity: 0, offset: 1 },
          ], { duration: dur, easing: "cubic-bezier(.62,.04,.3,1)", fill: "both" }));
          incomingDone = new Promise(function (resolve) {
            turnHalfTimer = setTimeout(function () {
              turnHalfTimer = 0;
              if (gen !== turnGen) { resolve(); return; }
              slotL.style.opacity = "";
              Promise.all([setPage(back, b[0], !b[0]), setPage(front, b[1], !b[1])]).then(function () {
                if (gen !== turnGen) { resolve(); return; }
                try { anims[0].cancel(); } catch (e) {}
                front.style.transform = rot(0);
                front.style.opacity = b[1] ? "1" : "0";
                back.style.opacity = b[0] ? "1" : "0";
                back.style.transform = rot(90);
                var incoming = startTurnAnim(back, [
                  { transform: rot(90), opacity: 1 },
                  { transform: rot(0), opacity: 1 },
                ], { duration: dur / 2, easing: "cubic-bezier(.62,.04,.3,1)", fill: "both" });
                turnAnims.push(incoming);
                return incoming.finished;
              }).then(resolve, resolve);
            }, dur / 2);
          });
        } else {
          anims.push(startTurnAnim(back, [
            { transform: rot(0), opacity: 1, offset: 0 },
            { transform: rot(90), opacity: 1, offset: 0.5 },
            { transform: rot(90), opacity: 0, offset: 0.5001 },
            { transform: rot(90), opacity: 0, offset: 1 },
          ], { duration: dur, easing: "cubic-bezier(.62,.04,.3,1)", fill: "both" }));
          incomingDone = new Promise(function (resolve) {
            turnHalfTimer = setTimeout(function () {
              turnHalfTimer = 0;
              if (gen !== turnGen) { resolve(); return; }
              slotR.style.opacity = "";
              Promise.all([setPage(front, b[1], !b[1]), setPage(back, b[0], !b[0])]).then(function () {
                if (gen !== turnGen) { resolve(); return; }
                try { anims[0].cancel(); } catch (e) {}
                back.style.transform = rot(0);
                back.style.opacity = b[0] ? "1" : "0";
                front.style.opacity = b[1] ? "1" : "0";
                front.style.transform = rot(-90);
                var incoming = startTurnAnim(front, [
                  { transform: rot(-90), opacity: 1 },
                  { transform: rot(0), opacity: 1 },
                ], { duration: dur / 2, easing: "cubic-bezier(.62,.04,.3,1)", fill: "both" });
                turnAnims.push(incoming);
                return incoming.finished;
              }).then(resolve, resolve);
            }, dur / 2);
          });
        }
      } else {
        var ff = faceFrames(single);
        anims.push(startTurnAnim(front, ff.front, opts));
        if (!single) anims.push(startTurnAnim(back, ff.back, opts));
      }
      if (heldTurn) {
        // The resting page stays fully lit. Only the turning leaf takes the turn shade.
        clearTurnShade();
        if (dir > 0) anims.push(startTurnAnim(front.querySelector(".sh"), FRAMES.front, opts));
        else anims.push(startTurnAnim(back.querySelector(".sh"), FRAMES.back, opts));
      } else {
        anims.push(startTurnAnim(front.querySelector(".sh"), FRAMES.front, opts));
        anims.push(startTurnAnim(back.querySelector(".sh"), FRAMES.back, opts));
      }
      anims.push(startTurnAnim(slotR.querySelector(".cast"), FRAMES.castR, opts));
      if (!single) anims.push(startTurnAnim(slotL.querySelector(".cast"), FRAMES.castL, opts));
      turnAnims = anims;
      if (!single) {
        var w = stackWidths(to);
        if (VIDEO) {
          anims.push(startTurnAnim(stackL, [{ width: stackL.style.width || "0px" }, { width: w[0] + "px" }], { duration: dur, easing: "ease", fill: "both" }));
          anims.push(startTurnAnim(stackR, [{ width: stackR.style.width || "0px" }, { width: w[1] + "px" }], { duration: dur, easing: "ease", fill: "both" }));
        } else {
          stackL.style.transition = stackR.style.transition = "width " + dur + "ms ease";
          stackL.style.width = w[0] + "px";
          stackR.style.width = w[1] + "px";
        }
      }
      slotPlan.forEach(function (s) { setPage(s[0], s[1]); });
      if (single) pg = to; else idx = to;
      updateArrows();
      return Promise.all(anims.map(function (x) { return x.finished.catch(function () {}); }).concat([incomingDone])).then(function () {
        if (gen !== turnGen) return;
        if (turnHalfTimer) { clearTimeout(turnHalfTimer); turnHalfTimer = 0; }
        turnAnims.forEach(function (x) { try { if (x.commitStyles) x.commitStyles(); } catch (e) {} });
        turnAnims.forEach(function (x) { try { x.cancel(); } catch (e) {} });
        turnAnims = [];
        return applyState().then(settleView).then(function () {
          if (gen !== turnGen) return;
          stackL.style.transition = stackR.style.transition = "";
          busy = false;
          afterTurnSongSync();
        });
      });
    }).catch(function () {
      if (gen === turnGen) {
        busy = false;
        render();
        afterTurnSongSync();
      }
    });
  }

  function go(dir, fromSongFollow) {
    songFollowTurn = !!fromSongFollow;
    if (turnsSuppressed()) {
      songFollowTurn = false;
      return;
    }
    if (jumpPage || landPage) {
      var start = jumpPage || landPage;
      idx = spreadIndexForPage(start);
      pg = start - 1;
      jumpPage = 0;
      landPage = 0;
    }
    if (busy) {
      songFollowTurn = false;
      return;
    }
    resetViewZoom();
    if (single) {
      var n = pg + dir;
      if (n < 0 || n >= TOTAL) {
        songFollowTurn = false;
        return;
      }
      run(dir, pg, n);
    } else {
      var m = idx + dir;
      if (m < 0 || m > LAST) {
        songFollowTurn = false;
        return;
      }
      run(dir, idx, m);
    }
  }

  function atLastPage() { return single ? pg === TOTAL - 1 : idx === LAST; }

  function restart() {
    if (busy) return;
    busy = true;
    stopSong();
    book.classList.add("fading");
    setTimeout(function () {
      jumpPage = 0;
      landPage = 0;
      suppressTurns = false;
      suppressTurnsUntil = 0;
      idx = 0;
      pg = 0;
      applyState().then(settleView).then(function () {
        book.classList.remove("fading");
        busy = false;
      });
    }, 380);
  }

  function goToStart() {
    abortTurn();
    resetViewZoom();
    hideLeaf();
    jumpPage = 0;
    landPage = 0;
    suppressTurns = false;
    suppressTurnsUntil = 0;
    idx = 0;
    pg = 0;
    applyState().then(settleView).then(afterTurnSongSync);
  }

  function goToEnd() {
    abortTurn();
    resetViewZoom();
    hideLeaf();
    jumpPage = 0;
    landPage = 0;
    suppressTurns = false;
    suppressTurnsUntil = 0;
    idx = LAST;
    pg = TOTAL - 1;
    applyState().then(settleView).then(afterTurnSongSync);
  }

  var mobileZoomCtl = null;
  function resetViewZoom() {
    if (mobileZoomCtl) mobileZoomCtl.reset();
  }
  stage.addEventListener("pointerdown", function (e) {
    if (e.target && e.target.closest && e.target.closest(".hot-index")) return;
    if (e.pointerType === "mouse" && Date.now() < suppressTurnsUntil) return;
    suppressTurns = false;
    suppressTurnsUntil = 0;
  }, true);
  function turn(dir) {
    suppressTurns = false;
    suppressTurnsUntil = 0;
    go(dir);
  }
  mobileZoomCtl = attachFlipbookMobileZoom({
    stage: stage,
    book: book,
    isSingle: function () { return single; },
    layoutSize: function () { return { pw: pw, ph: ph, spread: !single }; },
    onTurn: function (dir) { go(dir); },
    ignoreTarget: function (el) {
      return el.closest && (el.closest(".flipbook-close") || el.closest(".hot") || el.closest(".arrow") || el.closest(".rudolph-sound"));
    },
    onTap: function (e) {
      if (VIDEO) return;
      if (turnsSuppressed() || landPage) return;
      var r = stage.getBoundingClientRect();
      var onRight = e.clientX - r.left >= r.width / 2;
      if (atLastPage() && onRight) restart();
      else go(onRight ? 1 : -1);
    },
    onJump: function (dir) {
      if (dir < 0) goToStart();
      else goToEnd();
    },
  });
  if (typeof wireFlipArrows === "function") {
    wireFlipArrows(arrL, arrR, { start: goToStart, end: goToEnd, turn: turn });
  }
  window.addEventListener("keydown", function (e) {
    if (VIDEO) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { if (atLastPage()) restart(); else turn(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") turn(-1);
  });
  window.addEventListener("resize", function () { if (!busy) layout(); else setTimeout(layout, 1100); });

  function applyFirstPageRatio() {
    var url = src(1);
    if (!url) return Promise.resolve();
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () {
        if (im.naturalWidth > 0 && im.naturalHeight > 0) {
          var next = im.naturalHeight / im.naturalWidth;
          if (Math.abs(next - RATIO) > 0.01) {
            RATIO = next;
            if (!busy) layout();
          }
        }
        res();
      };
      im.onerror = function () { res(); };
      im.src = url;
    });
  }

  function load(n) {
    return new Promise(function (res) {
      var s = src(n);
      if (!s) return res();
      var im = new Image();
      im.onload = im.onerror = function () { res(); };
      im.src = s;
    });
  }

  function signalReaderReady() {
    try {
      if (window.top && window.top !== window) {
        window.top.postMessage({ type: "spodazo-reader-ready" }, window.top.location.origin);
      }
    } catch (e) {}
  }

  layout();
  applyFirstPageRatio();

  Promise.race([
    Promise.all([load(1), load(2), load(3)]),
    new Promise(function (r) { setTimeout(r, 4000); }),
  ]).then(function () {
    book.classList.add("ready");
    if (VIDEO && SING) {
      ensureSong();
      var armed = false;
      function armVideo() {
        if (armed) return;
        armed = true;
        window.__rudolphVideoPhase = "ready";
      }
      if (song.readyState >= 3) armVideo();
      else song.addEventListener("canplaythrough", armVideo, { once: true });
      setTimeout(armVideo, 8000);
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(signalReaderReady);
    });
    var n = 4;
    (function next() { if (n > IMAGES) return; load(n++).then(next); })();
  });
})();
