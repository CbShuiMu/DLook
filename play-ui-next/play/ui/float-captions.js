// Floating captions: the current track's captions in a small always-on-top window.
//
// Three ways to get there, picked per browser:
// - "document": Document Picture-in-Picture (Chrome / Edge on computers). A real HTML window, so
//   it reuses the lyrics-style timeline: click a line to seek, select text to copy, transport
//   buttons, font size, and the same colours as the player.
// - "canvas": phones and other browsers with video PiP only (Android Chrome). Captions are drawn
//   onto a canvas, streamed into a muted <video> and that video goes to PiP. The system window
//   shows play / pause and previous / next through the page's Media Session handlers.
// - "safari": Safari (macOS, iPhone, iPad). Like "canvas", but prepared before the tap (iOS needs
//   a playing, visible video inside the tap) and, when the audio can be read, the track's sound
//   is routed through Web Audio into the PiP video.
// - "firefox": Firefox on computers. Pages can't open PiP there, so the canvas video is shown in a
//   small card on the page and the user pops it out with Firefox's own Picture-in-Picture toggle.
import { h, clear, formatTime } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import * as prefs from '../core/prefs.js';
import { timeline } from './captions.js';

const ua = navigator.userAgent;
const isFirefox = /firefox|fxios/i.test(ua) && !/seamonkey/i.test(ua);
const isSafari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|edgios|edg\/|opr\/|android/i.test(ua);
const isMobile = navigator.userAgentData?.mobile
  ?? (/android|iphone|ipad|ipod|mobile/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1));

/** Which floating-captions method this browser gets (null: none). */
export function floatMode(media) {
  // Testing aid: localStorage['dlook-float-mode'] = 'document' | 'canvas' | 'safari' | 'firefox' forces a method.
  try {
    const forced = localStorage.getItem('dlook-float-mode');
    if (['document', 'canvas', 'safari', 'firefox'].includes(forced)) return forced;
  } catch {}
  if (isSafari) {
    const pip = media.webkitSupportsPresentationMode?.('picture-in-picture') || document.pictureInPictureEnabled;
    return pip && HTMLCanvasElement.prototype.captureStream ? 'safari' : null;
  }
  if (!isMobile && 'documentPictureInPicture' in window) return 'document';
  if (isFirefox) return !isMobile && HTMLCanvasElement.prototype.captureStream ? 'firefox' : null;
  if (document.pictureInPictureEnabled && HTMLCanvasElement.prototype.captureStream) return 'canvas';
  return null;
}

// The player's single-line captions setting also applies here: current line only, no previous / next.
const singleLine = () => prefs.get('captionMode') === 'single';

const THEME_VARS = ['--font', '--bg', '--bg-2', '--label', '--label-2', '--label-3', '--fill', '--fill-2', '--fill-3',
  '--separator', '--glass', '--glass-strong', '--accent', '--accent-2', '--accent-ink', '--accent-soft', '--spring', '--ease'];

/**
 * options.media: the playing element. options.frame: the app frame (theme variables).
 * options.cues(): current cues. options.info(): { title, work, cover }.
 * options.actions: { toggle, step(direction), seek(time) }. options.onState(active): paint buttons.
 */
