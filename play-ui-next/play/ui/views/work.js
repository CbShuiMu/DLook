// Work page: cover hero, primary play/read action, offline saving, lists, share, hide,
// details and a file browser. Desktop uses two columns (sticky hero + files);
// mobile stacks a blurred-cover hero above the file list.
import { h, clear, formatBytes, formatTime, scrollWithin } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { t, localized, lang } from '../../core/i18n.js';
import * as kit from '../kit.js';
import * as prefs from '../../core/prefs.js';
import { page } from '../page.js';
import { coverImage, workRow } from '../cards.js';
import * as api from '../../data/api.js';
import { PLAY } from '../../core/http.js';
import * as source from '../../data/source.js';
import * as offline from '../../data/offline.js';
import * as covers from '../../data/covers.js';
import * as userCaptions from '../../data/user-captions.js';
import * as progress from '../../data/progress.js';
import { workTitle, circleOf, authorNames, voiceNames, creditsOf, categoryOf, readable, kindIcon, listsContaining } from '../state.js';

const kindIcons = { folder: 'folder', audio: 'headphones', video: 'film', image: 'photo', pdf: 'doc', text: 'doc', vtt: 'captions', html: 'globe', epub: 'book', other: 'doc',
  ebook_fixed: 'book', ebook_webtoon: 'book', ebook_voicecomic: 'book', voicecomic: 'book', voicecomic_v2: 'book' };
// E-books (comipo / Linku: fixed-layout, webtoon, voice comics, reflowable EPUB) open in DLsite
// Play's book viewer at /work/:workno/viewer/:path, not the file viewer at /view/ (blank for them).
const BOOK_KINDS = ['ebook_fixed', 'ebook_webtoon', 'ebook_voicecomic', 'voicecomic_v2', 'epub_reflowable', 'epub'];
// Reflowable EPUB (comipo novels) and HTML voice comics have no route of their own: DLsite Play
// opens them from its file list in a separate viewer window after a DRM key exchange. DLook
// hands those over to the official work page, where one click on the file opens that viewer.
const OFFICIAL_ONLY = ['epub_reflowable', 'epub', 'voicecomic'];
// Store language codes → the language filter of the series sheet. Chinese shows both scripts.
const LANGUAGES = [
  { value: 'ja', label: 'langJa', codes: ['JPN'] },
  { value: 'hans', label: 'langHans', codes: ['CHI_HANS', 'CHI_HANT', 'CHI'] },
  { value: 'hant', label: 'langHant', codes: ['CHI_HANT'] },
  { value: 'en', label: 'langEn', codes: ['ENG'] },
  { value: 'ko', label: 'langKo', codes: ['KO_KR'] },
];

