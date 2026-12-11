// Library: works / circles / voices, category filters, search, sort, layout and the
// "continue" shelf. Data comes from the shared cache; filtering happens locally.
import { h, clear, debounce, scrollWithin } from '../../core/dom.js';
import { icon } from '../../core/icons.js';
import { t, localized } from '../../core/i18n.js';
import * as prefs from '../../core/prefs.js';
import * as kit from '../kit.js';
import { page } from '../page.js';
import { workCard, workRow, personCard, skeletonGrid } from '../cards.js';
import * as offline from '../../data/offline.js';
import * as api from '../../data/api.js';
import * as source from '../../data/source.js';
import { workTitle, circleOf, authorNames, voiceNames, staffNames, categoryOf, searchText } from '../state.js';

const CATEGORIES = [
  { value: 'all', icon: 'grid' },
  { value: 'audio', icon: 'headphones' },
  { value: 'video', icon: 'film' },
  { value: 'comic', icon: 'book' },
  { value: 'novel', icon: 'doc' },
  { value: 'game', icon: 'game' },
  { value: 'other', icon: 'sparkle' },
];
const SORTS = ['purchased', 'purchasedOld', 'release', 'title', 'circle', 'recent'];
const SORT_LABELS = { purchased: 'sortPurchased', purchasedOld: 'sortPurchasedOld', release: 'sortRelease', title: 'sortTitle', circle: 'sortCircle', recent: 'sortRecent' };
const BATCH = 48;