export function createFloatCaptions({ media, frame, cues: getCues, info: getInfo, actions, onState }) {
  const mode = floatMode(media);
  let session = null;   // the open method's { tick, refresh, close }

  const setActive = next => { session = next; onState?.(Boolean(session)); };
  prefs.onChange(name => { if (name === 'captionMode') session?.refresh(); });

  async function open() {
    if (!mode || session) return;
    if (mode === 'document') setActive(await openDocument());
    else if (mode === 'canvas') setActive(await openCanvas());
    else if (mode === 'firefox') setActive(await openFirefox());
    else setActive(await openSafari());
  }
  function close() { session?.close(); }

  /* ================================================================ Document PiP */
  async function openDocument() {
    const size = prefs.get('floatWindow');
    const win = await window.documentPictureInPicture.requestWindow({
      width: Math.max(260, size?.width || 440), height: Math.max(150, size?.height || 230),
    });
    const doc = win.document;
    doc.title = t('floatCaptions');
    const style = doc.createElement('style');
    style.textContent = PIP_CSS;
    doc.head.append(style);

    const root = h('div', { class: 'fc' });
    const backdrop = h('div', { class: 'fc-bg', 'aria-hidden': 'true' });
    const cover = h('img', { class: 'fc-cover', alt: '', hidden: true });
    const title = h('strong', { class: 'fc-title' });
    const work = h('small', { class: 'fc-work' });
    const pane = h('div', { class: 'fc-pane' });
    const output = h('div', { class: 'fc-out' });
    const empty = h('p', { class: 'fc-empty', text: t('noCaptions') });
    pane.append(output, empty);
    const button = (name, label, run, className = '') => {
      const node = h('button', { type: 'button', class: `fc-ib ${className}`, title: label, 'aria-label': label, onclick: run });
      node.append(icon(name));
      return node;
    };
    const play = button('playFill', t('play'), () => actions.toggle(), 'fc-play');
    const time = h('span', { class: 'fc-time' });
    const bar = h('div', { class: 'fc-bar' },
      button('previousFill', t('previous'), () => actions.step(-1)),
      button('back15', t('back15'), () => actions.seek(media.currentTime - prefs.get('skipBack'))),
      play,
      button('fwd30', t('fwd30'), () => actions.seek(media.currentTime + prefs.get('skipForward'))),
      button('nextFill', t('next'), () => actions.step(1)),
      time,
      h('span', { class: 'fc-spacer' }),
      button('photo', t('floatBackdrop'), () => toggleView('floatBackdrop'), 'fc-sm fc-toggle fc-backdrop'),
      button('layoutMinimal', t('floatMinimal'), () => toggleView('floatMinimal'), 'fc-sm fc-toggle fc-minimal'),
      button('textSmaller', t('floatSmaller'), () => setFont(-2), 'fc-sm'),
      button('textLarger', t('floatLarger'), () => setFont(2), 'fc-sm'));
    const progressBar = h('i', { class: 'fc-progress' });
    root.append(
      backdrop,
      h('header', { class: 'fc-head' }, cover, h('div', { class: 'fc-text' }, title, work)),
      pane, bar, progressBar);
    doc.body.append(root);

    const render = timeline(output, { scrollContainer: pane, onSeek: value => actions.seek(value) });
    let lastCues = null;
    const setFont = delta => {
      const next = Math.min(44, Math.max(14, (prefs.get('floatFontSize') || 22) + delta));
      prefs.set('floatFontSize', next);
      root.style.setProperty('--fc-size', `${next}px`);
      rerender();
    };
    root.style.setProperty('--fc-size', `${prefs.get('floatFontSize') || 22}px`);
    // View options: minimal (captions only, controls on hover) and the blurred cover backdrop.
    function applyView() {
      const minimal = Boolean(prefs.get('floatMinimal'));
      const cover = prefs.get('floatBackdrop') !== false;
      root.toggleAttribute('data-minimal', minimal);
      root.toggleAttribute('data-cover', cover);
      bar.querySelector('.fc-minimal').setAttribute('aria-pressed', String(minimal));
      bar.querySelector('.fc-backdrop').setAttribute('aria-pressed', String(cover));
    }
    function toggleView(name) {
      prefs.set(name, name === 'floatBackdrop' ? prefs.get(name) === false : !prefs.get(name));
      applyView();
      rerender();
    }
    applyView();

    function theme() {
      const styles = getComputedStyle(frame);
      for (const name of THEME_VARS) root.style.setProperty(name, styles.getPropertyValue(name));
      root.dataset.scheme = frame.dataset.scheme || 'light';
      doc.documentElement.style.colorScheme = root.dataset.scheme;
    }
    function refresh() {
      theme();
      const lineMode = singleLine() ? 'single' : 'lyrics';
      if (pane.dataset.mode !== lineMode) { pane.dataset.mode = lineMode; if (lastCues) rerender(); }
      const { title: name, work: workName, cover: url } = getInfo();
      title.textContent = name || '';
      work.textContent = workName || '';
      if (url) { cover.src = url; cover.hidden = false; } else { cover.hidden = true; cover.removeAttribute('src'); }
      backdrop.style.backgroundImage = url ? `url(${JSON.stringify(url)})` : '';
      const cues = getCues();
      root.toggleAttribute('data-empty', !cues.length);
      if (cues !== lastCues) { lastCues = cues; render(cues, media.currentTime || 0); }
      tick();
    }
    function rerender() { render([], 0); render(lastCues ?? [], media.currentTime || 0); }
    function tick() {
      const duration = Number.isFinite(media.duration) ? media.duration : 0;
      const now = media.currentTime || 0;
      if (lastCues?.length) render(lastCues, now);
      progressBar.style.transform = `scaleX(${duration ? now / duration : 0})`;
      time.textContent = duration ? `${formatTime(now)} / ${formatTime(duration)}` : '';
      const playing = !media.paused && !media.ended;
      if (play.dataset.playing !== String(playing)) {
        play.dataset.playing = String(playing);
        play.title = playing ? t('pause') : t('play');
        play.setAttribute('aria-label', play.title);
        clear(play, icon(playing ? 'pauseFill' : 'playFill'));
      }
    }

    // The main document's ResizeObserver does not watch this window; re-centre on resize.
    win.addEventListener('resize', () => {
      rerender();
      prefs.set('floatWindow', { width: win.innerWidth, height: win.innerHeight });
    });
    win.addEventListener('keydown', event => {
      if (event.target.closest?.('input, textarea')) return;
      if (event.key === ' ' || event.key === 'k') { event.preventDefault(); actions.toggle(); }
      else if (event.key === 'ArrowLeft') actions.seek(media.currentTime - prefs.get('skipBack'));
      else if (event.key === 'ArrowRight') actions.seek(media.currentTime + prefs.get('skipForward'));
    });
    const themeWatch = new MutationObserver(theme);
    themeWatch.observe(frame, { attributes: true, attributeFilter: ['data-scheme', 'data-accent'] });

    let closed = false;
    const cleanup = () => {
      if (closed) return;
      closed = true;
      themeWatch.disconnect();
      render.destroy();
      setActive(null);
    };
    win.addEventListener('pagehide', cleanup);
    refresh();
    return { tick, refresh, close: () => { win.close(); cleanup(); } };
  }

  /* ================================================================ Canvas renderer */
  // Draws cover, track, current / next cue and progress onto a canvas whose stream feeds a <video>.
  // visible: Safari only opens picture in picture for an element that is on screen.
  function canvasRig({ visible = false } = {}) {
    const W = 720, H = 405, ratio = 1;
    const canvas = h('canvas', { width: W * ratio, height: H * ratio });
    const ctx = canvas.getContext('2d');
    const video = h('video', { muted: true, playsInline: true, autoplay: true,
      style: visible
        ? { position: 'fixed', right: '0', bottom: '0', width: '2px', height: '2px', opacity: '0.01', pointerEvents: 'none', zIndex: '2147483647' }
        : { position: 'fixed', left: '-9999px', top: '0', width: '2px', height: '2px', opacity: '0', pointerEvents: 'none' } });
    video.muted = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    document.body.append(video);

    let image = null, imageUrl = null, lastKey = '';
    const loadImage = url => {
      if (url === imageUrl) return;
      imageUrl = url;
      image = null;
      if (!url) return;
      // A cross-origin image would taint the canvas and stop the stream; only use it when CORS allows.
      const next = new Image();
      if (!/^(blob|data):/.test(url)) next.crossOrigin = 'anonymous';
      next.onload = () => { if (imageUrl === url) { image = next; draw(true); } };
      next.src = url;
    };

    function draw(force = false) {
      const styles = getComputedStyle(frame);
      const accent = styles.getPropertyValue('--accent').trim() || '#0a7aff';
      const font = styles.getPropertyValue('--font').trim() || 'system-ui, sans-serif';
      const now = media.currentTime || 0;
      const duration = Number.isFinite(media.duration) ? media.duration : 0;
      const cues = getCues();
      const index = cues.findIndex(cue => now >= cue.start && now < cue.end);
      const upcoming = index >= 0 ? cues[index + 1] : cues.find(cue => cue.start > now);
      const { title, work } = getInfo();
      const single = singleLine();
      const key = `${index}|${single}|${upcoming?.start}|${Math.round((duration ? now / duration : 0) * W)}|${title}|${accent}|${image ? 1 : 0}|${!media.paused}`;
      if (!force && key === lastKey) return;
      lastKey = key;

      ctx.save();
      ctx.scale(ratio, ratio);
      // Background: blurred cover under a dark glass.
      ctx.fillStyle = '#0d0f16';
      ctx.fillRect(0, 0, W, H);
      if (image) {
        ctx.filter = 'blur(28px) saturate(150%)';
        const scale = Math.max(W / image.width, H / image.height) * 1.2;
        ctx.drawImage(image, (W - image.width * scale) / 2, (H - image.height * scale) / 2, image.width * scale, image.height * scale);
        ctx.filter = 'none';
      }
      ctx.fillStyle = 'rgba(8, 10, 16, .62)';
      ctx.fillRect(0, 0, W, H);

      // Header: cover thumbnail, track and work.
      let textLeft = 28;
      if (image) {
        const size = 54, x = 28, y = 22;
        ctx.save();
        roundRect(ctx, x, y, size, size, 10);
        ctx.clip();
        const scale = Math.max(size / image.width, size / image.height);
        ctx.drawImage(image, x + (size - image.width * scale) / 2, y + (size - image.height * scale) / 2, image.width * scale, image.height * scale);
        ctx.restore();
        textLeft = x + size + 14;
      }
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.font = `600 21px ${font}`;
      ctx.fillText(ellipsis(ctx, title || '', W - textLeft - 28), textLeft, 45);
      ctx.fillStyle = 'rgba(232,235,245,.6)';
      ctx.font = `500 16px ${font}`;
      ctx.fillText(ellipsis(ctx, work || '', W - textLeft - 28), textLeft, 69);

      // Captions: current cue large and centred, its other lines (translations) smaller, next cue dim.
      ctx.textAlign = 'center';
      const cue = cues[index];
      const blocks = [];
      if (cue) {
        cue.lines.forEach((line, n) => blocks.push({ text: line, size: n ? 24 : 34, weight: n ? 600 : 700, color: n ? 'rgba(232,235,245,.72)' : '#fff' }));
      } else if (!cues.length) {
        blocks.push({ text: t('noCaptions'), size: 24, weight: 600, color: 'rgba(232,235,245,.5)' });
      }
      const next = single ? null : upcoming;
      if (next) blocks.push({ text: next.lines[0] ?? '', size: 21, weight: 600, color: 'rgba(232,235,245,.36)', gap: 14 });
      const laid = [];
      let total = 0;
      for (const block of blocks) {
        ctx.font = `${block.weight} ${block.size}px ${font}`;
        const lines = wrap(ctx, block.text, W - 72).slice(0, block === blocks.at(-1) && next ? 1 : 3);
        const lineHeight = block.size * 1.3;
        laid.push({ ...block, lines, lineHeight });
        total += lines.length * lineHeight + (block.gap || 4);
      }
      let y = 96 + Math.max(0, (H - 96 - 34 - total) / 2);
      for (const block of laid) {
        y += block.gap || 4;
        ctx.font = `${block.weight} ${block.size}px ${font}`;
        ctx.fillStyle = block.color;
        for (const line of block.lines) {
          y += block.lineHeight;
          ctx.fillText(line, W / 2, y - block.lineHeight * .25);
        }
      }
      ctx.textAlign = 'start';

      // Progress along the bottom edge in the accent colour.
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      ctx.fillRect(0, H - 5, W, 5);
      ctx.fillStyle = accent;
      ctx.fillRect(0, H - 5, duration ? (now / duration) * W : 0, 5);
      ctx.restore();
    }

    loadImage(getInfo().cover);
    draw(true);
    const stream = canvas.captureStream(30);
    video.srcObject = stream;
    video.play().catch(() => {});
    return {
      video, stream, draw, loadImage,
      dispose() { stream.getTracks().forEach(track => track.stop()); video.remove(); },
    };
  }

  /* ================================================================ Canvas + video PiP */
  async function openCanvas() {
    const rig = canvasRig();
    const { video, draw } = rig;
    await video.play().catch(() => {});
    if (video.readyState < 1) await new Promise(resolve => video.addEventListener('loadedmetadata', resolve, { once: true }));
    try {
      await video.requestPictureInPicture();
    } catch (error) {
      rig.dispose();
      throw error;
    }

    // Some PiP windows pause the video itself instead of calling the Media Session handlers:
    // treat that as play / pause for the real track and keep the caption stream running.
    let closing = false;
    video.addEventListener('pause', () => {
      if (closing) return;
      actions.toggle();
      video.play().catch(() => {});
    });
    // Background tabs throttle timers; timeupdate keeps firing while the track plays.
    const heartbeat = setInterval(() => draw(), 500);
    const cleanup = () => {
      if (closing) return;
      closing = true;
      clearInterval(heartbeat);
      rig.dispose();
      setActive(null);
    };
    video.addEventListener('leavepictureinpicture', cleanup);
    return {
      tick: () => draw(),
      refresh: () => { rig.loadImage(getInfo().cover); draw(true); },
      close: () => {
        if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => {});
        cleanup();
      },
    };
  }

  /* ================================================================ Firefox: manual PiP */
  // Firefox has no requestPictureInPicture(), but its own PiP toggle works on any visible video
  // (hover button, or right-click → Watch in Picture-in-Picture). So the caption video sits in a
  // card on the page; once popped out, Firefox mirrors it on top while the card stays as its source.
  async function openFirefox() {
    const rig = canvasRig();
    const { video, draw } = rig;
    Object.assign(video.style, { position: 'static', left: '', top: '', width: '100%', height: 'auto',
      opacity: '1', pointerEvents: 'auto', display: 'block', aspectRatio: '16 / 9', borderRadius: '10px', background: '#000' });
    video.title = t('floatCaptions');
    let closing = false;
    const cleanup = () => {
      if (closing) return;
      closing = true;
      clearInterval(heartbeat);
      rig.dispose();
      card.remove();
      setActive(null);
    };
    const closeButton = h('button', { type: 'button', 'aria-label': t('close'), title: t('close'),
      style: { all: 'unset', cursor: 'pointer', display: 'grid', placeItems: 'center', width: '24px', height: '24px',
        borderRadius: '50%', color: 'var(--label-2, #888)', flex: 'none' },
      onclick: () => cleanup() }, icon('close'));
    const glyph = closeButton.querySelector('svg');
    if (glyph) Object.assign(glyph.style, { width: '16px', height: '16px', fill: 'none', stroke: 'currentColor', strokeWidth: '2', strokeLinecap: 'round' });
    const card = h('div', { class: 'dlook-float-card', role: 'dialog', 'aria-label': t('floatCaptions'),
      style: { position: 'fixed', right: '16px', bottom: '96px', width: '320px', boxSizing: 'border-box', zIndex: '2147483000', padding: '10px',
        display: 'grid', gap: '8px', borderRadius: '16px', background: 'var(--glass-strong, rgba(30,30,32,.92))',
        color: 'var(--label, #fff)', font: '12px/1.45 var(--font, system-ui, sans-serif)',
        boxShadow: '0 12px 40px rgba(0,0,0,.35)', border: '1px solid var(--separator, rgba(255,255,255,.12))',
        backdropFilter: 'blur(20px)' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600', fontSize: '13px' } },
        h('span', { style: { flex: '1' } }, t('floatCaptions')), closeButton),
      video,
      h('div', { style: { color: 'var(--label-2, #aaa)' } }, t('floatFirefoxHint')));
    // Copy the player's theme variables; the card lives on <body> so a transformed frame can't move it.
    const styles = getComputedStyle(frame);
    for (const name of THEME_VARS) card.style.setProperty(name, styles.getPropertyValue(name));
    document.body.append(card);
    rig.loadImage(getInfo().cover);
    draw(true);
    await video.play().catch(() => {});
    // Firefox's PiP window pauses the video itself: treat that as play / pause for the real track.
    video.addEventListener('pause', () => {
      if (closing) return;
      actions.toggle();
      video.play().catch(() => {});
    });
    const heartbeat = setInterval(() => draw(), 500);
    return {
      tick: () => draw(),
      refresh: () => { rig.loadImage(getInfo().cover); draw(true); },
      close: cleanup,
    };
  }

  /* ================================================================ Safari: canvas + Web Audio */
  // iOS only opens picture in picture for a playing video with a picture, and only inside the
  // tap itself. So a small canvas video is prepared as soon as a track plays (prewarm), and the
  // tap only switches it into picture in picture. When the track's audio may be read (offline
  // copies, or streaming with CORS enabled) it is routed through Web Audio into that video, so
  // the picture-in-picture video is the one making the sound; otherwise the video stays muted
  // and the track keeps playing from the normal player.
  let safari = null, graph = null;
  function safariRig() {
    if (!safari) safari = canvasRig({ visible: true });
    return safari;
  }
  if (mode === 'safari') media.addEventListener('play', () => { safariRig(); }, { once: true });

  // Web Audio takes the element over for good: a later cross-origin track without CORS would
  // then play silently. So the sound is only routed when every track is fetched with CORS
  // (localStorage['dlook-media-cors'] = 'use-credentials' | 'anonymous', applied below).
  function readableAudio() {
    return Boolean(media.crossOrigin) && Boolean(media.currentSrc || media.src);
  }
  if (mode === 'safari') {
    try {
      const cors = localStorage.getItem('dlook-media-cors');
      if (cors === 'use-credentials' || cors === 'anonymous') media.crossOrigin = cors;
    } catch {}
  }
  function audioOption() {
    try { return localStorage.getItem('dlook-float-audio') || 'webaudio'; } catch { return 'webaudio'; }
  }
  /** Sends the track's audio into the PiP video; returns an undo function, or null when not routed. */
  function routeAudio(rig) {
    if (audioOption() === 'muted' || !readableAudio()) return null;
    try {
      if (!graph) {
        const Context = window.AudioContext || window.webkitAudioContext;
        const context = new Context();
        graph = { context, source: context.createMediaElementSource(media), destination: context.createMediaStreamDestination() };
        graph.source.connect(context.destination);
      }
      const track = graph.destination.stream.getAudioTracks()[0];
      graph.source.disconnect();
      graph.source.connect(graph.destination);
      graph.context.resume?.();
      if (!rig.stream.getAudioTracks().includes(track)) rig.stream.addTrack(track);
      rig.video.muted = false;
      return () => {
        graph.source.disconnect();
        graph.source.connect(graph.context.destination);
        rig.stream.removeTrack(track);
        rig.video.muted = true;
      };
    } catch (error) {
      console.warn('[DLook] Web Audio routing failed', error);
      return null;
    }
  }
  // Once the element feeds Web Audio it can only be heard through it; keep the context running.
  media.addEventListener('play', () => { graph?.context.resume?.(); });

  function openSafari() {
    // Everything up to the presentation request runs synchronously inside the tap.
    const rig = safariRig();
    const { video } = rig;
    rig.loadImage(getInfo().cover);
    rig.draw(true);
    if (video.paused) video.play().catch(() => {});
    const unroute = routeAudio(rig);
    const inPip = () => video.webkitPresentationMode === 'picture-in-picture' || document.pictureInPictureElement === video;

    let done = false, heartbeat;
    const cleanup = () => {
      if (done) return;
      done = true;
      clearInterval(heartbeat);
      video.removeEventListener('webkitpresentationmodechanged', onMode);
      video.removeEventListener('leavepictureinpicture', cleanup);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('play', onPlay);
      unroute?.();
      video.play().catch(() => {});
      setActive(null);
    };
    const onMode = () => { if (video.webkitPresentationMode !== 'picture-in-picture') cleanup(); };
    // The PiP window's play / pause acts on this video: pass it on to the real track.
    const onPause = () => {
      if (done) return;
      if (unroute) media.pause(); else actions.toggle();
      video.play().catch(() => {});
    };
    const onPlay = () => { if (!done && unroute && media.paused) actions.toggle(); };
    video.addEventListener('webkitpresentationmodechanged', onMode);
    video.addEventListener('leavepictureinpicture', cleanup);
    video.addEventListener('pause', onPause);
    video.addEventListener('play', onPlay);

    const session = {
      tick: () => rig.draw(),
      refresh: () => { rig.loadImage(getInfo().cover); rig.draw(true); },
      close: () => {
        if (video.webkitPresentationMode === 'picture-in-picture') video.webkitSetPresentationMode('inline');
        else if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => {});
        cleanup();
      },
    };
    return new Promise((resolve, reject) => {
      const fail = error => { cleanup(); reject(error ?? new Error('picture in picture refused')); };
      try {
        if (video.webkitSupportsPresentationMode?.('picture-in-picture')) video.webkitSetPresentationMode('picture-in-picture');
        else video.requestPictureInPicture().catch(fail);
      } catch (error) { fail(error); return; }
      // webkitSetPresentationMode fails silently: check that the window actually opened.
      const started = Date.now();
      const check = setInterval(() => {
        if (inPip()) {
          clearInterval(check);
          heartbeat = setInterval(() => rig.draw(), 500);
          resolve(session);
        } else if (Date.now() - started > 2500) {
          clearInterval(check);
          fail();
        }
      }, 100);
    });
  }

  return {
    mode,
    active: () => Boolean(session),
    open,
    close,
    toggle: () => (session ? (close(), Promise.resolve()) : open()),
    tick: () => session?.tick(),
    refresh: () => session?.refresh(),
  };
}

