/**
 * TwoDo Shared Planner — Google Calendar Interface
 * Provides authentic Google Calendar Schedule Agenda, collapsible Mini-Month
 * picker, full interactive Month grid, Search, Today jump, + New Event FAB,
 * and Google Calendar event details + deep-link export alongside Bucket List
 * and Completed Memories.
 */

const GCAL_THEMES = {
  blueberry: { bg: '#5c6bc0', ink: '#3f51b5', label: 'Blueberry', style: 'solid' },
  sage:      { bg: '#0b8043', ink: '#0b8043', label: 'Sage', style: 'solid' },
  peacock:   { bg: '#039be5', ink: '#0277bd', label: 'Peacock', style: 'solid' },
  grape:     { bg: '#8e24aa', ink: '#7b1fa2', label: 'Grape', style: 'solid' },
  flamingo:  { bg: '#d81b60', ink: '#ad1457', label: 'Berry', style: 'solid' },
  banana:    { bg: '#d5b021', ink: '#8a6d00', label: 'Banana', style: 'solid' },
  outline:   { bg: '#5c6bc0', ink: '#3f51b5', label: 'Outlined', style: 'outline' }
};

const SLOT_DEFAULT_TIMES = {
  morning: '10:00',
  afternoon: '14:00',
  evening: '18:30',
  late_night: '20:30'
};

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS_UPPER = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MON_FIRST_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const MEMORY_MOODS = {
  romantic:  { key: 'romantic',  emoji: '💖', label: 'Romantic',  gradient: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 55%, #8b5cf6 100%)', pillBg: '#fff1f2', pillText: '#be123c', pillBorder: '#fecdd3' },
  laughs:    { key: 'laughs',    emoji: '😂', label: 'Laughs',    gradient: 'linear-gradient(135deg, #f59e0b 0%, #f97316 55%, #ec4899 100%)', pillBg: '#fef3c7', pillText: '#b45309', pillBorder: '#fde68a' },
  adventure: { key: 'adventure', emoji: '🌿', label: 'Adventure', gradient: 'linear-gradient(135deg, #10b981 0%, #0d9488 55%, #0284c7 100%)', pillBg: '#d1fae5', pillText: '#065f46', pillBorder: '#a7f3d0' },
  cosy:      { key: 'cosy',      emoji: '☕', label: 'Cosy',      gradient: 'linear-gradient(135deg, #d97706 0%, #b45309 50%, #7c2d12 100%)', pillBg: '#ffedd5', pillText: '#9a3412', pillBorder: '#fed7aa' },
  foodie:    { key: 'foodie',    emoji: '🍽️', label: 'Foodie',    gradient: 'linear-gradient(135deg, #e11d48 0%, #f97316 55%, #eab308 100%)', pillBg: '#ffe4e6', pillText: '#9f1239', pillBorder: '#fecdd3' },
  special:   { key: 'special',   emoji: '✨', label: 'Special',   gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 55%, #ec4899 100%)', pillBg: '#f3e8ff', pillText: '#6b21a8', pillBorder: '#e9d5ff' }
};

const MEMORY_RATING_LABELS = {
  1: 'Worth a try',
  2: 'Nice outing',
  3: 'Good memories',
  4: 'Loved it together',
  5: 'Unforgettable'
};

const MEMORY_PROMPT_PLACEHOLDERS = {
  'Favourite moment': 'e.g. Sharing tiramisu in the rain & laughing the whole walk back',
  'Inside joke': 'e.g. Ordering two desserts because we could not decide',
  'Food highlight': 'e.g. The woodfired Margherita and espresso martinis were 10/10',
  'Would do again': 'e.g. 100% coming back for sunset next month!'
};

const planner = {
  items: [],
  currentView: 'scheduled',
  activeMonthDate: null,
  selectedMonthDay: null,
  miniMonthOpen: false,
  drawerOpen: false,
  searchOpen: false,
  searchQuery: '',
  activeDetailId: null,
  memoryFilter: 'all',
  spotlightMemoryId: null,
  pendingRedoSource: null,
  isSaving: false,

  /** Local YYYY-MM-DD helper without UTC off-by-one shifts. */
  getTodayYmd() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  },

  /** Extract clean YYYY-MM-DD from YYYY-MM-DD, 'YYYY-MM-DD HH:MM', or ISO strings. */
  extractYmd(val) {
    if (!val) return '';
    const m = String(val).trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  },

  /** Decode HTML entities (e.g. &nbsp;, &ndash;) from scraped event strings into plain text. */
  decodeHtmlEntities(val) {
    return String(val == null ? '' : val)
      .replace(/&nbsp;/gi, ' ')
      .replace(/&ndash;/gi, '–')
      .replace(/&mdash;/gi, '—')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
      .replace(/\s+/g, ' ')
      .trim();
  },

  /** Parse natural-language date (e.g. "Fri, 20 Nov · 8:00 PM" or "20 November 2026") to YYYY-MM-DD. */
  extractDateFromText(rawText) {
    const text = this.decodeHtmlEntities(rawText);
    if (!text) return '';

    const isoMatch = text.match(/(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) return isoMatch[1];

    const monthPattern = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
    const re = new RegExp(`\\b(\\d{1,2})\\s+${monthPattern}(?:\\s+(\\d{4}))?\\b`, 'i');
    const m = text.match(re);
    if (!m) return '';

    const day = parseInt(m[1], 10);
    const monPrefix = m[2].slice(0, 3).toLowerCase();
    const monIdx = MONTHS_SHORT.findIndex(ms => ms.toLowerCase() === monPrefix);
    if (monIdx < 0 || day < 1 || day > 31) return '';

    const now = new Date();
    let year = m[3] ? parseInt(m[3], 10) : now.getFullYear();
    if (!m[3] && monIdx < now.getMonth() - 2) {
      year += 1;
    }
    return `${year}-${String(monIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  },

  /** Resolve best default YYYY-MM-DD date when scheduling or editing an event. */
  resolveEventDefaultDate(ev, existing) {
    const existingYmd = this.extractYmd(existing?.scheduled_date);
    if (existingYmd) return existingYmd;

    const todayYmd = this.getTodayYmd();
    const startYmd = this.extractYmd(ev?.start_date);
    const endYmd = this.extractYmd(ev?.end_date);
    const textYmd = this.extractDateFromText(ev?.time_str);

    if (startYmd) {
      const isOngoingStartInPast = Boolean(ev?.ongoing) || (startYmd < todayYmd && (!endYmd || endYmd >= todayYmd));
      if (isOngoingStartInPast) {
        if (textYmd && textYmd >= todayYmd) return textYmd;
        return this.selectedMonthDay || todayYmd;
      }
      return startYmd;
    }

    if (textYmd && textYmd >= todayYmd) return textYmd;
    return textYmd || this.selectedMonthDay || todayYmd;
  },

  /** Parse YYYY-MM-DD (or 'YYYY-MM-DD HH:MM') strictly as local midnight Date. */
  parseLocalDate(ymd) {
    const cleanYmd = this.extractYmd(ymd);
    if (!cleanYmd) return null;
    const [y, m, d] = cleanYmd.split('-').map(Number);
    return new Date(y, m - 1, d);
  },

  /** Format Date object to local YYYY-MM-DD. */
  toYmd(dateObj) {
    return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
  },

  /** Safely escape user or catalog text before inserting into HTML. */
  escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /** Safely escape text inside single-quoted JS inside double-quoted HTML attribute. */
  escapeJsInAttr(val) {
    return String(val == null ? '' : val)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;');
  },

  /** Resolve duration in minutes for timed events (matches displayed calendar span). */
  getEffectiveDurationMins(item) {
    if (!item || item.all_day || String(item.duration_mins) === 'all_day') return null;
    return parseInt(item.duration_mins, 10) || (item.time_slot === 'morning' || item.time_slot === 'afternoon' ? 90 : 120);
  },

  /** Resolve local start and end Date objects for a scheduled item. */
  getEventTimeWindow(item) {
    const dt = this.parseLocalDate(item?.scheduled_date);
    if (!dt) return null;

    const isAllDay = Boolean(item.all_day || String(item.duration_mins) === 'all_day');
    if (isAllDay) {
      return {
        isAllDay: true,
        start: new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 0, 0, 0, 0),
        end: new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + 1, 0, 0, 0, 0)
      };
    }

    const start24 = this.getStartTime24(item);
    const [sh, sm] = start24.split(':').map(Number);
    const durMins = this.getEffectiveDurationMins(item) || 120;
    const start = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), sh, sm, 0, 0);
    const end = new Date(start.getTime() + durMins * 60000);
    return { isAllDay: false, start, end };
  },

  /** Compute start/end compact date & time components shared by Google Calendar URL and .ics export. */
  computeEventDateTimeBounds(item) {
    const win = this.getEventTimeWindow(item);
    if (!win) return null;

    const fmtDate = (d) => this.toYmd(d).replace(/-/g, '');
    if (win.isAllDay) {
      return {
        isAllDay: true,
        dtStart: fmtDate(win.start),
        dtEnd: fmtDate(win.end)
      };
    }

    const fmtDateTime = (d) =>
      `${fmtDate(d)}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
    return {
      isAllDay: false,
      dtStart: fmtDateTime(win.start),
      dtEnd: fmtDateTime(win.end)
    };
  },

  /** Ensure internal calendar focus state is initialized and time-sensitive views stay current. */
  ensureCalendarState() {
    const todayYmd = this.getTodayYmd();
    if (!this.activeMonthDate) {
      this.activeMonthDate = this.parseLocalDate(todayYmd);
    }
    if (!this.selectedMonthDay) {
      this.selectedMonthDay = todayYmd;
    }
    if (!this._clockRefreshBound && typeof document !== 'undefined') {
      this._clockRefreshBound = true;
      const refreshIfVisible = () => {
        if (document.hidden) return;
        const onPlannerTab = (typeof app === 'undefined') || app.activeTab === 'planner';
        if (onPlannerTab && this.currentView === 'scheduled') {
          this.renderPlanner();
        }
      };
      if (typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', refreshIfVisible);
      }
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('focus', refreshIfVisible);
      }
      if (typeof setInterval === 'function') {
        setInterval(refreshIfVisible, 60000);
      }
    }
  },

  /** Load planner items from API / Firestore cache and render UI. */
  async loadPlanner() {
    this.ensureCalendarState();
    try {
      const data = await api.getPlanner();
      this.items = (data && Array.isArray(data.items)) ? data.items : [];
      this.syncHeaderChrome();
      this.renderPlanner();
      this.updateBadges();
    } catch (e) {
      console.error('Failed to load planner:', e);
    }
  },

  /** Active scheduled / bucket / memories collections (filtered consistently). */
  getPartitionedItems() {
    const query = (this.searchQuery || '').trim().toLowerCase();
    const matchesSearch = (item) => {
      if (!query) return true;
      const hay = `${item.title || ''} ${item.location_name || item.location || ''} ${item.notes || ''} ${item.memory_highlight || ''} ${item.memory_reflection || ''} ${item.memory_mood || ''} ${item.category || ''}`.toLowerCase();
      return hay.includes(query);
    };

    const rawScheduled = this.items.filter(i => {
      if (i.status === 'completed' || i.status === 'bucket_list') return false;
      return i.status === 'scheduled' || i.status === 'in_planner' || Boolean(i.scheduled_date);
    });

    const sortByDateTime = (a, b) => {
      const da = `${a.scheduled_date || '9999-12-31'} ${this.getStartTime24(a)}`;
      const db = `${b.scheduled_date || '9999-12-31'} ${this.getStartTime24(b)}`;
      return da.localeCompare(db);
    };

    const scheduledAll = [...rawScheduled].sort(sortByDateTime);
    const scheduled = scheduledAll.filter(matchesSearch);
    const bucket = this.items.filter(i => (i.status === 'bucket_list' || (!i.status && !i.scheduled_date)) && matchesSearch(i));
    const memories = this.items.filter(i => i.status === 'completed');

    return { scheduledAll, scheduled, bucket, memories };
  },

  /** Update top header Today badge, user avatar initial, and active month label. */
  syncHeaderChrome() {
    this.ensureCalendarState();
    const todayNumEl = document.getElementById('gcal-today-num');
    if (todayNumEl) todayNumEl.textContent = String(new Date().getDate());

    const avatarEl = document.getElementById('gcal-avatar-btn');
    if (avatarEl) {
      const isFbSignedIn = typeof firebaseService !== 'undefined' && Boolean(firebaseService.currentUser);
      let rawName;
      if (isFbSignedIn) {
        rawName = this.resolvePeopleNames().selfName;
      } else {
        const profile = (typeof app !== 'undefined' && app.profile) ? app.profile : null;
        const currentUser = (typeof api !== 'undefined' && api.currentUser) ? api.currentUser : 'user1';
        rawName = currentUser === 'user2'
          ? (profile?.u2_name || profile?.user2_name || 'J')
          : (profile?.u1_name || profile?.user1_name || 'E');
      }
      avatarEl.textContent = String(rawName).trim().charAt(0).toUpperCase() || 'E';
    }

    const monthLabelEl = document.getElementById('gcal-header-month');
    if (monthLabelEl && this.activeMonthDate) {
      const d = this.activeMonthDate;
      const currentYear = new Date().getFullYear();
      monthLabelEl.textContent = d.getFullYear() === currentYear
        ? MONTHS_FULL[d.getMonth()]
        : `${MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}`;
    }

    const monthBtn = document.getElementById('gcal-month-btn');
    if (monthBtn) monthBtn.setAttribute('aria-expanded', this.miniMonthOpen ? 'true' : 'false');
  },

  /** Update all planner & nav badge counters consistently. */
  updateBadges() {
    const scheduledCount = this.items.filter(i => i.status !== 'completed' && i.status !== 'bucket_list' && (i.status === 'scheduled' || Boolean(i.scheduled_date))).length;
    const bucketCount = this.items.filter(i => i.status === 'bucket_list' || (!i.status && !i.scheduled_date)).length;
    const memoriesCount = this.items.filter(i => i.status === 'completed').length;
    const totalPending = scheduledCount + bucketCount;

    const setTxt = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(v);
    };
    setTxt('planner-count-badge', totalPending);
    setTxt('m-planner-badge', totalPending);
    setTxt('scheduled-count-badge', scheduledCount);
    setTxt('bucket-count-badge', bucketCount);
    ['memories-count-badge', 'm-memories-badge'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = String(memoriesCount);
      el.classList.toggle('hidden', memoriesCount === 0);
    });
  },

  /** Switch active planner sub-view ('scheduled' | 'month' | 'bucket'), or open dedicated Memories page. */
  switchView(view) {
    if (view === 'memories') {
      if (typeof app !== 'undefined' && app.navigate && app.activeTab !== 'memories') {
        app.navigate('memories');
        return;
      }
      this.renderPlanner();
      return;
    }

    const valid = ['scheduled', 'month', 'bucket'];
    this.currentView = valid.includes(view) ? view : 'scheduled';

    const sections = {
      scheduled: 'planner-section-scheduled',
      month: 'planner-section-month',
      bucket: 'planner-section-bucket'
    };

    Object.entries(sections).forEach(([key, secId]) => {
      const sec = document.getElementById(secId);
      const tab = document.getElementById(`tab-btn-${key}`);
      const active = key === this.currentView;
      if (sec) sec.classList.toggle('hidden', !active);
      if (tab) tab.classList.toggle('active', active);
    });

    if (this.currentView === 'month') {
      this.miniMonthOpen = false;
      const mini = document.getElementById('gcal-mini-month');
      if (mini) mini.classList.add('hidden');
    }

    this.syncHeaderChrome();
    this.renderPlanner();
  },

  /** Toggle the collapsible mini-month calendar under "November ▾". */
  toggleMiniMonth(forceState) {
    this.miniMonthOpen = typeof forceState === 'boolean' ? forceState : !this.miniMonthOpen;
    const el = document.getElementById('gcal-mini-month');
    if (el) el.classList.toggle('hidden', !this.miniMonthOpen);
    this.syncHeaderChrome();
    if (this.miniMonthOpen) this.renderMiniMonth();
  },

  /** Toggle left Google Calendar navigation drawer. */
  toggleDrawer(forceState) {
    this.drawerOpen = typeof forceState === 'boolean' ? forceState : !this.drawerOpen;
    const drawer = document.getElementById('gcal-drawer-menu');
    const backdrop = document.getElementById('gcal-drawer-backdrop');
    if (drawer) drawer.classList.toggle('hidden', !this.drawerOpen);
    if (backdrop) backdrop.classList.toggle('hidden', !this.drawerOpen);
  },

  /** Toggle Google Calendar top search bar. */
  toggleSearch(forceState) {
    this.searchOpen = typeof forceState === 'boolean' ? forceState : !this.searchOpen;
    const bar = document.getElementById('gcal-search-bar');
    if (bar) bar.classList.toggle('hidden', !this.searchOpen);
    if (this.searchOpen) {
      const inp = document.getElementById('gcal-search-input');
      if (inp) setTimeout(() => inp.focus(), 40);
    } else if (this.searchQuery) {
      this.clearSearch();
    }
  },

  /** Filter planner views live by search query. */
  setSearchQuery(q) {
    this.searchQuery = String(q || '');
    this.renderPlanner();
  },

  /** Clear active search input and re-render. */
  clearSearch() {
    this.searchQuery = '';
    const inp = document.getElementById('gcal-search-input');
    if (inp) inp.value = '';
    this.renderPlanner();
  },

  /** Shift active calendar month by delta (-1 prev, +1 next). */
  shiftMonth(delta) {
    this.ensureCalendarState();
    const d = this.activeMonthDate;
    this.activeMonthDate = new Date(d.getFullYear(), d.getMonth() + delta, 1);
    this.syncHeaderChrome();
    if (this.miniMonthOpen) this.renderMiniMonth();
    if (this.currentView === 'month') this.renderMonthView();
  },

  /** Jump directly to Today in Schedule or Month view. */
  jumpToToday() {
    const todayYmd = this.getTodayYmd();
    this.activeMonthDate = this.parseLocalDate(todayYmd);
    this.selectedMonthDay = todayYmd;
    if (this.currentView === 'bucket' || this.currentView === 'memories') {
      this.switchView('scheduled');
    } else {
      this.syncHeaderChrome();
      this.renderPlanner();
    }
    const todayRow = document.getElementById(`gcal-day-${todayYmd}`);
    if (todayRow && todayRow.scrollIntoView) {
      todayRow.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  /** Handle tapping a calendar date cell in either Mini-Month or Month view. */
  selectMonthDay(ymd) {
    const dt = this.parseLocalDate(ymd);
    if (!dt) return;
    this.selectedMonthDay = ymd;
    this.activeMonthDate = new Date(dt.getFullYear(), dt.getMonth(), 1);
    this.syncHeaderChrome();

    if (this.currentView === 'month') {
      this.renderMonthView();
      return;
    }

    if (this.currentView !== 'scheduled') {
      this.switchView('scheduled');
    } else if (this.miniMonthOpen) {
      this.renderMiniMonth();
    }

    const row = document.getElementById(`gcal-day-${ymd}`);
    if (row && row.scrollIntoView) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      this.toggleMiniMonth(false);
      this.openNewEventModal(ymd);
    }
  },

  /** Parse clock string like '10am', '8:00 PM', or '14:30' into total minutes since midnight. */
  parseClockToMinutes(hrStr, minStr, ampmStr) {
    let hr = parseInt(hrStr, 10);
    const min = minStr ? parseInt(minStr, 10) : 0;
    const ap = (ampmStr || '').toLowerCase();
    if (ap === 'pm' && hr < 12) hr += 12;
    if (ap === 'am' && hr === 12) hr = 0;
    return hr * 60 + min;
  },

  /** Resolve canonical 24h start time string ("HH:MM") for sorting & display. */
  getStartTime24(item) {
    if (item && /^\d{2}:\d{2}$/.test(String(item.scheduled_time || ''))) {
      return String(item.scheduled_time);
    }
    const tStr = this.decodeHtmlEntities(item?.time_str || '');
    const m = tStr.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
    if (m) {
      const total = this.parseClockToMinutes(m[1], m[2], m[3]);
      return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    }
    const dtMatch = String(item?.start_date || '').match(/\b(\d{2}:\d{2})\b/);
    if (dtMatch && dtMatch[1] !== '00:00') {
      return dtMatch[1];
    }
    return SLOT_DEFAULT_TIMES[item?.time_slot] || '18:30';
  },

  /** Infer closest duration select option ('30' | '60' | '90' | '120' | '180' | 'all_day'). */
  resolveEventDurationValue(ev, existing) {
    if (existing?.all_day || String(existing?.duration_mins) === 'all_day') return 'all_day';

    let mins = parseInt(existing?.duration_mins, 10) || 0;
    if (!mins) {
      const tStr = this.decodeHtmlEntities(ev?.time_str || '');
      const rangeMatch = tStr.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[–\-—to]+\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
      if (rangeMatch) {
        const s = this.parseClockToMinutes(rangeMatch[1], rangeMatch[2], rangeMatch[3]);
        let e = this.parseClockToMinutes(rangeMatch[4], rangeMatch[5], rangeMatch[6]);
        if (e <= s) e += 12 * 60;
        if (e > s) mins = e - s;
      } else {
        const sd = String(ev?.start_date || '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/);
        const ed = String(ev?.end_date || '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/);
        if (sd && ed && sd[1] === ed[1] && `${sd[2]}:${sd[3]}` !== '00:00') {
          const diff = (parseInt(ed[2], 10) * 60 + parseInt(ed[3], 10)) - (parseInt(sd[2], 10) * 60 + parseInt(sd[3], 10));
          if (diff >= 30 && diff <= 720) mins = diff;
        }
      }
    }

    if (!mins) return '120';
    const options = [30, 60, 90, 120, 180];
    return String(options.reduce((best, cur) => (Math.abs(cur - mins) < Math.abs(best - mins) ? cur : best), 120));
  },

  /** Derive slot bucket ('morning' | 'afternoon' | 'evening' | 'late_night') from HH:MM. */
  deriveSlotFromTime(hhmm) {
    const hr = parseInt(String(hhmm || '18:30').split(':')[0], 10);
    if (hr < 12) return 'morning';
    if (hr < 17) return 'afternoon';
    if (hr < 20) return 'evening';
    return 'late_night';
  },

  /** Format compact Google Calendar time span (e.g. "9 – 10 am", "6:30 – 8:30 pm"). */
  formatGCalTimeRange(item) {
    if (!item) return '';
    if (item.all_day || String(item.duration_mins) === 'all_day') return 'All day';

    const start24 = this.getStartTime24(item);
    const [sh, sm] = start24.split(':').map(Number);
    const dur = this.getEffectiveDurationMins(item);
    const startTotal = sh * 60 + sm;
    const endTotal = (startTotal + dur) % (24 * 60);
    const eh = Math.floor(endTotal / 60);
    const em = endTotal % 60;

    const fmtPart = (h, m, showPeriod) => {
      const period = h >= 12 ? 'pm' : 'am';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      const minPart = m === 0 ? '' : `:${String(m).padStart(2, '0')}`;
      return showPeriod ? `${h12}${minPart} ${period}` : `${h12}${minPart}`;
    };

    const startPeriod = sh >= 12 ? 'pm' : 'am';
    const endPeriod = eh >= 12 ? 'pm' : 'am';
    const left = fmtPart(sh, sm, startPeriod !== endPeriod);
    const right = fmtPart(eh, em, true);
    return `${left} – ${right}`;
  },

  /** Resolve Google Calendar visual theme & card style ('solid' | 'outline' | 'banner' | 'allday'). */
  getEventColorTheme(item) {
    if (item && item.all_day) {
      return { ...GCAL_THEMES.banana, key: 'banana', isAllDay: true, isBanner: false };
    }
    if (item && item.color && GCAL_THEMES[item.color]) {
      const base = GCAL_THEMES[item.color];
      const hasImg = Boolean(item.image_url);
      const isDining = /food|drink|dining|lunch|dinner|brunch|wine|cafe|picnic/i.test(`${item.category || ''} ${item.title || ''}`);
      return {
        ...base,
        key: item.color,
        isAllDay: false,
        isBanner: item.style === 'banner' || (hasImg && isDining && base.style !== 'outline')
      };
    }

    const cat = String(item?.category || '').toLowerCase();
    const title = String(item?.title || '').toLowerCase();
    let key = 'blueberry';
    if (cat.includes('outdoor') || cat.includes('nature') || cat.includes('adventure')) key = 'sage';
    else if (cat.includes('sport') || cat.includes('active') || cat.includes('wellness')) key = 'peacock';
    else if (cat.includes('music') || cat.includes('concert') || cat.includes('comedy') || cat.includes('art')) key = 'grape';
    else if (cat.includes('special') || cat.includes('date')) key = 'flamingo';

    const hasImg = Boolean(item?.image_url);
    const isDining = cat.includes('food') || cat.includes('drink') || /\b(lunch|dinner|brunch|picnic|high tea)\b/.test(title);
    const theme = GCAL_THEMES[key];
    return {
      ...theme,
      key,
      isAllDay: false,
      isBanner: item?.style === 'banner' || (hasImg && isDining)
    };
  },

  /** Resolve display names for the signed-in user, their partner, and an item's creator. */
  resolvePeopleNames(item = null) {
    const profile = (typeof app !== 'undefined' && app.profile) ? app.profile : null;
    const fbProfile = (typeof firebaseService !== 'undefined') ? firebaseService.profile : null;
    const fbUser = (typeof firebaseService !== 'undefined') ? firebaseService.userProfile : null;
    const lsName = (() => { try { return localStorage.getItem('twodo_user_name') || ''; } catch (e) { return ''; } })();

    const rawSelf = fbProfile?.user1_name || fbUser?.name || profile?.user1_name || profile?.u1_name || lsName || '';
    const selfTrimmed = String(rawSelf).trim();
    const selfName = (selfTrimmed && !['you', 'partner'].includes(selfTrimmed.toLowerCase())) ? selfTrimmed : 'Emma';

    const rawPartner = profile?.user2_name || profile?.u2_name || fbProfile?.user2_name || '';
    const partnerTrimmed = String(rawPartner).trim();
    const partnerName = (partnerTrimmed && !['you', 'partner'].includes(partnerTrimmed.toLowerCase())) ? partnerTrimmed : '';

    const myUid = (typeof firebaseService !== 'undefined' && firebaseService.currentUser?.uid) ? firebaseService.currentUser.uid : '';
    let creatorName = String(item?.created_by_name || '').trim();
    if (!creatorName && item?.created_by_uid && myUid) {
      if (item.created_by_uid === myUid) {
        creatorName = selfName;
      } else if (partnerName) {
        creatorName = partnerName;
      }
    }
    if (!creatorName || ['you', 'partner'].includes(creatorName.toLowerCase())) {
      creatorName = selfName;
    }

    return { selfName, partnerName, creatorName };
  },

  /** Render partner/couple initial badges shown on right side of event cards. */
  getPartnerAvatarHtml(item) {
    const { selfName, partnerName, creatorName } = this.resolvePeopleNames(item);
    const isPersonal = Boolean(
      item?.is_personal ||
      item?.category === 'Personal Plan' ||
      item?.category === 'Personal' ||
      String(item?.event_id || '').startsWith('personal_') ||
      String(item?.event_id || '').startsWith('personal-')
    );
    const isSolo = typeof firebaseService !== 'undefined' && firebaseService.isSolo;
    if (isSolo || isPersonal) {
      const initial = creatorName.charAt(0).toUpperCase() || 'E';
      return `<div class="gcal-ev-avatars"><span class="gcal-ev-avatar">${this.escapeHtml(initial)}</span></div>`;
    }
    const u1 = selfName.charAt(0).toUpperCase() || 'E';
    const u2Fallback = selfName.toLowerCase() === 'jordan' ? 'Emma' : 'Jordan';
    const u2 = (partnerName || u2Fallback).charAt(0).toUpperCase() || 'J';
    return `<div class="gcal-ev-avatars"><span class="gcal-ev-avatar">${this.escapeHtml(u1)}</span><span class="gcal-ev-avatar">${this.escapeHtml(u2)}</span></div>`;
  },

  /** Map item dates to a Dictionary<YYYY-MM-DD, PlannerItem[]>. */
  groupEventsByDate(items) {
    const map = {};
    (items || []).forEach(it => {
      if (!it.scheduled_date) return;
      if (!map[it.scheduled_date]) map[it.scheduled_date] = [];
      map[it.scheduled_date].push(it);
    });
    return map;
  },

  /** Build Monday-first month calendar grid HTML shared by Mini-Month & Full Month views. */
  buildMonthGridHtml(year, month, eventsByDate, opts = {}) {
    const mode = opts.mode || 'mini';
    const todayYmd = this.getTodayYmd();
    const firstOfMonth = new Date(year, month, 1);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const startCell = new Date(year, month, 1 - mondayOffset);

    const lastOfMonth = new Date(year, month + 1, 0);
    const totalNeeded = mondayOffset + lastOfMonth.getDate();
    const cellCount = Math.ceil(totalNeeded / 7) * 7;

    const headerBar = `
      <div class="gcal-cal-nav">
        <span class="gcal-cal-nav-title">${MONTHS_FULL[month]} ${year}</span>
        <div class="gcal-cal-nav-btns">
          <button type="button" class="gcal-mini-arrow" onclick="planner.shiftMonth(-1)" aria-label="Previous month">&lsaquo;</button>
          <button type="button" class="gcal-mini-arrow" onclick="planner.shiftMonth(1)" aria-label="Next month">&rsaquo;</button>
        </div>
      </div>
    `;

    const dows = MON_FIRST_HEADERS.map(d => `<div class="gcal-grid-dow">${d}</div>`).join('');
    let cellsHtml = '';

    for (let i = 0; i < cellCount; i++) {
      const dt = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
      const ymd = this.toYmd(dt);
      const isOutside = dt.getMonth() !== month;
      const isToday = ymd === todayYmd;
      const isSelected = ymd === this.selectedMonthDay;
      const dayEvents = eventsByDate[ymd] || [];

      if (mode === 'full') {
        const chips = dayEvents.slice(0, 3).map(ev => {
          const theme = this.getEventColorTheme(ev);
          const outlineCls = theme.style === 'outline' ? 'is-outline' : '';
          return `<div class="gcal-month-chip ${outlineCls}" style="background:${theme.style === 'outline' ? '#fff' : theme.bg}; --gcal-color:${theme.bg}; --gcal-ink:${theme.ink}">${this.escapeHtml(ev.title || 'Plan')}</div>`;
        }).join('');
        const extra = dayEvents.length > 3 ? `<div class="gcal-month-more">+${dayEvents.length - 3} more</div>` : '';
        cellsHtml += `
          <div class="gcal-month-cell ${isOutside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" onclick="planner.selectMonthDay('${ymd}')">
            <span class="gcal-month-cell-num">${dt.getDate()}</span>
            ${chips}
            ${extra}
          </div>
        `;
      } else {
        const dots = dayEvents.slice(0, 3).map(ev => {
          const theme = this.getEventColorTheme(ev);
          return `<span class="gcal-mini-dot" style="background:${theme.bg}"></span>`;
        }).join('');
        cellsHtml += `
          <button type="button" class="gcal-mini-cell ${isOutside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" onclick="planner.selectMonthDay('${ymd}')">
            <span class="gcal-mini-num">${dt.getDate()}</span>
            <span class="gcal-mini-dots">${dots}</span>
          </button>
        `;
      }
    }

    if (mode === 'full') {
      return `${headerBar}<div class="gcal-month-table">${dows}${cellsHtml}</div>`;
    }
    return `${headerBar}<div class="gcal-mini-grid">${dows}${cellsHtml}</div>`;
  },

  /** Build a direct "Open in Google Calendar" web template URL for an event. */
  buildGoogleCalendarUrl(item) {
    const title = encodeURIComponent(item.title || 'TwoDo Plan');
    const loc = encodeURIComponent(item.location_name || item.location || 'Brisbane');
    const notesParts = [];
    if (item.notes) notesParts.push(item.notes);
    if (item.source_url) notesParts.push(`Link: ${item.source_url}`);
    const details = encodeURIComponent(notesParts.join('\n\n') || 'Planned on TwoDo');

    const bounds = this.computeEventDateTimeBounds(item);
    const datesQuery = bounds ? `&dates=${encodeURIComponent(`${bounds.dtStart}/${bounds.dtEnd}`)}` : '';
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}${datesQuery}&details=${details}&location=${loc}`;
  },

  /** Main planner and dedicated Memories page render entry point. */
  renderPlanner() {
    this.ensureCalendarState();
    this.syncHeaderChrome();
    const { scheduledAll, scheduled, bucket, memories } = this.getPartitionedItems();

    this.renderNextUpBanner(scheduledAll);
    if (this.miniMonthOpen) this.renderMiniMonth();

    if (this.currentView === 'month') {
      this.renderMonthView(scheduled);
    } else if (this.currentView === 'bucket') {
      this.renderBucketList(bucket);
    } else {
      this.renderScheduled(scheduled);
    }
    this.renderMemories(memories);
  },

  /** Select the next active or upcoming scheduled event relative to `nowDate`. */
  getNextDateCandidate(scheduledAll, nowDate = new Date()) {
    if (!scheduledAll || scheduledAll.length === 0) return null;
    const nowMs = nowDate.getTime();

    for (const item of scheduledAll) {
      const win = this.getEventTimeWindow(item);
      if (!win) continue;
      if (win.end.getTime() > nowMs) {
        const isOngoingNow = !win.isAllDay && win.start.getTime() <= nowMs;
        return { item, win, isOngoingNow };
      }
    }
    return null;
  },

  /** Render compact Google Calendar "Next up" strip above Schedule agenda. */
  renderNextUpBanner(scheduledAll, nowDate = new Date()) {
    const heroEl = document.getElementById('planner-hero-card');
    if (!heroEl) return;

    if (this.currentView !== 'scheduled' || !scheduledAll || scheduledAll.length === 0) {
      heroEl.classList.add('hidden');
      heroEl.innerHTML = '';
      return;
    }

    const candidate = this.getNextDateCandidate(scheduledAll, nowDate);
    if (!candidate) {
      heroEl.classList.add('hidden');
      heroEl.innerHTML = '';
      return;
    }

    const { item: nextDate, isOngoingNow } = candidate;
    const todayYmd = this.toYmd(nowDate);
    const theme = this.getEventColorTheme(nextDate);
    const dt = this.parseLocalDate(nextDate.scheduled_date);
    const dateLabel = dt
      ? (nextDate.scheduled_date === todayYmd ? 'Today' : `${MONTHS_SHORT[dt.getMonth()]} ${dt.getDate()}`)
      : 'Upcoming';
    const timeLabel = this.formatGCalTimeRange(nextDate);
    const prefixLabel = isOngoingNow ? 'Happening Now' : 'Next Date';

    heroEl.classList.remove('hidden');
    heroEl.innerHTML = `
      <div class="gcal-nextup-left" onclick="planner.openEventDetail('${this.escapeHtml(nextDate.id)}')">
        <span class="gcal-nextup-dot" style="background:${theme.bg}"></span>
        <div class="gcal-nextup-text">
          <div class="gcal-nextup-label">${prefixLabel} · ${this.escapeHtml(dateLabel)} · ${this.escapeHtml(timeLabel)}</div>
          <div class="gcal-nextup-title">${this.escapeHtml(nextDate.title || 'Scheduled Plan')}</div>
        </div>
      </div>
      <button type="button" class="gcal-nextup-cta" onclick="planner.openEventDetail('${this.escapeHtml(nextDate.id)}')">Details</button>
    `;
  },

  /** Render collapsible Mini-Month Picker under "November ▾". */
  renderMiniMonth() {
    const container = document.getElementById('gcal-mini-month');
    if (!container) return;
    const { scheduled } = this.getPartitionedItems();
    const byDate = this.groupEventsByDate(scheduled);
    const d = this.activeMonthDate || new Date();
    container.innerHTML = this.buildMonthGridHtml(d.getFullYear(), d.getMonth(), byDate, { mode: 'mini' });
  },

  /** Build single Google Calendar event card HTML inside a Schedule/Month day list. */
  buildScheduleCardHtml(item) {
    const theme = this.getEventColorTheme(item);
    const timeText = this.formatGCalTimeRange(item);
    const loc = item.location_name || item.location || '';
    const subText = loc ? `${timeText} at ${loc}` : timeText;
    const avatarsHtml = this.getPartnerAvatarHtml(item);
    const idAttr = this.escapeHtml(item.id);
    const titleHtml = this.escapeHtml(item.title || 'Date Night');
    const subHtml = this.escapeHtml(subText);

    if (theme.isBanner && item.image_url) {
      const safeImg = this.escapeHtml(item.image_url);
      return `
        <div class="gcal-event-card is-banner" style="background-image:url('${safeImg}')" onclick="planner.openEventDetail('${idAttr}')">
          <div class="gcal-ev-main">
            <div class="gcal-ev-title">${titleHtml}</div>
            <div class="gcal-ev-time">${subHtml}</div>
          </div>
          ${avatarsHtml}
        </div>
      `;
    }

    if (theme.isAllDay) {
      return `
        <div class="gcal-event-card is-allday" style="--gcal-color:${theme.bg}" onclick="planner.openEventDetail('${idAttr}')">
          <div class="gcal-ev-main">
            <div class="gcal-ev-title">${titleHtml}</div>
          </div>
        </div>
      `;
    }

    const styleClass = theme.style === 'outline' ? 'is-outline' : 'is-solid';
    return `
      <div class="gcal-event-card ${styleClass}" style="--gcal-color:${theme.bg}; --gcal-ink:${theme.ink}" onclick="planner.openEventDetail('${idAttr}')">
        <div class="gcal-ev-main">
          <div class="gcal-ev-title-row">
            ${theme.style === 'outline' ? '<span class="gcal-ev-badge-icon">🗓️</span>' : ''}
            <span class="gcal-ev-title">${titleHtml}</span>
          </div>
          <div class="gcal-ev-time">${subHtml}</div>
        </div>
        ${avatarsHtml}
      </div>
    `;
  },

  /** Render Google Calendar Schedule Agenda view. */
  renderScheduled(scheduled, nowDate = new Date()) {
    const container = document.getElementById('scheduled-timeline');
    const emptyEl = document.getElementById('scheduled-empty');
    if (!container) return;

    if (!scheduled || scheduled.length === 0) {
      container.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');

    const byDate = this.groupEventsByDate(scheduled);
    const todayYmd = this.toYmd(nowDate);
    const nowMs = nowDate.getTime();

    // Always include Today if search isn't hiding non-matching dates
    const allDates = new Set(Object.keys(byDate));
    if (!this.searchQuery.trim()) {
      allDates.add(todayYmd);
    }
    const sortedDates = Array.from(allDates).sort();

    let lastMonthKey = '';
    const htmlParts = [];

    sortedDates.forEach(ymd => {
      const dt = this.parseLocalDate(ymd);
      if (!dt) return;
      const monthKey = `${MONTHS_FULL[dt.getMonth()]} ${dt.getFullYear()}`;
      if (monthKey !== lastMonthKey) {
        if (lastMonthKey !== '') {
          htmlParts.push(`<div class="gcal-month-divider">${monthKey}</div>`);
        }
        lastMonthKey = monthKey;
      }

      const isToday = ymd === todayYmd;
      const dayItems = byDate[ymd] || [];
      const nowLineHtml = isToday
        ? `<div class="gcal-now-line" aria-hidden="true"><span class="gcal-now-dot"></span><span class="gcal-now-bar"></span></div>`
        : '';
      const emptyTodayGhost = (isToday && dayItems.length === 0)
        ? `<button type="button" class="gcal-today-ghost" onclick="planner.openNewEventModal('${todayYmd}')">+ Nothing planned for today — tap to add an event</button>`
        : '';

      let dayBodyHtml = '';
      if (isToday && dayItems.length > 0) {
        const splitIdx = dayItems.findIndex(item => {
          const win = this.getEventTimeWindow(item);
          return win && !win.isAllDay && win.end.getTime() > nowMs;
        });
        const cardList = dayItems.map(item => this.buildScheduleCardHtml(item));
        if (splitIdx === -1) {
          dayBodyHtml = cardList.join('') + nowLineHtml;
        } else {
          dayBodyHtml = cardList.slice(0, splitIdx).join('') + nowLineHtml + cardList.slice(splitIdx).join('');
        }
      } else {
        const cardsHtml = dayItems.map(item => this.buildScheduleCardHtml(item)).join('');
        dayBodyHtml = `${nowLineHtml}${cardsHtml || emptyTodayGhost}`;
      }

      htmlParts.push(`
        <div class="gcal-day-row" id="gcal-day-${ymd}">
          <div class="gcal-date-gutter ${isToday ? 'gcal-day-gutter-today' : ''}">
            <div class="gcal-weekday">${WEEKDAYS_UPPER[dt.getDay()]}</div>
            <div class="gcal-day-num">${dt.getDate()}</div>
          </div>
          <div class="gcal-events-col">
            ${dayBodyHtml}
          </div>
        </div>
      `);
    });

    container.innerHTML = htmlParts.join('');
  },

  /** Render Full Interactive Month View with selected day agenda underneath. */
  renderMonthView(scheduled) {
    const container = document.getElementById('gcal-full-month');
    if (!container) return;

    const list = scheduled || this.getPartitionedItems().scheduled;
    const byDate = this.groupEventsByDate(list);
    const d = this.activeMonthDate || new Date();
    const gridHtml = this.buildMonthGridHtml(d.getFullYear(), d.getMonth(), byDate, { mode: 'full' });

    const selYmd = this.selectedMonthDay || this.getTodayYmd();
    const selDate = this.parseLocalDate(selYmd);
    const selLabel = selDate
      ? `${WEEKDAYS_UPPER[selDate.getDay()]}, ${selDate.getDate()} ${MONTHS_SHORT[selDate.getMonth()]}`
      : selYmd;
    const selEvents = byDate[selYmd] || [];
    const selCardsHtml = selEvents.length > 0
      ? selEvents.map(ev => this.buildScheduleCardHtml(ev)).join('')
      : `<button type="button" class="gcal-today-ghost" onclick="planner.openNewEventModal('${selYmd}')">+ Add event on ${selLabel}</button>`;

    container.innerHTML = `
      ${gridHtml}
      <div class="gcal-month-day-detail">
        <div class="gcal-month-day-head">
          <h4>${this.escapeHtml(selLabel)}</h4>
          <button type="button" class="btn btn-primary btn-xs" onclick="planner.openNewEventModal('${selYmd}')">+ Add</button>
        </div>
        <div class="gcal-events-col">${selCardsHtml}</div>
      </div>
    `;
  },

  /** Render Bucket List view cards cleanly. */
  renderBucketList(bucket) {
    const container = document.getElementById('bucket-list');
    const emptyEl = document.getElementById('bucket-empty');
    if (!container) return;

    if (!bucket || bucket.length === 0) {
      container.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');
    container.innerHTML = bucket.map(item => {
      const idAttr = this.escapeHtml(item.id);
      const evIdAttr = this.escapeHtml(item.event_id);
      const safeTitle = this.escapeHtml(item.title || 'Saved Activity');
      const safeTitleJs = this.escapeJsInAttr(item.title || '');
      const loc = item.location_name || item.location || 'Brisbane';
      const mapsUrl = `https://maps.apple.com/?q=${encodeURIComponent((item.title || '') + ' ' + loc)}`;
      const bgStyle = item.image_url
        ? `background-image:url('${this.escapeHtml(item.image_url)}')`
        : 'background:linear-gradient(135deg,#5c6bc0 0%,#0b57d0 100%)';

      return `
        <div class="bucket-card">
          <div class="bucket-card-img" style="${bgStyle}">
            <span class="bucket-cat-pill">${this.escapeHtml(item.category || 'Date Idea')}</span>
          </div>
          <div class="bucket-card-body">
            <h4>${safeTitle}</h4>
            <p class="bucket-meta">
              <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="venue-map-link">📍 ${this.escapeHtml(loc)} ↗</a>
              · ${this.escapeHtml(item.price_str || '$$')}
            </p>
            ${item.source_url ? `<a href="${this.escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer" class="bucket-web-link">🔗 Official Page ↗</a>` : ''}
            <div class="bucket-card-actions">
              <button type="button" class="btn btn-primary btn-sm flex-1" onclick="planner.openScheduleModal('${evIdAttr}', '${safeTitleJs}', '${idAttr}')">
                📅 Pick Date
              </button>
              <button type="button" class="btn-icon-del" onclick="planner.deleteItem('${idAttr}')" title="Remove from bucket list">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  /** Sort key YYYY-MM-DD for completed memories (scheduled date, then completed_at, then created_at). */
  getMemorySortKey(item) {
    return (
      this.extractYmd(item?.scheduled_date) ||
      this.extractYmd(item?.completed_at) ||
      this.extractYmd(item?.created_at) ||
      '0000-00-00'
    );
  },

  /** Resolve visual mood palette metadata cleanly from MEMORY_MOODS. */
  getMemoryMoodMeta(moodKey) {
    return MEMORY_MOODS[moodKey] || MEMORY_MOODS.special;
  },

  /** Infer a sensible default mood from an event's category/title when not yet tagged. */
  inferMoodFromItem(item) {
    const text = `${item?.category || ''} ${item?.title || ''}`.toLowerCase();
    if (/food|dinner|brunch|cafe|wine|eat|drink|picnic|bakery|dessert/.test(text)) return 'foodie';
    if (/comedy|funny|improv|trivia|karaoke|bingo|game/.test(text)) return 'laughs';
    if (/hike|kayak|outdoor|trail|beach|garden|park|adventure|sunset/.test(text)) return 'adventure';
    if (/candle|movie|cinema|tea|cosy|cozy|relax|spa|museum|art/.test(text)) return 'cosy';
    if (/concert|music|live|show|theatre|festival/.test(text)) return 'special';
    return 'romantic';
  },

  /** Resolve image URL for a memory, checking user-uploaded photo, explicit removal, and catalog fallback. */
  resolveMemoryImage(item) {
    if (!item || item.memory_photo_removed) return item?.memory_photo || '';
    if (item.memory_photo) return item.memory_photo;
    if (item.image_url) return item.image_url;
    const ev = this.findEvent(item?.event_id);
    return ev?.image_url || '';
  },

  /** Resolve clean venue / location string for a memory. */
  resolveMemoryLocation(item) {
    const ev = this.findEvent(item?.event_id);
    return this.decodeHtmlEntities(item?.location_name || item?.location || ev?.location || ev?.location_name || '');
  },

  /** Sort memories newest-first, compute keepsake summary stats, and apply active filter. */
  prepareMemoriesData(rawMemories) {
    const sorted = [...(rawMemories || [])].sort((a, b) => {
      const da = this.getMemorySortKey(a);
      const db = this.getMemorySortKey(b);
      if (db !== da) return db.localeCompare(da);
      return String(b.completed_at || b.created_at || '').localeCompare(String(a.completed_at || a.created_at || ''));
    });

    const moodCounts = {};
    const places = new Set();
    let ratingSum = 0;
    let ratedCount = 0;
    let topRatedCount = 0;
    let unreflectedCount = 0;

    sorted.forEach(item => {
      const moodKey = item.memory_mood && MEMORY_MOODS[item.memory_mood] ? item.memory_mood : '';
      if (moodKey) moodCounts[moodKey] = (moodCounts[moodKey] || 0) + 1;

      const loc = this.resolveMemoryLocation(item);
      if (loc) places.add(loc.toLowerCase());

      const rating = Number(item.memory_rating) || 0;
      if (rating > 0) {
        ratingSum += rating;
        ratedCount += 1;
        if (rating >= 5) topRatedCount += 1;
      }

      const hasReflection = Boolean(item.memory_highlight || item.memory_reflection || item.notes || rating > 0);
      if (!hasReflection) unreflectedCount += 1;
    });

    const topMoodEntry = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];
    const topMood = topMoodEntry ? MEMORY_MOODS[topMoodEntry[0]] : null;
    const avgRating = ratedCount > 0 ? (ratingSum / ratedCount).toFixed(1) : null;

    const filterFn = (item) => {
      if (this.memoryFilter === 'all') return true;
      if (this.memoryFilter === 'top_rated') return Number(item.memory_rating) >= 5;
      if (this.memoryFilter === 'needs_reflection') {
        return !item.memory_highlight && !item.memory_reflection && !item.notes && !(Number(item.memory_rating) > 0);
      }
      if (MEMORY_MOODS[this.memoryFilter]) return item.memory_mood === this.memoryFilter;
      return true;
    };

    let filtered = sorted.filter(filterFn);
    if (this.memoryFilter !== 'all' && filtered.length === 0) {
      this.memoryFilter = 'all';
      filtered = sorted;
    }

    return {
      sorted,
      filtered,
      stats: {
        count: sorted.length,
        avgRating,
        ratedCount,
        topRatedCount,
        moodCounts,
        topMood,
        uniquePlaces: places.size,
        unreflectedCount
      }
    };
  },

  /** Format compact rating stars label (e.g. "★★★★★ 5/5"). */
  formatMemoryStars(rating) {
    const n = Math.min(5, Math.max(0, Number(rating) || 0));
    if (!n) return '';
    return `${'★'.repeat(n)}${'☆'.repeat(5 - n)}`;
  },

  /** Build the compact keepsake journal header card with couple stats & + Log Date action. */
  buildMemoriesSummaryHtml(sorted, stats) {
    const { selfName, partnerName } = this.resolvePeopleNames();
    const coupleHeading = partnerName
      ? `${this.escapeHtml(selfName)} &amp; ${this.escapeHtml(partnerName)}'s Story`
      : `${this.escapeHtml(selfName)}'s Keepsake Journal`;

    const thirdStatVal = stats.avgRating
      ? `${stats.avgRating} ★`
      : (stats.topMood ? `${stats.topMood.emoji} ${this.escapeHtml(stats.topMood.label)}` : 'Tap ★');
    const thirdStatLabel = stats.avgRating ? 'Avg Rating' : 'Top Vibe';

    return `
      <div class="memories-hero-card">
        <div class="memories-hero-top">
          <div>
            <span class="memories-hero-eyebrow">📸 Keepsake Journal</span>
            <h3 class="memories-hero-title">${coupleHeading}</h3>
            <p class="memories-hero-sub">${stats.count === 1 ? 'Your first chapter together is saved' : `${stats.count} shared chapters worth reliving`}</p>
          </div>
          <button type="button" class="memories-log-btn" onclick="planner.openLogPastMemoryModal()">+ Log Date</button>
        </div>

        <div class="memories-stats-grid">
          <div class="memories-stat-tile">
            <span class="memories-stat-num">${stats.count}</span>
            <span class="memories-stat-lbl">${stats.count === 1 ? 'Memory' : 'Memories'}</span>
          </div>
          <div class="memories-stat-tile">
            <span class="memories-stat-num">${stats.uniquePlaces}</span>
            <span class="memories-stat-lbl">${stats.uniquePlaces === 1 ? 'Place' : 'Places'}</span>
          </div>
          <div class="memories-stat-tile">
            <span class="memories-stat-num">${thirdStatVal}</span>
            <span class="memories-stat-lbl">${thirdStatLabel}</span>
          </div>
        </div>
      </div>
    `;
  },

  /** Build horizontal filter chip strip for mood / 5-star keepsake filtering. */
  buildMemoriesFilterHtml(stats) {
    const pills = [
      { key: 'all', label: `✨ All (${stats.count})` }
    ];
    if (stats.topRatedCount > 0) {
      pills.push({ key: 'top_rated', label: `⭐ 5-Star (${stats.topRatedCount})` });
    }
    Object.values(MEMORY_MOODS).forEach(mood => {
      const cnt = stats.moodCounts[mood.key] || 0;
      if (cnt > 0) pills.push({ key: mood.key, label: `${mood.emoji} ${mood.label} (${cnt})` });
    });
    if (stats.unreflectedCount > 0 && stats.unreflectedCount < stats.count) {
      pills.push({ key: 'needs_reflection', label: `✍️ Blank Pages (${stats.unreflectedCount})` });
    }

    return pills.map(p => `
      <button type="button" class="memories-filter-pill ${this.memoryFilter === p.key ? 'active' : ''}" onclick="planner.setMemoryFilter('${this.escapeJsInAttr(p.key)}')">${this.escapeHtml(p.label)}</button>
    `).join('');
  },

  /** Build a single editorial keepsake card inside a month chapter. */
  buildMemoryCardHtml(item) {
    const idAttr = this.escapeHtml(item.id);
    const sortYmd = this.getMemorySortKey(item);
    const dt = sortYmd !== '0000-00-00' ? this.parseLocalDate(sortYmd) : null;
    const dateStr = dt
      ? `${WEEKDAYS_UPPER[dt.getDay()].slice(0, 1)}${WEEKDAYS_UPPER[dt.getDay()].slice(1).toLowerCase()}, ${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()]} ${dt.getFullYear()}`
      : 'Saved Memory';

    const moodKey = item.memory_mood && MEMORY_MOODS[item.memory_mood] ? item.memory_mood : this.inferMoodFromItem(item);
    const moodMeta = this.getMemoryMoodMeta(moodKey);
    const imgUrl = this.resolveMemoryImage(item);
    const loc = this.resolveMemoryLocation(item);
    const mapsUrl = loc ? `https://maps.apple.com/?q=${encodeURIComponent(`${item.title || ''} ${loc}`)}` : '';
    const rating = Number(item.memory_rating) || 0;
    const avatarsHtml = this.getPartnerAvatarHtml(item);
    const hasCustomReflection = Boolean(item.memory_highlight || item.memory_reflection || item.notes);
    const primaryQuote = item.memory_highlight || item.memory_reflection || item.notes || '';
    const secondaryNote = item.memory_highlight && (item.memory_reflection || item.notes) && (item.memory_reflection || item.notes) !== item.memory_highlight
      ? (item.memory_reflection || item.notes)
      : '';

    const coverHtml = imgUrl
      ? `<div class="memory-card-cover" style="background-image:url('${this.escapeHtml(imgUrl)}')" onclick="planner.openEventDetail('${idAttr}')">`
      : `<div class="memory-card-cover is-gradient" style="background:${moodMeta.gradient}" onclick="planner.openEventDetail('${idAttr}')">
           <span class="memory-cover-emblem">${moodMeta.emoji}</span>
           <button type="button" class="memory-cover-add-photo" onclick="event.stopPropagation(); planner.openReflectionModal('${idAttr}', true)" title="Add photo to this memory">📷 Add Photo</button>`;

    return `
      <article class="memory-card-item">
        ${coverHtml}
          <div class="memory-cover-overlay">
            <span class="memory-cover-date">📅 ${this.escapeHtml(dateStr)}</span>
            <div class="memory-cover-right">
              <span class="memory-cover-mood">${moodMeta.emoji} ${this.escapeHtml(moodMeta.label)}</span>
              <button type="button" class="memory-cover-del" onclick="event.stopPropagation(); planner.deleteItem('${idAttr}')" title="Remove memory" aria-label="Remove memory">🗑️</button>
            </div>
          </div>
        </div>

        <div class="memory-card-body">
          <div class="memory-card-meta-row">
            <button type="button" class="memory-rating-pill ${rating > 0 ? 'has-rating' : ''}" onclick="planner.openReflectionModal('${idAttr}')">
              ${rating > 0 ? `${this.formatMemoryStars(rating)} <span>${rating}/5</span>` : '☆ Tap to rate'}
            </button>
            <div class="memory-card-avatars">${avatarsHtml}</div>
          </div>

          <h4 class="memory-card-title" onclick="planner.openEventDetail('${idAttr}')">${this.escapeHtml(item.title || 'Special Memory')}</h4>

          ${loc ? `
            <a class="memory-loc-link" href="${mapsUrl}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">📍 ${this.escapeHtml(loc)} ↗</a>
          ` : (item.category ? `<span class="memory-cat-label">🏷️ ${this.escapeHtml(item.category)}</span>` : '')}

          ${primaryQuote ? `
            <div class="memory-quote-box" onclick="planner.openReflectionModal('${idAttr}')">
              <span class="memory-quote-kicker">💭 ${this.escapeHtml(item.memory_prompt || 'Our Highlight')}</span>
              <p class="memory-quote-text">“${this.escapeHtml(primaryQuote)}”</p>
              ${secondaryNote ? `<p class="memory-quote-sub">${this.escapeHtml(secondaryNote)}</p>` : ''}
            </div>
          ` : `
            <button type="button" class="memory-prompt-empty" onclick="planner.openReflectionModal('${idAttr}')">
              ✍️ What made this date special? Tap to add your favourite moment...
            </button>
          `}

          <div class="memory-card-actions">
            <button type="button" class="memory-action-btn primary" onclick="planner.openReflectionModal('${idAttr}')">
              ✍️ ${hasCustomReflection ? 'Edit Memory' : 'Reflect'}
            </button>
            <button type="button" class="memory-action-btn" onclick="planner.redoMemoryDate('${idAttr}')">
              🔁 Do Again
            </button>
            <button type="button" class="memory-action-btn icon-only" onclick="planner.openEventDetail('${idAttr}')" title="View details" aria-label="View details">
              ⓘ
            </button>
          </div>
        </div>
      </article>
    `;
  },

  /** Render Completed Couple Memories keepsake journal grouped by month. */
  renderMemories(memories) {
    const summaryEl = document.getElementById('memories-summary');
    const filterEl = document.getElementById('memories-filter-bar');
    const container = document.getElementById('memories-list');
    const emptyEl = document.getElementById('memories-empty');
    if (!container) return;

    if (!memories || memories.length === 0) {
      if (summaryEl) summaryEl.innerHTML = '';
      if (filterEl) {
        filterEl.innerHTML = '';
        filterEl.classList.add('hidden');
      }
      container.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }

    if (emptyEl) emptyEl.classList.add('hidden');
    const { sorted, filtered, stats } = this.prepareMemoriesData(memories);

    if (summaryEl) summaryEl.innerHTML = this.buildMemoriesSummaryHtml(sorted, stats);
    if (filterEl) {
      filterEl.innerHTML = this.buildMemoriesFilterHtml(stats);
      filterEl.classList.toggle('hidden', stats.count === 0);
    }

    const chapters = new Map();
    filtered.forEach(item => {
      const sortYmd = this.getMemorySortKey(item);
      const dt = sortYmd !== '0000-00-00' ? this.parseLocalDate(sortYmd) : null;
      const chapterKey = dt ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}` : '0000-00';
      const chapterLabel = dt ? `${MONTHS_FULL[dt.getMonth()]} ${dt.getFullYear()}` : 'Timeless Keepsakes';
      if (!chapters.has(chapterKey)) chapters.set(chapterKey, { label: chapterLabel, items: [] });
      chapters.get(chapterKey).items.push(item);
    });

    container.innerHTML = [...chapters.values()].map(group => `
      <section class="memories-chapter">
        <div class="memories-chapter-header">
          <h5>${this.escapeHtml(group.label)}</h5>
          <span class="memories-chapter-count">${group.items.length} ${group.items.length === 1 ? 'memory' : 'memories'}</span>
        </div>
        <div class="memories-cards-grid">
          ${group.items.map(item => this.buildMemoryCardHtml(item)).join('')}
        </div>
      </section>
    `).join('');
  },

  /** Filter memories view by 'all' | 'top_rated' | 'needs_reflection' | mood key. */
  setMemoryFilter(filterKey) {
    this.memoryFilter = filterKey || 'all';
    this.renderPlanner();
  },

  /** Open Reflection Modal to capture or edit a memory's photo, rating, mood & highlight. */
  openReflectionModal(plannerId, focusPhoto = false) {
    const item = this.items.find(i => String(i.id) === String(plannerId));
    const modal = document.getElementById('memory-reflection-modal');
    if (!item || !modal) return;

    this.closeEventDetail();
    const { selfName, partnerName } = this.resolvePeopleNames();
    const pairText = partnerName ? `${selfName} & ${partnerName}` : selfName;

    const existingBanner = document.getElementById('mem-existing-banner');
    const newFields = document.getElementById('mem-new-fields');
    const headingEl = document.getElementById('mem-modal-heading');
    const submitBtn = document.getElementById('mem-submit-btn');

    const hasExistingNotes = Boolean(item.memory_highlight || item.memory_reflection || item.memory_rating || item.memory_photo);
    if (headingEl) headingEl.textContent = hasExistingNotes ? 'Edit Memory Reflection' : 'Capture This Memory';
    if (submitBtn) submitBtn.textContent = 'Save Reflection 💖';
    if (existingBanner) existingBanner.classList.remove('hidden');
    if (newFields) newFields.classList.add('hidden');

    const titleEl = document.getElementById('mem-existing-title');
    const locEl = document.getElementById('mem-existing-loc');
    if (titleEl) titleEl.textContent = item.title || 'Couple Memory';
    if (locEl) locEl.textContent = this.resolveMemoryLocation(item) || item.category || 'Special Date';

    document.getElementById('mem-planner-id').value = item.id;
    const dateYmd = this.getMemorySortKey(item);
    document.getElementById('mem-date-input').value = dateYmd !== '0000-00-00' ? dateYmd : this.getTodayYmd();

    const photoDataInp = document.getElementById('mem-photo-data');
    const photoRemovedInp = document.getElementById('mem-photo-removed');
    const resolvedPhoto = this.resolveMemoryImage(item);
    if (photoDataInp) photoDataInp.value = item.memory_photo || '';
    if (photoRemovedInp) photoRemovedInp.value = item.memory_photo_removed ? '1' : '0';
    this.updateMemoryPhotoPreview(resolvedPhoto);

    this.selectMemoryRating(Number(item.memory_rating) || 5);
    this.selectMemoryMood(item.memory_mood || this.inferMoodFromItem(item));
    this.selectMemoryPrompt(item.memory_prompt || 'Favourite moment');

    const hlInp = document.getElementById('mem-highlight-input');
    const notesInp = document.getElementById('mem-notes-input');
    if (hlInp) hlInp.value = item.memory_highlight || '';
    if (notesInp) {
      notesInp.value = item.memory_reflection || item.notes || '';
      notesInp.placeholder = `Anything else you want Future ${pairText} to remember about this date...`;
    }

    modal.classList.remove('hidden');
    if (focusPhoto) {
      const targetBtn = document.getElementById('mem-photo-upload-btn');
      if (targetBtn) {
        targetBtn.classList.add('is-photo-highlight');
        setTimeout(() => targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      }
    }
  },

  /** Open Reflection Modal directly in "Log a Past Date" mode. */
  openLogPastMemoryModal() {
    const modal = document.getElementById('memory-reflection-modal');
    if (!modal) return;

    const { selfName, partnerName } = this.resolvePeopleNames();
    const pairText = partnerName ? `${selfName} & ${partnerName}` : selfName;

    const existingBanner = document.getElementById('mem-existing-banner');
    const newFields = document.getElementById('mem-new-fields');
    const headingEl = document.getElementById('mem-modal-heading');
    const submitBtn = document.getElementById('mem-submit-btn');

    if (headingEl) headingEl.textContent = 'Log a Past Date Memory';
    if (submitBtn) submitBtn.textContent = 'Save to Memories 📸';
    if (existingBanner) existingBanner.classList.add('hidden');
    if (newFields) newFields.classList.remove('hidden');

    document.getElementById('mem-planner-id').value = '';
    const titleInp = document.getElementById('mem-title-input');
    const locInp = document.getElementById('mem-location-input');
    if (titleInp) titleInp.value = '';
    if (locInp) locInp.value = '';
    document.getElementById('mem-date-input').value = this.getTodayYmd();

    const photoDataInp = document.getElementById('mem-photo-data');
    const photoRemovedInp = document.getElementById('mem-photo-removed');
    if (photoDataInp) photoDataInp.value = '';
    if (photoRemovedInp) photoRemovedInp.value = '0';
    this.updateMemoryPhotoPreview('');

    this.selectMemoryRating(5);
    this.selectMemoryMood('romantic');
    this.selectMemoryPrompt('Favourite moment');

    const hlInp = document.getElementById('mem-highlight-input');
    const notesInp = document.getElementById('mem-notes-input');
    if (hlInp) hlInp.value = '';
    if (notesInp) {
      notesInp.value = '';
      notesInp.placeholder = `Anything else you want Future ${pairText} to remember about this date...`;
    }

    modal.classList.remove('hidden');
    if (titleInp) setTimeout(() => titleInp.focus(), 40);
  },

  /** Close Couple Memory Reflection modal. */
  closeReflectionModal() {
    const modal = document.getElementById('memory-reflection-modal');
    if (modal) modal.classList.add('hidden');
    const fileInp = document.getElementById('mem-photo-file');
    if (fileInp) fileInp.value = '';
    const uploadBtn = document.getElementById('mem-photo-upload-btn');
    if (uploadBtn) uploadBtn.classList.remove('is-photo-highlight');
  },

  /** Trigger hidden camera-roll file selector inside Memory modal. */
  triggerMemoryPhotoPicker() {
    const fileInp = document.getElementById('mem-photo-file');
    if (!fileInp) return;
    fileInp.value = '';
    fileInp.click();
  },

  /** Compress selected image into a Firestore/localStorage-safe JPEG data URL. */
  compressMemoryImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || typeof FileReader === 'undefined') {
        reject(new Error('Image reader unavailable'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read selected photo'));
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        if (!rawUrl.startsWith('data:image/')) {
          reject(new Error('Please choose a valid image file'));
          return;
        }
        if (typeof Image === 'undefined' || typeof document === 'undefined') {
          resolve(rawUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => {
          if (rawUrl.length <= 400000) resolve(rawUrl);
          else reject(new Error('Could not process that image format'));
        };
        img.onload = () => {
          try {
            const maxDim = 900;
            const longest = Math.max(img.width || 1, img.height || 1);
            const scale = longest > maxDim ? (maxDim / longest) : 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
            canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            let out = canvas.toDataURL('image/jpeg', 0.78);
            if (out.length > 360000) {
              out = canvas.toDataURL('image/jpeg', 0.6);
            }
            resolve(out);
          } catch (err) {
            resolve(rawUrl);
          }
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  },

  /** Handle user picking an image file for a Memory keepsake. */
  async handleMemoryPhotoSelect(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const submitBtn = document.getElementById('mem-submit-btn');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const dataUrl = await this.compressMemoryImageFile(file);
      const photoDataInp = document.getElementById('mem-photo-data');
      const photoRemovedInp = document.getElementById('mem-photo-removed');
      if (photoDataInp) photoDataInp.value = dataUrl;
      if (photoRemovedInp) photoRemovedInp.value = '0';
      this.updateMemoryPhotoPreview(dataUrl);
    } catch (err) {
      console.error('Memory photo compression failed:', err);
      if (typeof app !== 'undefined' && app.showToast) app.showToast(err?.message || 'Could not load that photo', 'error');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  },

  /** Clear photo from the open Memory reflection form and mark explicit removal. */
  clearMemoryPhoto() {
    const photoDataInp = document.getElementById('mem-photo-data');
    const photoRemovedInp = document.getElementById('mem-photo-removed');
    const fileInp = document.getElementById('mem-photo-file');
    if (photoDataInp) photoDataInp.value = '';
    if (photoRemovedInp) photoRemovedInp.value = '1';
    if (fileInp) fileInp.value = '';
    this.updateMemoryPhotoPreview('');
  },

  /** Update Memory modal photo preview container & upload button visibility. */
  updateMemoryPhotoPreview(src) {
    const wrap = document.getElementById('mem-photo-preview-wrap');
    const img = document.getElementById('mem-photo-preview-img');
    const uploadBtn = document.getElementById('mem-photo-upload-btn');
    const hasPhoto = Boolean(src);
    if (img) img.src = hasPhoto ? src : '';
    if (wrap) wrap.classList.toggle('hidden', !hasPhoto);
    if (uploadBtn) {
      uploadBtn.classList.toggle('hidden', hasPhoto);
      uploadBtn.classList.remove('is-photo-highlight');
    }
  },

  /** Select star rating (1..5) inside Reflection modal. */
  selectMemoryRating(stars) {
    const rating = Math.min(5, Math.max(1, parseInt(stars, 10) || 5));
    const hidden = document.getElementById('mem-rating');
    if (hidden) hidden.value = String(rating);
    const caption = document.getElementById('mem-rating-caption');
    if (caption) caption.textContent = `${rating}/5 · ${MEMORY_RATING_LABELS[rating] || 'Unforgettable'}`;
    document.querySelectorAll('#mem-rating-row .mem-star-btn').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.star) <= rating);
    });
  },

  /** Select mood vibe pill inside Reflection modal. */
  selectMemoryMood(moodKey) {
    const valid = MEMORY_MOODS[moodKey] ? moodKey : 'romantic';
    const hidden = document.getElementById('mem-mood');
    if (hidden) hidden.value = valid;
    document.querySelectorAll('#mem-mood-row .mem-mood-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mood === valid);
    });
  },

  /** Select reflection prompt chip and update quote input guidance. */
  selectMemoryPrompt(promptLabel) {
    const label = MEMORY_PROMPT_PLACEHOLDERS[promptLabel] ? promptLabel : 'Favourite moment';
    const hidden = document.getElementById('mem-prompt-label');
    if (hidden) hidden.value = label;
    document.querySelectorAll('#mem-prompt-chips .mem-prompt-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.prompt === label);
    });
    const hlInp = document.getElementById('mem-highlight-input');
    if (hlInp && MEMORY_PROMPT_PLACEHOLDERS[label]) {
      hlInp.placeholder = MEMORY_PROMPT_PLACEHOLDERS[label];
    }
  },

  /** Save reflection edits or newly logged past date across local cache & Firestore. */
  async submitReflection(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (this.isSaving) return;

    const plannerId = document.getElementById('mem-planner-id')?.value || '';
    const dateVal = this.extractYmd(document.getElementById('mem-date-input')?.value) || this.getTodayYmd();
    const ratingVal = Math.min(5, Math.max(1, parseInt(document.getElementById('mem-rating')?.value, 10) || 5));
    const moodVal = document.getElementById('mem-mood')?.value || 'romantic';
    const promptVal = document.getElementById('mem-prompt-label')?.value || 'Favourite moment';
    const highlightVal = document.getElementById('mem-highlight-input')?.value?.trim() || '';
    const notesVal = document.getElementById('mem-notes-input')?.value?.trim() || '';
    const photoDataVal = document.getElementById('mem-photo-data')?.value || '';
    const photoRemoved = document.getElementById('mem-photo-removed')?.value === '1';

    const titleInp = document.getElementById('mem-title-input');
    const locInp = document.getElementById('mem-location-input');
    const cleanTitle = titleInp?.value?.trim() || '';
    const cleanLoc = locInp?.value?.trim() || '';

    if (!plannerId && !cleanTitle) {
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Please enter what you did together', 'error');
      return;
    }

    this.isSaving = true;
    try {
      if (plannerId) {
        const existing = this.items.find(i => String(i.id) === String(plannerId)) || {};
        const nextPhoto = photoRemoved ? '' : (photoDataVal || existing.memory_photo || '');
        const nextRemoved = photoRemoved && !photoDataVal;
        const changes = {
          status: 'completed',
          scheduled_date: dateVal,
          completed_at: existing.completed_at || new Date().toISOString(),
          memory_rating: ratingVal,
          memory_mood: moodVal,
          memory_prompt: promptVal,
          memory_highlight: highlightVal,
          memory_reflection: notesVal,
          memory_photo: nextPhoto,
          memory_photo_removed: nextRemoved
        };
        await api.updatePlanner(plannerId, changes);
        if (typeof firebaseService !== 'undefined' && firebaseService.updatePlannerItem) {
          await firebaseService.updatePlannerItem(plannerId, changes).catch(() => {});
        }
        this.spotlightMemoryId = plannerId;
      } else {
        const { selfName } = this.resolvePeopleNames();
        const myUid = (typeof firebaseService !== 'undefined' && firebaseService.currentUser?.uid) ? firebaseService.currentUser.uid : '';
        const newPayload = {
          id: Date.now(),
          event_id: `personal-memory-${Date.now()}`,
          title: cleanTitle,
          description: notesVal || highlightVal || '',
          category: 'Memory',
          location_name: cleanLoc,
          location: cleanLoc,
          status: 'completed',
          scheduled_date: dateVal,
          scheduled_time: '19:00',
          duration_mins: 120,
          color: 'flamingo',
          style: 'solid',
          time_slot: 'evening',
          notes: notesVal || '',
          memory_rating: ratingVal,
          memory_mood: moodVal,
          memory_prompt: promptVal,
          memory_highlight: highlightVal,
          memory_reflection: notesVal,
          memory_photo: photoDataVal || '',
          memory_photo_removed: false,
          completed_at: new Date().toISOString(),
          is_personal: true,
          created_by_uid: myUid,
          created_by_name: selfName,
          created_at: new Date().toISOString()
        };
        const res = await api.addToPlanner(newPayload);
        const saved = res?.item || newPayload;
        if (typeof firebaseService !== 'undefined' && firebaseService.savePlannerItem) {
          await firebaseService.savePlannerItem({ ...saved, _isNew: true }).catch(() => {});
        }
        this.spotlightMemoryId = saved.id;
        if (typeof app !== 'undefined' && app.navigate && app.activeTab !== 'memories') {
          app.navigate('memories');
        }
      }

      this.closeReflectionModal();
      await this.loadPlanner();
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Saved to Couple Memories! 💖', 'success');
    } catch (err) {
      console.error('Failed saving memory reflection:', err);
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Could not save memory', 'error');
    } finally {
      this.isSaving = false;
    }
  },

  /** Re-open Schedule Modal as a fresh date copy ("Do Again") without altering the archived memory. */
  redoMemoryDate(id) {
    const item = this.items.find(i => String(i.id) === String(id));
    if (!item) return;

    this.closeEventDetail();
    this.openNewEventModal(this.getTodayYmd());
    this.pendingRedoSource = {
      image_url: this.resolveMemoryImage(item),
      category: item.category || 'Couple Date',
      source_url: item.source_url || ''
    };

    const headingEl = document.getElementById('sched-modal-heading');
    if (headingEl) headingEl.textContent = 'Repeat This Date 🔁';

    const titleInp = document.getElementById('sched-title-input');
    const locInp = document.getElementById('sched-location-input');
    const timeEl = document.getElementById('sched-time');
    const budgetEl = document.getElementById('sched-budget');
    if (titleInp) titleInp.value = item.title || '';
    if (locInp) locInp.value = this.resolveMemoryLocation(item);
    if (timeEl) timeEl.value = this.getStartTime24(item);
    if (budgetEl) budgetEl.value = item.budget || '';

    this.selectScheduleColor(item.color || this.getEventColorTheme(item).key || 'flamingo');

    const hintEl = document.getElementById('sched-event-when-hint');
    if (hintEl) {
      hintEl.textContent = '🔁 Scheduling a fresh upcoming date — your past memory stays safely saved.';
      hintEl.classList.remove('hidden');
    }
  },

  /** Open Google Calendar Event Details bottom-sheet modal for any scheduled item. */
  openEventDetail(plannerId) {
    const item = this.items.find(i => String(i.id) === String(plannerId));
    if (!item) return;

    this.activeDetailId = item.id;
    const modal = document.getElementById('gcal-detail-modal');
    const body = document.getElementById('gcal-detail-body');
    if (!modal || !body) return;

    const theme = this.getEventColorTheme(item);
    const dt = this.parseLocalDate(item.scheduled_date);
    const dateLine = dt
      ? `${WEEKDAYS_UPPER[dt.getDay()]}, ${dt.getDate()} ${MONTHS_FULL[dt.getMonth()]} ${dt.getFullYear()}`
      : 'Unscheduled';
    const timeRange = this.formatGCalTimeRange(item);
    const loc = item.location_name || item.location || '';
    const mapsUrl = loc ? `https://maps.apple.com/?q=${encodeURIComponent((item.title || '') + ' ' + loc)}` : '';
    const gcalUrl = this.buildGoogleCalendarUrl(item);
    const safeId = this.escapeHtml(item.id);
    const safeEvId = this.escapeHtml(item.event_id);
    const safeTitleJs = this.escapeJsInAttr(item.title || '');
    const isCompleted = item.status === 'completed';
    const moodMeta = isCompleted ? this.getMemoryMoodMeta(item.memory_mood || this.inferMoodFromItem(item)) : null;
    const ratingStars = isCompleted && Number(item.memory_rating) > 0 ? this.formatMemoryStars(item.memory_rating) : '';
    const reflectionText = item.memory_reflection || item.notes || '';
    const detailImg = this.resolveMemoryImage(item);

    const editCall = isCompleted
      ? `planner.closeEventDetail(); planner.openReflectionModal('${safeId}')`
      : `planner.closeEventDetail(); planner.openScheduleModal('${safeEvId}', '${safeTitleJs}', '${safeId}')`;

    const toolbarHtml = `
      <div class="gcal-detail-toolbar">
        <button type="button" class="gcal-detail-icon-btn" onclick="${editCall}" title="${isCompleted ? 'Edit reflection' : 'Edit event'}">✏️</button>
        <button type="button" class="gcal-detail-icon-btn" onclick="planner.deleteItem('${safeId}')" title="Delete event">🗑️</button>
        <button type="button" class="gcal-detail-icon-btn" onclick="planner.closeEventDetail()" title="Close">&times;</button>
      </div>
    `;

    const bannerHtml = detailImg
      ? `<div class="gcal-detail-banner" style="background-image:url('${this.escapeHtml(detailImg)}')">${toolbarHtml}</div>`
      : toolbarHtml;

    body.innerHTML = `
      ${bannerHtml}
      <div class="gcal-detail-content">
        <div class="gcal-detail-title-row">
          <span class="gcal-detail-color-sq" style="background:${theme.bg}"></span>
          <div>
            <h3 class="gcal-detail-title">${this.escapeHtml(item.title || 'Event')}</h3>
            <div class="gcal-detail-subtitle">${this.escapeHtml(dateLine)}${isCompleted ? ' &middot; Completed Memory' : ` &middot; ${this.escapeHtml(timeRange)}`}</div>
          </div>
        </div>

        <div class="gcal-detail-meta-list">
          ${isCompleted && moodMeta ? `<div class="gcal-detail-meta-row"><span>${moodMeta.emoji}</span><span>Vibe: <strong>${this.escapeHtml(moodMeta.label)}</strong>${ratingStars ? ` &middot; ${ratingStars} (${Number(item.memory_rating)}/5)` : ''}</span></div>` : ''}
          ${isCompleted && item.memory_highlight ? `<div class="gcal-detail-meta-row"><span>💭</span><span><strong>${this.escapeHtml(item.memory_prompt || 'Highlight')}:</strong> “${this.escapeHtml(item.memory_highlight)}”</span></div>` : ''}
          ${loc ? `<div class="gcal-detail-meta-row"><span>📍</span><a href="${mapsUrl}" target="_blank" rel="noopener noreferrer">${this.escapeHtml(loc)} (Open Maps ↗)</a></div>` : ''}
          ${item.source_url ? `<div class="gcal-detail-meta-row"><span>🔗</span><a href="${this.escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">Official Event / Website ↗</a></div>` : ''}
          ${reflectionText ? `<div class="gcal-detail-meta-row"><span>📝</span><span>${this.escapeHtml(reflectionText)}</span></div>` : ''}
          ${item.budget ? `<div class="gcal-detail-meta-row"><span>💰</span><span>Estimated Budget: $${this.escapeHtml(item.budget)}</span></div>` : ''}
          ${!isCompleted ? `<div class="gcal-detail-meta-row"><span>🗓️</span><a href="${gcalUrl}" target="_blank" rel="noopener noreferrer">Add to Google Calendar app ↗</a></div>` : ''}
        </div>

        <div class="gcal-detail-actions">
          ${isCompleted ? `
            <button type="button" class="btn btn-primary btn-sm" onclick="planner.closeEventDetail(); planner.openReflectionModal('${safeId}')">✍️ Edit Memory</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="planner.closeEventDetail(); planner.redoMemoryDate('${safeId}')">🔁 Do Again</button>
          ` : `
            <button type="button" class="btn btn-primary btn-sm" onclick="planner.markCompleted('${safeId}')">✅ We Did This!</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="planner.closeEventDetail(); planner.openScheduleModal('${safeEvId}', '${safeTitleJs}', '${safeId}')">✏️ Edit Time / Date</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="planner.moveToBucketList('${safeId}')">💡 Bucket List</button>
          `}
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
  },

  /** Close Event Detail modal. */
  closeEventDetail() {
    this.activeDetailId = null;
    const modal = document.getElementById('gcal-detail-modal');
    if (modal) modal.classList.add('hidden');
  },

  /** Highlight selected swatch inside Schedule / Create modal. */
  selectScheduleColor(colorKey) {
    const validKey = GCAL_THEMES[colorKey] ? colorKey : 'blueberry';
    const hidden = document.getElementById('sched-color');
    if (hidden) hidden.value = validKey;
    document.querySelectorAll('#sched-color-swatches .gcal-swatch').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.color === validKey);
    });
  },

  /** Open Schedule Modal directly in "+ New Personal Event" create mode. */
  openNewEventModal(defaultDateStr) {
    this.pendingRedoSource = null;
    const modal = document.getElementById('schedule-modal');
    if (!modal) return;

    const cleanDefault = this.extractYmd(defaultDateStr);
    const targetDate = cleanDefault || this.selectedMonthDay || this.getTodayYmd();

    const headingEl = document.getElementById('sched-modal-heading');
    if (headingEl) headingEl.textContent = 'New Event';

    document.getElementById('sched-event-id').value = '';
    document.getElementById('sched-planner-id').value = '';

    const staticGroup = document.getElementById('sched-static-title-group');
    const customFields = document.getElementById('sched-custom-fields');
    if (staticGroup) staticGroup.classList.add('hidden');
    if (customFields) customFields.classList.remove('hidden');

    const titleInp = document.getElementById('sched-title-input');
    const locInp = document.getElementById('sched-location-input');
    if (titleInp) titleInp.value = '';
    if (locInp) locInp.value = '';

    document.getElementById('sched-date').value = targetDate;
    const timeEl = document.getElementById('sched-time');
    const durEl = document.getElementById('sched-duration');
    if (timeEl) timeEl.value = '12:00';
    if (durEl) durEl.value = '90';
    document.getElementById('sched-notes').value = '';
    document.getElementById('sched-budget').value = '';
    this.selectScheduleColor('blueberry');

    const hintEl = document.getElementById('sched-event-when-hint');
    if (hintEl) hintEl.classList.add('hidden');

    modal.classList.remove('hidden');
    if (titleInp) setTimeout(() => titleInp.focus(), 40);
  },

  /** Open Schedule Modal for scheduling/editing an existing catalog event or item. */
  openScheduleModal(eventId, eventTitle, plannerId = null) {
    this.pendingRedoSource = null;
    const modal = document.getElementById('schedule-modal');
    if (!modal) return;

    const headingEl = document.getElementById('sched-modal-heading');
    const staticGroup = document.getElementById('sched-static-title-group');
    const customFields = document.getElementById('sched-custom-fields');

    const existing = plannerId
      ? this.items.find(i => String(i.id) === String(plannerId))
      : this.getItemForEvent(eventId);
    const catalogEv = this.findEvent(eventId);
    const ev = catalogEv || existing || {};
    const isPersonal = Boolean(existing?.is_personal || !catalogEv);

    document.getElementById('sched-event-id').value = eventId || existing?.event_id || '';
    document.getElementById('sched-planner-id').value = existing?.id || plannerId || '';

    if (headingEl) headingEl.textContent = existing ? 'Edit Calendar Event' : 'Schedule Activity';

    if (isPersonal && existing) {
      if (staticGroup) staticGroup.classList.add('hidden');
      if (customFields) customFields.classList.remove('hidden');
      const titleInp = document.getElementById('sched-title-input');
      const locInp = document.getElementById('sched-location-input');
      if (titleInp) titleInp.value = eventTitle || existing.title || '';
      if (locInp) locInp.value = existing.location_name || existing.location || '';
    } else {
      if (staticGroup) staticGroup.classList.remove('hidden');
      if (customFields) customFields.classList.add('hidden');
      document.getElementById('sched-event-title').textContent = eventTitle || ev.title || 'Couple Plan';
    }

    const defaultDate = this.resolveEventDefaultDate(ev, existing);
    document.getElementById('sched-date').value = defaultDate;

    const startTime = existing?.scheduled_time
      ? this.getStartTime24(existing)
      : this.getStartTime24({ ...ev, ...existing });
    const timeEl = document.getElementById('sched-time');
    const durEl = document.getElementById('sched-duration');
    if (timeEl) timeEl.value = startTime;
    if (durEl) durEl.value = this.resolveEventDurationValue(ev, existing);

    document.getElementById('sched-notes').value = existing?.notes || '';
    document.getElementById('sched-budget').value = existing?.budget || '';
    this.selectScheduleColor(existing?.color || this.getEventColorTheme(ev).key || 'blueberry');

    const hintEl = document.getElementById('sched-event-when-hint');
    if (hintEl) {
      const cleanWhen = this.decodeHtmlEntities(ev.time_str || '');
      if (cleanWhen) {
        hintEl.textContent = `Official event schedule: ${cleanWhen}`;
        hintEl.classList.remove('hidden');
      } else {
        hintEl.classList.add('hidden');
      }
    }

    modal.classList.remove('hidden');
  },

  /** Close Schedule / Create modal. */
  closeScheduleModal() {
    this.pendingRedoSource = null;
    const modal = document.getElementById('schedule-modal');
    if (modal) modal.classList.add('hidden');
  },

  /** Persist Schedule / Create form submission across local, API, and Cloud Firestore. */
  async submitSchedule(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (this.isSaving) return;

    const eventId = document.getElementById('sched-event-id')?.value || '';
    const plannerId = document.getElementById('sched-planner-id')?.value || '';
    const customFieldsVisible = !document.getElementById('sched-custom-fields')?.classList.contains('hidden');
    const customTitle = document.getElementById('sched-title-input')?.value?.trim() || '';
    const customLocation = document.getElementById('sched-location-input')?.value?.trim() || '';
    const date = this.extractYmd(document.getElementById('sched-date')?.value) || this.getTodayYmd();
    const timeVal = document.getElementById('sched-time')?.value || '18:30';
    const slot = this.deriveSlotFromTime(timeVal);
    const durRaw = document.getElementById('sched-duration')?.value || '90';
    const isAllDay = durRaw === 'all_day';
    const durationMins = isAllDay ? null : (parseInt(durRaw, 10) || 90);
    const color = document.getElementById('sched-color')?.value || 'blueberry';
    const notes = document.getElementById('sched-notes')?.value?.trim() || '';
    const budget = document.getElementById('sched-budget')?.value || '';

    if (customFieldsVisible && !plannerId && !customTitle) {
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Please enter an event title', 'error');
      return;
    }

    this.isSaving = true;
    try {
      if (!plannerId && !eventId) {
        const redoMeta = this.pendingRedoSource || {};
        this.pendingRedoSource = null;
        await this.addPersonalPlan({
          title: customTitle || 'New Event',
          scheduled_date: date,
          scheduled_time: timeVal,
          duration_mins: durationMins,
          all_day: isAllDay,
          color,
          time_slot: slot,
          location: customLocation,
          notes,
          budget,
          image_url: redoMeta.image_url || '',
          category: redoMeta.category || 'Personal',
          source_url: redoMeta.source_url || ''
        });
      } else if (plannerId) {
        const changes = {
          status: 'scheduled',
          scheduled_date: date,
          scheduled_time: timeVal,
          duration_mins: durationMins,
          all_day: isAllDay,
          color,
          style: color === 'outline' ? 'outline' : 'solid',
          time_slot: slot,
          notes,
          budget
        };
        if (customFieldsVisible && customTitle) changes.title = customTitle;
        if (customFieldsVisible) {
          changes.location_name = customLocation;
          changes.location = customLocation;
        }
        await api.updatePlanner(plannerId, changes);
        if (typeof firebaseService !== 'undefined' && firebaseService.updatePlannerItem) {
          await firebaseService.updatePlannerItem(plannerId, changes).catch(() => {});
        }
      } else {
        const existingItem = this.getItemForEvent(eventId);
        if (existingItem) {
          const changes = {
            status: 'scheduled',
            scheduled_date: date,
            scheduled_time: timeVal,
            duration_mins: durationMins,
            all_day: isAllDay,
            color,
            time_slot: slot,
            notes,
            budget
          };
          await api.updatePlanner(existingItem.id, changes);
          if (typeof firebaseService !== 'undefined' && firebaseService.updatePlannerItem) {
            await firebaseService.updatePlannerItem(existingItem.id, changes).catch(() => {});
          }
        } else {
          const ev = this.findEvent(eventId) || {};
          const payload = {
            event_id: eventId,
            title: ev.title || 'Scheduled Activity',
            status: 'scheduled',
            scheduled_date: date,
            scheduled_time: timeVal,
            duration_mins: durationMins,
            all_day: isAllDay,
            color,
            time_slot: slot,
            notes,
            budget
          };
          const res = await api.addToPlanner(payload);
          if (typeof firebaseService !== 'undefined' && firebaseService.savePlannerItem && res?.item) {
            await firebaseService.savePlannerItem({ ...res.item, _isNew: true }).catch(() => {});
          }
        }
      }

      this.closeScheduleModal();
      const dt = this.parseLocalDate(date);
      if (dt) {
        this.activeMonthDate = new Date(dt.getFullYear(), dt.getMonth(), 1);
        this.selectedMonthDay = date;
      }
      await this.loadPlanner();
      if (typeof discover !== 'undefined' && discover.loadEvents) {
        await discover.loadEvents(false, eventId ? { focusEventId: eventId } : {});
      }
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Saved to calendar!', 'success');
    } catch (err) {
      console.error('Failed saving schedule:', err);
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Could not save event', 'error');
    } finally {
      this.isSaving = false;
    }
  },

  /** Add a custom personal plan / calendar event directly into Shared Planner. */
  async addPersonalPlan({
    title,
    scheduled_date,
    time_slot = 'evening',
    location = '',
    notes = '',
    scheduled_time = null,
    duration_mins = 90,
    all_day = false,
    color = 'blueberry',
    budget = '',
    image_url = '',
    category = 'Personal',
    source_url = ''
  }) {
    const cleanTitle = (title || '').trim();
    if (!cleanTitle) return null;

    const cleanDate = scheduled_date || this.getTodayYmd();
    const resolvedTime = scheduled_time || SLOT_DEFAULT_TIMES[time_slot] || '18:30';
    const personalId = `personal-${Date.now()}`;
    const { selfName } = this.resolvePeopleNames();
    const myUid = (typeof firebaseService !== 'undefined' && firebaseService.currentUser?.uid) ? firebaseService.currentUser.uid : '';
    const itemPayload = {
      id: Date.now(),
      event_id: personalId,
      title: cleanTitle,
      description: notes || '',
      category: category || 'Personal',
      location_name: location || '',
      location: location || '',
      source_url: source_url || '',
      status: 'scheduled',
      scheduled_date: cleanDate,
      scheduled_time: resolvedTime,
      duration_mins: all_day ? null : duration_mins,
      all_day: Boolean(all_day),
      color: color || 'blueberry',
      style: color === 'outline' ? 'outline' : 'solid',
      time_slot: time_slot || this.deriveSlotFromTime(resolvedTime),
      notes: notes || '',
      budget: budget || '',
      image_url: image_url || '',
      is_personal: true,
      created_by_uid: myUid,
      created_by_name: selfName,
      created_at: new Date().toISOString()
    };

    const res = await api.addToPlanner(itemPayload);
    const savedItem = res?.item || itemPayload;
    if (typeof firebaseService !== 'undefined' && firebaseService.savePlannerItem) {
      await firebaseService.savePlannerItem({ ...savedItem, _isNew: true }).catch(() => {});
    }
    await this.loadPlanner();
    return savedItem;
  },

  /** Quick schedule helper kept for compatibility. */
  async scheduleEvent(eventId, scheduledDate, timeSlot = 'evening') {
    const ev = this.findEvent(eventId) || {};
    const res = await api.addToPlanner({
      event_id: eventId,
      title: ev.title || 'Scheduled Activity',
      status: 'scheduled',
      scheduled_date: scheduledDate || this.getTodayYmd(),
      time_slot: timeSlot
    });
    if (typeof firebaseService !== 'undefined' && firebaseService.savePlannerItem && res?.item) {
      await firebaseService.savePlannerItem({ ...res.item, _isNew: true }).catch(() => {});
    }
    await this.loadPlanner();
    return res;
  },

  /** Mark a scheduled item completed, archive into Memories, and invite reflection. */
  async markCompleted(id) {
    const changes = { status: 'completed', completed_at: new Date().toISOString() };
    await api.updatePlanner(id, changes);
    if (typeof firebaseService !== 'undefined' && firebaseService.updatePlannerItem) {
      await firebaseService.updatePlannerItem(id, changes).catch(() => {});
    }
    this.closeEventDetail();
    this.spotlightMemoryId = id;
    if (typeof app !== 'undefined' && app.navigate) {
      app.navigate('memories');
    }
    await this.loadPlanner();
    if (typeof discover !== 'undefined' && discover.loadEvents) discover.loadEvents(false);
    if (typeof app !== 'undefined' && app.showToast) app.showToast('Saved to Couple Memories! Capture your highlight 💖', 'success');
    this.openReflectionModal(id);
  },

  /** Move a scheduled event back into the unscheduled Bucket List. */
  async moveToBucketList(id) {
    const changes = { status: 'bucket_list' };
    await api.updatePlanner(id, changes);
    if (typeof firebaseService !== 'undefined' && firebaseService.updatePlannerItem) {
      await firebaseService.updatePlannerItem(id, changes).catch(() => {});
    }
    this.closeEventDetail();
    await this.loadPlanner();
    if (typeof discover !== 'undefined' && discover.loadEvents) discover.loadEvents(false);
    if (typeof app !== 'undefined' && app.showToast) app.showToast('Moved to Bucket List', 'info');
  },

  /** Permanently remove an item from the planner. */
  async deleteItem(id) {
    await api.deletePlannerItem(id);
    if (typeof firebaseService !== 'undefined' && firebaseService.deletePlannerItem) {
      await firebaseService.deletePlannerItem(id).catch(() => {});
    }
    this.closeEventDetail();
    await this.loadPlanner();
    if (typeof discover !== 'undefined' && discover.loadEvents) discover.loadEvents(false);
    if (typeof app !== 'undefined' && app.showToast) app.showToast('Removed from calendar', 'info');
  },

  /** Find catalog event across live, preloaded, or local caches. */
  findEvent(eventId) {
    if (!eventId) return null;
    const pool = (typeof discover !== 'undefined' && discover.getAllEventsPool)
      ? discover.getAllEventsPool()
      : (typeof app !== 'undefined' && Array.isArray(app.events) ? app.events : []);
    return pool.find(e => e && String(e.id) === String(eventId)) || null;
  },

  /** Lookup existing planner record for a given catalog event ID. */
  getItemForEvent(eventId) {
    if (!eventId) return null;
    return this.items.find(i => String(i.event_id) === String(eventId)) || null;
  },

  /** Export scheduled items as an .ics file compatible with Google / Apple Calendar. */
  exportCalendar() {
    const { scheduledAll } = this.getPartitionedItems();
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TwoDo//Couple Calendar//EN',
      'CALSCALE:GREGORIAN'
    ];

    scheduledAll.forEach(item => {
      const bounds = this.computeEventDateTimeBounds(item);
      if (!bounds) return;

      lines.push(
        'BEGIN:VEVENT',
        `UID:twodo-${item.id}@twodoapp.web.app`,
        bounds.isAllDay ? `DTSTART;VALUE=DATE:${bounds.dtStart}` : `DTSTART:${bounds.dtStart}`,
        bounds.isAllDay ? `DTEND;VALUE=DATE:${bounds.dtEnd}` : `DTEND:${bounds.dtEnd}`,
        `SUMMARY:${String(item.title || 'TwoDo Plan').replace(/[\r\n]/g, ' ')}`,
        `LOCATION:${String(item.location_name || item.location || '').replace(/[\r\n]/g, ' ')}`,
        `DESCRIPTION:${String(item.notes || '').replace(/[\r\n]/g, ' ')}`,
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'twodo-calendar.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (typeof app !== 'undefined' && app.showToast) app.showToast('Downloaded twodo-calendar.ics!', 'success');
  },

  /** Copy formatted schedule & bucket list summary to clipboard. */
  async copySummary() {
    const { scheduledAll, bucket } = this.getPartitionedItems();
    const lines = ['TwoDo Calendar Summary', ''];
    if (scheduledAll.length > 0) {
      lines.push('Scheduled:');
      scheduledAll.forEach(item => {
        lines.push(`• ${item.scheduled_date || 'TBD'} (${this.formatGCalTimeRange(item)}): ${item.title}${item.location_name ? ` @ ${item.location_name}` : ''}`);
      });
      lines.push('');
    }
    if (bucket.length > 0) {
      lines.push('Bucket List:');
      bucket.forEach(item => {
        lines.push(`• ${item.title}`);
      });
    }
    const text = lines.join('\n').trim() || 'No plans added yet.';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        if (typeof app !== 'undefined' && app.showToast) app.showToast('Calendar summary copied!', 'success');
      }
    } catch (e) {
      if (typeof app !== 'undefined' && app.showToast) app.showToast('Could not copy summary', 'error');
    }
  }
};

if (typeof window !== 'undefined') {
  window.planner = planner;
}