export async function create(app, route) {
  const { state } = app;
  const { workno } = route.params;
  let folder = route.params.folder ?? '';
  let light = state.findWork(workno);
  let info = null, tree = null, treeError = null;

  /* ---------------- scaffold */
  const heartButton = kit.iconButton('heart', t('addToList'), (e, b) => openLists(b), { className: 'act-heart', tone: 'glass' });
  const shareButton = kit.iconButton('share', t('share'), () => share(), { tone: 'glass' });
  const moreButton = kit.iconButton('more', t('more'), (e, b) => openMore(b), { tone: 'glass' });
  const scaffold = page(app, { title: light ? workTitle(light) : workno, back: '/', actions: [shareButton, moreButton], className: 'work' });
  const { node, scroller, content } = scaffold;
  scaffold.heading.hidden = true;

  const heroCover = h('div', { class: 'hero-cover' });
  const heroBackdrop = h('div', { class: 'hero-backdrop', 'aria-hidden': 'true' });
  const titleNode = h('h1', { class: 'work-title' });
  const circleNode = h('div', { class: 'work-circle' });
  const castNode = h('div', { class: 'work-cast' });
  const metaNode = h('div', { class: 'work-meta' });
  const seriesNode = h('div', { class: 'work-series' });
  const primary = h('div', { class: 'primary-actions' });
  const offlineLine = h('div', { class: 'offline-line', role: 'status' });
  const hero = h('section', { class: 'hero' }, heroBackdrop, heroCover,
    h('div', { class: 'hero-text' }, titleNode, circleNode, seriesNode, castNode, metaNode, primary, offlineLine));
  const crumbs = h('nav', { class: 'crumbs', 'aria-label': t('files') });
  const fileList = h('ol', { class: 'files' });
  const filesSection = h('section', { class: 'files-section' }, h('div', { class: 'section-head' }, h('h2', { text: t('files') }), crumbs), fileList);
  const detailsSection = h('section', { class: 'details-section' });
  content.append(h('div', { class: 'work-layout' }, h('div', { class: 'work-aside' }, hero), h('div', { class: 'work-main' }, filesSection, detailsSection)));

  /* ---------------- hero */
  function paintHero() {
    const work = light ?? (info ? api.normalize({ workno, ...info }) : null);
    const title = work ? workTitle(work) : workno;
    scaffold.setTitle(title);
    titleNode.textContent = title;
    titleNode.title = title;
    const circle = work && circleOf(work);
    clear(circleNode, circle ? h('a', { href: `/library/author/${encodeURIComponent(circle.name)}`, class: 'link' }, icon('people'), h('span', { text: circle.name })) : null);
    const names = work ? voiceNames(work) : [];
    clear(castNode, names.slice(0, 8).map(name => h('a', { href: `/library/voice/${encodeURIComponent(name)}`, class: 'cast-chip', text: name })));
    const category = work ? categoryOf(work) : 'other';
    const facts = [
      h('span', { class: 'fact' }, icon(kindIcon(category)), t(category)),
      work?.released ? h('span', { class: 'fact' }, icon('clock'), new Date(work.released).toLocaleDateString(lang())) : null,
      work?.age && work.age !== 'all' ? h('span', { class: 'fact age', text: work.age.toUpperCase() }) : null,
      h('span', { class: 'fact mono', text: workno }),
    ];
    clear(metaNode, ...facts);
    const series = work?.series ?? light?.series;
    clear(seriesNode, series?.id ? h('button', { type: 'button', class: 'series-button', title: t('seriesAll'), onclick: () => openSeries(series) },
      icon('series'), h('span', { class: 'series-label', text: t('series') }), h('strong', { text: series.name || series.id })) : null);
    const image = work?.image ?? info?.images?.main;
    if (image && !heroCover.firstChild) {
      const img = coverImage(image, { eager: true });
      // The card takes the image's own proportions, so the whole cover shows (no cropping).
      const fit = () => {
        if (!img.naturalWidth || !img.naturalHeight) return;
        heroCover.style.setProperty('--ratio', String(img.naturalWidth / img.naturalHeight));
        heroCover.setAttribute('data-fit', '');
      };
      img.addEventListener('load', fit);
      if (img.complete) fit();
      heroCover.append(img);
      covers.cached(image).then(url => { heroBackdrop.style.backgroundImage = `url(${JSON.stringify(url ?? image)})`; });
    }
    paintPrimary();
    paintHeart();
  }

  function primaryLabel() {
    const category = light ? categoryOf(light) : info ? categoryOf(api.normalize({ workno, ...info })) : 'other';
    const activity = state.get('activity')?.get(workno);
    const resume = activity && Number(activity.progress_percentage) > 0 && Number(activity.progress_percentage) < 100 && activity.last_unit_key;
    if (readable(category)) return { text: resume ? t('resumeRead') : t('read'), icon: 'book', category, resume };
    if (category === 'video') return { text: resume ? t('resumeWatch') : t('watch'), icon: 'playFill', category, resume };
    if (category === 'audio') return { text: resume ? t('resume') : t('listen'), icon: 'playFill', category, resume };
    if (notPlayable()) return { text: t('zipDownload'), icon: 'download', category, resume: false, download: true };
    return { text: t('open'), icon: 'forward', category, resume };
  }

  function paintPrimary() {
    const label = primaryLabel();
    const playing = app.player.current();
    const isPlaying = playing?.workno === workno && playing.playing;
    const main = kit.pill(isPlaying ? 'pauseFill' : label.icon, isPlaying ? t('pause') : label.text, () => start(), { className: 'primary' });
    // The progress sits inside the button, so the action row stays a single aligned line.
    if (label.resume && !isPlaying) {
      const activity = state.get('activity')?.get(workno);
      main.append(h('span', { class: 'pill-progress', text: `${activity.progress_percentage}%` }));
    }
    const saveButton = offlineButton();
    clear(primary, main, saveButton, heartButton);
  }

  function paintHeart() {
    const inList = listsContaining(workno).length > 0;
    heartButton.toggleAttribute('data-on', inList);
    clear(heartButton, icon(inList ? 'heartFill' : 'heart'));
    heartButton.setAttribute('aria-label', inList ? t('inList') : t('addToList'));
    heartButton.title = heartButton.getAttribute('aria-label');
  }

  /* ---------------- start playback / reading */
  async function start() {
    const playing = app.player.current();
    if (playing?.workno === workno) { app.player.toggle(); return; }
    const label = primaryLabel();
    if (label.download) { downloadZip(); return; }
    if (label.category === 'audio' || label.category === 'video') {
      const activity = state.get('activity')?.get(workno);
      const select = label.resume ? { key: activity.last_unit_key } : undefined;
      let started = await app.player.playEntries([{ workno }], { select, resume: Boolean(select), returnHref: route.url.pathname, expand: app.mode() === 'mobile' || label.category === 'video' });
      if (!started && select) started = await app.player.playEntries([{ workno }], { resume: false, returnHref: route.url.pathname, expand: app.mode() === 'mobile' || label.category === 'video' });
      if (!started) kit.toast(t('playFailed'), { icon: 'warning' });
      return;
    }
    // Comics: open the first readable file (or the one last read).
    if (!tree && !treeError) await treeTask;
    if (!tree && [401, 402, 403].includes(treeError?.status)) {
      // The account has no access: say so instead of silently doing nothing.
      kit.toast(t('noAccess'), { icon: 'warning', duration: 3200 });
      return;
    }
    if (!tree) {
      // No file list (still loading or unavailable): let the official page open the work.
      openOfficial(`/work/${workno}`);
      return;
    }
    const nodes = flatten(tree);
    const activity = state.get('activity')?.get(workno);
    const last = activity?.last_unit_key && nodes.find(file => file.hashname === activity.last_unit_key);
    const target = last ?? nodes.find(file => file.kind === 'image' || file.kind === 'pdf' || BOOK_KINDS.includes(file.kind)) ?? nodes.find(file => file.kind !== 'folder');
    if (target) openFile(target);
    else app.go(`/work/${workno}/tree`);
  }

  const flatten = nodes => nodes.flatMap(file => file.kind === 'folder' ? flatten(file.children) : [file]);

  /* ---------------- offline */
  let savedState = null;
  function offlineButton() {
    const job = offline.job(workno);
    const result = offline.result(workno);
    const status = job ?? result ?? savedState;
    const complete = status && status.total > 0 && status.saved === status.total && !job;
    const playable = primaryLabel().category === 'audio' || primaryLabel().category === 'video' || savedState;
    if (!playable) return null;
    const ring = job ? h('i', { class: 'ring live', style: { '--p': `${status.total ? ((status.saved + (job.fraction || 0)) / status.total) * 100 : 4}%` } }) : null;
    const button = kit.iconButton(job ? 'pause' : complete ? 'downloaded' : 'download',
      job ? t('pauseSaving') : complete ? t('saved') : status?.saved ? t('resumeSaving') : t('saveOffline'),
      () => job ? offline.pause(workno) : complete ? offlineMenu(button) : saveOffline(), { className: 'act-save', tone: 'glass' });
    if (ring) button.append(ring);
    button.toggleAttribute('data-on', Boolean(complete));
    paintOfflineLine(status, job);
    return button;
  }
  function paintOfflineLine(status, job) {
    const parts = [];
    if (status?.total) parts.push(t('savedCount', status.saved, status.total));
    if (status?.message) parts.push(t(status.message, status.failed));
    if (status?.status >= 400) parts.push(`(HTTP ${status.status})`);
    offlineLine.textContent = job || status?.message || (status && status.saved < status.total) ? parts.join(' · ') : '';
    offlineLine.toggleAttribute('data-error', Boolean(status?.message && status.message !== 'stopped'));
  }
  async function saveOffline() {
    const locale = offline.localeFor(lang());
    const { work, reason, status } = await source.eligibility(workno, locale).catch(() => ({ reason: 'networkFailed' }));
    if (!work) { kit.toast(status ? `${t(reason)} (HTTP ${status})` : t(reason), { icon: 'warning', duration: 4200 }); return; }
    offline.save(workno, work);
  }
  function offlineMenu(anchor) {
    kit.menu(anchor, [
      { label: t('offline'), icon: 'download', onSelect: () => app.go(offline.offlineHref) },
      { label: t('removeOffline'), icon: 'trash', destructive: true, onSelect: async () => {
        if (!await kit.confirmDialog({ title: t('removeOffline'), message: t('removeOfflineConfirm', titleNode.textContent), confirm: t('delete'), destructive: true })) return;
        try { await offline.remove(workno); savedState = null; paintPrimary(); kit.toast(t('removed')); } catch { kit.toast(t('removeFailed'), { icon: 'warning' }); }
      } },
    ], { title: t('saved') });
  }
  const offOffline = offline.onChange(changed => {
    if (changed !== workno) return;
    offline.state(workno).then(value => { savedState = value; paintPrimary(); paintFiles(); }).catch(() => {});
  });
  offline.state(workno).then(value => { savedState = value; paintPrimary(); }).catch(() => {});

  /* ---------------- lists / share / hide */
  async function openLists(anchor) {
    const lists = state.get('mylist') ?? await state.loadCollections('mylist').catch(() => []);
    const items = lists.map(list => {
      const has = Array.isArray(list.data) && list.data.includes(workno);
      return { label: list.title, icon: 'folder', checked: has, onSelect: async () => {
        try {
          if (has) { await api.removeFromMylist(list.id, workno); kit.toast(t('removed')); }
          else { await api.addToMylist(list.id, workno); kit.toast(t('added', list.title), { icon: 'heartFill' }); }
          await state.refreshCollections('mylist');
          paintHeart();
          kit.animate(heartButton, [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 420 });
        } catch { kit.toast(t('updateFailed'), { icon: 'warning' }); }
      } };
    });
    kit.menu(anchor, [...items, items.length ? 'separator' : null,
      { label: t('newMylist'), icon: 'plus', onSelect: async () => {
        const name = await kit.promptDialog({ title: t('newMylist'), label: t('listName'), confirm: t('create') });
        if (!name) return;
        try {
          const created = await api.createCollection('mylist', name);
          if (created?.mylist_id) await api.addToMylist(created.mylist_id, workno);
          await state.refreshCollections('mylist');
          paintHeart();
          kit.toast(t('added', name), { icon: 'heartFill' });
        } catch { kit.toast(t('createFailed'), { icon: 'warning' }); }
      } }], { title: t('chooseList') });
  }
  async function share() {
    const url = `https://play.dlsite.com/work/${workno}`;
    const title = titleNode.textContent;
    try {
      if (navigator.share && app.mode() === 'mobile') await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); kit.toast(t('copied'), { icon: 'share' }); }
    } catch (error) {
      if (error?.name !== 'AbortError') { try { await navigator.clipboard.writeText(url); kit.toast(t('copied')); } catch {} }
    }
  }
  function openMore(anchor) {
    const hidden = state.get('hidden')?.has(workno);
    kit.menu(anchor, [
      { label: t('share'), icon: 'share', onSelect: share },
      { label: t('addToList'), icon: 'heart', onSelect: () => openLists(heartButton) },
      'separator',
      { label: hidden ? t('unhide') : t('hide'), icon: hidden ? 'eye' : 'eyeOff', onSelect: async () => {
        try { await state.setHidden(workno, !hidden); kit.toast(hidden ? t('unhiddenDone') : t('hiddenDone'), { icon: hidden ? 'eye' : 'eyeOff' }); } catch { kit.toast(t('updateFailed'), { icon: 'warning' }); }
      } },
      // Hidden only once the work data says it cannot be downloaded (DLsite Play's own rule).
      info?.downloadable === false ? null : { label: info?.pc_file_size ? `${t('zipDownload')} · ${formatBytes(info.pc_file_size)}` : t('zipDownload'), icon: 'download', immediate: true, onSelect: downloadZip },
      tree && flatten(tree).some(file => file.kind === 'audio' || file.kind === 'video')
        ? { label: t('importCaptionsBatch'), icon: 'captions', immediate: true, onSelect: importCaptions } : null,
      // The work's DLsite store page through DLook's affiliate link (DLaf, aid DL00k).
      { label: t('viewInStore'), icon: 'external', immediate: true, onSelect: () => window.open(storeLink(workno), '_blank', 'noopener') },
    ].filter(Boolean), { title: titleNode.textContent });
  }
  /**
   * The original download of the whole work, as DLsite Play's file list offers it:
   * /api/v3/download in a new tab. Phones and tablets get the smartphone download page
   * when the work has one (method sp_page), everything else the ZIP archive.
   */
  function downloadZip() {
    const touch = /iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    const method = touch && info?.has_sp_download_content && info.app_type !== 'playbox' ? 'sp_page' : 'zip';
    const url = new URL('/api/v3/download', PLAY);
    url.search = new URLSearchParams({ workno, method }).toString();
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  /** Shows the official screen for this URL (DLook steps aside). */
  /** DLsite redirects /home/work/ to the work's own floor (maniax, books, pro…). */
  function storeLink(id) {
    const target = `https://www.dlsite.com/home/work/=/product_id/${encodeURIComponent(id)}.html?utm_medium=affiliate&utm_campaign=bnlink&utm_content=text`;
    return `https://dlaf.jp/home/dlaf/=/aid/DL00k/url/${encodeURIComponent(target)}`;
  }
  function openOfficial(path) {
    app.go(path);
    document.documentElement.setAttribute('data-dn-pass', '');
    app.frame.setAttribute('data-pass', '');
  }

  /* ---------------- files */
  /**
   * Like DLsite Play, caption files attached to an audio/video file in the same folder are
   * hidden: the one its playfile links to, or one named after it ("01.mp3.vtt", "01.vtt").
   */
  function withoutCaptionFiles(nodes) {
    const media = nodes.filter(file => file.kind === 'audio' || file.kind === 'video');
    if (!media.length) return nodes;
    const linked = new Set(media.map(file => file.playfile?.[file.kind]?.vtt).filter(Boolean));
    const stems = new Set(media.flatMap(file => [file.name, file.name.replace(/\.[^.]+$/, '')]).map(name => name.toLowerCase()));
    return nodes.filter(file => file.kind !== 'vtt' || !(linked.has(file.hashname) || stems.has(file.name.replace(/\.[^.]+$/, '').toLowerCase())));
  }
  // Most works wrap everything in one top folder; open it directly to save a tap.
  const effectiveFolder = () => !folder && tree?.length === 1 && tree[0].kind === 'folder' ? tree[0].path : folder;
  function folderNodes() {
    let nodes = tree ?? [];
    const current = effectiveFolder();
    for (const segment of current ? current.split('/') : []) nodes = nodes.find(entry => entry.kind === 'folder' && entry.name === segment)?.children ?? [];
    if (prefs.get('hideCaptionFiles')) nodes = withoutCaptionFiles(nodes);
    // Folders first, like DLsite Play; otherwise the work's own order.
    return nodes.filter(file => file.kind === 'folder').concat(nodes.filter(file => file.kind !== 'folder'));
  }
  function paintCrumbs() {
    const current = effectiveFolder();
    const parts = current ? current.split('/') : [];
    clear(crumbs,
      h('a', { href: `/work/${workno}`, class: 'crumb', 'aria-current': parts.length ? undefined : 'page' }, icon('folder'), h('span', { text: workno })),
      parts.map((part, index) => [h('span', { class: 'crumb-sep', 'aria-hidden': 'true' }, icon('forward')),
        h('a', { href: `/work/${workno}/tree/${parts.slice(0, index + 1).map(encodeURIComponent).join('/')}`, class: 'crumb', 'aria-current': index === parts.length - 1 ? 'page' : undefined, text: part })]));
  }
  // Games and software (playable: false) have no file list on Play; offer the download instead.
  const notPlayable = () => (light ?? (info ? { playable: info.playable !== false } : null))?.playable === false;
  function paintFiles() {
    paintCrumbs();
    if (notPlayable() && !offlineTracks.length) {
      clear(fileList, h('li', {}, kit.emptyState(kindIcon(categoryOf(light ?? api.normalize({ workno, ...info }))), t('notPlayable'), t('notPlayableHint'),
        info?.downloadable === false ? null : kit.pill('download', info?.pc_file_size ? `${t('zipDownload')} · ${formatBytes(info.pc_file_size)}` : t('zipDownload'), downloadZip, { tone: 'soft' }))));
      return;
    }
    const denied = [401, 402, 403].includes(treeError?.status);
    if (treeError && offlineTracks.length) {
      // No online access (offline, or the account lost the entitlement): browse the saved copy.
      tree = offlineTree(offlineTracks);
      filesSection.querySelector('.files-note')?.remove();
      fileList.before(h('p', { class: 'files-note', role: 'status' }, icon(denied ? 'warning' : 'wifiOff'), denied ? t('noAccessSaved') : t('offlineNotice')));
    } else if (treeError) {
      clear(fileList, h('li', {}, denied ? kit.emptyState('warning', t('noAccess'), t('noAccessHint')) : kit.errorState(t('catalog'), () => loadTree(true))));
      return;
    }
    if (!tree) { clear(fileList, ...Array.from({ length: 6 }, () => h('li', { class: 'file skeleton-row' }, h('i', { class: 'shimmer' })))); return; }
    const nodes = folderNodes();
    const playing = app.player.current();
    const saved = new Set((savedState?.saved ? offlineTracks : []).map(track => offline.trackPath(track)));
    if (!nodes.length) { clear(fileList, h('li', { class: 'files-empty', text: t('noFiles') })); return; }
    const media = nodes.filter(file => file.kind === 'audio' || file.kind === 'video');
    const rows = nodes.map(file => {
      const isMedia = file.kind === 'audio' || file.kind === 'video';
      const isPlaying = playing?.workno === workno && playing.path === file.path;
      const duration = Number(file.playfile?.[file.kind]?.duration ?? file.playfile?.[file.kind]?.optimized?.duration);
      const unit = isMedia ? unitProgress.get(file.hashname) : null;
      const ratio = unit ? (unit.completed ? 1 : Math.min(1, Number(unit.position) / (Number(unit.total) || duration || Infinity))) : 0;
      const row = h('li', { class: `file kind-${file.kind}`, 'data-playing': isPlaying ? '' : undefined },
        h('button', { type: 'button', class: 'file-main', onclick: () => openFile(file) },
          h('span', { class: 'file-icon' }, icon(kindIcons[file.kind] ?? 'doc'), isPlaying ? h('span', { class: 'eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')) : null),
          h('span', { class: 'file-name' }, h('strong', { text: file.name.replace(/\.[a-z0-9]{2,5}$/i, '') }),
            h('small', { class: 'file-sub' }, h('span', { text: file.kind === 'folder' ? t('items', countFiles(file)) : [file.name.split('.').pop()?.toUpperCase(), Number.isFinite(duration) ? formatTime(duration) : null].filter(Boolean).join(' · ') }),
              // Remembered position, like DLsite Play's file list: a bar on the format line (so the
              // name keeps the full width), and a tick once finished.
              unit && (ratio > 0 || unit.completed) ? h('span', { class: 'file-progress', 'data-done': unit.completed || ratio >= .98 ? '' : undefined, title: unit.completed ? t('played') : `${Math.round(ratio * 100)}%` },
                h('i', { vars: { '--p': `${Math.round(ratio * 1000) / 10}%` } }), unit.completed || ratio >= .98 ? icon('check') : null) : null)),
          saved.has(file.path) ? h('span', { class: 'file-saved', title: t('saved') }, icon('downloaded')) : null,
          file.kind === 'folder' ? icon('forward', 'chevron') : null),
        hasFileMenu(file) ? kit.iconButton('more', t('more'), (e, b) => fileMenu(b, file), { size: 'sm', className: 'file-add', tone: 'soft' }) : null);
      return row;
    });
    clear(fileList, ...rows);
    if (media.length > 1) fileList.prepend(h('li', { class: 'file-folder-play' }, kit.pill('playFill', t('playFolder'), () => playFolder(media), { tone: 'soft' })));
    kit.stagger(fileList.children, { step: 12, max: 12, distance: 6 });
  }
  const countFiles = file => flatten(file.children ?? []).length;

  /* ---------------- remembered positions (per track) */
  let unitProgress = new Map(), progressTimer = 0;
  async function loadProgress() {
    const data = await progress.activity(workno);
    const units = data?.unit_progress;
    const list = Array.isArray(units) ? units : units && typeof units === 'object' ? Object.entries(units).map(([key, unit]) => ({ key, ...unit })) : [];
    unitProgress = new Map(list.filter(unit => unit?.key).map(unit => [unit.key, unit]));
    if (unitProgress.size) paintFiles();
  }
  // Refreshed after playback pauses or moves on (the player reports the position then).
  const refreshProgress = () => { clearTimeout(progressTimer); progressTimer = setTimeout(loadProgress, 1500); };
  loadProgress();
  let offlineTracks = [];
  offline.get(workno).then(work => { offlineTracks = work?.tracks ?? []; paintFiles(); });

  /** Imports caption files for this work's tracks, matched by file name. */
  async function importCaptions() {
    const files = await userCaptions.pick({ multiple: true });
    if (!files.length || !tree) return;
    const tracks = flatten(tree).filter(file => file.kind === 'audio' || file.kind === 'video');
    const { pairs, unmatched } = userCaptions.match(files, tracks);
    // A single file that matches no name goes to the only track, when there is exactly one.
    if (!pairs.length && files.length === 1 && tracks.length === 1 && files[0].cues.length) pairs.push({ file: files[0], track: tracks[0] });
    try {
      await Promise.all(pairs.map(({ file, track }) => userCaptions.save(workno, track.path, file)));
    } catch { kit.toast(t('updateFailed'), { icon: 'warning' }); return; }
    const count = new Set(pairs.map(pair => pair.track.path)).size;
    if (count) kit.toast(unmatched.length ? `${t('captionsMatched', count)} · ${t('captionsUnmatched', unmatched.length)}` : t('captionsMatched', count), { icon: 'captions' });
    else kit.toast(files.every(file => !file.cues.length) ? t('captionsUnsupported') : t('captionsUnmatched', unmatched.length), { icon: 'warning' });
  }
  function openFile(file) {
    if (file.kind === 'folder') { app.go(`/work/${workno}/tree/${file.path.split('/').map(encodeURIComponent).join('/')}`); return; }
    if (file.kind === 'audio' || file.kind === 'video') {
      app.player.playEntries([{ workno }], { select: { path: file.path }, resume: true, returnHref: route.url.pathname, expand: file.kind === 'video' || app.mode() === 'mobile' })
        .then(started => { if (!started) kit.toast(t('playFailed'), { icon: 'warning' }); });
      return;
    }
    // Images and PDFs open in the DLook reader; other types use the official viewer.
    // DLsite Play routes the whole file path as ONE segment (slashes encoded as %2F).
    if (OFFICIAL_ONLY.includes(file.kind)) {
      openOfficial(`/work/${workno}`);
      kit.toast(t('openOfficialReader'), { icon: 'book', duration: 4200 });
      return;
    }
    if (BOOK_KINDS.includes(file.kind)) {
      app.go(`/work/${workno}/viewer/${encodeURIComponent(file.path)}`);
      return;
    }
    const href = `/work/${workno}/view/${encodeURIComponent(file.path)}`;
    // The view route decides: DLook reader (images/PDF), DLook text page, or the official viewer.
    app.go(href);
  }
  function playFolder(media) {
    const first = media[0];
    app.player.playEntries([{ workno }], { select: { path: first.path }, resume: false, returnHref: route.url.pathname, expand: app.mode() === 'mobile' });
  }
  /* Row "…" menus: tracks (playlist, captions), single files and folders (download). */
  const isTrack = file => file.kind === 'audio' || file.kind === 'video';
  // Folders offer their captions and text files (images are many and are better taken as ZIP).
  const folderDownloads = folder => flatten(folder.children ?? []).filter(node => (node.kind === 'vtt' || node.kind === 'text') && source.downloadable(node));
  const hasFileMenu = file => isTrack(file) || source.downloadable(file) || (file.kind === 'folder' && folderDownloads(file).length > 0);

  async function fileMenu(anchor, file) {
    if (file.kind === 'folder') {
      const files = folderDownloads(file);
      kit.menu(anchor, [{ label: t('downloadTexts', files.length), icon: 'download', onSelect: () => downloadFiles(files) }], { title: file.name });
      return;
    }
    if (!isTrack(file)) {
      kit.menu(anchor, [{ label: t('downloadFile'), hint: file.kind === 'vtt' ? t('downloadCaptionHint') : undefined, icon: 'download', onSelect: () => downloadFiles([file]) }], { title: file.name });
      return;
    }
    const audio = file.kind === 'audio';
    const [lists, record] = await Promise.all([
      audio ? state.get('playlist') ?? state.loadCollections('playlist').catch(() => []) : [],
      userCaptions.get(workno, file.path).catch(() => null),
    ]);
    kit.menu(anchor, [
      ...(audio ? [{ section: t('addToPlaylist') }, ...playlistItems(file, lists ?? []), 'separator'] : []),
      { section: t('captions') },
      { label: record ? t('replaceCaptions') : t('importCaptions'), hint: record?.name, icon: 'captions', immediate: true, onSelect: () => importTrackCaptions(file) },
      record ? { label: t('removeImported'), icon: 'close', destructive: true, onSelect: () => userCaptions.remove(workno, file.path).then(() => kit.toast(t('importedRemoved'), { icon: 'captions' })) } : null,
    ], { title: file.name });
  }
  async function downloadFiles(files) {
    let done = 0;
    if (files.length > 1) kit.toast(t('downloadingFiles', files.length), { icon: 'download' });
    for (const file of files) {
      try {
        const { blob, name } = await source.fileBlob(workno, file);
        source.saveBlob(blob, name);
        done++;
        // Browsers drop downloads that start in the same instant; space them out a little.
        if (files.length > 1) await new Promise(resolve => setTimeout(resolve, 350));
      } catch {}
    }
    if (done === files.length) kit.toast(files.length > 1 ? t('downloadedFiles', done) : t('downloadStarted'), { icon: 'download' });
    else kit.toast(done ? `${t('downloadedFiles', done)} · ${t('downloadFailedCount', files.length - done)}` : t('downloadFailed'), { icon: 'warning' });
  }
  async function importTrackCaptions(file) {
    const [picked] = await userCaptions.pick();
    if (!picked) return;
    if (!picked.cues.length) { kit.toast(t('captionsUnsupported'), { icon: 'warning' }); return; }
    try {
      await userCaptions.save(workno, file.path, picked);
      kit.toast(t('captionsImported', picked.cues.length), { icon: 'captions' });
    } catch { kit.toast(t('updateFailed'), { icon: 'warning' }); }
  }
  function playlistItems(file, lists) {
    const src = file.path;
    return [
      ...lists.map(list => ({ label: list.title, icon: 'queue', onSelect: async () => {
        try { await api.addToPlaylist(list.id, { workno, src }); await state.refreshCollections('playlist'); kit.toast(t('added', list.title), { icon: 'queue' }); }
        catch { kit.toast(t('updateFailed'), { icon: 'warning' }); }
      } })),
      { label: t('newPlaylist'), icon: 'plus', onSelect: async () => {
        const name = await kit.promptDialog({ title: t('newPlaylist'), label: t('listName'), confirm: t('create') });
        if (!name) return;
        try {
          const created = await api.createCollection('playlist', name);
          if (created?.playlist_id) await api.addToPlaylist(created.playlist_id, { workno, src });
          await state.refreshCollections('playlist');
          kit.toast(t('added', name), { icon: 'queue' });
        } catch { kit.toast(t('createFailed'), { icon: 'warning' }); }
      } },
    ];
  }

  /* ---------------- series */
  /**
   * The works of this series in the library. Works sold per language (originals and their
   * translations) would otherwise all sit together; a language row narrows them down, and
   * Chinese shows simplified and traditional together (some works only have one of them).
   */
  async function openSeries(series) {
    const library = new Map((state.get('library')?.works ?? []).map(work => [work.workno, work]));
    const panel = kit.sheet({ title: series.name || t('seriesTitle'), className: 'series-sheet' });
    const langRow = h('div', { class: 'series-langs', role: 'radiogroup', 'aria-label': t('langAll') });
    const list = h('div', { class: 'rows series-list' }, kit.spinner());
    const count = h('p', { class: 'series-count' });
    panel.body.append(count, langRow, list);
    panel.body.addEventListener('click', event => { if (event.target.closest('a[href]')) panel.close(null); });
    // The whole series from DLsite Play (bought or not); the library alone when that fails.
    const data = await api.seriesWorks(workno).catch(() => null);
    let entries = Array.isArray(data?.works) && data.works.length
      ? data.works.map(item => {
        const owned = library.get(item.workno);
        return owned ? { work: owned, owned: true } : {
          owned: Boolean(item.readable),
          work: { workno: item.workno, name: item.name ?? {}, type: item.work_type, age: item.age, image: item.work_thumbnail_url, thumb: item.work_thumbnail_url,
            released: Date.parse(item.release_date) || 0, maker: item.author_name ? { name: { ja_JP: item.author_name } } : null },
        };
      })
      : [...library.values()].filter(work => work.series?.id === series.id).map(work => ({ work, owned: true }));
    if (!entries.some(entry => entry.work.workno === workno) && (light ?? info)) entries.push({ work: light ?? api.normalize({ workno, ...info }), owned: true });
    // Bought works first, then the ones still missing; each group in release order.
    entries.sort((a, b) => Number(b.owned) - Number(a.owned) || (a.work.released || 0) - (b.work.released || 0) || a.work.workno.localeCompare(b.work.workno));
    let languages = {}, chosen = 'all';
    // The store lookup can miss works (unreleased, other sites, failed requests); the title
    // usually says the edition (【简体中文版】, English, Hangul…), so fall back to it.
    const titleLanguage = work => {
      const title = [workTitle(work), ...Object.values(work.name ?? {})].filter(value => typeof value === 'string').join(' ');
      if (/简体中文|簡體中文|简中|簡中/.test(title)) return 'CHI_HANS';
      if (/繁體中文|繁体中文|繁中/.test(title)) return 'CHI_HANT';
      if (/[\uac00-\ud7af]/.test(title)) return 'KO_KR';
      if (/[\u3040-\u30ff]/.test(title)) return 'JPN';
      if (/中文/.test(title)) return 'CHI_HANS';
      if (/^[\x20-\x7e\u2018-\u201d\u2026\u00a0-\u00ff]+$/.test(title)) return 'ENG';
      return null;
    };
    const codeOf = work => languages[work.workno] ?? titleLanguage(work);
    const matches = (work, value) => value === 'all' || (LANGUAGES.find(item => item.value === value)?.codes.includes(codeOf(work)) ??
      (value === 'other' && codeOf(work) && !LANGUAGES.some(item => item.codes.includes(codeOf(work)))));
    function row({ work, owned }) {
      const activity = state.get('activity')?.get(work.workno);
      if (owned) return workRow(work, { activity });
      // Not bought: the store page, marked so the gaps in the series are easy to spot.
      const link = workRow(work, { href: storeLink(work.workno), trailing: h('span', { class: 'not-owned', text: t('notOwned') }) });
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('data-not-owned', '');
      return link;
    }
    function paint() {
      const shown = entries.filter(entry => matches(entry.work, chosen));
      clear(list, shown.length ? shown.map(row) : kit.emptyState('search', t('seriesEmpty')));
      for (const button of langRow.children) button.setAttribute('aria-checked', String(button.dataset.value === chosen));
      const owned = shown.filter(entry => entry.owned).length;
      count.textContent = `${t('count', shown.length)} · ${owned} / ${shown.length}`;
    }
    function paintLanguages() {
      const options = [{ value: 'all', label: 'langAll' }, ...LANGUAGES, { value: 'other', label: 'langOther' }]
        .filter(item => item.value === 'all' || entries.some(entry => matches(entry.work, item.value)));
      clear(langRow, options.length > 2 ? options.map(item => h('button', { type: 'button', role: 'radio', class: 'chip', dataset: { value: item.value },
        onclick: () => { chosen = item.value; paint(); } }, h('span', { class: 'chip-label', text: t(item.label) }),
      h('span', { class: 'chip-count', text: item.value === 'all' ? '' : String(entries.filter(entry => matches(entry.work, item.value)).length) }))) : null);
    }
    paint();
    if (entries.length > 1) {
      langRow.append(kit.spinner('sm'));
      languages = await api.storeLanguages(entries.map(entry => entry.work.workno)).catch(() => ({}));
      if (!panel.root.isConnected) return;
      paintLanguages();
      // Start on the language of the work being viewed when the series mixes languages.
      const mine = languages[workno];
      const own = mine?.startsWith('CHI') ? LANGUAGES[1] : LANGUAGES.find(item => item.codes[0] === mine);
      if (own && langRow.children.length > 2) chosen = own.value;
      paint();
    }
  }

  /* ---------------- details */
  function paintDetails() {
    if (!info) { detailsSection.hidden = true; return; }
    detailsSection.hidden = false;
    const work = api.normalize({ workno, ...info });
    const credits = creditsOf(work);
    const people = (names, base) => names.length ? names.map(name => h('a', { href: `${base}/${encodeURIComponent(name)}`, class: 'link', text: name })) : null;
    const circle = circleOf(work)?.name;
    const voices = voiceNames(work).length ? voiceNames(work) : voiceNames(light);
    // Every credit links to the library filtered by that person (circle / staff → author pages).
    const rows = [
      [t('circle'), circle ? people([circle], '/library/author') : null],
      [t('creditAuthor'), people(credits.author.length ? credits.author : work.workno.startsWith('BJ') ? authorNames(work) : [], '/library/author')],
      [t('creditScenario'), people(credits.scenario, '/library/author')],
      [t('creditIllust'), people(credits.illust, '/library/author')],
      [t('creditVoice'), people(voices, '/library/voice')],
      [t('creditMusic'), people(credits.music, '/library/author')],
      [t('series'), (work.series ?? light?.series)?.id ? [h('button', { type: 'button', class: 'link', text: (work.series ?? light.series).name || (work.series ?? light.series).id, onclick: () => openSeries(work.series ?? light.series) })] : null],
      [t('release'), work.released ? new Date(work.released).toLocaleDateString(lang()) : null],
      [t('purchasedOn'), light?.purchased ? new Date(light.purchased).toLocaleDateString(lang()) : null],
      [t('type'), [info.work_type, info.file_type].filter(Boolean).join(' · ')],
      [t('fileSize'), info.pc_file_size ? formatBytes(info.pc_file_size) : null],
    ].filter(([, value]) => value);
    clear(detailsSection, h('div', { class: 'section-head' }, h('h2', { text: t('details') })),
      h('dl', { class: 'facts' }, rows.map(([label, value]) => [h('dt', { text: label }),
        Array.isArray(value) ? h('dd', { class: 'credit-links' }, value.flatMap((link, index) => index ? [h('span', { class: 'credit-sep', text: ' / ' }), link] : [link])) : h('dd', { text: value })])),
      tagsBox);
    paintTags(work.genres?.length ? work.genres : light?.genres ?? []);
  }
  /* Genre tags: each opens the library filtered by that tag (`/?genre=ID`, as on DLsite Play). */
  const tagsBox = h('div', { class: 'work-tags', hidden: true });
  let tagsKey = '';
  async function paintTags(ids) {
    const key = ids.join(',');
    if (key === tagsKey) return;
    tagsKey = key;
    if (!ids.length) { tagsBox.hidden = true; return; }
    try {
      const { genres } = await api.genres(ids);
      if (key !== tagsKey) return;
      const tags = ids.map(id => genres.get(Number(id))).filter(Boolean);
      tagsBox.hidden = !tags.length;
      clear(tagsBox, h('h3', { class: 'work-tags-title', text: t('tags') }),
        h('div', { class: 'work-tag-list' }, tags.map(genre => h('a', { class: 'work-tag', href: `/?dlook-tag=${genre.id}`, text: localized(genre.name) }))));
    } catch { if (key === tagsKey) { tagsKey = ''; tagsBox.hidden = true; } }
  }

  /** A browsable tree built from the offline copy's tracks. */
  function offlineTree(tracks) {
    const root = [];
    for (const track of tracks.slice().sort((a, b) => a.order - b.order)) {
      let nodes = root, path = '';
      for (const part of track.folder ? track.folder.split('/') : []) {
        path = path ? `${path}/${part}` : part;
        let folderNode = nodes.find(node => node.kind === 'folder' && node.name === part);
        if (!folderNode) { folderNode = { name: part, path, kind: 'folder', children: [] }; nodes.push(folderNode); }
        nodes = folderNode.children;
      }
      nodes.push({ name: track.name, path: offline.trackPath(track), kind: track.kind === 'video' ? 'video' : 'audio', hashname: track.hashname, playfile: null });
    }
    return root;
  }

  /* ---------------- loading */
  async function loadTree(force = false) {
    treeError = null;
    if (notPlayable()) { paintFiles(); return; }
    if (force) { tree = null; paintFiles(); }
    try {
      tree = source.fileTree(await source.manifest(workno, { force }));
    } catch (error) {
      treeError = error;
    }
    paintFiles();
  }
  api.work(workno, { onUpdate: value => { info = value; paintHero(); paintDetails(); } })
    .then(value => { info = value; if (!light && value) light = null; paintHero(); paintDetails(); if (notPlayable()) paintFiles(); })
    .catch(() => { paintHero(); });
  paintHero();
  paintFiles();
  let treeTask = loadTree();

  const unsubscribe = [
    state.on('mylist', paintHeart),
    state.on('activity', paintPrimary),
    state.on('library', () => { light = state.findWork(workno) ?? light; paintHero(); paintDetails(); }),
    app.player.on('state', () => { paintPrimary(); paintFiles(); if (app.player.current()?.workno === workno && !app.player.current().playing) refreshProgress(); }),
    app.player.on('change', () => { paintPrimary(); paintFiles(); refreshProgress(); }),
    offOffline,
  ];
  /*
   * Desktop: the sticky left column (cover, title, credits, actions) must fit the visible
   * height. The title takes whatever height is left over: shown whole when it fits (DLsite
   * titles are at most 100 characters), otherwise clamped to the remaining space.
   */
  let fitFrame = 0;
  function fitTitle() {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
      titleNode.style.removeProperty('-webkit-line-clamp');
      titleNode.style.removeProperty('max-height');
      titleNode.removeAttribute('data-clamped');
      const aside = titleNode.closest('.work-aside');
      if (!aside || app.mode() !== 'desktop' || !node.isConnected) return;
      const style = getComputedStyle(scroller);
      const frameStyle = getComputedStyle(app.frame);
      const gap = parseFloat(frameStyle.getPropertyValue('--side-gap')) || 14;
      const dock = app.frame.hasAttribute('data-playing') ? (parseFloat(frameStyle.getPropertyValue('--dock-h')) || 84) + gap : 0;
      const available = scroller.clientHeight - parseFloat(style.paddingTop) - dock - gap - 8;
      const titleHeight = titleNode.getBoundingClientRect().height;
      const others = aside.getBoundingClientRect().height - titleHeight;
      const line = parseFloat(getComputedStyle(titleNode).lineHeight) || 32;
      const maxHeight = Math.max(line, available - others);
      if (titleHeight <= maxHeight) return;
      const fits = Math.max(1, Math.floor(maxHeight / line));
      titleNode.setAttribute('data-clamped', '');
      titleNode.style.setProperty('-webkit-line-clamp', String(fits));
      titleNode.style.setProperty('max-height', `${maxHeight}px`);
    });
  }
  const fitObserver = new ResizeObserver(fitTitle);
  fitObserver.observe(scroller);
  fitObserver.observe(heroCover);
  [circleNode, castNode, metaNode, primary, offlineLine].forEach(element => fitObserver.observe(element));
  const playingObserver = new MutationObserver(fitTitle);
  playingObserver.observe(app.frame, { attributes: true, attributeFilter: ['data-playing', 'data-mode'] });
  new MutationObserver(fitTitle).observe(titleNode, { childList: true, characterData: true, subtree: true });
  unsubscribe.push(() => { fitObserver.disconnect(); playingObserver.disconnect(); cancelAnimationFrame(fitFrame); });

  // Desktop: the hero keeps a little parallax of its blurred backdrop while scrolling.
  scroller.addEventListener('scroll', () => { heroBackdrop.style.transform = `translateY(${Math.min(120, scroller.scrollTop * 0.3)}px)`; }, { passive: true });

  return {
    node, scroller, title: titleNode.textContent,
    update(next) {
      if (next.params.folder === folder) return;
      folder = next.params.folder ?? '';
      route = next;
      paintFiles();
      // Open a folder at its first file: only scroll up when the list's top is out of view.
      if (filesSection.getBoundingClientRect().top < scroller.getBoundingClientRect().top) {
        scrollWithin(scroller, filesSection, { block: 'start', behavior: kit.reducedMotion.matches ? 'auto' : 'smooth' });
      }
    },
    destroy() { clearTimeout(progressTimer); unsubscribe.forEach(off => off()); },
  };
}