/* ------------------------------------------------------------------ helpers */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function ellipsis(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let value = text;
  while (value && ctx.measureText(`${value}…`).width > max) value = value.slice(0, -1);
  return `${value}…`;
}

/** Wraps by words for spaced scripts and by characters for CJK. */
function wrap(ctx, text, max) {
  const tokens = String(text).match(/[　-鿿가-힯＀-￯]|[^\s　-鿿가-힯＀-￯]+|\s+/g) ?? [];
  const lines = [];
  let line = '';
  for (const token of tokens) {
    const next = line + token;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line.trimEnd());
      line = token.trimStart();
    } else line = next;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

const PIP_CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; overflow: hidden; background: var(--bg, #0b0c11); }
.fc {
  --fc-size: 22px;
  position: relative; height: 100vh; display: grid; grid-template-rows: auto 1fr auto; gap: 4px;
  padding: 10px 12px 8px; font-family: var(--font, system-ui); color: var(--label);
  background: radial-gradient(120% 90% at 0% 0%, var(--accent-soft), transparent 60%), var(--bg);
  -webkit-font-smoothing: antialiased; user-select: text;
}
.fc > :not(.fc-bg, .fc-progress) { position: relative; z-index: 1; }
.fc-bg { position: absolute; inset: 0; overflow: hidden; display: none; background-size: cover; background-position: center; }
.fc[data-cover] .fc-bg { display: block; }
.fc-bg { filter: blur(26px) saturate(170%); transform: scale(1.35); }
.fc-bg::after { content: ""; position: absolute; inset: 0; background: color-mix(in srgb, var(--bg) 58%, transparent); }
.fc[data-cover] { background: var(--bg); }
.fc[data-cover] .cue { text-shadow: 0 1px 10px color-mix(in srgb, var(--bg) 60%, transparent); }
.fc[data-minimal] { grid-template-rows: 1fr; padding: 4px 8px; }
.fc[data-minimal] .fc-head { display: none; }
.fc[data-minimal] .fc-bar { position: absolute; left: 8px; right: 8px; bottom: 6px; }
.fc[data-minimal] .fc-pane { -webkit-mask: linear-gradient(transparent, #000 15%, #000 85%, transparent); mask: linear-gradient(transparent, #000 15%, #000 85%, transparent); }
.fc-toggle[aria-pressed="true"] { color: var(--accent); background: var(--accent-soft); }
.fc-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
.fc-cover { width: 34px; height: 34px; border-radius: 8px; object-fit: cover; flex: none; box-shadow: 0 2px 8px rgba(0,0,0,.18); }
.fc-text { display: grid; min-width: 0; line-height: 1.25; }
.fc-title { font-size: 13px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fc-work { font-size: 11.5px; color: var(--label-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fc-pane {
  position: relative; overflow-y: auto; scrollbar-width: none; outline: none;
  -webkit-mask: linear-gradient(transparent, #000 22%, #000 78%, transparent);
  mask: linear-gradient(transparent, #000 22%, #000 78%, transparent);
}
.fc-pane::-webkit-scrollbar { display: none; }
.fc-out::before, .fc-out::after { content: ""; display: block; height: 50%; }
.fc-out { height: 100%; }
.cue {
  visibility: hidden; opacity: 0; text-align: center; padding: 2px 6px; cursor: pointer;
  font-size: var(--fc-size); font-weight: 700; line-height: 1.32; color: var(--label-2);
  transform: scale(var(--cue-scale, .8)); transform-origin: center;
  transition: transform .42s var(--spring, ease), opacity .3s ease, color .3s ease;
}
.cue p { margin: 0; overflow-wrap: anywhere; }
.cue + .cue { margin-top: .3em; }
.cue:is([data-offset="-1"], [data-offset="0"], [data-offset="1"]) { visibility: visible; opacity: var(--cue-opacity, .4); }
.cue[aria-current="true"] { color: var(--label); }
.cue p + p { margin-top: 2px; font-size: .74em; font-weight: 600; color: var(--label-2); }
.fc-pane[data-browsing] .cue { transition: none; }
.fc-pane[data-mode="single"] { overflow-y: hidden; touch-action: none; -webkit-mask: none; mask: none; }
.fc-pane[data-mode="single"] .cue:not([aria-current="true"]),
.fc-pane[data-mode="single"] .fc-out[data-gap] .cue { visibility: hidden; opacity: 0; }
.fc-pane[data-mode="single"] .fc-out:not([data-gap]) .cue[aria-current="true"] { transform: none; opacity: 1; }
.fc-empty { display: none; margin: 0; position: absolute; inset: 0; place-content: center; text-align: center; color: var(--label-3); font-weight: 600; font-size: 14px; }
.fc[data-empty] .fc-empty { display: grid; }
.fc[data-empty] .fc-out { display: none; }
.fc-bar {
  display: flex; align-items: center; gap: 2px; padding: 3px 4px; border-radius: 999px;
  background: var(--glass-strong); box-shadow: inset 0 0 0 .5px var(--separator);
  opacity: 0; transform: translateY(6px); transition: opacity .25s ease, transform .35s var(--spring, ease);
  user-select: none;
}
.fc:hover .fc-bar, .fc:focus-within .fc-bar { opacity: 1; transform: none; }
.fc-ib {
  appearance: none; border: 0; background: transparent; color: var(--label); width: 30px; height: 30px; border-radius: 999px;
  display: grid; place-items: center; cursor: pointer; padding: 0; flex: none;
}
.fc-ib:hover { background: var(--fill); }
.fc-ib:active { transform: scale(.92); }
.fc-ib svg { width: 18px; height: 18px; }
.fc-play { width: 34px; height: 34px; background: var(--accent); color: var(--accent-ink, #fff); }
.fc-play:hover { background: var(--accent-2, var(--accent)); }
.fc-play svg { width: 18px; height: 18px; }
.fc-sm svg { width: 17px; height: 17px; }
.fc-time { margin-left: 6px; font-size: 11px; font-variant-numeric: tabular-nums; color: var(--label-2); white-space: nowrap; }
.fc-spacer { flex: 1; }
.fc-progress { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--accent); transform-origin: left; transform: scaleX(0); }
.i-line { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.i-fill { fill: currentColor; }
@media (max-width: 400px) { .fc-time { display: none; } }
@media (max-width: 330px) { .fc-sm:not(.fc-toggle) { display: none; } }
@media (max-height: 170px) { .fc-head { display: none; } }
`;