export async function create(app, route) {
  const { state } = app;
  const params = route.params;
  const isPerson = params.person !== undefined;
  const isHidden = params.view === 'hidden';
  // A circle / voice actor page lists that person's works.
  let view = isHidden || isPerson ? 'works' : params.view;
  let query = '';
  let savedWorks = new Set();
  offline.list().then(list => { savedWorks = new Set(list.map(work => work.workno)); schedule(); }).catch(() => {});

  /* ---------------- header & toolbar */
  const searchInput = h('input', { type: 'search', class: 'search-input', placeholder: t('searchPlaceholder'), 'aria-label': t('search'), enterkeyhint: 'search', autocomplete: 'off', spellcheck: false });
  const clearSearch = kit.iconButton('close', t('close'), () => { searchInput.value = ''; onSearch(); searchInput.focus(); }, { className: 'search-clear', size: 'xs' });
  const search = h('label', { class: 'search glass-field' }, icon('search'), searchInput, clearSearch);
  const onSearch = debounce(() => { query = searchInput.value.trim().normalize('NFKC').toLowerCase(); search.toggleAttribute('data-filled', Boolean(query)); render(); }, 120);
  searchInput.addEventListener('input', () => { search.toggleAttribute('data-filled', Boolean(searchInput.value)); onSearch(); });
  searchInput.addEventListener('keydown', event => { if (event.key === 'Escape' && searchInput.value) { event.stopPropagation(); searchInput.value = ''; onSearch(); } });

  const viewSwitch = kit.segmented([
    { value: 'works', label: t('works'), icon: 'grid' },
    { value: 'circles', label: t('circles'), icon: 'people' },
    { value: 'voices', label: t('voices'), icon: 'mic' },
  ], view, value => app.go(value === 'works' ? '/' : value === 'circles' ? '/library/author' : '/library/voice'), { className: 'view-switch', label: t('library') });

  const chips = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': t('type') });
  const chipButtons = CATEGORIES.map(category => {
    const button = h('button', { type: 'button', role: 'radio', class: 'chip', dataset: { value: category.value },
      onclick: () => { prefs.set('libraryCategory', category.value); syncChips(true); render(); } },
    icon(category.icon), h('span', { class: 'chip-label', text: t(category.value) }), h('span', { class: 'chip-count' }));
    chips.append(button);
    return button;
  });
  function syncChips(scroll = false) {
    const current = prefs.get('libraryCategory');
    for (const button of chipButtons) {
      const on = button.dataset.value === current;
      button.setAttribute('aria-checked', String(on));
      if (on && scroll) scrollWithin(chips, button, { block: null, inline: 'center', behavior: 'smooth' });
    }
  }

  const sortButton = kit.iconButton('sort', t('sort'), (e, button) => openSort(button), { tone: 'soft' });
  // One tap switches grid ⇄ list; the icon shows the current layout.
  const layoutButton = kit.iconButton('grid', t('layout'), () => {
    prefs.set('libraryLayout', prefs.get('libraryLayout') === 'list' ? 'grid' : 'list');
    paintLayoutButton();
    render();
  }, { tone: 'soft', className: 'layout-toggle' });
  function paintLayoutButton() {
    const list = prefs.get('libraryLayout') === 'list';
    clear(layoutButton, icon(list ? 'list' : 'grid'));
    const label = `${t('layout')} · ${t(list ? 'layoutList' : 'layoutGrid')}`;
    layoutButton.setAttribute('aria-label', label);
    layoutButton.title = label;
  }
  paintLayoutButton();
  // Genre filter (DLsite Play's 「分类」): works must carry every selected genre, or any of them.
  // The age rating (全年龄向 / R15 / R18) sits on top of it, like the official filter.
  let selectedGenres = new Set(), selectedAges = new Set(), genreMode = 'all';
  const ageOf = work => ['r15', 'r18'].includes(String(work.age).toLowerCase()) ? String(work.age).toLowerCase() : 'all';
  const filtering = () => selectedGenres.size > 0 || selectedAges.size > 0;
  const filterBadge = h('span', { class: 'filter-badge', 'aria-hidden': 'true' });
  const filterButton = kit.iconButton('filter', t('genreFilter'), () => openGenres(), { tone: 'soft', className: 'filter-toggle' });
  filterButton.append(filterBadge);
  function paintFilterButton() {
    const count = selectedGenres.size + selectedAges.size;
    filterBadge.textContent = count ? String(count) : '';
    filterButton.toggleAttribute('data-active', count > 0);
  }
  const matchesGenres = (work, ids = selectedGenres, mode = genreMode, ages = selectedAges) => {
    if (ages.size && !ages.has(ageOf(work))) return false;
    if (!ids.size) return true;
    const own = (work.genres ?? []).map(Number);
    return mode === 'all' ? [...ids].every(id => own.includes(id)) : own.some(id => ids.has(id));
  };
  const selectButton = kit.iconButton('check', t('select'), () => setSelecting(!selecting), { tone: 'soft', className: 'select-toggle' });
  const moreButton = kit.iconButton('more', t('more'), (e, button) => openMore(button), { tone: 'soft' });
  const searchToggle = kit.iconButton('search', t('search'), () => { toolbar.toggleAttribute('data-search', !toolbar.hasAttribute('data-search')); if (toolbar.hasAttribute('data-search')) searchInput.focus(); }, { className: 'search-toggle', tone: 'soft' });
  const syncLine = h('div', { class: 'sync-line', role: 'status', hidden: true }, kit.spinner('sm'), h('span'));

  const toolbar = h('div', { class: 'library-tools' },
    h('div', { class: 'tools-row' }, isPerson || isHidden ? null : viewSwitch, search),
    isPerson ? null : chips, syncLine);
  /** Toolbar and actions that differ between the works and the people views. */
  function applyView() {
    chips.hidden = view !== 'works';
    sortButton.hidden = view !== 'works';
    layoutButton.hidden = view !== 'works';
    filterButton.hidden = view !== 'works';
    selectButton.hidden = view !== 'works';
    if (view !== 'works') setSelecting(false);
    toolbar.toggleAttribute('data-people', view !== 'works' && !isPerson);
  }

  const titleText = isHidden ? t('hidden') : isPerson ? params.person : t('library');
  const scaffold = page(app, {
    title: titleText,
    back: isPerson || isHidden ? (params.view === 'voices' ? '/library/voice' : params.view === 'circles' ? '/library/author' : '/') : undefined,
    actions: [searchToggle, selectButton, layoutButton, filterButton, sortButton, moreButton],
    toolbar,
    className: 'library',
  });
  const { node, scroller, content } = scaffold;
  const shelf = h('section', { class: 'shelf', hidden: true });
  const results = h('div', { class: 'results' });
  const sentinel = h('div', { class: 'sentinel', 'aria-hidden': 'true' });
  content.append(shelf, results, sentinel);

  /* ---------------- multi-select (DLsite Play's 「选择」): pick works, then act on all of them */
  let selecting = false;
  const selected = new Set();
  const selectCount = h('strong', { class: 'select-count' });
  const selectAllButton = h('button', { type: 'button', class: 'select-all', onclick: () => toggleAll() });
  const selectActions = [
    kit.pill('heart', t('addToList'), (e, b) => bulkLists(e.currentTarget ?? b), { tone: 'soft', className: 'select-action' }),
    kit.pill('queue', t('addToPlaylist'), (e, b) => bulkPlaylists(e.currentTarget ?? b), { tone: 'soft', className: 'select-action' }),
    kit.pill('check', t('changeStatus'), (e, b) => bulkStatus(e.currentTarget ?? b), { tone: 'soft', className: 'select-action' }),
  ];
  const selectBar = h('div', { class: 'select-bar glass', role: 'toolbar', 'aria-label': t('select'), hidden: true },
    h('div', { class: 'select-info' }, kit.iconButton('close', t('cancel'), () => setSelecting(false), { size: 'sm', tone: 'soft' }), selectCount, selectAllButton),
    h('div', { class: 'select-actions' }, selectActions));
  node.append(selectBar);
  function setSelecting(on) {
    if (on === selecting) return;
    selecting = on;
    selected.clear();
    node.toggleAttribute('data-selecting', on);
    selectButton.setAttribute('aria-pressed', String(on));
    selectBar.hidden = !on;
    if (on) kit.animate(selectBar, [{ opacity: 0, transform: 'translate(-50%, 16px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 260 });
    paintSelection();
  }
  function paintSelection() {
    const total = pending.length;
    selectCount.textContent = t('selectedCount', selected.size);
    const all = total > 0 && pending.every(work => selected.has(work.workno));
    selectAllButton.textContent = all ? t('deselectAll') : t('selectAll');
    for (const button of selectActions) button.disabled = !selected.size;
    for (const card of results.querySelectorAll('[data-workno]')) card.toggleAttribute('data-selected', selected.has(card.dataset.workno));
  }
  function toggleAll() {
    const all = pending.length > 0 && pending.every(work => selected.has(work.workno));
    if (all) selected.clear(); else for (const work of pending) selected.add(work.workno);
    paintSelection();
  }
  // While selecting, a tap on a card toggles it instead of opening the work (or playing it).
  results.addEventListener('click', event => {
    if (!selecting) return;
    const card = event.target.closest('[data-workno]');
    if (!card) return;
    event.preventDefault();
    event.stopPropagation();
    const workno = card.dataset.workno;
    selected.has(workno) ? selected.delete(workno) : selected.add(workno);
    paintSelection();
  }, true);
  const chosen = () => pending.filter(work => selected.has(work.workno));
  async function bulkLists(anchor) {
    const worknos = chosen().map(work => work.workno);
    if (!worknos.length) return;
    const lists = state.get('mylist') ?? await state.loadCollections('mylist').catch(() => []);
    const add = async (id, title) => {
      try {
        await api.addManyToMylist(id, worknos);
        await state.refreshCollections('mylist');
        kit.toast(t('addedMany', worknos.length, title), { icon: 'heartFill' });
        setSelecting(false);
      } catch { kit.toast(t('updateFailed'), { icon: 'warning' }); }
    };
    kit.menu(anchor, [
      ...(lists ?? []).map(list => ({ label: list.title, icon: 'folder', hint: Array.isArray(list.data) ? String(list.data.length) : undefined, onSelect: () => add(list.id, list.title) })),
      lists?.length ? 'separator' : null,
      { label: t('newMylist'), icon: 'plus', onSelect: async () => {
        const name = await kit.promptDialog({ title: t('newMylist'), label: t('listName'), confirm: t('create') });
        if (!name) return;
        try {
          const created = await api.createCollection('mylist', name);
          if (created?.mylist_id) await add(created.mylist_id, name);
        } catch { kit.toast(t('createFailed'), { icon: 'warning' }); }
      } },
    ], { title: t('chooseList'), align: 'start' });
  }
  /** Audio tracks of a work, in folder order (playlists hold tracks, not works). */
  async function audioTracks(workno) {
    const tracks = [];
    const walk = nodes => { for (const item of nodes ?? []) item.kind === 'folder' ? walk(item.children) : item.kind === 'audio' && tracks.push(item.path); };
    walk(source.fileTree(await source.manifest(workno)));
    return tracks;
  }
  async function bulkPlaylists(anchor) {
    const works = chosen().filter(work => categoryOf(work) === 'audio');
    if (!works.length) { kit.toast(t('noAudioSelected'), { icon: 'warning' }); return; }
    const lists = state.get('playlist') ?? await state.loadCollections('playlist').catch(() => []);
    const add = async (id, title) => {
      setSelecting(false);
      kit.toast(t('collectingTracks', works.length), { icon: 'queue', duration: 4000 });
      let added = 0, failed = 0;
      for (const work of works) {
        let tracks = [];
        try { tracks = await audioTracks(work.workno); } catch { failed++; continue; }
        // One request per track, in order, so the playlist keeps the works' track order.
        for (const src of tracks) {
          try { await api.addToPlaylist(id, { workno: work.workno, src }); added++; } catch { failed++; }
        }
      }
      await state.refreshCollections('playlist');
      kit.toast(failed ? `${t('addedTracks', added, title)} · ${t('failedCount', failed)}` : t('addedTracks', added, title), { icon: failed ? 'warning' : 'queue' });
    };
    kit.menu(anchor, [
      { section: t('addToPlaylistHint', works.length) },
      ...(lists ?? []).map(list => ({ label: list.title, icon: 'queue', onSelect: () => add(list.id, list.title) })),
      lists?.length ? 'separator' : null,
      { label: t('newPlaylist'), icon: 'plus', onSelect: async () => {
        const name = await kit.promptDialog({ title: t('newPlaylist'), label: t('listName'), confirm: t('create') });
        if (!name) return;
        try {
          const created = await api.createCollection('playlist', name);
          if (created?.playlist_id) await add(created.playlist_id, name);
        } catch { kit.toast(t('createFailed'), { icon: 'warning' }); }
      } },
    ], { title: t('addToPlaylist'), align: 'start' });
  }
  function bulkStatus(anchor) {
    const worknos = chosen().map(work => work.workno);
    if (!worknos.length) return;
    const apply = async status => {
      try {
        await api.setProgressStatus(worknos, status);
        await state.loadActivity({ force: true }).catch(() => {});
        kit.toast(t('statusChanged', worknos.length));
        setSelecting(false);
      } catch { kit.toast(t('updateFailed'), { icon: 'warning' }); }
    };
    kit.menu(anchor, [
      { label: t('markCompleted'), icon: 'check', onSelect: () => apply(2) },
      { label: t('markUnwatched'), icon: 'eyeOff', onSelect: () => apply(0) },
    ], { title: t('changeStatus'), align: 'start' });
  }

  /* ---------------- menus */
  function openSort(anchor) {
    kit.menu(anchor, [
      { section: t('sort') },
      ...SORTS.map(sort => ({ label: t(SORT_LABELS[sort]), checked: prefs.get('librarySort') === sort, onSelect: () => { prefs.set('librarySort', sort); render(); } })),
    ], { title: t('sort') });
  }
  function openMore(anchor) {
    const sync = state.get('sync');
    kit.menu(anchor, [
      { label: t('sync'), icon: 'sync', disabled: sync.running || !navigator.onLine, onSelect: () => syncNow() },
      { label: t('showHidden'), icon: 'eyeOff', hint: state.get('hidden')?.size ? String(state.get('hidden').size) : undefined, onSelect: () => app.go('/library/hidden') },
      'separator',
      { section: t('density') },
      { label: t('comfortable'), checked: prefs.get('libraryDensity') === 'comfortable', onSelect: () => { prefs.set('libraryDensity', 'comfortable'); applyDensity(); } },
      { label: t('compact'), checked: prefs.get('libraryDensity') === 'compact', onSelect: () => { prefs.set('libraryDensity', 'compact'); applyDensity(); } },
    ], { title: t('more') });
  }
  async function openGenres() {
    const works = visibleWorks() ?? [];
    const category = prefs.get('libraryCategory');
    const base = works.filter(work => category === 'all' || isPerson || categoryOf(work) === category);
    const draft = new Set(selectedGenres), draftAges = new Set(selectedAges);
    let mode = genreMode;
    const confirm = h('button', { type: 'button', class: 'genre-confirm', onclick: () => {
      selectedGenres = draft; selectedAges = draftAges; genreMode = mode; paintFilterButton(); render(); panel.close(true);
    } });
    const reset = h('button', { type: 'button', class: 'genre-reset', text: t('reset'), onclick: () => { draft.clear(); draftAges.clear(); paint(); } });
    const ageTally = new Map();
    for (const work of base) ageTally.set(ageOf(work), (ageTally.get(ageOf(work)) ?? 0) + 1);
    const ageChips = ['all', 'r15', 'r18'].map(age => h('button', { type: 'button', class: 'genre-chip age-chip', dataset: { age }, 'aria-pressed': 'false',
      onclick: () => { draftAges.has(age) ? draftAges.delete(age) : draftAges.add(age); paint(); } },
    h('span', { text: t(age === 'all' ? 'ageAllAges' : age) }), h('span', { class: 'chip-count', text: String(ageTally.get(age) ?? 0) })));
    const ageGroup = h('section', { class: 'genre-group age-group' }, h('h3', { text: t('ageFilter') }), h('div', { class: 'genre-chips' }, ageChips));
    const modeSwitch = kit.segmented([{ value: 'all', label: t('genreAll') }, { value: 'any', label: t('genreAny') }], mode,
      value => { mode = value; paint(); }, { className: 'genre-mode', label: t('genreFilter') });
    const panel = kit.sheet({ title: t('genreFilter'), className: 'genre-sheet' });
    const list = h('div', { class: 'genre-list' }, kit.spinner());
    panel.body.append(ageGroup, modeSwitch, list);
    panel.panel.append(h('footer', { class: 'genre-foot' }, reset, confirm));
    const chips = [];
    function paint() {
      const count = base.filter(work => matchesGenres(work, draft, mode, draftAges)).length;
      confirm.textContent = t('genreApply', count);
      confirm.disabled = (draft.size > 0 || draftAges.size > 0) && !count;
      reset.disabled = !draft.size && !draftAges.size;
      for (const chip of ageChips) chip.setAttribute('aria-pressed', String(draftAges.has(chip.dataset.age)));
      for (const chip of chips) chip.setAttribute('aria-pressed', String(draft.has(Number(chip.dataset.id))));
    }
    paint();
    const tally = new Map();
    for (const work of base) for (const id of work.genres ?? []) tally.set(Number(id), (tally.get(Number(id)) ?? 0) + 1);
    try {
      const { genres, categories } = await api.genres([...tally.keys(), ...selectedGenres]);
      const groups = categories.map(item => ({ item, genres: [...genres.values()]
        .filter(genre => genre.category_id === item.id && (tally.has(genre.id) || draft.has(genre.id)))
        .sort((a, b) => a.sort - b.sort) })).filter(group => group.genres.length);
      if (!groups.length) { clear(list, kit.emptyState('filter', t('genreEmpty'))); return; }
      clear(list, groups.map(({ item, genres: members }) => h('section', { class: 'genre-group' },
        h('h3', { text: localized(item.name) }),
        h('div', { class: 'genre-chips' }, members.map(genre => {
          const chip = h('button', { type: 'button', class: 'genre-chip', dataset: { id: genre.id }, 'aria-pressed': 'false',
            onclick: () => { draft.has(genre.id) ? draft.delete(genre.id) : draft.add(genre.id); paint(); } },
          h('span', { text: localized(genre.name) }), h('span', { class: 'chip-count', text: String(tally.get(genre.id) ?? 0) }));
          chips.push(chip);
          return chip;
        })))));
      paint();
    } catch {
      clear(list, kit.errorState(t('genreFailed'), () => { panel.close(null); openGenres(); }));
    }
  }
  async function syncNow() {
    app.native.activate('sync').catch(() => {});
    try { await state.syncLibrary(); kit.toast(t('synced')); } catch { kit.toast(t('syncFailed'), { icon: 'warning' }); }
  }
  function applyDensity() {
    node.dataset.density = prefs.get('libraryDensity');
    node.toggleAttribute('data-poster', Boolean(prefs.get('posterWall')));
  }
  applyDensity();

  /* ---------------- data shaping */
  function visibleWorks() {
    const library = state.get('library');
    if (!library) return null;
    const hidden = state.get('hidden') ?? new Set();
    let works = library.works.filter(work => isHidden ? hidden.has(work.workno) : !hidden.has(work.workno));
    if (isPerson) {
      works = works.filter(work => params.view === 'voices'
        ? voiceNames(work).includes(params.person)
        : circleOf(work)?.name === params.person || (work.workno.startsWith('BJ') && authorNames(work).includes(params.person))
          // Staff credits (scenario, illustration, music…) link here from the work page.
          || staffNames(work).includes(params.person));
    }
    return works;
  }
  function counts(works) {
    const result = { all: works.length, audio: 0, video: 0, comic: 0, novel: 0, game: 0, other: 0 };
    for (const work of works) result[categoryOf(work)]++;
    return result;
  }
  function sorted(works) {
    const sort = prefs.get('librarySort');
    const activity = state.get('activity') ?? new Map();
    const title = work => workTitle(work);
    const compare = {
      purchased: (a, b) => b.purchased - a.purchased,
      purchasedOld: (a, b) => a.purchased - b.purchased,
      release: (a, b) => b.released - a.released,
      title: (a, b) => (a.phonetic || title(a)).localeCompare(b.phonetic || title(b), 'ja'),
      circle: (a, b) => (circleOf(a)?.name ?? '').localeCompare(circleOf(b)?.name ?? '', 'ja') || b.purchased - a.purchased,
      recent: (a, b) => (Date.parse(activity.get(b.workno)?.last_accessed_at ?? 0) || 0) - (Date.parse(activity.get(a.workno)?.last_accessed_at ?? 0) || 0) || b.purchased - a.purchased,
    }[sort] ?? (() => 0);
    return works.slice().sort((a, b) => compare(a, b) || a.workno.localeCompare(b.workno));
  }
  function people(works, kind) {
    const groups = new Map();
    for (const work of works) {
      const names = kind === 'voices' ? voiceNames(work)
        : [circleOf(work)?.name, ...(work.workno.startsWith('BJ') ? authorNames(work) : [])].filter(Boolean);
      for (const name of new Set(names)) {
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push(work);
      }
    }
    return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ja'));
  }

  /* ---------------- rendering */
  let pending = [], rendered = 0, renderMode = '', stopReveal = () => {};
  const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) more(); }, { root: scroller, rootMargin: '900px 0px' });
  observer.observe(sentinel);

  function more() {
    if (rendered >= pending.length) return;
    const container = results.firstElementChild;
    if (!container) return;
    const slice = pending.slice(rendered, rendered + BATCH);
    rendered += slice.length;
    const nodes = slice.map(build);
    if (selecting) for (const item of nodes) if (item?.dataset?.workno) item.toggleAttribute('data-selected', selected.has(item.dataset.workno));
    container.append(...nodes);
  }

  let build = () => null;
  function render() {
    const works = visibleWorks();
    const sync = state.get('sync');
    if (!works) { clear(results, skeletonGrid(prefs.get('libraryLayout') === 'list' ? 8 : 12)); return; }
    syncChips();
    const category = prefs.get('libraryCategory');
    const activity = state.get('activity') ?? new Map();
    const playing = app.player.current();
    if (view === 'works') {
      const tally = counts(works);
      for (const button of chipButtons) {
        button.querySelector('.chip-count').textContent = tally[button.dataset.value] ? String(tally[button.dataset.value]) : '';
        button.hidden = button.dataset.value !== 'all' && !tally[button.dataset.value] && button.dataset.value !== category;
      }
      let list = category === 'all' || isPerson ? works : works.filter(work => categoryOf(work) === category);
      if (query) list = list.filter(work => searchText(work).includes(query));
      if (filtering()) list = list.filter(work => matchesGenres(work));
      pending = sorted(list);
      const layout = prefs.get('libraryLayout');
      renderMode = `works-${layout}`;
      build = work => layout === 'list'
        ? workRow(work, { activity: activity.get(work.workno), saved: savedWorks.has(work.workno) })
        : workCard(work, {
          activity: activity.get(work.workno), saved: savedWorks.has(work.workno),
          playing: playing?.workno === work.workno && playing.playing,
          onPlay: ['audio', 'video'].includes(categoryOf(work)) ? () => quickPlay(work) : undefined,
        });
      const container = h('div', { class: layout === 'list' ? 'rows' : 'grid works-grid' });
      stopReveal();
      clear(results, container);
      rendered = 0;
      if (!pending.length) {
        clear(results, query || category !== 'all' || filtering()
          ? kit.emptyState('search', t('noResults'))
          : isHidden ? kit.emptyState('eyeOff', t('hidden'))
            : library().failed ? kit.errorState(t('syncFailed'), () => state.loadLibrary({ force: true }).then(render, render))
              : sync.running ? h('div', { class: 'loading-block' }, kit.spinner(), h('p', { text: t('syncing', sync.value, sync.max) }))
                : kit.emptyState('library', t('emptyLibrary'), t('emptyLibraryHint'), kit.pill('sync', t('sync'), () => syncNow(), { tone: 'soft' })));
      } else {
        // Every card fades in when it scrolls into view, not only the first screen.
        stopReveal = kit.reveal(container);
        more();
      }
      if (selecting) paintSelection();
    } else {
      let groups = people(works, view);
      if (query) groups = groups.filter(([name]) => name.normalize('NFKC').toLowerCase().includes(query));
      pending = groups;
      renderMode = view;
      build = ([name, list]) => personCard(name, list, `/library/${view === 'voices' ? 'voice' : 'author'}/${encodeURIComponent(name)}`);
      const container = h('div', { class: 'grid people-grid' });
      stopReveal();
      clear(results, container);
      rendered = 0;
      if (!pending.length) clear(results, kit.emptyState(view === 'voices' ? 'mic' : 'people', query ? t('noResults') : t('emptyLibrary')));
      else { stopReveal = kit.reveal(container); more(); }
    }
    renderShelf();
    scaffold.setTitle(titleText, isPerson || isHidden ? t('count', works.length) : works.length ? t('count', works.length) : '');
  }
  const library = () => state.get('library') ?? {};
  let dirty = false;
  const rerender = debounce(render, 60);
  // While the page is cached off-screen, only remember that it needs a refresh.
  const schedule = () => { if (node.isConnected) rerender(); else dirty = true; };

  /* ---------------- continue shelf */
  const extra = new Map(), requested = new Set();
  function renderShelf() {
    const show = view === 'works' && !isPerson && !isHidden && !query && !filtering() && prefs.get('libraryCategory') === 'all';
    const activity = state.get('activity');
    const history = state.get('history') ?? [];
    const library = state.get('library');
    if (!show || !activity || !library) { shelf.hidden = true; return; }
    const known = new Map(library.works.map(work => [work.workno, work]));
    const recent = [...activity.values()]
      .filter(item => item.progress_status === 1 && Number(item.progress_percentage) < 100)
      .sort((a, b) => Date.parse(b.last_accessed_at) - Date.parse(a.last_accessed_at))
      .map(item => item.workno);
    for (const entry of history) if (!recent.includes(entry.workno)) recent.push(entry.workno);
    // Works opened recently may not be in the synced library (e.g. accessible through
    // another entitlement); resolve their basic info once and keep it cached.
    const missing = recent.slice(0, 12).filter(workno => !known.has(workno) && !extra.has(workno) && !requested.has(workno));
    if (missing.length && navigator.onLine) {
      missing.forEach(workno => requested.add(workno));
      api.works(missing).then(found => { for (const [workno, work] of found) extra.set(workno, work); if (found.size) schedule(); }).catch(() => {});
    }
    const works = recent.map(workno => known.get(workno) ?? extra.get(workno)).filter(Boolean).slice(0, 12);
    if (!works.length) { shelf.hidden = true; return; }
    shelf.hidden = false;
    const playing = app.player.current();
    clear(shelf, h('div', { class: 'section-head' }, h('h2', { text: t('continue') })),
      h('div', { class: 'shelf-row', role: 'list', onwheel: wheelSideways }, works.map(work => {
        const card = workCard(work, {
          activity: activity.get(work.workno), saved: savedWorks.has(work.workno),
          playing: playing?.workno === work.workno && playing.playing,
          onPlay: ['audio', 'video'].includes(categoryOf(work)) ? () => quickPlay(work) : undefined,
        });
        card.setAttribute('role', 'listitem');
        return card;
      })));
  }

  /** The mouse wheel moves the shelf sideways (down → right, up → left) until it reaches an end. */
  function wheelSideways(event) {
    const row = event.currentTarget;
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || row.scrollWidth <= row.clientWidth) return;
    const max = row.scrollWidth - row.clientWidth;
    if ((event.deltaY < 0 && row.scrollLeft <= 0) || (event.deltaY > 0 && row.scrollLeft >= max - 1)) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? row.clientWidth : 1;
    row.scrollBy({ left: event.deltaY * unit, behavior: Math.abs(event.deltaY) > 60 ? 'smooth' : 'auto' });
  }

  /** Resumes a work straight from its card (DLsite Play's "continue listening"). */
  async function quickPlay(work) {
    const current = app.player.current();
    if (current?.workno === work.workno) { app.player.toggle(); return; }
    const activity = state.get('activity')?.get(work.workno);
    const select = activity?.last_unit_key && Number(activity.progress_percentage) < 100 ? { key: activity.last_unit_key } : undefined;
    const started = await app.player.playEntries([{ workno: work.workno }], { select, resume: Boolean(select), returnHref: `/work/${work.workno}` })
      || (select && await app.player.playEntries([{ workno: work.workno }], { resume: false, returnHref: `/work/${work.workno}` }));
    if (!started) app.go(`/work/${work.workno}`);
  }

  /* ---------------- live updates */
  const unsubscribe = [
    state.on('library', schedule), state.on('hidden', schedule), state.on('activity', schedule), state.on('history', schedule),
    prefs.onChange(name => { if (name === 'posterWall') applyDensity(); }),
    state.on('sync', sync => {
      syncLine.hidden = !sync.running;
      syncLine.querySelector('span').textContent = t('syncing', sync.value, sync.max);
    }),
    app.player.on('state', () => markPlaying()),
    app.player.on('change', () => markPlaying()),
    offline.onChange(() => offline.list().then(list => { savedWorks = new Set(list.map(work => work.workno)); schedule(); }).catch(() => {})),
  ];
  function markPlaying() {
    const playing = app.player.current();
    for (const card of node.querySelectorAll('.work-card')) {
      const on = playing?.workno === card.dataset.workno && playing.playing;
      if (card.hasAttribute('data-playing') === on) continue;
      card.toggleAttribute('data-playing', on);
      const button = card.querySelector('.card-play');
      if (button) clear(button, icon(on ? 'pauseFill' : 'playFill'));
      card.querySelector('.card-eq')?.remove();
      if (on) card.querySelector('.cover').append(h('span', { class: 'card-eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
    }
  }
  /** `/?dlook-tag=ID` opens the library filtered by that genre. DLsite Play's own `?genre=` is ignored: the site adds it by itself to restore its last filter. */
  let urlGenre = null;
  function applyUrlGenre(url) {
    if (isPerson || isHidden) return false;
    const value = url?.searchParams?.get('dlook-tag') ?? null;
    if (value === urlGenre) return false;
    urlGenre = value;
    const id = Number(value);
    if (!value || !Number.isInteger(id) || id <= 0) return false;
    selectedGenres = new Set([id]); selectedAges = new Set(); genreMode = 'all';
    prefs.set('libraryCategory', 'all');
    query = ''; searchInput.value = ''; search.removeAttribute('data-filled');
    paintFilterButton();
    return true;
  }
  applyUrlGenre(route.url);
  const sync = state.get('sync');
  syncLine.hidden = !sync.running;
  applyView();
  render();

  /* ---------------- works / circles / voices switch (same page) */
  const scrollPositions = new Map();
  function switchView(next) {
    if (next === view) return;
    scrollPositions.set(view, scroller.scrollTop);
    view = next;
    viewSwitch.select(view);
    applyView();
    rerender.cancel?.();
    render();
    // Return to where this view was left; the first time, keep the toolbar where it is.
    scroller.scrollTop = scrollPositions.get(view) ?? Math.min(scroller.scrollTop, scaffold.heading.offsetHeight);
    if (!kit.reducedMotion.matches) results.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }

  return {
    node, scroller, title: titleText,
    focusSearch: () => { toolbar.setAttribute('data-search', ''); searchInput.focus(); },
    update(next) {
      if (!isPerson && !isHidden && ['works', 'circles', 'voices'].includes(next.params.view)) switchView(next.params.view);
      if (applyUrlGenre(next.url)) { if (view !== 'works') switchView('works'); else render(); scroller.scrollTop = 0; }
    },
    show() {
      // Tapping a segment moves the thumb on the page being left; reset it to this page's view.
      if (!isPerson && !isHidden) viewSwitch.select(view);
      if (dirty) { dirty = false; render(); }
    },
    hide() { setSelecting(false); },
    destroy() { stopReveal(); observer.disconnect(); unsubscribe.forEach(off => off()); },
  };
}
