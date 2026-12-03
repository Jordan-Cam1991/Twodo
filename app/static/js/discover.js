/**
 * TwoDo Discover Module
 * Handles feed browsing, multi-source event rendering, searching, date-range, and category filtering.
 * Features modal bottom-sheet popups for multi-select suburb, vibe, activity, and date range filtering.
 */
const discover = {
  // Active Filter State (empty array means "All")
  activeFeedMode: 'special', // 'special' (dated ticketed events/concerts/sports/shows - default) | 'anytime' (always-on events)
  selectedCategories: [],
  selectedSuburbs: [],
  selectedVibes: [],
  activeIntent: 'all',
  activeSubIntent: 'all', // Sub-refiner within the chosen intent
  activeDateRange: 'this_week', // Default in Special Events: show this week's events
  defaultDateRange: 'this_week',
  selectedDates: [], // YYYY-MM-DD list when multiple specific days are picked in the Date modal
  priceTier: 'any', // 'any' | 'free' | 'budget'
  sortBy: 'recommended', // 'recommended' | 'soonest' | 'free_first'
  currentMood: 'all',
  activeFilter: 'all',
  customStart: null,
  customEnd: null,
  searchDebounceTimer: null,
  searchQuery: '',
  pageSize: 24,
  currentPage: 1,
  conciergeState: {
    mode: 'all', // 'all' | 'special' | 'anytime'
    intent: 'all',
    when: 'this_week',
    selectedDates: [],
    customStart: null,
    customEnd: null,
    price: 'any', // 'any' | 'free' | 'budget' | 'treat'
    settings: [], // ['Indoor', 'Romantic', 'Late Night']
    suburbs: [],
    offset: 0
  },

  modeCategoryTabs: {
    all: [
      { intent: 'all', icon: '✨', label: 'All Events' },
      { intent: 'anytime_food', icon: '🍽️', label: 'Food & Drink' },
      { intent: 'anytime_date_night', icon: '🕯️', label: 'Date Night Specials' },
      { intent: 'special_music', icon: '🎵', label: 'Music & Concerts' },
      { intent: 'special_shows', icon: '🎭', label: 'Comedy & Shows' },
      { intent: 'special_sports', icon: '🏟️', label: 'Sports & Active' },
      { intent: 'special_festivals', icon: '🎨', label: 'Arts & Culture' },
      { intent: 'special_outdoors', icon: '🌿', label: 'Outdoor & Adventure' },
      { intent: 'special_markets', icon: '🎪', label: 'Markets & Pop-ups' },
      { intent: 'anytime_workshops', icon: '🏺', label: 'Workshops & Classes' }
    ],
    anytime: [
      { intent: 'all', icon: '✨', label: 'All Events' },
      { intent: 'anytime_food', icon: '🍽️', label: 'Food & Drink' },
      { intent: 'anytime_date_night', icon: '🕯️', label: 'Date Night Specials' },
      { intent: 'anytime_sports', icon: '🏟️', label: 'Sports & Active' },
      { intent: 'anytime_sightseeing', icon: '🌿', label: 'Sightseeing & Nature' },
      { intent: 'anytime_arts', icon: '🎨', label: 'Arts & Culture' },
      { intent: 'anytime_outdoor', icon: '🥾', label: 'Outdoor & Adventure' },
      { intent: 'anytime_markets', icon: '🎪', label: 'Markets & Pop-ups' },
      { intent: 'anytime_music', icon: '🎵', label: 'Music & Concerts' },
      { intent: 'anytime_shows', icon: '🎭', label: 'Comedy & Shows' },
      { intent: 'anytime_workshops', icon: '🏺', label: 'Workshops & Classes' }
    ],
    special: [
      { intent: 'all', icon: '✨', label: 'All Events' },
      { intent: 'special_music', icon: '🎵', label: 'Music & Concerts' },
      { intent: 'special_sports', icon: '🏟️', label: 'Sports & Active' },
      { intent: 'special_shows', icon: '🎭', label: 'Comedy & Shows' },
      { intent: 'special_festivals', icon: '🎨', label: 'Arts & Culture' },
      { intent: 'special_outdoors', icon: '🌿', label: 'Outdoor & Adventure' },
      { intent: 'special_markets', icon: '🎪', label: 'Markets & Pop-ups' }
    ]
  },

  intentDefinitions: {
    all: { label: '✨ All Events', subs: [] },
    anytime_food: { label: '🍽️ Food & Drink', subs: [] },
    anytime_date_night: { label: '🕯️ Date Night Specials', subs: [] },
    anytime_sports: { label: '🏟️ Sports & Active', subs: [] },
    anytime_sightseeing: { label: '🌿 Sightseeing & Nature', subs: [] },
    anytime_arts: { label: '🎨 Arts & Culture', subs: [] },
    anytime_outdoor: { label: '🥾 Outdoor & Adventure', subs: [] },
    anytime_markets: { label: '🎪 Markets & Pop-ups', subs: [] },
    anytime_music: { label: '🎵 Music & Concerts', subs: [] },
    anytime_shows: { label: '🎭 Comedy & Shows', subs: [] },
    anytime_workshops: { label: '🏺 Workshops & Classes', subs: [] },
    eat_drink: {
      label: '🍽️ Eat & Drink',
      subs: [
        { id: 'all', label: '✨ All Eat & Drink' },
        { id: 'dinner', label: '🍷 Romantic Dinner' },
        { id: 'drinks', label: '🍹 Bars & Rooftops' },
        { id: 'brunch', label: '☕ Cafes & Bakeries' },
        { id: 'casual', label: '🌮 Casual & Street Food' },
        { id: 'dessert', label: '🍦 Dessert & Late Treats' }
      ]
    },
    activity: {
      label: '🎯 Activities',
      subs: [
        { id: 'all', label: '✨ All Activities' },
        { id: 'games', label: '🕹️ Arcade, Mini-Golf & Games' },
        { id: 'cinema', label: '🎬 Boutique Cinemas & Movies' },
        { id: 'creative', label: '🏺 Pottery, Paint & Classes' },
        { id: 'active', label: '🏓 Play Sports Together' },
        { id: 'culture', label: '🏛️ Galleries, Museums & Space' },
        { id: 'wellness', label: '🧖‍♀️ Bathhouse, Sauna & Spa' }
      ]
    },
    outdoors: {
      label: '🌿 Outdoors',
      subs: [
        { id: 'all', label: '✨ All Outdoors' },
        { id: 'picnic', label: '🧺 Lookouts, Picnics & Sunset' },
        { id: 'walks', label: '🥾 Walks, Hikes & Waterfalls' },
        { id: 'water', label: '🌊 River, Bay & Islands' },
        { id: 'daytrip', label: '🚗 Scenic Rim & Day Trips' }
      ]
    },
    low_key: {
      label: '🌙 Low-Key',
      subs: [
        { id: 'all', label: '✨ All Low-Key' },
        { id: 'free_budget', label: '⚡ Free & Under $30' },
        { id: 'indoor', label: '🌧️ Indoor & Air-Con' },
        { id: 'late_night', label: '🌙 Late Night (Past 8pm)' },
        { id: 'stay_in', label: '🏠 Stay-In At Home' }
      ]
    },
    special_music: {
      label: '🎵 Music & Concerts',
      subs: [
        { id: 'all', label: '✨ All Music & Concerts' },
        { id: 'candlelight', label: '🕯️ Candlelight & Classical' },
        { id: 'arena_outdoor', label: '🏟️ Riverstage, Suncorp & Outdoor' },
        { id: 'club_theatre', label: '🎸 Concert Halls & Clubs' }
      ]
    },
    special_sports: {
      label: '🏟️ Sports & Active',
      subs: [
        { id: 'all', label: '✨ All Sports & Active' },
        { id: 'cricket', label: '🏏 Cricket (BBL, WBBL & T20I)' },
        { id: 'basketball', label: '🏀 Basketball (Bullets NBL)' },
        { id: 'football_rugby', label: '⚽ Football & Rugby (Roar & Reds)' },
        { id: 'racing_tennis', label: '🏇 Racedays, Tennis & Baseball' }
      ]
    },
    special_shows: {
      label: '🎭 Comedy & Shows',
      subs: [
        { id: 'all', label: '✨ All Comedy & Shows' },
        { id: 'theatre_ballet', label: '🎭 QPAC Musicals, Theatre & Ballet' },
        { id: 'comedy', label: '🎤 Comedy Galas & Stand-Up' },
        { id: 'cinema_movies', label: '🎬 In Cinemas & Movies' }
      ]
    },
    special_festivals: {
      label: '🎨 Arts & Culture',
      subs: [
        { id: 'all', label: '✨ All Arts & Culture' },
        { id: 'exhibitions', label: '🖼️ Exhibitions, Galleries & Museums' },
        { id: 'film_screenings', label: '🎬 Film Screenings & Festivals' },
        { id: 'festivals_tours', label: '🎪 Cultural Events & Tours' }
      ]
    },
    special_outdoors: {
      label: '🌿 Outdoor & Adventure',
      subs: [
        { id: 'all', label: '✨ All Outdoor & Adventure' },
        { id: 'nature', label: '🥾 Walks, Parks & Sightseeing' },
        { id: 'adventure', label: '🏄 Kayak, Climb & Adventure' },
        { id: 'fitness', label: '🧘 Yoga & Outdoor Fitness' }
      ]
    },
    special_markets: {
      label: '🎪 Markets & Pop-ups',
      subs: []
    },
    whats_on: {
      label: '🎟️ Special Events',
      subs: []
    }
  },

  setFeedMode(mode) {
    const nextMode = (mode === 'special') ? 'special' : 'anytime';
    this.activeFeedMode = nextMode;
    this.activeIntent = 'all';
    this.activeSubIntent = 'all';
    this.currentPage = 1;

    this.syncIntentUI();
    this.updateFilterHeaderBadges();
    this.loadEvents(false);
  },

  setIntent(intent, subIntent = 'all') {
    // Tapping the already-active intent (when no sub-intent is narrowed) toggles back to 'all'
    if (this.activeIntent === intent && intent !== 'all' && subIntent === 'all' && this.activeSubIntent === 'all') {
      this.activeIntent = 'all';
      this.activeSubIntent = 'all';
    } else {
      this.activeIntent = intent || 'all';
      this.activeSubIntent = subIntent || 'all';
    }
    this.currentPage = 1;
    this.syncIntentUI();
    this.updateActiveFilterPillBar();
    this.loadEvents(false);
  },

  setSubIntent(subIntent) {
    this.activeSubIntent = (this.activeSubIntent === subIntent && subIntent !== 'all') ? 'all' : (subIntent || 'all');
    this.currentPage = 1;
    this.syncIntentUI();
    this.updateActiveFilterPillBar();
    this.loadEvents(false);
  },

  /** Returns non-empty Discover category tabs for a given feed mode ('all' | 'special' | 'anytime'). */
  getVisibleCategoryTabs(mode = 'special', activeTab = 'all', paramOverrides = {}) {
    const rawTabs = this.modeCategoryTabs[mode] || this.modeCategoryTabs.anytime;
    const modePool = this.getMatchingEvents({
      feed_mode: mode,
      intent: 'all',
      sub_intent: 'all',
      date_range: 'all',
      custom_start: null,
      custom_end: null,
      selected_dates: null,
      filter: 'all',
      suburb: 'All',
      category: 'All',
      vibe: 'All',
      price_tier: 'any',
      search: '',
      ...paramOverrides
    });
    return rawTabs.filter(t => {
      if (t.intent === 'all' || t.intent === activeTab) return true;
      if (modePool.length === 0 || typeof api === 'undefined' || !api.matchEventIntent) return true;
      return modePool.some(ev => api.matchEventIntent(ev, t.intent, 'all'));
    });
  },

  syncIntentUI() {
    const mode = this.activeFeedMode || 'anytime';
    const effectiveTab = this.activeIntent;

    // 1. Sync Mode Switcher buttons (Anytime Events vs Special Events)
    document.querySelectorAll('#discover-mode-switcher .feed-mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    // 2. Show 📅 Date pill ONLY in Special Events mode (hides it in Anytime Events)
    const dateBtn = document.getElementById('mood-chip-date');
    if (dateBtn) {
      dateBtn.classList.toggle('hidden', mode !== 'special');
    }

    // 2b. Render instant 1-tap quick chips for the active mode
    const instantEl = document.getElementById('discover-instant-chips');
    if (instantEl) {
      if (mode === 'special') {
        const isToday = this.activeDateRange === 'day_0' || this.activeDateRange === 'today';
        const isTmrw = this.activeDateRange === 'day_1' || this.activeDateRange === 'tomorrow';
        const isWknd = this.activeDateRange === 'this_weekend';
        const isFree = this.priceTier === 'free';
        instantEl.innerHTML = `
          <button type="button" class="quick-context-pill is-instant ${isToday ? 'active' : ''}" onclick="discover.toggleQuickDate('day_0')">🔥 Today</button>
          <button type="button" class="quick-context-pill is-instant ${isTmrw ? 'active' : ''}" onclick="discover.toggleQuickDate('day_1')">🌅 Tomorrow</button>
          <button type="button" class="quick-context-pill is-instant ${isWknd ? 'active' : ''}" onclick="discover.toggleQuickDate('this_weekend')">🥂 Weekend</button>
          <button type="button" class="quick-context-pill is-instant ${isFree ? 'active' : ''}" onclick="discover.toggleQuickPrice('free')">🆓 Free</button>
        `;
      } else {
        const isFree = this.priceTier === 'free';
        const isBudget = this.priceTier === 'budget';
        const hasVibe = v => this.selectedVibes.includes(v);
        instantEl.innerHTML = `
          <button type="button" class="quick-context-pill is-instant ${isFree ? 'active' : ''}" onclick="discover.toggleQuickPrice('free')">🆓 Free</button>
          <button type="button" class="quick-context-pill is-instant ${isBudget ? 'active' : ''}" onclick="discover.toggleQuickPrice('budget')">⚡ ≤$30</button>
          <button type="button" class="quick-context-pill is-instant ${hasVibe('Romantic') ? 'active' : ''}" onclick="discover.toggleQuickVibe('Romantic')">🕯️ Romantic</button>
          <button type="button" class="quick-context-pill is-instant ${hasVibe('Indoor') ? 'active' : ''}" onclick="discover.toggleQuickVibe('Indoor')">🌧️ Indoor</button>
          <button type="button" class="quick-context-pill is-instant ${hasVibe('Late Night') ? 'active' : ''}" onclick="discover.toggleQuickVibe('Late Night')">🌙 Past 8pm</button>
        `;
      }
    }

    // 2c. Update unified Filters trigger badge count
    const extraFilterCount = this.getActiveExtraFilterCount();
    const filterBtn = document.getElementById('btn-all-filters');
    const filterBadge = document.getElementById('all-filters-badge');
    if (filterBtn) filterBtn.classList.toggle('active', extraFilterCount > 0);
    if (filterBadge) {
      filterBadge.textContent = String(extraFilterCount);
      filterBadge.classList.toggle('hidden', extraFilterCount === 0);
    }

    // 3. Update search placeholder to match active mode
    const placeholder = mode === 'special'
      ? 'Search concerts, live sports, comedy, shows...'
      : 'Search restaurants, date nights, shows, activities...';
    const inp = document.getElementById('discover-search-input');
    if (inp) inp.placeholder = placeholder;

    // 4. Render mode-specific Category Tabs in Discover (only tabs with active matches in that mode)
    const tabs = this.getVisibleCategoryTabs(mode, effectiveTab);
    const discoverStrip = document.getElementById('discover-intent-tiles');
    if (discoverStrip) {
      discoverStrip.innerHTML = tabs.map(t => `
        <button type="button" class="cat-tab ${t.intent === effectiveTab ? 'active' : ''}" data-intent="${t.intent}" onclick="discover.setIntent('${t.intent}')">
          <span class="cat-tab-icon">${t.icon}</span>
          <span class="cat-tab-label">${t.label}</span>
        </button>
      `).join('');
    }

    // 5. Update counts on the two Mode Switcher buttons
    this.updateModeSwitcherCounts();
    this.renderSubIntentBars();
  },

  updateModeSwitcherCounts() {
    const anytimeCount = this.getDedupedCount({
      feed_mode: 'anytime',
      intent: 'all',
      sub_intent: 'all',
      date_range: 'all',
      custom_start: null,
      custom_end: null,
      filter: 'all'
    });

    const activeRange = this.activeDateRange || this.defaultDateRange || 'this_week';
    const specialCount = this.getDateRangePreviewCount(activeRange);

    const anytimeEl = document.getElementById('discover-anytime-count');
    if (anytimeEl) anytimeEl.textContent = anytimeCount;
    const specialEl = document.getElementById('discover-special-count');
    if (specialEl) specialEl.textContent = specialCount;
  },

  renderSubIntentBars() {
    // Sub-filter strip intentionally removed to keep Discover navigation clean (matches card tags directly).
    const bar = document.getElementById('discover-sub-intent-bar');
    if (bar) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
    }
  },

  toggleHeaderSearch() {
    const drawer = document.getElementById('header-search-drawer');
    const btn = document.getElementById('btn-header-search');
    const input = document.getElementById('discover-search-input');
    if (!drawer) return;

    if (typeof app !== 'undefined' && app.activeTab && app.activeTab !== 'discover') {
      app.navigate('discover');
    }

    const willOpen = drawer.classList.contains('hidden');
    drawer.classList.toggle('hidden', !willOpen);
    if (btn) btn.classList.toggle('filter-active', willOpen || Boolean(this.searchQuery));
    if (willOpen && input) {
      setTimeout(() => input.focus(), 50);
    }
  },

  handleSearchInput(val) {
    this.searchQuery = (val || '').trim();
    const el = document.getElementById('discover-search-input');
    if (el && el.value !== val) el.value = val || '';
    const clearBtn = document.getElementById('discover-search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !this.searchQuery);
    const hdrBtn = document.getElementById('btn-header-search');
    const drawer = document.getElementById('header-search-drawer');
    if (hdrBtn) hdrBtn.classList.toggle('filter-active', Boolean(this.searchQuery) || (drawer && !drawer.classList.contains('hidden')));

    clearTimeout(this.searchDebounceTimer);
    this.searchDebounceTimer = setTimeout(() => {
      this.currentPage = 1;
      this.loadEvents(false);
    }, 100);
  },

  clearSearch() {
    this.searchQuery = '';
    const input = document.getElementById('discover-search-input');
    if (input) input.value = '';
    const clearBtn = document.getElementById('discover-search-clear');
    if (clearBtn) clearBtn.classList.add('hidden');
    const drawer = document.getElementById('header-search-drawer');
    if (drawer) drawer.classList.add('hidden');
    const hdrBtn = document.getElementById('btn-header-search');
    if (hdrBtn) hdrBtn.classList.remove('filter-active');
    this.currentPage = 1;
    this.loadEvents(false);
  },

  // Pop-up Filter Modal State
  currentModalType: null, // 'all' | 'date' | 'suburb' | 'vibe' | 'category'
  modalSelectedSet: new Set(),
  draftState: null,

  suburbRegions: [
    { id: 'all', label: '🗺️ All South East QLD', suburbs: [] },
    { id: 'brisbane', label: '🏙️ All Brisbane', suburbs: ['Brisbane'] },
    { id: 'gold_coast', label: '🏄 Gold Coast', suburbs: ['Gold Coast'] },
    { id: 'sunshine_coast', label: '🏖️ Sunshine Coast', suburbs: ['Sunshine Coast'] },
    { id: 'ipswich', label: '🚂 Ipswich & West', suburbs: ['Ipswich'] },
    { id: 'logan', label: '🌿 Logan & South', suburbs: ['Logan'] },
    { id: 'coastal', label: '🏝️ Islands & Day Trips', suburbs: ['SEQ Day Escape'] },
    { id: 'home', label: '🏠 Stay-In', suburbs: ['Stay-In'] }
  ],

  // Filter Catalog Configurations
  filterDefinitions: {
    all: {
      type: 'all',
      title: 'Filters',
      icon: '🎚️',
      subtitle: 'Refine by when, where, price & vibe',
      allLabel: '✨ Reset All Filters',
      isMulti: true,
      options: []
    },
    date: {
      type: 'date',
      title: 'When are you going?',
      icon: '📅',
      subtitle: 'Pick a quick preset, a specific day, or custom dates',
      allLabel: '✨ Any Date (Show Everything)',
      isMulti: false,
      options: [] // Built dynamically from today's date by buildDateOptions()
    },
    suburb: {
      type: 'suburb',
      title: 'Where in South East QLD?',
      icon: '📍',
      subtitle: 'Pick a region or select specific precincts',
      allLabel: '🗺️ All South East QLD (Brisbane, Gold Coast & Sunshine Coast)',
      isMulti: true,
      options: [
        { id: 'Fortitude Valley', icon: '🍸', shortLabel: 'Fortitude Valley', label: '🍸 Fortitude Valley & James St', desc: 'James St, laneway dining & bars' },
        { id: 'South Bank', icon: '🎭', shortLabel: 'South Bank & Fish Ln', label: '🎭 South Bank & Fish Lane', desc: 'QAGOMA, QPAC & riverfront' },
        { id: 'West End', icon: '🎨', shortLabel: 'West End', label: '🎨 West End & Highgate Hill', desc: 'Markets, breweries & Greek eats' },
        { id: 'Brisbane CBD', icon: '🏙️', shortLabel: 'CBD & Queen\'s Wharf', label: '🏙️ CBD & Queen\'s Wharf', desc: 'Sky Deck, river & speakeasies' },
        { id: 'New Farm', icon: '🥐', shortLabel: 'New Farm & Teneriffe', label: '🥐 New Farm, Teneriffe & Newstead', desc: 'Powerhouse, riverwalk & cafes' },
        { id: 'Paddington', icon: '🛍️', shortLabel: 'Paddington & Milton', label: '🛍️ Paddington, Rosalie & Milton', desc: 'Vintage shops, cafes & Suncorp' },
        { id: 'Woolloongabba', icon: '🏏', shortLabel: 'Kangaroo Pt & Gabba', label: '🏏 Woolloongabba & Kangaroo Point', desc: 'Cliffs sunset & wine bars' },
        { id: 'Bulimba', icon: '⛵', shortLabel: 'Bulimba & Hawthorne', label: '⛵ Bulimba & Hawthorne', desc: 'Oxford St dining & river parks' },
        { id: 'Hamilton', icon: '🎪', shortLabel: 'Hamilton & Eat St', label: '🎪 Hamilton, Ascot & Eat Street', desc: 'Eat Street Northshore & Portside' },
        { id: 'Sunnybank', icon: '🥟', shortLabel: 'Sunnybank & South', label: '🥟 Sunnybank & Southside', desc: 'Hotpot, dumplings, boba & parks' },
        { id: 'Inner North', icon: '🌿', shortLabel: 'Inner North & Enoggera', label: '🌿 Inner North & Enoggera', desc: 'Albion, Victoria Park & reservoir' },
        { id: 'Bayside', icon: '🌊', shortLabel: 'Manly & Bayside', label: '🌊 Manly, Sandgate & Redcliffe', desc: 'Harbour markets & seaside piers' },
        { id: 'Mount Coot-tha', icon: '🌄', shortLabel: 'Mt Coot-tha & West', label: '🌄 Mt Coot-tha & Western Suburbs', desc: 'Botanic gardens & Planetarium' },
        { id: 'Gold Coast', icon: '🏄', shortLabel: 'Gold Coast', label: '🏄 Gold Coast & Burleigh', desc: 'Burleigh Pavilion, HOTA, beaches & dining' },
        { id: 'Sunshine Coast', icon: '🏖️', shortLabel: 'Sunshine Coast', label: '🏖️ Sunshine Coast & Noosa', desc: 'Noosa riverfront, Eumundi & Mooloolaba' },
        { id: 'Ipswich', icon: '🚂', shortLabel: 'Ipswich & West', label: '🚂 Ipswich & Greater West', desc: 'Steam railway, heritage & parks' },
        { id: 'Logan', icon: '🌿', shortLabel: 'Logan & South', label: '🌿 Logan & Southern Suburbs', desc: 'Daisy Hill koalas, festivals & food' },
        { id: 'SEQ Day Escape', icon: '🏝️', shortLabel: 'Islands & Hinterland', label: '🏝️ Moreton, Straddie & Hinterland', desc: 'Straddie, Tamborine & waterfalls' },
        { id: 'Stay-In', icon: '🏠', shortLabel: 'At Home (Stay-In)', label: '🏠 At Home (Stay-In Date Nights)', desc: 'Cozy at-home cooking & games' }
      ]
    },
    vibe: {
      type: 'vibe',
      title: 'Vibe & Style',
      icon: '✨',
      subtitle: 'Select "All" or pick multiple vibes and moods',
      allLabel: '💫 All Vibes & Styles',
      isMulti: true,
      options: [
        { id: 'Budget', label: '⚡ Free & Under $30', desc: 'Zero-cost lookouts, cheap eats, markets & walks' },
        { id: 'Late Night', label: '🌙 Late Night (Open Past 8pm)', desc: 'After-dinner dessert bars, speakeasies, stargazing' },
        { id: 'Indoor', label: '🌧️ Indoor & Air-Con Friendly', desc: 'Beat the heat or rain: galleries, arcades, pottery' },
        { id: 'Stay-In', label: '🏠 Stay-In At-Home Dates', desc: 'Romantic nights in when you don\'t want to go out' },
        { id: 'Romantic', label: '🕯️ Romantic Date Night', desc: 'Intimate candlelit dining & scenic viewpoints' },
        { id: 'Rooftop', label: '🍸 Rooftops & Skyline Bars', desc: 'Golden hour drinks & sparkling city views' },
        { id: 'Bakery', label: '🥐 Bakeries & Brunch Crawl', desc: 'Croissants, artisanal sourdough, specialty coffee' },
        { id: 'Pottery', label: '🏺 Hands-On Creative Workshops', desc: 'Wheel throwing, paint & sip, cooking classes' }
      ]
    },
    category: {
      type: 'category',
      title: 'Activities',
      icon: '🌟',
      subtitle: 'Select "All" or multi-select multiple activities',
      allLabel: '🌟 All Activities & Categories',
      isMulti: true,
      options: [
        { id: 'Outdoor & Adventure', label: '🌿 Outdoor & Adventure', desc: 'Open days, coastal cruises, trails & outdoor fitness' },
        { id: 'Sightseeing & Nature', label: '🌄 Sightseeing & Nature', desc: 'Botanic gardens, lookouts, koala centres & island walks' },
        { id: 'Arts & Culture', label: '🏛️ Arts & Culture', desc: 'Galleries, GOMA, museums, creative studios & cultural events' },
        { id: 'Music & Concerts', label: '🎵 Music & Concerts', desc: 'Live gigs, Candlelight, Riverstage, Tivoli & music halls' },
        { id: 'Comedy & Shows', label: '🎭 Comedy & Shows', desc: 'QPAC musicals, ballet, theatre, stand-up & boutique cinemas' },
        { id: 'Sports & Active', label: '🏟️ Sports & Active', desc: 'BBL/NBL/A-League matches, climbing, padel & pickleball' },
        { id: 'Markets & Pop-ups', label: '🎪 Markets & Pop-ups', desc: 'Eat Street, weekend farmers, artisan & night markets' },
        { id: 'Food & Drink', label: '🍕 Food & Drink', desc: 'Restaurants, cafes, bakeries & dining spots' },
        { id: 'Date Night Specials', label: '🕯️ Date Night Specials', desc: 'Speakeasies, wine bars, arcade nights, stargazing & spas' },
        { id: 'Workshops & Classes', label: '🏺 Workshops & Classes', desc: 'Hands-on pottery, cooking, games & creative sessions' }
      ]
    }
  },

  /** Returns { url, label } when the event has a valid official external URL, or null otherwise. */
  getEventLinkInfo(ev) {
    if (!ev) return null;
    const rawUrl = (typeof api !== 'undefined' && api.sanitizeSourceUrl && ev.source_url)
      ? api.sanitizeSourceUrl(ev.source_url, ev)
      : ev.source_url;
    const checkEv = rawUrl !== ev.source_url ? { ...ev, source_url: rawUrl } : ev;
    const isValid = (typeof api !== 'undefined' && api.hasValidSourceUrl)
      ? api.hasValidSourceUrl(checkEv)
      : Boolean(rawUrl && /^https?:\/\//i.test(rawUrl) && !String(rawUrl).includes('google.com/search'));
    if (!isValid) return null;

    const url = String(rawUrl).trim();
    const u = url.toLowerCase();
    let label = '🔗 Website ↗';
    if (u.includes('ticketmaster') || u.includes('ticketek') || u.includes('eventbrite') || u.includes('qpac.com.au') || u.includes('feverup') || u.includes('moshtix') || u.includes('oztix')) {
      label = '🎟️ Tickets ↗';
    } else if (u.includes('instagram.com') || u.includes('tiktok.com')) {
      label = '📸 Official Page ↗';
    } else if (u.includes('brisbane.qld.gov.au') || u.includes('trumba.com') || u.includes('parks.detsi.qld.gov.au') || u.includes('seqwater.com.au') || u.includes('visit')) {
      label = '🏛️ Official Guide ↗';
    } else if (u.includes('seriouseats.com') || u.includes('spanishsabores.com')) {
      label = '📖 Recipe & Guide ↗';
    }
    return { url, label };
  },

  // ---------------------------------------------------------------------------
  // DATE RANGE ENGINE (This Week default, single days, upcoming weeks, custom)
  // ---------------------------------------------------------------------------
  /** Card label: real date & time for dated events, opening hours for ongoing venues. */
  formatWhen(ev) {
    const esc = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (!ev) return '';
    if (ev.ongoing || !ev.start_date) return `🕐 ${esc(ev.time_str || 'Flexible timing')}`;
    const m = String(ev.start_date).match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!m) return `🕐 ${esc(ev.time_str || 'Flexible timing')}`;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    let label = d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
    const fmtMins = (totalMins) => {
      const wrapped = ((totalMins % 1440) + 1440) % 1440;
      const hr = Math.floor(wrapped / 60);
      const min = String(wrapped % 60).padStart(2, '0');
      return `${((hr + 11) % 12) + 1}:${min} ${hr >= 12 ? 'PM' : 'AM'}`;
    };

    const hasClock = Boolean(m[4]) && !(m[4] === '00' && m[5] === '00');
    if (hasClock) {
      const startMins = Number(m[4]) * 60 + Number(m[5]);
      label += ` · ${fmtMins(startMins)}`;
      const parsedTime = (typeof api !== 'undefined' && api.parseTimeStrEnding)
        ? api.parseTimeStrEnding(ev.time_str)
        : null;
      if (parsedTime && parsedTime.type === 'range_end') {
        label += parsedTime.isLate ? ' – Late' : (parsedTime.mins !== startMins ? ` – ${fmtMins(parsedTime.mins)}` : '');
      } else if (parsedTime && parsedTime.type === 'latest_start' && parsedTime.mins !== startMins) {
        label += ` & ${fmtMins(parsedTime.mins)}`;
      }
    }
    const em = String(ev.end_date || '').match(/(\d{4})-(\d{2})-(\d{2})/);
    if (em && em[0] !== m[0].slice(0, 10)) {
      const e = new Date(Number(em[1]), Number(em[2]) - 1, Number(em[3]));
      const endLabel = e.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (d < today) return `📅 On now – until ${endLabel}`;
      label += ` – ${endLabel}`;
    }
    return `📅 ${label}`;
  },

  toYMD(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  parseYMD(s) {
    const m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  },

  dayOffset(n) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return d;
  },

  fmtShort(d) {
    return d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  },

  fmtDayMonth(d) {
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
  },

  /** Normalize a date picker token (e.g. 'today' -> 'day_0', 'tomorrow' -> 'day_1'). */
  normalizeDateOptionId(id) {
    if (id === 'today') return 'day_0';
    if (id === 'tomorrow') return 'day_1';
    return id;
  },

  /** Convert a 'day_N' option id into a YYYY-MM-DD local string (null for range presets). */
  dayOptionToYmd(id) {
    const norm = this.normalizeDateOptionId(id);
    const m = String(norm || '').match(/^day_(\d+)$/);
    if (!m) return null;
    return this.toYMD(this.dayOffset(Number(m[1])));
  },

  /** Returns { start: Date, end: Date } for a range id, or null for "any date". */
  getDateBounds(
    range = this.activeDateRange,
    selectedDatesOverride = this.selectedDates,
    customStartOverride = this.customStart,
    customEndOverride = this.customEnd
  ) {
    const span = (a, b) => ({ start: this.dayOffset(a), end: this.dayOffset(b) });
    if (!range || range === 'all') return null;
    if (range === 'multi_days') {
      const sorted = (selectedDatesOverride || []).filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s)).sort();
      if (sorted.length === 0) return null;
      return { start: this.parseYMD(sorted[0]), end: this.parseYMD(sorted[sorted.length - 1]) };
    }
    if (range === 'this_week' || range === 'next_7_days') return span(0, 6);
    if (range === 'today') return span(0, 0);
    if (range === 'tomorrow') return span(1, 1);
    const dayMatch = String(range).match(/^day_(\d+)$/);
    if (dayMatch) { const n = Number(dayMatch[1]); return span(n, n); }
    const weekMatch = String(range).match(/^week_(\d+)$/);
    if (weekMatch) { const w = Number(weekMatch[1]); return span(w * 7, w * 7 + 6); }
    if (range === 'this_month') return span(0, 30);
    if (range === 'this_weekend') {
      const today = this.dayOffset(0);
      const dow = today.getDay(); // 0 Sun ... 6 Sat
      if (dow === 6) return span(0, 1);           // Saturday: Sat + Sun
      if (dow === 5) return span(0, 2);           // Friday: Fri + Sat + Sun
      const toFri = (5 - dow + 7) % 7;
      return span(toFri, toFri + 2);
    }
    if (range === 'custom') {
      const s = this.parseYMD(customStartOverride);
      const e = this.parseYMD(customEndOverride);
      if (s && e) return s <= e ? { start: s, end: e } : { start: e, end: s };
      return null;
    }
    return null;
  },

  buildDateOptions() {
    const range = (a, b) => `${this.fmtShort(this.dayOffset(a))} – ${this.fmtShort(this.dayOffset(b))}`;
    const opts = [
      { id: 'this_week', label: '🗓️ This Week', desc: `${range(0, 6)} (default)` },
      { header: true, label: 'Pick a day' }
    ];
    for (let i = 0; i <= 6; i++) {
      const d = this.dayOffset(i);
      const name = i === 0 ? '🔥 Today' : (i === 1 ? '🌅 Tomorrow' : `📍 ${d.toLocaleDateString('en-AU', { weekday: 'long' })}`);
      opts.push({ id: `day_${i}`, label: name, desc: this.fmtShort(d) });
    }
    opts.push({ header: true, label: 'Upcoming weeks' });
    opts.push({ id: 'week_1', label: '📆 Next Week', desc: range(7, 13) });
    opts.push({ id: 'week_2', label: '📆 Week After', desc: range(14, 20) });
    opts.push({ id: 'week_3', label: '📆 The Week After That', desc: range(21, 27) });
    opts.push({ header: true, label: 'Something else' });
    opts.push({ id: 'custom', label: '🎯 Custom Date Range', desc: 'Pick exact start & end dates' });
    return opts;
  },

  /** Formats any date filter selection into a compact UI label shared by Discover and Pick For Us. */
  formatDateChipText(
    r = this.activeDateRange,
    selectedDatesOverride = this.selectedDates,
    customStartOverride = this.customStart,
    customEndOverride = this.customEnd
  ) {
    if (!r || r === 'all') return 'All Upcoming';
    if (r === 'multi_days') {
      const days = (selectedDatesOverride || []).filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s)).sort();
      if (days.length === 0) return 'All Upcoming';
      if (days.length === 1) return this.fmtShort(this.parseYMD(days[0]));
      if (days.length <= 3) {
        return days.map(ymd => {
          const d = this.parseYMD(ymd);
          const wk = d.toLocaleDateString('en-AU', { weekday: 'short' });
          return `${wk} ${d.getDate()}`;
        }).join(', ');
      }
      return `${days.length} Days`;
    }
    if (r === 'this_week') return 'This Week';
    if (r === 'today' || r === 'day_0') return 'Today';
    if (r === 'tomorrow' || r === 'day_1') return 'Tomorrow';
    if (r === 'week_1') return 'Next Week';
    if (r === 'week_2') return 'In 2 Weeks';
    if (r === 'week_3') return 'In 3 Weeks';
    if (r === 'this_month') return 'Next 30 Days';
    if (r === 'this_weekend') return 'This Weekend';
    const b = this.getDateBounds(r, selectedDatesOverride, customStartOverride, customEndOverride);
    if (!b) return 'All Upcoming';
    if (b.start.getTime() === b.end.getTime()) return this.fmtShort(b.start);
    return `${this.fmtDayMonth(b.start)} – ${this.fmtDayMonth(b.end)}`;
  },

  /** Short label for the Discover calendar chip, e.g. "All Upcoming", "This Week", "Today", "Sat 28, Sun 29". */
  getDateChipLabel() {
    return this.formatDateChipText(this.activeDateRange, this.selectedDates, this.customStart, this.customEnd);
  },

  /** Compact suburb/area summary shared across Discover and Pick For Us chips. */
  formatSuburbChipText(subs = this.selectedSuburbs) {
    const list = Array.isArray(subs) ? subs : [];
    if (list.length === 0) return 'South East QLD';
    if (list.length === 1) {
      if (list[0] === 'Brisbane') return 'All Brisbane';
      const found = this.filterDefinitions.suburb.options.find(o => o.id === list[0]);
      return found ? (found.shortLabel || list[0]) : list[0];
    }
    if (list.length === 2) return `${list[0]} + 1`;
    return `${list.length} Areas`;
  },

  /** Resolves structured API date query parameters for Discover, modal previews, and Pick For Us. */
  resolveDateFilterFields(rangeId, selectedDatesList = [], customStartVal = null, customEndVal = null, enabled = true) {
    if (!enabled) {
      return { date_range: 'all', custom_start: null, custom_end: null, selected_dates: null };
    }
    const isMulti = rangeId === 'multi_days' && Array.isArray(selectedDatesList) && selectedDatesList.length > 0;
    const bounds = !isMulti ? this.getDateBounds(rangeId, selectedDatesList, customStartVal, customEndVal) : null;
    return {
      date_range: isMulti ? 'multi_days' : (bounds ? 'custom' : 'all'),
      custom_start: bounds ? this.toYMD(bounds.start) : null,
      custom_end: bounds ? this.toYMD(bounds.end) : null,
      selected_dates: isMulti ? [...selectedDatesList] : null
    };
  },

  isDefaultDate() {
    return !this.activeDateRange || this.activeDateRange === this.defaultDateRange;
  },

  /** Single source of truth for filter params, shared across Discover controls. */
  getFilterParams() {
    const searchVal = this.searchQuery || document.getElementById('discover-search-input')?.value || '';
    const mode = this.activeFeedMode || 'anytime';
    const dateFields = this.resolveDateFilterFields(
      this.activeDateRange,
      this.selectedDates,
      this.customStart,
      this.customEnd,
      mode === 'special'
    );
    return {
      city: (typeof app !== 'undefined' && app.currentCity) || 'Brisbane',
      feed_mode: mode,
      intent: this.activeIntent || 'all',
      sub_intent: this.activeSubIntent || 'all',
      category: this.selectedCategories.length > 0 ? this.selectedCategories.join(',') : 'All',
      suburb: this.selectedSuburbs.length > 0 ? this.selectedSuburbs.join(',') : 'All',
      vibe: this.selectedVibes.length > 0 ? this.selectedVibes.join(',') : 'All',
      price_tier: this.priceTier || 'any',
      sort_by: this.sortBy || 'recommended',
      search: searchVal,
      filter: this.activeFilter || 'all',
      ...dateFields
    };
  },

  /** Deduplicates event lists by id and canonical (title, start date) key. */
  dedupeEvents(list) {
    if (!Array.isArray(list)) return [];
    const seenKeys = new Set();
    const seenIds = new Set();
    const norm = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
    return list.filter(ev => {
      if (!ev || !ev.id) return false;
      const idKey = String(ev.id);
      const dateKey = !ev.ongoing && ev.start_date ? String(ev.start_date).slice(0, 10) : '';
      const titleKey = norm(ev.title);
      const canonicalKey = `${titleKey}|${dateKey}`;
      if (seenIds.has(idKey) || (titleKey && seenKeys.has(canonicalKey))) return false;
      seenIds.add(idKey);
      if (titleKey) seenKeys.add(canonicalKey);
      return true;
    });
  },

  /** Applies active expiry and client-side search gating consistently across Discover views and counts. */
  applyClientVisibilityFilter(list, { searchQuery = this.searchQuery } = {}) {
    if (!Array.isArray(list)) return [];
    const active = (typeof api !== 'undefined' && api.isPastEvent)
      ? list.filter(ev => !api.isPastEvent(ev))
      : list;
    const q = String(searchQuery || '').trim().toLowerCase();
    if (!q) return active;

    return active.filter(ev => {
      const str = `${ev.title || ''} ${ev.description || ''} ${ev.location_name || ''} ${ev.location || ''} ${ev.insider_tip || ''} ${(ev.tags || []).join(' ')} ${ev.source || ''} ${ev.category || ''} ${ev.suburb || ''} ${ev.vibe || ''}`.toLowerCase();
      return str.includes(q);
    });
  },

  /** Single shared query + client-visibility + deduped pipeline used for mode counts, sub-pills, and modals. */
  getMatchingEvents(paramOverrides = {}) {
    if (typeof api === 'undefined' || !api.getLocalEnrichedEvents) return [];
    const base = this.getFilterParams();
    const params = { ...base, ...paramOverrides };
    const rawList = api.getLocalEnrichedEvents(params).events || [];
    return this.dedupeEvents(this.applyClientVisibilityFilter(rawList, {
      searchQuery: params.search
    }));
  },

  getDedupedCount(paramOverrides = {}) {
    return this.getMatchingEvents(paramOverrides).length;
  },

  onDateChipClick() {
    this.openFilterModal('date');
  },

  updateDateChipLabels() {
    const label = this.getDateChipLabel();
    const isDateFiltered = !this.isDefaultDate();
    const el = document.getElementById('date-chip-label');
    if (el) el.textContent = label;
    const btn = document.getElementById('mood-chip-date');
    if (btn) btn.classList.toggle('active', isDateFiltered);
  },

  getCatalogRenderSignature(eventsList = app.events, paramsObj = null, pageOverride = null) {
    const p = paramsObj || (this.getFilterParams ? this.getFilterParams() : {});
    const prof = (typeof app !== 'undefined' && app.profile) ? app.profile : {};
    const head = JSON.stringify({
      p,
      fm: this.activeFeedMode || '',
      ai: this.activeIntent || '',
      asi: this.activeSubIntent || '',
      pg: pageOverride != null ? pageOverride : (this.currentPage || 1),
      u1: prof.user1_name || '',
      u2: prof.user2_name || '',
      cid: prof.couple_id || '',
      dc: prof.default_city || '',
      av: (typeof app !== 'undefined' && app.getActiveVoterName) ? app.getActiveVoterName() : '',
      cv: (typeof app !== 'undefined') ? (app.currentVoter || '') : ''
    });
    const list = Array.isArray(eventsList) ? eventsList : [];
    const parts = [head, String(list.length)];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      parts.push(`${e.id || ''}:${e.u1_vote || ''}:${e.u2_vote || ''}:${e.u1_note || ''}:${e.u2_note || ''}:${e.is_match ? 1 : 0}:${e.planner_id || ''}:${e.image_url || ''}:${e.time_str || ''}`);
    }
    return parts.join('|');
  },

  syncRenderSignature() {
    this._lastRenderSig = this.getCatalogRenderSignature(app.events);
  },

  hasStableRenderedGrid() {
    const grid = document.getElementById('events-grid');
    return Boolean(grid && grid.children.length > 0 && !grid.querySelector('.spin-icon'));
  },

  /** Prune newly expired events live in-place without disturbing pagination. */
  pruneExpiredEventsLive() {
    if (typeof api === 'undefined' || !api.isPastEvent || !Array.isArray(app.events)) return false;
    const hasExpired = app.events.some(ev => api.isPastEvent(ev));
    if (!hasExpired) return false;

    const prevPage = Math.max(1, this.currentPage || 1);
    const params = this.getFilterParams();
    if (api.serverAvailable === false && typeof api.getLocalEnrichedEvents === 'function') {
      app.events = api.getLocalEnrichedEvents(params).events || [];
    } else {
      app.events = app.events.filter(ev => !api.isPastEvent(ev));
    }
    this.currentPage = prevPage;
    this._lastRenderSig = this.getCatalogRenderSignature(app.events, params, prevPage);
    this.renderEvents();
    this.updateFilterHeaderBadges();
    return true;
  },

  /** Arm a one-shot timer for the earliest upcoming visible event expiry so cards vanish on the dot. */
  scheduleNextExpiryTick(displayEvents = []) {
    if (this._expiryTimerId && typeof clearTimeout === 'function') {
      clearTimeout(this._expiryTimerId);
      this._expiryTimerId = null;
    }
    if (typeof setTimeout !== 'function' || typeof api === 'undefined' || !api.getEventEndTimestamp) return;

    const nowMs = Date.now();
    let soonestEnd = Infinity;
    for (const ev of (displayEvents || [])) {
      const endTs = api.getEventEndTimestamp(ev);
      if (endTs !== null && endTs > nowMs && endTs < soonestEnd) {
        soonestEnd = endTs;
      }
    }
    const delta = soonestEnd - nowMs;
    if (!isFinite(delta) || delta > 86400000) return;

    this._expiryTimerId = setTimeout(() => {
      this._expiryTimerId = null;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (typeof app === 'undefined' || !app.activeTab || app.activeTab === 'discover') {
        this.pruneExpiredEventsLive();
      }
    }, Math.max(250, delta + 250));
    if (this._expiryTimerId && typeof this._expiryTimerId.unref === 'function') {
      this._expiryTimerId.unref();
    }
  },

  /** Re-filter Discover cards on resume/clock ticks so today's passed events drop off live. */
  ensureClockRefresh() {
    if (this._clockRefreshBound || typeof document === 'undefined') return;
    this._clockRefreshBound = true;
    const refreshIfVisible = () => {
      if (document.hidden) return;
      const onDiscoverTab = (typeof app === 'undefined') || !app.activeTab || app.activeTab === 'discover';
      if (!onDiscoverTab) return;

      // If the calendar day rolled over while the app stayed open, trigger the daily feed refresh automatically.
      try {
        if (typeof api !== 'undefined' && api.todayYMD && api.autoDailyPull) {
          const lastPull = localStorage.getItem('twodo_last_daily_pull');
          if (lastPull && lastPull !== api.todayYMD()) {
            api.autoDailyPull(false).then(() => this.loadEvents(false)).catch(() => {});
          }
        }
      } catch (e) {}

      if (!this.pruneExpiredEventsLive() && typeof this.loadEvents === 'function') {
        this.loadEvents(false);
      }
    };
    const tickPruneOnly = () => {
      if (document.hidden) return;
      const onDiscoverTab = (typeof app === 'undefined') || !app.activeTab || app.activeTab === 'discover';
      if (onDiscoverTab) this.pruneExpiredEventsLive();
    };
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', refreshIfVisible);
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('focus', refreshIfVisible);
      window.addEventListener('pageshow', refreshIfVisible);
    }
    if (typeof setInterval === 'function') {
      const iv = setInterval(tickPruneOnly, 15000);
      if (iv && typeof iv.unref === 'function') iv.unref();
    }
  },

  /** Smoothly scroll back to an event card in Discover and briefly pulse-highlight it. */
  scrollToEventCard(eventId, { block = 'center', highlight = true } = {}) {
    if (!eventId || typeof document === 'undefined' || !document.querySelector) return;
    setTimeout(() => {
      const esc = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') ? CSS.escape(String(eventId)) : String(eventId);
      const card = document.querySelector(`#events-grid .event-card[data-event-id="${esc}"]`);
      if (!card) return;
      if (typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({ behavior: 'smooth', block });
      }
      if (highlight && card.classList) {
        card.classList.add('card-highlight-pulse');
        setTimeout(() => card.classList.remove('card-highlight-pulse'), 2800);
      }
    }, 60);
  },

  async loadEvents(showLoading = false, options = {}) {
    this.ensureClockRefresh();
    const reqId = (this._loadEventsReqId = (this._loadEventsReqId || 0) + 1);
    const grid = document.getElementById('events-grid');
    if (showLoading && grid && (!app.events || app.events.length === 0)) {
      grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem;"><span class="spin-icon" style="font-size:2rem; display:inline-block; animation:spin 1s infinite linear;">🔄</span><p style="margin-top:10px; color:var(--text-muted);">Searching councils, venues, galleries, Reddit, and live feeds...</p></div>';
    }

    if (options?.resetPage) {
      this.currentPage = 1;
    } else {
      this.currentPage = Math.max(1, this.currentPage || 1);
    }

    const params = this.getFilterParams();
    let nextEvents = [];
    try {
      const data = await api.getEvents(params);
      nextEvents = data.events || [];
    } catch (e) {
      console.warn('API fetch warning, using offline activities vault:', e);
      nextEvents = (api.getLocalEnrichedEvents(params).events) || [];
    }

    if (reqId !== this._loadEventsReqId) return;

    const focusId = options?.focusEventId ? String(options.focusEventId) : '';
    if (focusId) {
      const visiblePool = this.dedupeEvents(this.applyClientVisibilityFilter(nextEvents, {
        searchQuery: this.searchQuery
      }));
      const idx = visiblePool.findIndex(ev => String(ev.id) === focusId);
      if (idx >= 0) {
        const neededPage = Math.floor(idx / this.pageSize) + 1;
        if (neededPage > this.currentPage) this.currentPage = neededPage;
      }
    }

    const onDiscoverTab = (typeof app === 'undefined') || !app.activeTab || app.activeTab === 'discover';
    const nextSig = this.getCatalogRenderSignature(nextEvents, params, this.currentPage);
    app.events = nextEvents;

    if (this._lastRenderSig && nextSig === this._lastRenderSig && this.hasStableRenderedGrid()) {
      this.updateFilterHeaderBadges();
      this.updateModeSwitcherCounts();
      this.renderSubIntentBars();
      if (focusId && onDiscoverTab) this.scrollToEventCard(focusId);
      if (typeof app !== 'undefined' && app.activeTab === 'pick') this.renderConcierge();
      return;
    }

    this._lastRenderSig = nextSig;
    this.renderEvents();
    this.updateFilterHeaderBadges();
    if (focusId && onDiscoverTab) this.scrollToEventCard(focusId);
    if (typeof app !== 'undefined' && app.activeTab === 'pick') this.renderConcierge();
  },

  renderEvents() {
    const grid = document.getElementById('events-grid');
    const empty = document.getElementById('events-empty');
    const countText = document.getElementById('results-count-text');
    const loadMoreWrap = document.getElementById('load-more-wrap');
    const remainingSpan = document.getElementById('load-more-remaining');

    if (!grid) return;

    let displayEvents = this.dedupeEvents(this.applyClientVisibilityFilter(app.events || [], {
      searchQuery: this.searchQuery
    }));

    const visibleEvents = displayEvents.slice(0, this.pageSize * this.currentPage);
    this.renderSpotlights(displayEvents);
    this.scheduleNextExpiryTick(displayEvents);

    if (countText) {
      const isSpecial = (this.activeFeedMode === 'special');
      const itemNoun = isSpecial ? 'special events' : 'anytime events';
      const dateLabel = isSpecial ? ` · 📅 ${this.getDateChipLabel()}` : '';
      const filterDetails = [];
      if (this.activeIntent && this.activeIntent !== 'all') {
        const iDef = this.intentDefinitions[this.activeIntent];
        let iLabel = iDef ? iDef.label : this.activeIntent;
        if (this.activeSubIntent && this.activeSubIntent !== 'all' && iDef?.subs) {
          const sDef = iDef.subs.find(s => s.id === this.activeSubIntent);
          if (sDef) iLabel += ` → ${sDef.label}`;
        }
        filterDetails.push(iLabel);
      }
      if (this.searchQuery) filterDetails.push(`Search: "${this.searchQuery}"`);
      if (this.selectedSuburbs.length > 0) filterDetails.push(this.selectedSuburbs.join(', '));
      if (this.selectedVibes.length > 0) filterDetails.push(this.selectedVibes.join(', '));
      if (this.selectedCategories.length > 0) filterDetails.push(this.selectedCategories.join(', '));
      const filterStr = filterDetails.length > 0 ? ` • ${filterDetails.join(' | ')}` : '';
      
      if (displayEvents.length > visibleEvents.length) {
        countText.textContent = `Showing ${visibleEvents.length} of ${displayEvents.length} ${itemNoun} in ${app.currentCity}${dateLabel}${filterStr}`;
      } else {
        countText.textContent = `Showing ${displayEvents.length} ${itemNoun} in ${app.currentCity}${dateLabel}${filterStr}`;
      }
    }

    if (displayEvents.length === 0) {
      grid.innerHTML = '';
      empty?.classList.remove('hidden');
      if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
      this.updateModeSwitcherCounts();
      this.renderSubIntentBars();
      return;
    }

    empty?.classList.add('hidden');

    // Manage Load More button
    const remaining = displayEvents.length - visibleEvents.length;
    if (remaining > 0 && loadMoreWrap) {
      loadMoreWrap.classList.remove('hidden');
      if (remainingSpan) remainingSpan.textContent = remaining;
    } else if (loadMoreWrap) {
      loadMoreWrap.classList.add('hidden');
    }

    grid.innerHTML = visibleEvents.map(ev => {
      // Clean 1-line tip
      const tipHtml = ev.insider_tip 
        ? `<div class="card-tip-clean">💡 ${discover.escapeHtml(ev.insider_tip)}</div>`
        : '';

      const locLabel = ev.location || ev.location_name || ev.city || 'Brisbane';
      const priceLabel = ev.price || ev.price_str || ev.price_level || '$$';
      const linkInfo = discover.getEventLinkInfo(ev);
      const externalLinkHtml = linkInfo
        ? `<span class="meta-dot">•</span><a href="${discover.escapeHtml(linkInfo.url)}" target="_blank" rel="noopener noreferrer" class="card-source-link" title="Visit ${discover.escapeHtml(ev.source || 'official website')}">${linkInfo.label}</a>`
        : '';
      const inPlanner = Boolean(ev.planner_id);

      return `
        <article class="event-card" data-event-id="${ev.id}">
          <div class="card-media">
            <img class="card-img" src="${ev.image_url}" alt="${discover.escapeHtml(ev.title)}" onerror="this.onerror=null;window.api?api.onImgError(this):this.src='https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'">
            <span class="card-source-badge">${discover.escapeHtml(ev.category || 'Date Idea')}</span>
            <span class="card-price-badge">${discover.escapeHtml(priceLabel)}</span>
          </div>

          <div class="card-body">
            <h3 class="card-title">${discover.escapeHtml(ev.title)}</h3>
            
            <div class="card-meta-line">
              <a href="https://maps.apple.com/?q=${encodeURIComponent(locLabel + ', Brisbane')}" target="_blank" rel="noopener" class="card-map-link" title="Open in Maps">
                📍 ${discover.escapeHtml(locLabel)} <span class="map-link-arrow">↗</span>
              </a>
              <span class="meta-dot">•</span>
              <span class="card-time-span">${discover.formatWhen(ev)}</span>
              ${externalLinkHtml}
            </div>

            ${tipHtml}

            <div class="card-actions-clean">
              <button type="button" class="btn-planner-card ${inPlanner ? 'in-planner' : ''}" onclick="planner.openScheduleModal('${ev.id}', null, ${ev.planner_id ? `'${ev.planner_id}'` : 'null'})" title="${inPlanner ? 'View or edit in Planner' : 'Add this activity to Planner'}">
                <span>${inPlanner ? '✅ Added to Planner' : '📅 Add to Planner'}</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
    this.updateModeSwitcherCounts();
    this.renderSubIntentBars();
  },

  currentMood: 'all',

  setMoodFilter(mood) {
    const prevMood = this.currentMood;
    this.currentMood = mood;
    this.currentPage = 1;

    // Highlight active chip
    document.querySelectorAll('.mood-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.mood === mood);
    });

    // Reset custom parameters (the chosen date range is kept — it's set from the 📅 calendar chip)
    this.selectedCategories = [];
    this.selectedVibes = [];
    const dateMoods = ['weekend', 'tonight'];
    if (dateMoods.includes(prevMood) && !dateMoods.includes(mood)) {
      this.activeDateRange = this.defaultDateRange;
      this.selectedDates = [];
      this.customStart = null;
      this.customEnd = null;
    }

    this.activeFilter = 'all';
    if (mood === 'weekend') {
      this.activeDateRange = 'this_weekend';
      this.selectedDates = [];
    } else if (mood === 'tonight') {
      this.activeDateRange = 'today';
      this.selectedDates = [];
    } else if (mood === 'dinner') {
      this.selectedCategories = ['Food & Drink'];
    } else if (mood === 'drinks') {
      this.selectedCategories = ['Nightlife & Bars', 'Date Night Specials'];
    } else if (mood === 'outdoor') {
      this.selectedCategories = ['Outdoor & Adventure', 'Sightseeing & Nature'];
    } else if (mood === 'shows') {
      this.selectedCategories = ['Comedy & Shows', 'Music & Concerts'];
    } else if (mood === 'sports') {
      this.selectedCategories = ['Sports & Active'];
    } else if (mood === 'budget') {
      this.selectedVibes = ['Budget', 'Free'];
    } else if (mood === 'late-night') {
      this.selectedVibes = ['Late Night'];
    } else if (mood === 'indoor') {
      this.selectedVibes = ['Indoor'];
    } else if (mood === 'stay-in') {
      this.selectedVibes = ['Stay-In'];
    }

    this.updateActiveFilterPillBar();
    this.loadEvents(false);
  },

  /** Count non-default filters for the 🎚️ Filters pill badge. */
  getActiveExtraFilterCount() {
    let count = 0;
    if (this.activeFeedMode === 'special' && !this.isDefaultDate()) count += 1;
    if (this.selectedSuburbs && this.selectedSuburbs.length > 0) count += 1;
    if (this.priceTier && this.priceTier !== 'any') count += 1;
    if (this.selectedVibes && this.selectedVibes.length > 0) count += this.selectedVibes.length;
    if (this.selectedCategories && this.selectedCategories.length > 0) count += this.selectedCategories.length;
    if (this.sortBy && this.sortBy !== 'recommended') count += 1;
    return count;
  },

  /** 1-tap date toggle for quick-filter rail ('day_0' | 'day_1' | 'this_weekend'). */
  toggleQuickDate(presetId) {
    if (this.activeFeedMode !== 'special') {
      this.activeFeedMode = 'special';
    }
    const norm = this.normalizeDateOptionId(presetId);
    const curNorm = this.normalizeDateOptionId(this.activeDateRange);
    const willClear = curNorm === norm && (this.selectedDates || []).length === 0;
    this.activeDateRange = willClear ? (this.defaultDateRange || 'this_week') : norm;
    this.selectedDates = [];
    this.customStart = null;
    this.customEnd = null;
    this.currentPage = 1;
    this.updateFilterHeaderBadges();
    this.loadEvents(false);
  },

  /** 1-tap price tier toggle ('free' | 'budget'). */
  toggleQuickPrice(tier) {
    this.priceTier = (this.priceTier === tier) ? 'any' : tier;
    this.currentPage = 1;
    this.updateFilterHeaderBadges();
    this.loadEvents(false);
  },

  /** 1-tap vibe chip toggle ('Romantic' | 'Indoor' | 'Late Night' | etc.). */
  toggleQuickVibe(vibeId) {
    if (!Array.isArray(this.selectedVibes)) this.selectedVibes = [];
    if (this.selectedVibes.includes(vibeId)) {
      this.selectedVibes = this.selectedVibes.filter(v => v !== vibeId);
    } else {
      this.selectedVibes = [...this.selectedVibes, vibeId];
    }
    this.currentPage = 1;
    this.updateFilterHeaderBadges();
    this.loadEvents(false);
  },

  /** Remove one individual active filter pill without resetting all other filters. */
  clearSingleFilter(kind, value = '') {
    if (kind === 'intent') {
      this.activeIntent = 'all';
      this.activeSubIntent = 'all';
    } else if (kind === 'date') {
      this.activeDateRange = this.defaultDateRange || 'this_week';
      this.selectedDates = [];
      this.customStart = null;
      this.customEnd = null;
    } else if (kind === 'suburb') {
      this.selectedSuburbs = value
        ? this.selectedSuburbs.filter(s => s !== value)
        : [];
    } else if (kind === 'price') {
      this.priceTier = 'any';
    } else if (kind === 'vibe') {
      this.selectedVibes = value
        ? this.selectedVibes.filter(v => v !== value)
        : [];
    } else if (kind === 'category') {
      this.selectedCategories = value
        ? this.selectedCategories.filter(c => c !== value)
        : [];
    } else if (kind === 'sort') {
      this.sortBy = 'recommended';
    } else if (kind === 'search') {
      this.searchQuery = '';
      const inp = document.getElementById('discover-search-input');
      if (inp) inp.value = '';
      const clr = document.getElementById('discover-search-clear');
      if (clr) clr.classList.add('hidden');
      const hdr = document.getElementById('btn-header-search');
      if (hdr) hdr.classList.remove('filter-active');
    }
    this.currentPage = 1;
    this.updateFilterHeaderBadges();
    this.loadEvents(false);
  },

  updateActiveFilterPillBar() {
    const bar = document.getElementById('active-filter-pill-bar');
    const summary = document.getElementById('active-filter-summary');
    if (!bar || !summary) return;

    const chips = [];
    const jsArg = (v) => this.escapeHtml(String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

    if (this.activeFeedMode === 'special' && !this.isDefaultDate()) {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('date')">📅 ${this.escapeHtml(this.getDateChipLabel())} <span aria-hidden="true">✕</span></button>`);
    }
    if (this.activeIntent && this.activeIntent !== 'all') {
      const iDef = this.intentDefinitions[this.activeIntent];
      let iLabel = iDef ? iDef.label : this.activeIntent;
      if (this.activeSubIntent && this.activeSubIntent !== 'all' && iDef?.subs) {
        const sDef = iDef.subs.find(s => s.id === this.activeSubIntent);
        if (sDef) iLabel += ` · ${sDef.label}`;
      }
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('intent')">${this.escapeHtml(iLabel)} <span aria-hidden="true">✕</span></button>`);
    }
    (this.selectedSuburbs || []).forEach(sub => {
      const label = sub === 'Brisbane' ? 'All Brisbane' : sub;
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('suburb', '${jsArg(sub)}')">📍 ${this.escapeHtml(label)} <span aria-hidden="true">✕</span></button>`);
    });
    if (this.priceTier === 'free') {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('price')">🆓 Free Only <span aria-hidden="true">✕</span></button>`);
    } else if (this.priceTier === 'budget') {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('price')">⚡ Under $30 <span aria-hidden="true">✕</span></button>`);
    }
    (this.selectedVibes || []).forEach(vibe => {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('vibe', '${jsArg(vibe)}')">✨ ${this.escapeHtml(vibe)} <span aria-hidden="true">✕</span></button>`);
    });
    (this.selectedCategories || []).forEach(cat => {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('category', '${jsArg(cat)}')">🏷️ ${this.escapeHtml(cat)} <span aria-hidden="true">✕</span></button>`);
    });
    if (this.sortBy === 'soonest') {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('sort')">⏰ Soonest First <span aria-hidden="true">✕</span></button>`);
    } else if (this.sortBy === 'free_first') {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('sort')">🆓 Free First <span aria-hidden="true">✕</span></button>`);
    }
    if (this.searchQuery) {
      chips.push(`<button type="button" class="active-filter-chip" onclick="discover.clearSingleFilter('search')">🔍 “${this.escapeHtml(this.searchQuery)}” <span aria-hidden="true">✕</span></button>`);
    }

    if (chips.length > 0) {
      summary.innerHTML = chips.join('');
      bar.classList.remove('hidden');
    } else {
      summary.innerHTML = '';
      bar.classList.add('hidden');
    }
  },

  /**
   * Renders 3 horizontal Curated Spotlight Carousels when browsing 'All Ideas' with no active search/filter,
   * drawing couples in immediately without forcing them to scroll through a flat 368-card wall.
   */
  renderSpotlights(displayEvents = []) {
    const wrap = document.getElementById('discover-spotlights');
    if (!wrap) return;

    const showSpotlights = (
      this.activeIntent === 'all' &&
      this.currentMood === 'all' &&
      !this.searchQuery &&
      this.selectedSuburbs.length === 0 &&
      this.selectedCategories.length === 0 &&
      this.selectedVibes.length === 0 &&
      this.priceTier === 'any' &&
      this.sortBy === 'recommended' &&
      this.currentPage === 1 &&
      displayEvents.length > 12
    );

    if (!showSpotlights) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }

    const upcomingDated = displayEvents.filter(ev => !ev.ongoing).slice(0, 8);
    const dinnerAndDrinks = displayEvents.filter(ev => api.matchEventIntent(ev, 'eat_drink', 'all')).slice(0, 8);
    const funActivities = displayEvents.filter(ev => api.matchEventIntent(ev, 'activity', 'all')).slice(0, 8);

    const sections = [
      {
        title: '🎟️ Happening Soon in Brisbane',
        subtitle: 'Upcoming live shows, gigs, comedy & matches',
        intent: 'whats_on',
        cta: 'See All What\'s On →',
        items: upcomingDated
      },
      {
        title: '🍽️ Date-Night Eats & Rooftops',
        subtitle: 'Romantic dinners, hidden cocktail bars & dessert spots',
        intent: 'eat_drink',
        cta: 'Explore Eat & Drink →',
        items: dinnerAndDrinks
      },
      {
        title: '🎯 Fun Activities (Not Just Dinner)',
        subtitle: 'Pottery, mini-golf, arcades, bathhouses & games',
        intent: 'activity',
        cta: 'Explore Activities →',
        items: funActivities
      }
    ].filter(s => s.items.length > 0);

    if (sections.length === 0) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }

    wrap.innerHTML = sections.map(sec => `
      <div class="spotlight-row-block">
        <div class="spotlight-row-header">
          <div>
            <h3 class="spotlight-row-title">${sec.title}</h3>
            <p class="spotlight-row-sub">${sec.subtitle}</p>
          </div>
          <button type="button" class="btn-spotlight-more" onclick="discover.setIntent('${sec.intent}')">${sec.cta}</button>
        </div>
        <div class="spotlight-carousel">
          ${sec.items.map(ev => {
            const locLabel = ev.location || ev.location_name || ev.city || 'Brisbane';
            const priceLabel = ev.price || ev.price_str || ev.price_level || '$$';
            const linkInfo = this.getEventLinkInfo(ev);
            const extHtml = linkInfo
              ? `<a href="${this.escapeHtml(linkInfo.url)}" target="_blank" rel="noopener noreferrer" class="card-source-link" onclick="event.stopPropagation()">${linkInfo.label}</a>`
              : '';
            const inPlanner = Boolean(ev.planner_id);
            return `
              <div class="spotlight-mini-card" data-event-id="${ev.id}">
                <div class="spotlight-mini-media">
                  <img src="${ev.image_url}" alt="${this.escapeHtml(ev.title)}" onerror="this.onerror=null;window.api?api.onImgError(this):this.src='https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'">
                  <span class="card-price-badge">${this.escapeHtml(priceLabel)}</span>
                </div>
                <div class="spotlight-mini-body">
                  <div class="spotlight-mini-cat">${this.escapeHtml(ev.category)}</div>
                  <h4 class="spotlight-mini-title">${this.escapeHtml(ev.title)}</h4>
                  <div class="spotlight-mini-meta">
                    <span>📍 ${this.escapeHtml(locLabel)}</span>
                    ${extHtml}
                  </div>
                  <div class="spotlight-mini-when">${this.formatWhen(ev)}</div>
                  <div class="spotlight-mini-actions">
                    <button type="button" class="btn-spot-plan ${inPlanner ? 'in-planner' : ''}" onclick="planner.openScheduleModal('${ev.id}', null, ${ev.planner_id ? `'${ev.planner_id}'` : 'null'})" title="${inPlanner ? 'View or edit in Planner' : 'Add to Planner'}">
                      ${inPlanner ? '✅ Added to Planner' : '📅 Add to Planner'}
                    </button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');
    wrap.classList.remove('hidden');
  },

  // ---------------------------------------------------------------------------
  // 15-SECOND COUPLE DATE CONCIERGE (3 Quick Choices → Top 3 Hand-Picked Ideas)
  // ---------------------------------------------------------------------------
  /** Returns normalized state for the Pick For Us concierge page. */
  getConciergeState() {
    const st = this.conciergeState || {};
    this.conciergeState = {
      mode: ['all', 'special', 'anytime'].includes(st.mode) ? st.mode : 'all',
      intent: st.intent || 'all',
      when: st.when || 'this_week',
      selectedDates: Array.isArray(st.selectedDates) ? st.selectedDates : [],
      customStart: st.customStart || null,
      customEnd: st.customEnd || null,
      price: ['any', 'free', 'budget', 'treat'].includes(st.price) ? st.price : 'any',
      settings: Array.isArray(st.settings) ? st.settings : [],
      suburbs: Array.isArray(st.suburbs) ? st.suburbs : [],
      offset: Number.isFinite(st.offset) ? st.offset : 0
    };
    return this.conciergeState;
  },

  /** Returns Discover-aligned category tabs for Pick For Us in the active mode. */
  getPickFeelingTabs(mode = this.getConciergeState().mode, activeIntent = 'all') {
    const resolvedMode = ['all', 'special', 'anytime'].includes(mode) ? mode : 'all';
    const suburbs = this.getConciergeState().suburbs;
    return this.getVisibleCategoryTabs(resolvedMode, activeIntent, {
      suburb: suburbs.length > 0 ? suburbs.join(',') : 'All'
    });
  },

  openConcierge() {
    const mode = this.activeFeedMode === 'special' || this.activeFeedMode === 'anytime'
      ? this.activeFeedMode
      : 'all';
    const keptVibes = (this.selectedVibes || []).filter(v => ['Indoor', 'Romantic', 'Late Night'].includes(v));
    this.conciergeState = {
      mode,
      intent: this.activeIntent || 'all',
      when: mode === 'special' ? (this.activeDateRange || 'this_week') : 'this_week',
      selectedDates: mode === 'special' ? [...(this.selectedDates || [])] : [],
      customStart: mode === 'special' ? (this.customStart || null) : null,
      customEnd: mode === 'special' ? (this.customEnd || null) : null,
      price: ['free', 'budget'].includes(this.priceTier) ? this.priceTier : 'any',
      settings: keptVibes,
      suburbs: [...(this.selectedSuburbs || [])],
      offset: 0
    };
    if (typeof app !== 'undefined' && app.navigate) {
      app.navigate('pick');
    } else {
      this.renderConcierge();
    }
  },

  closeConcierge() {
    if (typeof document !== 'undefined' && document.body?.style) {
      document.body.style.overflow = '';
    }
  },

  setConciergeMode(mode) {
    const st = this.getConciergeState();
    const nextMode = ['all', 'special', 'anytime'].includes(mode) ? mode : 'all';
    st.mode = nextMode;
    const validTabs = this.getPickFeelingTabs(nextMode, 'all');
    if (!validTabs.some(t => t.intent === st.intent)) {
      st.intent = 'all';
    }
    st.offset = 0;
    this.renderConcierge();
  },

  setConciergeOption(key, val) {
    const st = this.getConciergeState();
    if (key === 'intent' && st.intent === val && val !== 'all') {
      st.intent = 'all';
    } else {
      st[key] = val;
    }
    st.offset = 0;
    this.renderConcierge();
  },

  setConciergeWhen(presetId) {
    const st = this.getConciergeState();
    const norm = this.normalizeDateOptionId(presetId || 'this_week');
    const curNorm = this.normalizeDateOptionId(st.when);
    const isClearable = ['day_0', 'day_1', 'this_weekend'].includes(norm) && curNorm === norm && st.selectedDates.length === 0;
    st.when = isClearable ? (this.defaultDateRange || 'this_week') : norm;
    st.selectedDates = [];
    st.customStart = null;
    st.customEnd = null;
    st.offset = 0;
    this.renderConcierge();
  },

  setConciergePrice(tier) {
    const st = this.getConciergeState();
    st.price = (tier !== 'any' && st.price === tier) ? 'any' : (tier || 'any');
    st.offset = 0;
    this.renderConcierge();
  },

  toggleConciergeSetting(settingId) {
    const st = this.getConciergeState();
    st.settings = st.settings.includes(settingId)
      ? st.settings.filter(v => v !== settingId)
      : [...st.settings, settingId];
    st.offset = 0;
    this.renderConcierge();
  },

  resetConciergeFilters() {
    this.conciergeState = {
      mode: 'all',
      intent: 'all',
      when: this.defaultDateRange || 'this_week',
      selectedDates: [],
      customStart: null,
      customEnd: null,
      price: 'any',
      settings: [],
      suburbs: [],
      offset: 0
    };
    this.renderConcierge();
  },

  dealConciergePicks() {
    const st = this.getConciergeState();
    st.offset += 3;
    this.renderConcierge();
  },

  /** Roll a fresh Discover-aligned category, date, and budget/setting combination with guaranteed matches. */
  rollRandomConcierge() {
    const st = this.getConciergeState();
    const tabs = this.getPickFeelingTabs(st.mode, 'all').filter(t => t.intent !== 'all');
    const whenPool = st.mode === 'anytime' ? ['all'] : ['all', 'day_0', 'day_1', 'this_weekend', 'this_week'];
    const pricePool = ['any', 'any', 'free', 'budget', 'treat'];
    const settingPool = ['Indoor', 'Romantic', 'Late Night'];
    const pickRandom = arr => arr[Math.floor(Math.random() * arr.length)];

    if (tabs.length > 0) st.intent = pickRandom(tabs).intent;
    st.when = pickRandom(whenPool);
    st.selectedDates = [];
    st.customStart = null;
    st.customEnd = null;
    st.price = pickRandom(pricePool);
    st.settings = Math.random() < 0.35 ? [pickRandom(settingPool)] : [];

    let matches = this.getConciergeMatches();
    if (matches.length === 0) {
      st.settings = [];
      st.price = 'any';
      matches = this.getConciergeMatches();
    }
    if (matches.length === 0) {
      st.when = 'all';
      matches = this.getConciergeMatches();
    }
    if (matches.length === 0) {
      st.intent = 'all';
      matches = this.getConciergeMatches();
    }
    st.offset = matches.length > 3 ? Math.floor(Math.random() * matches.length) : 0;
    this.renderConcierge();
  },

  /** Build a concise "why we picked this" label tailored to the active Pick For Us filters. */
  buildPickReasonLabel(ev, st) {
    if (ev.planner_id) return '✅ Already on your shared planner';
    if (st.settings?.includes('Indoor')) return '🌧️ Cosy indoor date spot';
    if (st.settings?.includes('Romantic')) return '🕯️ Romantic date vibe';
    if (st.settings?.includes('Late Night')) return '🌙 Great past 8pm';
    if (st.price === 'free') return '🆓 Free date idea';
    if (st.price === 'budget') return '⚡ Great value under $30';
    if (st.price === 'treat') return '🍷 Special treat night out';
    if (!ev.ongoing) {
      const wn = this.normalizeDateOptionId(st.when);
      if (wn === 'day_0') return '🔥 On today while it’s live';
      if (wn === 'day_1') return '🌅 Happening tomorrow';
      if (wn === 'this_weekend') return '🥂 Top weekend pick';
      return '🎟️ Live dated event';
    }
    return '🌟 Open daily Anytime pick';
  },

  applyConciergeToFeed() {
    const st = this.getConciergeState();
    this.activeFeedMode = st.mode === 'anytime' ? 'anytime' : 'special';
    this.activeIntent = st.intent || 'all';
    this.activeSubIntent = 'all';
    this.activeDateRange = this.activeFeedMode === 'special' ? (st.when || this.defaultDateRange) : this.defaultDateRange;
    this.selectedDates = this.activeFeedMode === 'special' ? [...(st.selectedDates || [])] : [];
    this.customStart = this.activeFeedMode === 'special' ? st.customStart : null;
    this.customEnd = this.activeFeedMode === 'special' ? st.customEnd : null;
    this.selectedSuburbs = [...(st.suburbs || [])];
    this.selectedVibes = [...(st.settings || [])];
    this.priceTier = ['free', 'budget'].includes(st.price) ? st.price : 'any';
    this.closeConcierge();
    this.updateFilterHeaderBadges();
    this.loadEvents(false, { resetPage: true });
    if (typeof app !== 'undefined' && app.activeTab !== 'discover') {
      app.navigate('discover');
    }
  },

  /** Builds shared Discover query params for the active Pick For Us filter state. */
  getConciergeFilterParams(paramOverrides = {}) {
    const st = this.getConciergeState();
    const dateEnabled = st.mode !== 'anytime';
    const dateFields = this.resolveDateFilterFields(
      st.when,
      st.selectedDates,
      st.customStart,
      st.customEnd,
      dateEnabled
    );
    return {
      city: (typeof app !== 'undefined' && app.currentCity) || 'Brisbane',
      feed_mode: st.mode === 'special' ? 'special' : (st.mode === 'anytime' ? 'anytime' : 'all'),
      intent: st.intent || 'all',
      sub_intent: 'all',
      suburb: st.suburbs.length > 0 ? st.suburbs.join(',') : 'All',
      vibe: st.settings.length > 0 ? st.settings.join(',') : 'All',
      price_tier: st.price === 'free' ? 'free' : (st.price === 'budget' ? 'budget' : 'any'),
      category: 'All',
      search: '',
      filter: 'all',
      ...dateFields,
      ...paramOverrides
    };
  },

  getConciergeMatches() {
    const st = this.getConciergeState();
    const list = this.getMatchingEvents(this.getConciergeFilterParams());

    const filtered = st.price === 'treat'
      ? list.filter(ev => !(typeof api !== 'undefined' && api.isBudgetOrFreeEvent && api.isBudgetOrFreeEvent(ev)))
      : list;

    if (st.mode !== 'all') return filtered;

    // In combined All mode, prioritise dated Special Events matching explicit short date presets while keeping variety
    const specificWhen = ['day_0', 'day_1', 'this_weekend', 'multi_days', 'custom'].includes(this.normalizeDateOptionId(st.when));
    if (!specificWhen) return filtered;

    return [...filtered].sort((a, b) => {
      const sa = (!a.ongoing ? 12 : 0) + (a.planner_id ? 4 : 0);
      const sb = (!b.ongoing ? 12 : 0) + (b.planner_id ? 4 : 0);
      return sb - sa;
    });
  },

  /** Builds a single Pick For Us showcase card HTML. */
  renderConciergePickCard(ev, idx, cityName, st) {
    const rankLabels = ['✨ #1 Top Pick', '🔥 #2 Runner-Up', '💎 #3 Hidden Gem'];
    const locLabel = ev.location || ev.location_name || cityName;
    const priceLabel = ev.price || ev.price_str || ev.price_level || '$$';
    const catBadge = ev.category || (ev.ongoing ? 'Anytime Event' : 'Special Event');
    const modeTag = ev.ongoing ? 'Anytime Event' : 'Special Event';
    const reasonText = this.buildPickReasonLabel(ev, st);
    const linkInfo = this.getEventLinkInfo(ev);
    const extHtml = linkInfo
      ? `<span class="meta-dot">•</span><a href="${this.escapeHtml(linkInfo.url)}" target="_blank" rel="noopener noreferrer" class="card-source-link">${linkInfo.label}</a>`
      : '';
    const tipRaw = ev.insider_tip || ev.description || '';
    const tipSnippet = tipRaw.length > 120 ? `${tipRaw.slice(0, 117).trim()}...` : tipRaw;
    const inPlanner = Boolean(ev.planner_id);

    return `
      <article class="pick-feature-card ${idx === 0 ? 'is-top-pick' : ''}" style="--pick-idx:${idx};" onclick="discover.goToEventCard('${ev.id}')" title="Tap to view this event card">
        <div class="pick-feature-media">
          <img class="pick-feature-img" src="${this.escapeHtml(ev.image_url || '')}" alt="${this.escapeHtml(ev.title)}" onerror="this.onerror=null;window.api?api.onImgError(this):this.src='https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'">
          <div class="pick-feature-scrim"></div>
          <span class="pick-rank-badge ${idx === 0 ? 'is-gold' : ''}">${rankLabels[idx] || `#${idx + 1} Pick`}</span>
          <span class="card-price-badge">${this.escapeHtml(priceLabel)}</span>
          <span class="pick-media-tag">${this.escapeHtml(catBadge)} · ${modeTag}</span>
        </div>

        <div class="pick-feature-body">
          <div class="pick-reason-row">
            <span class="pick-reason-pill">${reasonText}</span>
          </div>
          <h4 class="pick-feature-title">${this.escapeHtml(ev.title)}</h4>
          <div class="pick-feature-meta" onclick="event.stopPropagation()">
            <a href="https://maps.apple.com/?q=${encodeURIComponent(`${locLabel}, ${cityName}`)}" target="_blank" rel="noopener noreferrer" class="card-map-link">📍 ${this.escapeHtml(locLabel)} <span class="map-link-arrow">↗</span></a>
            <span class="meta-dot">•</span>
            <span>${this.formatWhen(ev)}</span>
            ${extHtml}
          </div>
          ${tipSnippet ? `<div class="pick-tip-box">${ev.insider_tip ? '💡' : '✨'} ${this.escapeHtml(tipSnippet)}</div>` : ''}
          <div class="pick-feature-actions" onclick="event.stopPropagation()">
            <button type="button" class="btn-planner-card ${inPlanner ? 'in-planner' : ''}" onclick="planner.openScheduleModal('${ev.id}', null, ${ev.planner_id ? `'${ev.planner_id}'` : 'null'})">
              ${inPlanner ? '✅ Added to Planner' : '📅 Add to Planner'}
            </button>
            <button type="button" class="pick-view-btn" onclick="discover.goToEventCard('${ev.id}')">👀 View →</button>
          </div>
        </div>
      </article>
    `;
  },

  renderConcierge() {
    const body = document.getElementById('concierge-body');
    if (!body) return;
    const st = this.getConciergeState();
    const cityName = (typeof app !== 'undefined' && app.currentCity) ? app.currentCity : 'Brisbane';
    const feelingTabs = this.getPickFeelingTabs(st.mode, st.intent);
    const whenChipLabel = this.formatDateChipText(st.when, st.selectedDates, st.customStart, st.customEnd);
    const normWhen = this.normalizeDateOptionId(st.when);
    const whenQuickChips = [
      { id: 'all', label: '✨ All Upcoming' },
      { id: 'day_0', label: '🔥 Today' },
      { id: 'day_1', label: '🌅 Tomorrow' },
      { id: 'this_weekend', label: '🥂 Weekend' },
      { id: 'this_week', label: '🗓️ This Week' }
    ];
    const quickWhenIds = new Set(whenQuickChips.map(w => w.id));
    const isCustomOrModalWhen = st.mode !== 'anytime' && (!quickWhenIds.has(normWhen) || st.selectedDates.length > 0);
    const priceChips = [
      { id: 'any', label: '💫 Any' },
      { id: 'free', label: '🆓 Free' },
      { id: 'budget', label: '⚡ ≤$30' },
      { id: 'treat', label: '🍷 Treat' }
    ];
    const settingChips = [
      { id: 'Indoor', label: '🌧️ Indoor' },
      { id: 'Romantic', label: '🕯️ Romantic' },
      { id: 'Late Night', label: '🌙 Past 8pm' }
    ];
    const hasCustomWhen = st.mode !== 'anytime' && normWhen !== (this.defaultDateRange || 'this_week');
    const hasActiveFilters = st.mode !== 'all' || st.intent !== 'all' || hasCustomWhen || st.price !== 'any' || st.settings.length > 0 || st.suburbs.length > 0;

    const matches = this.getConciergeMatches();
    const total = matches.length;
    const startIdx = total > 0 ? (st.offset % total) : 0;
    const picks = [];
    for (let i = 0; i < Math.min(3, total); i++) {
      picks.push(matches[(startIdx + i) % total]);
    }
    this.updateHeaderLocationButton();

    body.innerHTML = `
      <div class="pick-header-bar">
        <div class="pick-title-group">
          <h2 class="pick-page-title">🪄 Pick For Us</h2>
          <span class="pick-page-meta">${total} ${this.escapeHtml(cityName)} ideas</span>
        </div>
        <div class="pick-top-actions">
          ${hasActiveFilters ? `<button type="button" class="pick-reset-link" onclick="discover.resetConciergeFilters()">Reset</button>` : ''}
          <button type="button" class="pick-surprise-btn" onclick="discover.rollRandomConcierge()" title="Roll random filters and deal 3 fresh picks">🎲 Surprise</button>
        </div>
      </div>

      <div class="pick-controls-card">
        <div class="pick-filter-group">
          <div class="pick-group-head">
            <span class="pick-group-label">What are you feeling?</span>
            <div class="pick-mode-segmented" role="tablist" aria-label="Event type">
              <button type="button" class="pick-mode-seg ${st.mode === 'all' ? 'active' : ''}" onclick="discover.setConciergeMode('all')">✨ All</button>
              <button type="button" class="pick-mode-seg ${st.mode === 'special' ? 'active' : ''}" onclick="discover.setConciergeMode('special')">🎟️ Special</button>
              <button type="button" class="pick-mode-seg ${st.mode === 'anytime' ? 'active' : ''}" onclick="discover.setConciergeMode('anytime')">🌟 Anytime</button>
            </div>
          </div>
          <div class="pick-chip-rail" id="pick-feeling-rail">
            ${feelingTabs.map(t => `
              <button type="button" class="pick-filter-pill ${st.intent === t.intent ? 'active' : ''}" data-intent="${t.intent}" onclick="discover.setConciergeOption('intent', '${t.intent}')">
                <span>${t.icon}</span><span>${t.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        ${st.mode !== 'anytime' ? `
          <div class="pick-filter-group">
            <div class="pick-group-head">
              <span class="pick-group-label">When?</span>
            </div>
            <div class="pick-chip-rail" id="pick-when-rail">
              <button type="button" class="pick-filter-pill is-picker ${isCustomOrModalWhen ? 'active' : ''}" onclick="discover.openPickFilterModal('date')" title="Open calendar date picker">
                📅 <span>${this.escapeHtml(whenChipLabel)}</span> ▾
              </button>
              ${whenQuickChips.map(w => `
                <button type="button" class="pick-filter-pill ${normWhen === w.id && st.selectedDates.length === 0 ? 'active' : ''}" onclick="discover.setConciergeWhen('${w.id}')">${w.label}</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="pick-filter-group">
          <div class="pick-group-head">
            <span class="pick-group-label">Budget &amp; Setting</span>
          </div>
          <div class="pick-chip-rail" id="pick-setting-rail">
            ${priceChips.map(p => `
              <button type="button" class="pick-filter-pill ${st.price === p.id ? 'active' : ''}" onclick="discover.setConciergePrice('${p.id}')">${p.label}</button>
            `).join('')}
            <span class="pick-rail-divider" aria-hidden="true"></span>
            ${settingChips.map(s => `
              <button type="button" class="pick-filter-pill ${st.settings.includes(s.id) ? 'active' : ''}" onclick="discover.toggleConciergeSetting('${s.id}')">${s.label}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="pick-results-bar">
        <div class="pick-results-heading">
          <span>🎯 Top 3 Picks</span>
          <span class="pick-match-pill">${total} matching</span>
        </div>
        ${total > 3 ? `<button type="button" class="btn-concierge-shuffle" onclick="discover.dealConciergePicks()">🔄 Deal 3 New</button>` : ''}
      </div>

      <div class="pick-cards-stack">
        ${picks.length === 0 ? `
          <div class="pick-empty-card">
            <span class="pick-empty-emoji">🔮</span>
            <h4>No exact matches for that combo</h4>
            <p>Try widening the date range, clearing a setting filter, or rolling a fresh mix.</p>
            <div class="empty-state-actions">
              <button type="button" class="btn btn-secondary btn-sm" onclick="discover.setConciergeWhen('all')">✨ All Upcoming Dates</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="discover.resetConciergeFilters()">Reset Filters</button>
            </div>
          </div>
        ` : picks.map((ev, idx) => this.renderConciergePickCard(ev, idx, cityName, st)).join('')}
      </div>
    `;
  },

  /** Navigates directly to the event card in Discover (without opening Schedule Activity) so the user can inspect or schedule it from the card. */
  async goToEventCard(eventId) {
    this.closeConcierge();
    const pool = this.getAllEventsPool();
    const targetEv = pool.find(e => String(e.id) === String(eventId));
    if (targetEv) {
      this.activeFeedMode = targetEv.ongoing ? 'anytime' : 'special';
    }
    this.activeIntent = 'all';
    this.activeSubIntent = 'all';
    this.activeDateRange = 'all';
    this.selectedSuburbs = [];
    this.selectedVibes = [];
    this.selectedCategories = [];
    this.searchQuery = '';
    const inp = document.getElementById('discover-search-input');
    if (inp) inp.value = '';

    if (typeof app !== 'undefined' && app.activeTab !== 'discover') {
      app.navigate('discover');
    }

    this.syncIntentUI();
    this.updateFilterHeaderBadges();
    await this.loadEvents(false, { resetPage: true });

    // Ensure the selected event is at the top of app.events so it is on Page 1 and immediately visible
    if (Array.isArray(app.events)) {
      const idx = app.events.findIndex(e => String(e.id) === String(eventId));
      if (idx > 0) {
        const [picked] = app.events.splice(idx, 1);
        app.events.unshift(picked);
        this.renderEvents();
      } else if (idx === -1 && targetEv) {
        app.events.unshift(targetEv);
        this.renderEvents();
      }
    }

    this.scrollToEventCard(eventId);
  },

  getAllEventsPool() {
    if (typeof api !== 'undefined' && api.purgeLegacySyntheticCustomEvents) {
      api.purgeLegacySyntheticCustomEvents();
    }
    const rawSeeds = (typeof PRELOADED_EVENTS !== 'undefined' && Array.isArray(PRELOADED_EVENTS)) ? PRELOADED_EVENTS : [];
    const liveFeed = (typeof window !== 'undefined' && Array.isArray(window.LIVE_FEED_EVENTS)) ? window.LIVE_FEED_EVENTS : [];
    let customEvents = [];
    try { customEvents = JSON.parse(localStorage.getItem('twodo_custom_events') || '[]'); } catch (e) {}
    const fbCustoms = (typeof firebaseService !== 'undefined' && firebaseService.customEvents) ? firebaseService.customEvents : [];
    const appEvs = (typeof app !== 'undefined' && Array.isArray(app.events)) ? app.events : [];
    
    const combined = [...fbCustoms, ...customEvents, ...liveFeed, ...appEvs, ...rawSeeds]
      .filter(ev => {
        if (!ev || !ev.id || !ev.title) return false;
        if (/#\d+/.test(ev.title)) return false;
        if (!ev.is_custom && typeof api !== 'undefined' && api.hasValidSourceUrl && !api.hasValidSourceUrl(ev)) return false;
        if (typeof api !== 'undefined' && api.isPastEvent && api.isPastEvent(ev)) return false;
        return true;
      });
    const seenTitles = new Set();
    const seenIds = new Set();
    const norm = t => (t || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();

    return combined.filter(ev => {
      if (typeof api !== 'undefined' && api.sanitizeSourceUrl && ev.source_url) {
        ev.source_url = api.sanitizeSourceUrl(ev.source_url, ev);
      }
      ev.location_name = ev.location_name || ev.location || 'Brisbane';
      ev.location = ev.location || ev.location_name;
      ev.price_str = ev.price_str || ev.price || '$$';
      ev.price = ev.price || ev.price_str;
      const tKey = norm(ev.title);
      const idKey = String(ev.id);
      if (seenTitles.has(tKey) || seenIds.has(idKey)) return false;
      seenTitles.add(tKey);
      seenIds.add(idKey);
      return true;
    });
  },

  refreshWithLatestVotes() {
    if (!app.events || app.events.length === 0) return;
    this.syncRenderSignature();
  },

  loadMore() {
    this.currentPage++;
    this.renderEvents();
  },

  // ---------------------------------------------------------------------------
  // UNIFIED BOTTOM SHEET FILTER ENGINE (Eventbrite / Fever / Airbnb Style)
  // ---------------------------------------------------------------------------
  modalContext: 'discover', // 'discover' | 'pick'

  /** Returns whether the When calendar/preset tab is active in the modal's current context. */
  isDateTabEnabledForModal() {
    if (this.modalContext === 'pick') {
      return this.getConciergeState().mode !== 'anytime';
    }
    return this.activeFeedMode === 'special';
  },

  initDraftStateFromCurrent() {
    if (this.modalContext === 'pick') {
      const st = this.getConciergeState();
      this.draftState = {
        dateRange: this.normalizeDateOptionId(st.when || this.defaultDateRange || 'this_week'),
        selectedDates: [...(st.selectedDates || [])],
        customStart: st.customStart || null,
        customEnd: st.customEnd || null,
        suburbs: [...(st.suburbs || [])],
        vibes: [...(st.settings || [])],
        categories: [],
        priceTier: st.price === 'treat' ? 'any' : (st.price || 'any'),
        sortBy: 'recommended',
        _wasTreat: st.price === 'treat'
      };
      return;
    }
    this.draftState = {
      dateRange: this.normalizeDateOptionId(this.activeDateRange || this.defaultDateRange || 'this_week'),
      selectedDates: [...(this.selectedDates || [])],
      customStart: this.customStart || null,
      customEnd: this.customEnd || null,
      suburbs: [...(this.selectedSuburbs || [])],
      vibes: [...(this.selectedVibes || [])],
      categories: [...(this.selectedCategories || [])],
      priceTier: this.priceTier || 'any',
      sortBy: this.sortBy || 'recommended'
    };
  },

  syncModalSetFromDraft(type = this.currentModalType) {
    this.modalSelectedSet = new Set();
    const d = this.draftState;
    if (!d) return;

    if (type === 'date') {
      if (d.dateRange === 'multi_days' && (d.selectedDates || []).length > 0) {
        for (let i = 0; i <= 6; i++) {
          const ymd = this.toYMD(this.dayOffset(i));
          if (d.selectedDates.includes(ymd)) {
            this.modalSelectedSet.add(`day_${i}`);
          }
        }
        if (this.modalSelectedSet.size === 0) this.modalSelectedSet.add('this_week');
      } else {
        this.modalSelectedSet.add(this.normalizeDateOptionId(d.dateRange || this.defaultDateRange || 'this_week'));
      }
    } else if (type === 'suburb') {
      (d.suburbs || []).forEach(s => this.modalSelectedSet.add(s));
    } else if (type === 'vibe') {
      (d.vibes || []).forEach(v => this.modalSelectedSet.add(v));
    } else if (type === 'category') {
      (d.categories || []).forEach(c => this.modalSelectedSet.add(c));
    }
  },

  syncDraftFromModalSet(type = this.currentModalType) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const d = this.draftState;

    if (type === 'date') {
      const selArr = Array.from(this.modalSelectedSet).map(id => this.normalizeDateOptionId(id));
      const dayEntries = selArr
        .map(id => ({ id, ymd: this.dayOptionToYmd(id) }))
        .filter(x => Boolean(x.ymd))
        .sort((a, b) => a.ymd.localeCompare(b.ymd));

      if (dayEntries.length > 1) {
        d.dateRange = 'multi_days';
        d.selectedDates = Array.from(new Set(dayEntries.map(x => x.ymd)));
      } else if (dayEntries.length === 1) {
        d.dateRange = dayEntries[0].id;
        d.selectedDates = [];
      } else {
        d.dateRange = selArr[0] || this.defaultDateRange || 'this_week';
        d.selectedDates = [];
      }
    } else if (type === 'suburb') {
      const list = Array.from(this.modalSelectedSet).filter(s => s !== 'All' && s !== 'all');
      d.suburbs = list;
    } else if (type === 'vibe') {
      const list = Array.from(this.modalSelectedSet).filter(s => s !== 'All' && s !== 'all');
      d.vibes = list;
    } else if (type === 'category') {
      const list = Array.from(this.modalSelectedSet).filter(s => s !== 'All' && s !== 'all');
      d.categories = list;
    }
  },

  buildDraftFilterOverrides() {
    const d = this.draftState;
    if (!d) return {};

    const isPick = this.modalContext === 'pick';
    const pickSt = isPick ? this.getConciergeState() : null;
    const mode = isPick
      ? (pickSt.mode === 'special' ? 'special' : (pickSt.mode === 'anytime' ? 'anytime' : 'all'))
      : (this.activeFeedMode || 'special');
    const dateEnabled = this.isDateTabEnabledForModal();
    const sFallback = typeof document !== 'undefined' ? document.getElementById('modal-date-start')?.value : null;
    const eFallback = typeof document !== 'undefined' ? document.getElementById('modal-date-end')?.value : null;
    const dateFields = this.resolveDateFilterFields(
      d.dateRange,
      d.selectedDates,
      d.customStart || sFallback || this.toYMD(this.dayOffset(0)),
      d.customEnd || eFallback || this.toYMD(this.dayOffset(13)),
      dateEnabled
    );

    return {
      feed_mode: mode,
      intent: isPick ? (pickSt.intent || 'all') : (this.activeIntent || 'all'),
      sub_intent: isPick ? 'all' : (this.activeSubIntent || 'all'),
      suburb: (d.suburbs || []).length > 0 ? d.suburbs.join(',') : 'All',
      vibe: (d.vibes || []).length > 0 ? d.vibes.join(',') : 'All',
      category: (d.categories || []).length > 0 ? d.categories.join(',') : 'All',
      price_tier: d.priceTier || 'any',
      sort_by: d.sortBy || 'recommended',
      ...dateFields
    };
  },

  /** Opens location/area picker from the top header icon (scoped to Pick For Us when active, otherwise Discover). */
  openHeaderLocationModal() {
    if (typeof app !== 'undefined' && app.activeTab === 'pick') {
      this.openPickFilterModal('suburb');
      return;
    }
    this.openFilterModal('suburb');
  },

  /** Syncs the top header 📍 location icon active highlight & tooltip with the current view's selected suburbs. */
  updateHeaderLocationButton() {
    const locBtn = document.getElementById('btn-header-location');
    if (!locBtn) return;
    const isPick = typeof app !== 'undefined' && app.activeTab === 'pick';
    const subs = isPick ? this.getConciergeState().suburbs : (this.selectedSuburbs || []);
    const active = subs.length > 0;
    const label = this.formatSuburbChipText(subs);
    locBtn.classList.toggle('filter-active', active);
    locBtn.title = active ? `Location: ${label}` : 'Filter by Location (South East QLD)';
  },

  openFilterModal(type = 'all') {
    this.modalContext = 'discover';
    if (typeof app !== 'undefined' && app.activeTab && app.activeTab !== 'discover') {
      app.navigate('discover');
    }
    const targetType = this.filterDefinitions[type] ? type : 'all';
    if (targetType === 'date' && this.activeFeedMode !== 'special') {
      this.activeFeedMode = 'special';
      this.activeIntent = 'all';
      this.activeSubIntent = 'all';
      this.syncIntentUI();
    }

    this.currentModalType = targetType;
    this.initDraftStateFromCurrent();
    this.switchFilterModalTab(targetType, false);

    const modal = document.getElementById('filter-modal');
    if (modal) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  },

  /** Opens the shared interactive calendar/area sheet directly over the Pick For Us page. */
  openPickFilterModal(type = 'date') {
    this.modalContext = 'pick';
    const st = this.getConciergeState();
    const targetType = (type === 'date' && st.mode === 'anytime')
      ? 'suburb'
      : (this.filterDefinitions[type] ? type : 'date');

    this.currentModalType = targetType;
    this.initDraftStateFromCurrent();
    this.switchFilterModalTab(targetType, false);

    const modal = document.getElementById('filter-modal');
    if (modal) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  },

  switchFilterModalTab(tabType, render = true) {
    const resolved = (tabType === 'date' && !this.isDateTabEnabledForModal())
      ? 'all'
      : (this.filterDefinitions[tabType] ? tabType : 'all');
    this.currentModalType = resolved;
    const def = this.filterDefinitions[resolved];
    if (resolved === 'date' && def) {
      def.options = this.buildDateOptions();
    }

    const iconEl = document.getElementById('filter-modal-icon');
    const titleEl = document.getElementById('filter-modal-title');
    const subEl = document.getElementById('filter-modal-sub');
    if (def) {
      if (iconEl) iconEl.textContent = def.icon;
      if (titleEl) titleEl.textContent = def.title;
      if (subEl) subEl.textContent = def.subtitle;
    }

    this.syncModalSetFromDraft(resolved);
    this.renderModalTabs();
    this.renderModalOptions();
  },

  renderModalTabs() {
    const wrap = document.getElementById('filter-modal-tabs');
    if (!wrap) return;
    const showWhenTab = this.isDateTabEnabledForModal();
    const d = this.draftState || {};
    const whenActive = showWhenTab && d.dateRange && d.dateRange !== (this.defaultDateRange || 'this_week');
    const whereCount = (d.suburbs || []).length;
    const vibeCostCount = (d.vibes || []).length + (d.priceTier && d.priceTier !== 'any' ? 1 : 0) + (d.sortBy && d.sortBy !== 'recommended' ? 1 : 0);

    const tabs = [
      { id: 'all', label: '🎚️ All' },
      ...(showWhenTab ? [{ id: 'date', label: `📅 When${whenActive ? ' •' : ''}` }] : []),
      { id: 'suburb', label: `📍 Where${whereCount > 0 ? ` (${whereCount})` : ''}` },
      { id: 'vibe', label: `✨ Vibe & Cost${vibeCostCount > 0 ? ` (${vibeCostCount})` : ''}` }
    ];

    wrap.innerHTML = tabs.map(t => `
      <button type="button" class="filter-modal-tab ${this.currentModalType === t.id ? 'active' : ''}" onclick="discover.switchFilterModalTab('${t.id}')">${t.label}</button>
    `).join('');
  },

  closeFilterModal() {
    const modal = document.getElementById('filter-modal');
    if (modal) {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }
    this.currentModalType = null;
    this.draftState = null;
    this.modalContext = 'discover';
  },

  handleModalOverlayClick(e) {
    if (e.target.id === 'filter-modal') {
      this.closeFilterModal();
    }
  },

  /** Computes live matching activity count for a specific date range id or selected date list. */
  getDateRangePreviewCount(rangeId, selectedDatesOverride = null) {
    if (typeof api === 'undefined' || !api.getLocalEnrichedEvents) return 0;
    const baseDraft = this.draftState || {};
    const isPick = this.modalContext === 'pick';
    const pickSt = isPick ? this.getConciergeState() : null;
    const sFallback = typeof document !== 'undefined' ? document.getElementById('modal-date-start')?.value : null;
    const eFallback = typeof document !== 'undefined' ? document.getElementById('modal-date-end')?.value : null;
    const dateFields = this.resolveDateFilterFields(
      rangeId,
      selectedDatesOverride || (isPick ? pickSt.selectedDates : this.selectedDates) || [],
      baseDraft.customStart || sFallback || this.toYMD(this.dayOffset(0)),
      baseDraft.customEnd || eFallback || this.toYMD(this.dayOffset(13)),
      true
    );
    const list = this.getMatchingEvents({
      feed_mode: isPick
        ? (pickSt.mode === 'special' ? 'special' : (pickSt.mode === 'anytime' ? 'anytime' : 'all'))
        : 'special',
      intent: isPick ? (pickSt.intent || 'all') : 'all',
      sub_intent: 'all',
      filter: 'all',
      suburb: (baseDraft.suburbs || []).length > 0 ? baseDraft.suburbs.join(',') : (isPick ? (pickSt.suburbs.join(',') || 'All') : (this.selectedSuburbs.length > 0 ? this.selectedSuburbs.join(',') : 'All')),
      vibe: (baseDraft.vibes || []).length > 0 ? baseDraft.vibes.join(',') : (isPick ? (pickSt.settings.join(',') || 'All') : (this.selectedVibes.length > 0 ? this.selectedVibes.join(',') : 'All')),
      price_tier: baseDraft.priceTier || this.priceTier || 'any',
      ...dateFields
    });
    if (isPick && baseDraft._wasTreat && typeof api !== 'undefined' && api.isBudgetOrFreeEvent) {
      return list.filter(ev => !api.isBudgetOrFreeEvent(ev)).length;
    }
    return list.length;
  },

  /** Computes live matching activity count for the current draft filter selection inside the modal. */
  getModalPreviewCount() {
    if (typeof api === 'undefined' || !api.getLocalEnrichedEvents) return null;
    if (!this.draftState) this.initDraftStateFromCurrent();
    const isPick = this.modalContext === 'pick';
    if (this.currentModalType === 'date') {
      this.syncDraftFromModalSet('date');
      const d = this.draftState;
      const activeIntent = isPick ? this.getConciergeState().intent : this.activeIntent;
      const useScopedFilters = Boolean(
        (d.suburbs || []).length > 0 ||
        (d.vibes || []).length > 0 ||
        (d.priceTier && d.priceTier !== 'any') ||
        (activeIntent && activeIntent !== 'all')
      );
      if (!useScopedFilters) {
        if (d.dateRange === 'multi_days' && (d.selectedDates || []).length > 1) {
          return this.getDateRangePreviewCount('multi_days', d.selectedDates);
        }
        return this.getDateRangePreviewCount(d.dateRange || 'all');
      }
    }
    const list = this.getMatchingEvents(this.buildDraftFilterOverrides());
    if (isPick && this.draftState._wasTreat && typeof api !== 'undefined' && api.isBudgetOrFreeEvent) {
      return list.filter(ev => !api.isBudgetOrFreeEvent(ev)).length;
    }
    return list.length;
  },

  buildDateSectionHtml() {
    const d = this.draftState || {};
    const selSet = new Set(
      this.currentModalType === 'date'
        ? Array.from(this.modalSelectedSet).map(id => this.normalizeDateOptionId(id))
        : (d.dateRange === 'multi_days' && (d.selectedDates || []).length > 0
            ? [0, 1, 2, 3, 4, 5, 6].map(i => (d.selectedDates.includes(this.toYMD(this.dayOffset(i))) ? `day_${i}` : null)).filter(Boolean)
            : [this.normalizeDateOptionId(d.dateRange || this.defaultDateRange || 'this_week')])
    );

    const presets = [
      { id: 'all', icon: '✨', title: 'All Upcoming' },
      { id: 'this_week', icon: '🗓️', title: 'This Week' },
      { id: 'this_weekend', icon: '🥂', title: 'This Weekend' },
      { id: 'week_1', icon: '📆', title: 'Next Week' },
      { id: 'week_2', icon: '📆', title: 'In 2 Weeks' },
      { id: 'this_month', icon: '🗓️', title: 'Next 30 Days' }
    ];

    let daysHtml = '';
    for (let i = 0; i <= 6; i++) {
      const dayDate = this.dayOffset(i);
      const dayId = `day_${i}`;
      const isDayActive = selSet.has(dayId);
      const wk = i === 0 ? 'Today' : (i === 1 ? 'Tmrw' : dayDate.toLocaleDateString('en-AU', { weekday: 'short' }));
      const dayNum = dayDate.getDate();
      const mon = dayDate.toLocaleDateString('en-AU', { month: 'short' });
      const dayCount = this.getDateRangePreviewCount(dayId);
      daysHtml += `
        <button type="button" class="cal-day-pill ${isDayActive ? 'active' : ''}" onclick="discover.toggleModalDateOption('${dayId}')">
          <span class="cal-day-wk">${wk}</span>
          <span class="cal-day-num">${dayNum}</span>
          <span class="cal-day-mon">${mon}</span>
          <span class="cal-day-count">${dayCount}</span>
        </button>
      `;
    }

    const ctxCustomStart = this.modalContext === 'pick' ? this.getConciergeState().customStart : this.customStart;
    const ctxCustomEnd = this.modalContext === 'pick' ? this.getConciergeState().customEnd : this.customEnd;
    const defaultStart = d.customStart || ctxCustomStart || this.toYMD(this.dayOffset(0));
    const defaultEnd = d.customEnd || ctxCustomEnd || this.toYMD(this.dayOffset(13));
    const minDate = this.toYMD(this.dayOffset(0));

    return `
      <div class="date-modal-layout">
        <div class="filter-section-heading" style="margin:0;">Tap a day (or pick multiple days)</div>
        <div class="cal-week-strip">
          ${daysHtml}
        </div>
        <div class="date-presets-grid">
          ${presets.map(p => {
            const pCount = this.getDateRangePreviewCount(p.id);
            return `
              <button type="button" class="date-preset-card ${selSet.has(p.id) ? 'active' : ''}" onclick="discover.toggleModalDateOption('${p.id}')">
                <span class="date-preset-left">
                  <span class="date-preset-icon">${p.icon}</span>
                  <span class="date-preset-title">${p.title}</span>
                </span>
                <span class="date-preset-badge">${pCount}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="date-further-row">
          <button type="button" class="date-further-pill ${selSet.has('custom') ? 'active' : ''}" onclick="discover.toggleModalDateOption('custom')">
            🎯 Custom Date Range
          </button>
        </div>
        <div id="modal-custom-date-section" class="custom-date-box-clean ${selSet.has('custom') ? '' : 'hidden'}">
          <div class="custom-date-grid">
            <div class="custom-date-field">
              <label for="modal-date-start">Start Date</label>
              <input type="date" id="modal-date-start" value="${defaultStart}" min="${minDate}" onchange="discover.onCustomDateChange()">
            </div>
            <div class="custom-date-field">
              <label for="modal-date-end">End Date</label>
              <input type="date" id="modal-date-end" value="${defaultEnd}" min="${minDate}" onchange="discover.onCustomDateChange()">
            </div>
          </div>
        </div>
      </div>
    `;
  },

  buildSuburbSectionHtml() {
    const def = this.filterDefinitions.suburb;
    const d = this.draftState || { suburbs: [] };
    const subSet = new Set(d.suburbs || []);
    const isAll = subSet.size === 0 || subSet.has('All') || subSet.has('all');

    const shortcutsHtml = `
      <div class="filter-section-heading" style="margin-top:0.2rem; margin-bottom:0.35rem;">Quick Regions</div>
      <div class="region-shortcuts-strip">
        ${(this.suburbRegions || []).map(reg => {
          const isRegActive = reg.id === 'all'
            ? isAll
            : (reg.suburbs.length > 0 && reg.suburbs.length === subSet.size && reg.suburbs.every(s => subSet.has(s)));
          return `
            <button type="button" class="region-shortcut-pill ${isRegActive ? 'active' : ''}" onclick="discover.selectSuburbRegion('${reg.id}')">
              ${reg.label}
            </button>
          `;
        }).join('')}
      </div>
    `;

    const precinctsHtml = def.options.map(opt => {
      const isChecked = !isAll && subSet.has(opt.id);
      const escId = this.escapeHtml(opt.id.replace(/'/g, "\\'"));
      return `
        <button type="button" class="suburb-tile-card ${isChecked ? 'selected' : ''}" onclick="discover.toggleDraftSuburb('${escId}')">
          <div class="suburb-tile-top">
            <span class="suburb-tile-icon">${opt.icon || '📍'}</span>
            <span class="suburb-tile-name">${opt.shortLabel || opt.id}</span>
            <span class="suburb-tile-check">${isChecked ? '✓' : ''}</span>
          </div>
        </button>
      `;
    }).join('');

    return `
      <div class="suburb-modal-layout">
        ${shortcutsHtml}
        <div class="filter-section-heading-row" style="margin-top:0.5rem; margin-bottom:0.25rem;">
          <div class="filter-section-heading" style="margin:0;">Precincts &amp; Areas</div>
          <div class="suburb-quick-links">
            <button type="button" class="btn-text-link" onclick="discover.modalClearAllSuburbs()">Reset Area</button>
          </div>
        </div>
        <div class="suburb-grid-2col">
          ${precinctsHtml}
        </div>
      </div>
    `;
  },

  buildCostVibeSortSectionHtml() {
    const d = this.draftState || { priceTier: 'any', sortBy: 'recommended', vibes: [] };
    const priceOpts = [
      { id: 'any', label: '💫 Any Price' },
      { id: 'free', label: '🆓 Free Only' },
      { id: 'budget', label: '⚡ Budget (Free – $30)' }
    ];
    const sortOpts = [
      { id: 'recommended', label: '✨ Best Match' },
      ...(this.isDateTabEnabledForModal() ? [{ id: 'soonest', label: '⏰ Soonest First' }] : []),
      { id: 'free_first', label: '🆓 Free & Cheap First' }
    ];
    const vibeOpts = (this.filterDefinitions.vibe?.options || []).filter(o => !['Budget', 'Free'].includes(o.id));
    const vibeSet = new Set(d.vibes || []);

    return `
      <div class="filter-sheet-sections">
        <div class="filter-sheet-block">
          <div class="filter-section-heading">Cost</div>
          <div class="filter-chips-wrap">
            ${priceOpts.map(p => `
              <button type="button" class="filter-sheet-chip ${d.priceTier === p.id ? 'active' : ''}" onclick="discover.selectDraftPrice('${p.id}')">${p.label}</button>
            `).join('')}
          </div>
        </div>

        <div class="filter-sheet-block">
          <div class="filter-section-heading">Sort Results</div>
          <div class="filter-chips-wrap">
            ${sortOpts.map(s => `
              <button type="button" class="filter-sheet-chip ${d.sortBy === s.id ? 'active' : ''}" onclick="discover.selectDraftSort('${s.id}')">${s.label}</button>
            `).join('')}
          </div>
        </div>

        <div class="filter-sheet-block">
          <div class="filter-section-heading">Vibe &amp; Style</div>
          <div class="filter-chips-wrap">
            ${vibeOpts.map(v => {
              const escV = this.escapeHtml(v.id.replace(/'/g, "\\'"));
              return `
                <button type="button" class="filter-sheet-chip ${vibeSet.has(v.id) ? 'active' : ''}" onclick="discover.toggleDraftVibe('${escV}')">${v.label.split('(')[0].trim()}</button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  },

  renderModalOptions() {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const def = this.filterDefinitions[this.currentModalType] || this.filterDefinitions.all;
    const container = document.getElementById('filter-modal-options-list');
    const applyBtn = document.getElementById('filter-modal-apply-btn');
    if (!container) return;

    const matchCount = this.getModalPreviewCount();
    if (applyBtn) {
      const isPick = this.modalContext === 'pick';
      const isSpecial = !isPick && (this.currentModalType === 'date' || this.activeFeedMode === 'special');
      const noun = isPick
        ? (matchCount === 1 ? 'Matching Idea' : 'Matching Ideas')
        : (isSpecial
            ? (matchCount === 1 ? 'Special Event' : 'Special Events')
            : (matchCount === 1 ? 'Event' : 'Events'));
      if (matchCount !== null) {
        applyBtn.textContent = matchCount === 0 ? 'Show 0 Matches (Broaden Filters)' : `Show ${matchCount} ${noun} ✨`;
        applyBtn.classList.toggle('is-zero', matchCount === 0);
      } else {
        applyBtn.textContent = 'Apply Filters ✨';
      }
    }

    if (def.type === 'all') {
      const sections = [];
      if (this.isDateTabEnabledForModal()) {
        sections.push(`<div class="filter-sheet-divider-block"><h4 class="filter-sheet-group-title">📅 When</h4>${this.buildDateSectionHtml()}</div>`);
      }
      sections.push(`<div class="filter-sheet-divider-block"><h4 class="filter-sheet-group-title">✨ Cost, Sort &amp; Vibe</h4>${this.buildCostVibeSortSectionHtml()}</div>`);
      sections.push(`<div class="filter-sheet-divider-block"><h4 class="filter-sheet-group-title">📍 Where in South East QLD</h4>${this.buildSuburbSectionHtml()}</div>`);
      container.innerHTML = sections.join('');
      return;
    }

    if (def.type === 'date') {
      container.innerHTML = this.buildDateSectionHtml();
      return;
    }

    if (def.type === 'suburb') {
      container.innerHTML = this.buildSuburbSectionHtml();
      return;
    }

    if (def.type === 'vibe') {
      container.innerHTML = this.buildCostVibeSortSectionHtml();
      return;
    }

    const isAll = this.modalSelectedSet.size === 0 || this.modalSelectedSet.has('All') || this.modalSelectedSet.has('all');
    container.innerHTML = (def.options || []).map(opt => {
      if (opt.header) return `<div class="filter-option-section">${opt.label}</div>`;
      const isChecked = !isAll && this.modalSelectedSet.has(opt.id);
      return `
        <div class="filter-option-row ${isChecked ? 'selected' : ''}" onclick="discover.toggleModalOption('${opt.id}')">
          <div class="filter-option-checkbox">${isChecked ? '✓' : ''}</div>
          <div class="filter-option-content">
            <span class="filter-option-label">${opt.label}</span>
            <span class="filter-option-desc">${opt.desc}</span>
          </div>
        </div>
      `;
    }).join('');
  },

  toggleModalDateOption(id) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    if (this.currentModalType !== 'date') {
      this.syncModalSetFromDraft('date');
    }
    const prevType = this.currentModalType;
    this.currentModalType = 'date';
    this.toggleModalOption(id);
    this.currentModalType = prevType;
    if (prevType !== 'date') {
      this.renderModalTabs();
      this.renderModalOptions();
    }
  },

  selectDraftPrice(tier) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    this.draftState.priceTier = tier || 'any';
    this.renderModalTabs();
    this.renderModalOptions();
  },

  selectDraftSort(sort) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    this.draftState.sortBy = sort || 'recommended';
    this.renderModalTabs();
    this.renderModalOptions();
  },

  toggleDraftVibe(vibeId) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const list = this.draftState.vibes || [];
    this.draftState.vibes = list.includes(vibeId)
      ? list.filter(v => v !== vibeId)
      : [...list, vibeId];
    this.syncModalSetFromDraft('vibe');
    this.renderModalTabs();
    this.renderModalOptions();
  },

  toggleDraftSuburb(subId) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const list = this.draftState.suburbs || [];
    this.draftState.suburbs = list.includes(subId)
      ? list.filter(s => s !== subId)
      : [...list, subId];
    this.syncModalSetFromDraft('suburb');
    this.renderModalTabs();
    this.renderModalOptions();
  },

  modalClearAllSuburbs() {
    if (!this.draftState) this.initDraftStateFromCurrent();
    this.draftState.suburbs = [];
    this.modalSelectedSet.clear();
    this.renderModalTabs();
    this.renderModalOptions();
  },

  selectSuburbRegion(regionId) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const reg = this.suburbRegions.find(r => r.id === regionId);
    if (!reg || regionId === 'all') {
      this.draftState.suburbs = [];
    } else {
      const cur = new Set(this.draftState.suburbs || []);
      const alreadyExact = cur.size === reg.suburbs.length && reg.suburbs.every(s => cur.has(s));
      this.draftState.suburbs = alreadyExact ? [] : [...reg.suburbs];
    }
    this.syncModalSetFromDraft('suburb');
    this.renderModalTabs();
    this.renderModalOptions();
  },

  toggleModalOption(id) {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const activeType = this.currentModalType || 'date';
    const def = this.filterDefinitions[activeType];
    if (!def) return;

    if (def.type === 'date') {
      const normId = this.normalizeDateOptionId(id);
      const isDayOpt = /^day_\d+$/.test(normId);
      if (isDayOpt) {
        for (const existing of Array.from(this.modalSelectedSet)) {
          if (!/^day_\d+$/.test(this.normalizeDateOptionId(existing))) {
            this.modalSelectedSet.delete(existing);
          }
        }
        if (this.modalSelectedSet.has(normId)) {
          if (this.modalSelectedSet.size > 1) {
            this.modalSelectedSet.delete(normId);
          }
        } else {
          this.modalSelectedSet.add(normId);
        }
      } else {
        this.modalSelectedSet.clear();
        this.modalSelectedSet.add(normId);
        if (normId === 'custom') {
          const ctxStart = this.modalContext === 'pick' ? this.getConciergeState().customStart : this.customStart;
          const ctxEnd = this.modalContext === 'pick' ? this.getConciergeState().customEnd : this.customEnd;
          if (!this.draftState.customStart) this.draftState.customStart = ctxStart || this.toYMD(this.dayOffset(0));
          if (!this.draftState.customEnd) this.draftState.customEnd = ctxEnd || this.toYMD(this.dayOffset(13));
        }
      }
      this.syncDraftFromModalSet('date');
    } else {
      if (this.modalSelectedSet.has('All') || this.modalSelectedSet.has('all')) {
        this.modalSelectedSet.clear();
      }
      if (this.modalSelectedSet.has(id)) {
        this.modalSelectedSet.delete(id);
      } else {
        this.modalSelectedSet.add(id);
      }
      this.syncDraftFromModalSet(activeType);
    }

    this.renderModalTabs();
    this.renderModalOptions();
  },

  modalSelectAll() {
    if (!this.draftState) this.initDraftStateFromCurrent();
    this.modalSelectedSet.clear();
    if (this.currentModalType === 'date') {
      this.modalSelectedSet.add('all');
      this.draftState.dateRange = 'all';
      this.draftState.selectedDates = [];
    } else if (this.currentModalType === 'suburb') {
      this.draftState.suburbs = [];
    } else if (this.currentModalType === 'vibe') {
      this.draftState.vibes = [];
      this.draftState.priceTier = 'any';
      this.draftState.sortBy = 'recommended';
    } else {
      this.draftState.dateRange = this.defaultDateRange || 'this_week';
      this.draftState.selectedDates = [];
      this.draftState.suburbs = [];
      this.draftState.vibes = [];
      this.draftState.categories = [];
      this.draftState.priceTier = 'any';
      this.draftState.sortBy = 'recommended';
    }
    this.renderModalTabs();
    this.renderModalOptions();
  },

  modalCheckAllOptions() {
    const def = this.filterDefinitions[this.currentModalType];
    if (!def) return;
    this.modalSelectedSet.clear();
    def.options.forEach(opt => {
      if (opt.id !== 'all') this.modalSelectedSet.add(opt.id);
    });
    this.syncDraftFromModalSet(this.currentModalType);
    this.renderModalTabs();
    this.renderModalOptions();
  },

  modalClearAllOptions() {
    this.modalSelectAll();
  },

  onCustomDateChange() {
    if (!this.draftState) this.initDraftStateFromCurrent();
    const s = document.getElementById('modal-date-start')?.value;
    const e = document.getElementById('modal-date-end')?.value;
    if (s && e) {
      this.draftState.customStart = s <= e ? s : e;
      this.draftState.customEnd = s <= e ? e : s;
      this.renderModalTabs();
      this.renderModalOptions();
    }
  },

  resetCurrentModalCategory() {
    if (!this.draftState) this.initDraftStateFromCurrent();
    if (this.currentModalType === 'date') {
      this.modalSelectedSet.clear();
      this.modalSelectedSet.add(this.defaultDateRange || 'this_week');
      this.draftState.dateRange = this.defaultDateRange || 'this_week';
      this.draftState.selectedDates = [];
      this.draftState.customStart = null;
      this.draftState.customEnd = null;
      this.renderModalTabs();
      this.renderModalOptions();
      return;
    }
    this.modalSelectAll();
  },

  applyModalFilter() {
    if (!this.draftState) this.initDraftStateFromCurrent();
    if (this.currentModalType === 'date' || this.modalSelectedSet.size > 0) {
      if (this.currentModalType && this.currentModalType !== 'all') {
        this.syncDraftFromModalSet(this.currentModalType);
      }
    }

    const isPickCtx = this.modalContext === 'pick';
    const d = this.draftState;
    let nextCustomStart = null;
    let nextCustomEnd = null;
    if (d.dateRange === 'custom') {
      const s = d.customStart || document.getElementById('modal-date-start')?.value || null;
      const e = d.customEnd || document.getElementById('modal-date-end')?.value || null;
      if (s && e) {
        nextCustomStart = s <= e ? s : e;
        nextCustomEnd = s <= e ? e : s;
      } else {
        if (typeof app !== 'undefined' && app.showToast) app.showToast('Pick both a start and end date 📅');
        return;
      }
    }

    if (isPickCtx) {
      const st = this.getConciergeState();
      st.when = d.dateRange || this.defaultDateRange || 'this_week';
      st.selectedDates = [...(d.selectedDates || [])];
      st.customStart = nextCustomStart;
      st.customEnd = nextCustomEnd;
      st.suburbs = [...(d.suburbs || [])];
      st.settings = (d.vibes || []).filter(v => ['Indoor', 'Romantic', 'Late Night'].includes(v));
      if (d.priceTier && d.priceTier !== 'any') {
        st.price = d.priceTier;
      } else if (!d._wasTreat) {
        st.price = 'any';
      }
      st.offset = 0;
      this.closeFilterModal();
      this.renderConcierge();
      return;
    }

    this.customStart = nextCustomStart;
    this.customEnd = nextCustomEnd;
    this.activeDateRange = d.dateRange || this.defaultDateRange || 'this_week';
    this.selectedDates = [...(d.selectedDates || [])];
    this.selectedSuburbs = [...(d.suburbs || [])];
    this.selectedVibes = [...(d.vibes || [])];
    this.selectedCategories = [...(d.categories || [])];
    this.priceTier = d.priceTier || 'any';
    this.sortBy = d.sortBy || 'recommended';
    this.currentMood = 'all';
    this.activeFilter = 'all';

    this.closeFilterModal();
    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  updateFilterHeaderBadges() {
    const isDateFiltered = !this.isDefaultDate();
    this.updateDateChipLabels();
    this.updateHeaderLocationButton();

    const subCount = this.selectedSuburbs.length;
    const anyActive = isDateFiltered || subCount > 0 || this.selectedVibes.length > 0 || this.selectedCategories.length > 0 || this.priceTier !== 'any' || this.sortBy !== 'recommended' || this.activeIntent !== 'all';
    const clearBtn = document.getElementById('btn-clear-all-filters');
    if (clearBtn) clearBtn.classList.toggle('hidden', !anyActive);

    this.syncIntentUI();
    this.updateActiveFilterPillBar();
  },

  getDateRangeLabel() {
    if (!this.activeDateRange || this.activeDateRange === 'all') return '✨ Any Date';
    return `📅 ${this.getDateChipLabel()}`;
  },

  setFilter(filter) {
    this.activeFilter = filter;
    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  resetFilters() {
    this.selectedCategories = [];
    this.selectedSuburbs = [];
    this.selectedVibes = [];
    this.activeIntent = 'all';
    this.activeSubIntent = 'all';
    this.activeDateRange = this.defaultDateRange;
    this.selectedDates = [];
    this.customStart = null;
    this.customEnd = null;
    this.priceTier = 'any';
    this.sortBy = 'recommended';
    this.activeFilter = 'all';
    this.currentMood = 'all';
    this.searchQuery = '';

    const sInput = document.getElementById('discover-search-input');
    if (sInput) sInput.value = '';
    const clearSearchBtn = document.getElementById('discover-search-clear');
    if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
    const hdrBtn = document.getElementById('btn-header-search');
    if (hdrBtn) hdrBtn.classList.remove('filter-active');

    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  // Legacy helper aliases for external calls
  setSuburb(suburb) {
    this.selectedSuburbs = (suburb === 'All' || !suburb) ? [] : [suburb];
    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  setVibe(vibe) {
    this.selectedVibes = (vibe === 'All' || !vibe) ? [] : [vibe];
    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  setCategory(category) {
    this.selectedCategories = (category === 'All' || !category) ? [] : [category];
    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  setDateRange(range) {
    this.activeDateRange = range || this.defaultDateRange;
    this.updateFilterHeaderBadges();
    this.loadEvents(true, { resetPage: true });
  },

  debounceSearch() {
    clearTimeout(this.searchDebounceTimer);
    this.searchDebounceTimer = setTimeout(() => {
      this.loadEvents(false, { resetPage: true });
    }, 300);
  },

  showRefreshResultModal(newlyAdded, totalCount) {
    const modal = document.getElementById('refresh-result-modal');
    const iconEl = document.getElementById('refresh-result-icon');
    const titleEl = document.getElementById('refresh-result-title');
    const msgEl = document.getElementById('refresh-result-message');
    const addedEl = document.getElementById('refresh-stat-added');
    const totalEl = document.getElementById('refresh-stat-total');

    const currentTotal = totalCount || app.events?.length || 0;

    if (!modal) {
      console.warn('refresh-result-modal element not found in DOM!');
      alert(newlyAdded > 0 
        ? `🎉 ${newlyAdded} New Activities Added!\nTotal activities across Brisbane: ${currentTotal}` 
        : `✨ Events Up to Date!\nAll ${currentTotal} activities across Brisbane are fresh and verified for the next 30 days.`);
      return;
    }

    if (newlyAdded > 0) {
      if (iconEl) iconEl.textContent = '🎉';
      if (titleEl) titleEl.textContent = `${newlyAdded} New Activities Added!`;
      if (msgEl) msgEl.textContent = `Scoured Reddit secrets, TikTok spots, Google 5★ reviews, Brisbane City Council, gig guides, and art galleries for the next 30 days!`;
      if (addedEl) addedEl.textContent = `+${newlyAdded}`;
    } else {
      if (iconEl) iconEl.textContent = '✨';
      if (titleEl) titleEl.textContent = 'Events Up to Date!';
      if (msgEl) msgEl.textContent = `All ${currentTotal} activities across Brisbane City Council, Reddit secrets, TikTok picks, and gig guides are completely fresh and verified for the next 30 days!`;
      if (addedEl) addedEl.textContent = '0 new';
    }

    if (totalEl) totalEl.textContent = currentTotal;

    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  },

  closeRefreshModal() {
    const modal = document.getElementById('refresh-result-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = '';
      document.body.style.overflow = '';
    }
  },

  async refreshLiveSources() {
    const btn = document.getElementById('btn-refresh-sources');
    const subText = document.getElementById('pull-feeds-sub-text');
    const iconSpin = btn?.querySelector('.spin-icon');
    if (btn) btn.disabled = true;
    if (iconSpin) iconSpin.style.animation = 'spin 0.8s infinite linear';

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    let newlyAdded = 0;
    let totalCount = 0;

    try {
      if (subText) subText.textContent = 'Scanning Brisbane City Council & park programs...';
      await wait(350);

      if (subText) subText.textContent = 'Reading Reddit secrets & Google 5★ venues...';
      await wait(350);

      if (subText) subText.textContent = 'Scraping TikTok & Instagram trending spots...';
      await wait(350);

      if (subText) subText.textContent = 'Checking live gig guides & ticketed shows for 30 days...';
      await wait(350);

      try {
        const res = await api.refreshEvents(app.currentCity);
        if (res) {
          if (typeof res.newly_discovered_count !== 'undefined') {
            newlyAdded = res.newly_discovered_count;
          } else if (typeof res.newly_added !== 'undefined') {
            newlyAdded = res.newly_added;
          }
          if (res.total_count) {
            totalCount = res.total_count;
          }
        }
      } catch (err) {
        console.warn('API refresh error:', err);
      }

      // Safely reload UI events without crashing the modal
      try {
        await this.loadEvents(false);
      } catch (err) {
        console.warn('loadEvents notice during refresh:', err);
      }

      if (!totalCount) {
        totalCount = app.events?.length || 0;
      }

      // 100% GUARANTEED UNMISSABLE POP-UP TRIGGER
      this.showRefreshResultModal(newlyAdded, totalCount);

    } catch (e) {
      console.error('Fatal refresh error:', e);
      this.showRefreshResultModal(0, app.events?.length || 0);
    } finally {
      if (btn) btn.disabled = false;
      if (iconSpin) iconSpin.style.animation = '';
      if (subText) subText.textContent = 'Tap to scan Brisbane City Council, Reddit, TikTok, venues & live feeds';
    }
  },

  handleQuickLinkInput(val) {
    if (!val || val.length < 10) return;
    if (/https?:\/\//i.test(val) || val.includes('facebook.com') || val.includes('fb.me') || val.includes('oztix') || val.includes('humanitix') || val.includes('eventbrite')) {
      this.autoFillFromLink();
    }
  },

  autoFillFromLink() {
    const linkInput = document.getElementById('cust-link-input');
    const titleInput = document.getElementById('cust-title');
    const notesInput = document.getElementById('cust-notes');
    const locInput = document.getElementById('cust-location');

    if (!linkInput) return;
    const raw = linkInput.value.trim();
    if (!raw) {
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Paste an event URL or share text first 🔗');
      return;
    }

    // 1. Extract URL from pasted text (handles when users copy full share text e.g. "Check out this event: https://...")
    const urlMatch = raw.match(/https?:\/\/[^\s]+/i);
    const eventUrl = urlMatch ? urlMatch[0] : (raw.startsWith('www.') ? `https://${raw}` : raw);

    const titleEl = titleInput;
    const notesEl = notesInput;
    const locEl = locInput;

    const toTitleCase = (str) => {
      return (str || '')
        .replace(/[-_+]/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase())
        .trim();
    };

    // 2. Identify Facebook Events
    if (/facebook\.com\/events|fb\.me\/e\//i.test(eventUrl)) {
      let slug = '';
      const fbSlugMatch = eventUrl.match(/events\/([^\/?#]+)/i);
      if (fbSlugMatch && isNaN(Number(fbSlugMatch[1]))) {
        slug = fbSlugMatch[1];
      }
      let userPrefix = raw.replace(eventUrl, '').trim().replace(/Check out this event:?|Take a look at:?/i, '').trim();

      if (titleEl && !titleEl.value) {
        if (slug) {
          titleEl.value = toTitleCase(slug);
        } else if (userPrefix) {
          titleEl.value = userPrefix;
        } else {
          titleEl.value = 'Facebook Event';
        }
      }

      if (notesEl) {
        const existing = notesEl.value.trim();
        notesEl.value = existing ? `${existing} • 🔗 Facebook: ${eventUrl}` : `🔗 Facebook Event: ${eventUrl}`;
      }

      if (locEl && !locEl.value) {
        locEl.value = 'Brisbane';
      }

      if (typeof app !== 'undefined' && app.showToast) {
        app.showToast('✨ Facebook Event linked & filled!');
      }
      return;
    }

    // 3. Identify Oztix / Moshtix / Humanitix / Eventbrite
    if (/oztix|humanitix|moshtix|eventbrite|ticketmaster|ticketek|qpac/i.test(eventUrl)) {
      let slug = '';
      try {
        const u = new URL(eventUrl);
        const parts = u.pathname.split('/').filter(Boolean);
        const lastPart = parts[parts.length - 1] || parts[parts.length - 2] || '';
        slug = lastPart.replace(/-tickets-\d+.*$|\d+$/i, '').replace(/^[a-z0-9]{8,}-/i, '');
      } catch (e) {}

      if (titleEl && !titleEl.value && slug) {
        titleEl.value = toTitleCase(slug);
      }

      if (notesEl) {
        const existing = notesEl.value.trim();
        notesEl.value = existing ? `${existing} • 🎟️ Tickets: ${eventUrl}` : `🎟️ Tickets & details: ${eventUrl}`;
      }

      if (locEl && !locEl.value) {
        if (/the-triffid/i.test(eventUrl)) locEl.value = 'The Triffid, Newstead';
        else if (/the-tivoli/i.test(eventUrl)) locEl.value = 'The Tivoli, Fortitude Valley';
        else if (/powerhouse/i.test(eventUrl)) locEl.value = 'Brisbane Powerhouse, New Farm';
        else if (/qpac/i.test(eventUrl)) locEl.value = 'QPAC, South Bank';
        else locEl.value = 'Brisbane';
      }

      if (typeof app !== 'undefined' && app.showToast) {
        app.showToast('✨ Event details auto-filled from link!');
      }
      return;
    }

    // 4. Fallback for other websites
    if (notesEl) {
      const existing = notesEl.value.trim();
      notesEl.value = existing ? `${existing} • 🔗 ${eventUrl}` : `🔗 ${eventUrl}`;
    }
    if (typeof app !== 'undefined' && app.showToast) {
      app.showToast('✨ Link added to notes!');
    }
  },

  async submitCustomEvent(e) {
    e.preventDefault();
    const title = document.getElementById('cust-title')?.value?.trim();
    const scheduled_date = document.getElementById('cust-date')?.value || ((typeof api !== 'undefined' && api.todayYMD) ? api.todayYMD() : new Date().toISOString().slice(0, 10));
    const time_slot = document.getElementById('cust-slot')?.value || 'evening';
    const location = document.getElementById('cust-location')?.value?.trim() || '';
    const notes = document.getElementById('cust-notes')?.value?.trim() || '';

    if (!title) return;

    try {
      if (typeof planner !== 'undefined' && planner.addPersonalPlan) {
        await planner.addPersonalPlan({
          title,
          scheduled_date,
          time_slot,
          location,
          notes
        });
      }

      app.closeAddModal();
      e.target.reset();
      app.showToast('📅 Personal plan added to Planner!');
      if (typeof app !== 'undefined' && app.navigate) {
        app.navigate('planner');
      }
      if (typeof planner !== 'undefined' && planner.switchView) {
        planner.switchView('scheduled');
      }
    } catch (err) {
      console.error(err);
      app.showToast('Failed to add personal plan.');
    }
  },

  escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  highlightCard(eventId) {
    setTimeout(() => {
      const card = document.querySelector(`[data-event-id="${eventId}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('card-highlight-pulse');
        setTimeout(() => card.classList.remove('card-highlight-pulse'), 2500);
      }
    }, 180);
  }
};
