/**
 * TwoDo API Client & Universal Storage Engine
 * Connects to the Python backend when running locally/cloud (Render/Railway),
 * with automatic seamless client-side localStorage fallback when running on Firebase/Netlify or offline.
 */
const isStaticHosting = typeof window !== 'undefined' && (
  window.location.hostname.includes('web.app') || 
  window.location.hostname.includes('firebaseapp.com') ||
  window.location.hostname.includes('github.io') ||
  window.location.hostname.includes('netlify.app') ||
  window.location.protocol === 'file:'
);

const api = {
  baseUrl: '',
  serverAvailable: isStaticHosting ? false : null,
  FALLBACK_IMAGE_URL: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  BROKEN_IMAGE_REPLACEMENTS: {
    'photo-1508098682722-e99c43a406b2': 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80',
    'photo-1531415074868-036b107e775a': 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=900&q=80',
    'photo-1579783902614-a3fb3927b675': 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=900&q=80',
    'photo-1528198642977-832168953180': 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80'
  },

  sanitizeImageUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return this.FALLBACK_IMAGE_URL;
    for (const [brokenId, replacement] of Object.entries(this.BROKEN_IMAGE_REPLACEMENTS)) {
      if (raw.includes(brokenId)) return replacement;
    }
    return raw;
  },

  CURATED_DIRECT_URLS_BY_ID: {
    'bne-goma-henson': 'https://www.qagoma.qld.gov.au/exhibition/make-believe-magic-the-worlds-of-the-jim-henson-company',
    'bne-qag-mudskippers': 'https://www.qagoma.qld.gov.au/learn/education-resources/justene-williams-once-we-were-mudskippers/',
    'bne-goma-smokescreen': 'https://www.qagoma.qld.gov.au/exhibition/smokescreen-a-thickness-of-the-air',
    'bne-dracula-qpac': 'https://www.qpac.com.au/whats-on/2026/shakestir-dracula',
    'bne-qso-cinematic': 'https://www.qpac.com.au/whats-on/2027/qso-cinematic',
    'bne-spacey-jane': 'https://www.ticketmaster.com.au/spacey-jane-heading-back-down-under-australian-tour-two-show-pass-brisbane-26-11-2026/event/130064ABC3216163',
    'bne-melt-festival-powerhouse': 'https://brisbanepowerhouse.org/melt-unveils-biggest-ever-program-for-2026/',
    'deep-30d-31-qagoma-up-late:-twilight-': 'https://www.qagoma.qld.gov.au/whats-on',
    'bcc-bcc-outdoor-cinema-riverbank-m': 'https://www.brisbane.qld.gov.au/about-council/your-brisbane/things-to-do-and-see/budget-friendly/free-outdoor-movies-in-brisbane-parks',
    'special-blue-room-cinebar-rosalie': 'https://www.cinebar.com.au/sites/Cinebar-Rosalie-Village/0001',
    'special-la-boite-macbeth': 'https://laboite.com.au/',
    'special-brisstyle-ceramic-makers-market-clayfield': 'https://www.brisstyle.com.au/ceramic-makers-market-2/',
    'special-country-day-party-wonderland': 'https://www.fatsoma.com/e/whdk2a98/country-day-party-brisbane-sold-out',
    'special-pollinator-celebration-ipswich': 'https://events.humanitix.com/pollinator-celebration',
    'special-flagstone-flavour-sounds': 'https://www.trybooking.com/au/event/1598131',
    'special-qpsr-steam-railway-kilrie': 'https://qpsr.org/events/',
    'special-peony-market-day-pocoposy': 'https://pocoposy.com.au/pages/peony-market-day',
    'special-orion-sounds-of-90s-pop': 'https://orionhotel.com.au/whats-on/',
    'special-aw-collectibles-gold-coast': 'https://www.awcollectibles.com.au/',
    'special-rlwc26-final-suncorp': 'https://suncorpstadium.com.au/whats-on',
    'special-qld-ballet-nutcracker-qpac': 'https://www.qpac.com.au/whats-on/2026/queensland-ballet-the-nutcracker',
    'special-gflip-entertainment-centre': 'https://www.brisent.com.au/events/',
    'special-crowded-house-brisbane': 'https://www.brisent.com.au/events/',
    'special-matt-corby-fortitude': 'https://www.frontiertouring.com/mattcorby',
    'sport-play-new-farm-parkrun': 'https://www.parkrun.com.au/newfarm/',
    'sport-play-south-bank-parkrun': 'https://www.parkrun.com.au/southbank/',
    'sport-play-spring-hill-baths-2-summer-dips': 'https://springhillbaths.com.au/',
    'sport-play-free-council-pickleball-courts': 'https://www.brisbane.qld.gov.au/about-council/your-brisbane/things-to-do-and-see/health-and-fitness/10-unique-sports-to-try-in-brisbane-including-pickleball',
    'sport-play-gap-creek-reserve-mountain-biking': 'https://www.brisbane.qld.gov.au/parks-and-recreation',
    'sport-play-brisbane-city-council-active-healthy-move-well-b': 'https://www.brisbane.qld.gov.au/events-arts-and-culture/what-s-on-in-brisbane',
    'live-council-182353296': 'https://www.museumofbrisbane.com.au/whats-on/precious/'
  },

  sanitizeSourceUrl(url, ev = null) {
    const raw = String(url || '').trim();
    const evId = String((ev && ev.id) || '').trim();
    const titleLower = String((ev && ev.title) || '').trim().toLowerCase();

    if (evId && this.CURATED_DIRECT_URLS_BY_ID[evId]) {
      return this.CURATED_DIRECT_URLS_BY_ID[evId];
    }
    if (titleLower.includes('boxing day races') && raw.includes('brc.com.au')) {
      return 'https://www.brc.com.au/event/members-mile-day/';
    }

    const lower = raw.toLowerCase();
    // Legacy BCC Trumba embed URLs 301-redirect to BCC homepage & drop eventid; route directly to the exact event on Trumba
    if (lower.includes('brisbane.qld.gov.au/trumba') || lower.includes('trumbaembed=')) {
      let decoded = raw;
      try { decoded = decodeURIComponent(raw); } catch (e) {}
      const m = decoded.match(/eventid=(\d+)/i);
      if (m) {
        return `https://www.trumba.com/calendars/brisbane-city-council?eventid=${m[1]}`;
      }
    }

    const norm = raw.replace(/\/+$/, '').toLowerCase();
    const hostUpgrades = {
      'https://www.brisbaneheat.com.au': 'https://www.brisbaneheat.com.au/matches',
      'https://brisbaneheat.com.au': 'https://www.brisbaneheat.com.au/matches',
      'https://www.brisbanebullets.com.au': 'https://www.brisbanebullets.com.au/schedule',
      'https://brisbanebullets.com.au': 'https://www.brisbanebullets.com.au/schedule',
      'https://www.brisbaneroar.com.au': 'https://brisbaneroar.com.au/matches/',
      'https://brisbaneroar.com.au': 'https://brisbaneroar.com.au/matches/',
      'https://www.aleagues.com.au': 'https://aleagues.com.au/matches/a-league-men/',
      'https://aleagues.com.au': 'https://aleagues.com.au/matches/a-league-men/',
      'https://brisbanebandits.com.au': 'https://brisbanebandits.com.au/schedule/',
      'https://www.brisbanebandits.com.au': 'https://brisbanebandits.com.au/schedule/',
      'https://www.brc.com.au': 'https://www.brc.com.au/racing-trials-and-jumpouts-calendar/',
      'https://brc.com.au': 'https://www.brc.com.au/racing-trials-and-jumpouts-calendar/',
      'https://www.qldcricket.com.au': 'https://www.qldcricket.com.au/matches',
      'https://thegabba.com.au': 'https://thegabba.com.au/whats-on',
      'https://reds.rugby': 'https://reds.rugby/super-rugby/super-rugby-draw',
      'https://www.brisent.com.au': 'https://www.brisent.com.au/events/',
      'https://www.brisent.com.au/event-calendar': 'https://www.brisent.com.au/events/',
      'https://blueroomcinebar.com': 'https://www.cinebar.com.au/sites/Cinebar-Rosalie-Village/0001',
      'https://laboite.com.au/whats-on': 'https://laboite.com.au/',
      'https://www.brisbane.qld.gov.au/whats-on-in-brisbane': 'https://www.brisbane.qld.gov.au/events-arts-and-culture/what-s-on-in-brisbane'
    };
    if (hostUpgrades[norm]) return hostUpgrades[norm];
    return raw;
  },

  matchWords(text, keywords) {
    if (!text || !Array.isArray(keywords) || keywords.length === 0) return false;
    const s = String(text).toLowerCase();
    return keywords.some(kw => {
      const k = String(kw || '').toLowerCase().trim();
      if (!k) return false;
      const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|[^a-z0-9])${esc}s?(?=$|[^a-z0-9])`, 'i');
      return re.test(s);
    });
  },

  onImgError(img) {
    if (!img) return;
    img.onerror = null;
    if (img.src !== this.FALLBACK_IMAGE_URL) {
      img.src = this.FALLBACK_IMAGE_URL;
    }
  },

  async safeFetch(url, options = {}) {
    if (this.serverAvailable === false) {
      throw new Error('Server not available (static hosting)');
    }
    const timeoutMs = options.timeout || 2500;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json') && !contentType.includes('text/calendar')) {
        throw new Error('Non-JSON response received');
      }

      return res;
    } catch (err) {
      clearTimeout(timeoutId);
      this.serverAvailable = false;
      throw err;
    }
  },

  // ---------------------------------------------------------------------------
  // PROFILE API
  // ---------------------------------------------------------------------------
  async getProfile() {
    if (this.serverAvailable === false) {
      const saved = localStorage.getItem('twodo_profile');
      if (saved) {
        try { return JSON.parse(saved); } catch (err) {}
      }
      return {
        user1_name: localStorage.getItem('twodo_user_name') || 'You',
        user2_name: 'Partner',
        default_city: 'Brisbane',
        current_city: 'Brisbane',
        api_keys_json: '{}'
      };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/profile`);
      this.serverAvailable = true;
      const data = await res.json();
      localStorage.setItem('twodo_profile', JSON.stringify(data));
      return data;
    } catch (e) {
      this.serverAvailable = false;
      const saved = localStorage.getItem('twodo_profile');
      if (saved) {
        try { return JSON.parse(saved); } catch (err) {}
      }
      return {
        user1_name: localStorage.getItem('twodo_user_name') || 'You',
        user2_name: 'Partner',
        default_city: 'Brisbane',
        current_city: 'Brisbane',
        api_keys_json: '{}'
      };
    }
  },

  async updateProfile(data) {
    localStorage.setItem('twodo_profile', JSON.stringify(data));
    if (this.serverAvailable === false) {
      return data;
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const resJson = await res.json();
      return resJson?.profile || resJson || data;
    } catch (e) {
      this.serverAvailable = false;
      return data;
    }
  },

  // ---------------------------------------------------------------------------
  // EVENTS API (WITH CLIENT-SIDE INTELLIGENT FILTERING FALLBACK)
  // ---------------------------------------------------------------------------
  async getEvents(params = {}) {
    if (this.serverAvailable === false) {
      return this.getLocalEnrichedEvents(params);
    }

    const qs = new URLSearchParams();
    if (params.city) qs.append('city', params.city);
    if (params.category && params.category !== 'All') {
      const catVal = Array.isArray(params.category) ? params.category.filter(c => c && c !== 'All').join(',') : params.category;
      if (catVal && catVal !== 'All') qs.append('category', catVal);
    }
    if (params.search) qs.append('search', params.search);
    if (params.filter && params.filter !== 'all') qs.append('filter', params.filter);
    if (params.date_range && params.date_range !== 'all') qs.append('date_range', params.date_range);
    if (params.custom_start) qs.append('custom_start', params.custom_start);
    if (params.custom_end) qs.append('custom_end', params.custom_end);
    if (params.suburb && params.suburb !== 'All') {
      const subVal = Array.isArray(params.suburb) ? params.suburb.filter(s => s && s !== 'All').join(',') : params.suburb;
      if (subVal && subVal !== 'All') qs.append('suburb', subVal);
    }
    if (params.vibe && params.vibe !== 'All') {
      const vibeVal = Array.isArray(params.vibe) ? params.vibe.filter(v => v && v !== 'All').join(',') : params.vibe;
      if (vibeVal && vibeVal !== 'All') qs.append('vibe', vibeVal);
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/events?${qs.toString()}`);
      this.serverAvailable = true;
      const data = await res.json();
      if (data && Array.isArray(data.events)) {
        if (params.feed_mode === 'anytime') {
          data.events = data.events.filter(ev => Boolean(ev.ongoing));
        } else if (params.feed_mode === 'special') {
          data.events = data.events.filter(ev => !ev.ongoing);
        }
        if (params.intent && params.intent !== 'all') {
          data.events = data.events.filter(ev => this.matchEventIntent(ev, params.intent, params.sub_intent || 'all'));
        }
        return data;
      }
      throw new Error('Invalid events payload');
    } catch (e) {
      // Seamlessly fall back to client-side catalog & localStorage engine
      this.serverAvailable = false;
      return this.getLocalEnrichedEvents(params);
    }
  },

  /** Local YYYY-MM-DD for today (Brisbane / device time, not UTC). */
  todayYMD() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  /** Parse 12h/24h clock token into total minutes since midnight (0..1439). */
  parseClockToMinutes(hrStr, minStr, ampmStr) {
    let hr = parseInt(hrStr, 10);
    const min = minStr ? parseInt(minStr, 10) : 0;
    const ap = String(ampmStr || '').toLowerCase();
    if (isNaN(hr) || isNaN(min) || hr > 23 || min > 59) return null;
    if (ap === 'pm' && hr < 12) hr += 12;
    if (ap === 'am' && hr === 12) hr = 0;
    return hr * 60 + min;
  },

  /** Extract explicit range end or latest session start minutes from free-form time_str. */
  parseTimeStrEnding(timeStr) {
    const raw = String(timeStr || '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&ndash;/gi, '–')
      .replace(/&mdash;/gi, '—')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim();
    if (!raw) return null;

    if (/[–—\-to]+\s*late\b/i.test(raw)) {
      return { type: 'range_end', mins: 23 * 60 + 59, isLate: true };
    }

    const rangeRe = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:[–—\-]|\bto\b)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/ig;
    let maxRangeEnd = null;
    let m;
    while ((m = rangeRe.exec(raw)) !== null) {
      const endMins = this.parseClockToMinutes(m[4], m[5], m[6]);
      if (endMins === null) continue;
      const startAp = m[3] || m[6];
      const startMins = this.parseClockToMinutes(m[1], m[2], startAp);
      const crossesMidnight = startMins !== null && endMins < startMins && String(m[6]).toLowerCase() === 'am';
      const adjustedEnd = crossesMidnight ? endMins + 1440 : endMins;
      if (maxRangeEnd === null || adjustedEnd > maxRangeEnd) {
        maxRangeEnd = adjustedEnd;
      }
    }
    if (maxRangeEnd !== null) {
      return { type: 'range_end', mins: maxRangeEnd, isLate: false };
    }

    const singleRe = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/ig;
    let maxStart = null;
    while ((m = singleRe.exec(raw)) !== null) {
      const mins = this.parseClockToMinutes(m[1], m[2], m[3]);
      if (mins !== null && (maxStart === null || mins > maxStart)) {
        maxStart = mins;
      }
    }
    if (maxStart !== null) {
      return { type: 'latest_start', mins: maxStart };
    }

    // Fallback for 24h single times like "Today at 14:00"
    const clock24Re = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
    while ((m = clock24Re.exec(raw)) !== null) {
      const mins = Number(m[1]) * 60 + Number(m[2]);
      if (maxStart === null || mins > maxStart) maxStart = mins;
    }
    if (maxStart !== null) {
      return { type: 'latest_start', mins: maxStart };
    }
    return null;
  },

  /**
   * Compute exact local epoch ms after which a dated event should drop from live Discover listings.
   * Single-time events (e.g. 10:00 AM) expire immediately once their start time passes;
   * explicit multi-hour range events (e.g. 10:00 AM - 5:00 PM) expire at their range end.
   */
  getEventEndTimestamp(ev) {
    if (!ev || ev.ongoing) return null;
    const sm = String(ev.start_date || '').match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    const em = String(ev.end_date || '').match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!sm && !em) return null;

    const startYmd = sm ? `${sm[1]}-${sm[2]}-${sm[3]}` : null;
    const endYmd = em ? `${em[1]}-${em[2]}-${em[3]}` : startYmd;
    const [ey, emon, eday] = endYmd.split('-').map(Number);
    const endDayMidnight = new Date(ey, emon - 1, eday, 0, 0, 0, 0).getTime();

    if (startYmd && endYmd > startYmd) {
      if (em && em[4] && `${em[4]}:${em[5]}` !== '00:00') {
        return endDayMidnight + (Number(em[4]) * 60 + Number(em[5])) * 60000;
      }
      return endDayMidnight + 23 * 3600000 + 59 * 60000 + 59000;
    }

    const parsedTime = this.parseTimeStrEnding(ev.time_str);
    if (parsedTime && parsedTime.type === 'range_end') {
      return endDayMidnight + parsedTime.mins * 60000;
    }

    if (parsedTime && parsedTime.type === 'latest_start') {
      return endDayMidnight + parsedTime.mins * 60000;
    }

    const startMins = (sm && sm[4]) ? (Number(sm[4]) * 60 + Number(sm[5])) : null;
    if (startMins !== null && startMins > 0) {
      return endDayMidnight + startMins * 60000;
    }

    const endFieldMins = (em && em[4]) ? (Number(em[4]) * 60 + Number(em[5])) : null;
    if (endFieldMins !== null && endFieldMins > 0) {
      return endDayMidnight + endFieldMins * 60000;
    }

    return endDayMidnight + 23 * 3600000 + 59 * 60000 + 59000;
  },

  /** True when a dated event's live time has passed (ongoing venues never expire). */
  isPastEvent(ev, nowDate = new Date()) {
    const endTs = this.getEventEndTimestamp(ev);
    if (endTs === null) return false;
    return nowDate.getTime() >= endTs;
  },

  /** Validates that an event has a genuine external website/ticket URL (never a generic Google/Reddit search query). */
  hasValidSourceUrl(ev) {
    if (!ev) return false;
    const u = String(ev.source_url || '').trim().toLowerCase();
    if (!u.startsWith('http://') && !u.startsWith('https://')) return false;
    if (
      u.includes('google.com/search') ||
      u.includes('google.com.au/search') ||
      u.includes('reddit.com/r/brisbane/search') ||
      u.includes('example.com')
    ) {
      return false;
    }
    return true;
  },

  /**
   * Returns normalized lowercase tags array for consistent tag/filter matching.
   */
  getEventTags(ev) {
    if (!ev || !ev.tags) return [];
    const arr = Array.isArray(ev.tags) ? ev.tags : [ev.tags];
    return arr.map(t => String(t || '').trim().toLowerCase()).filter(Boolean);
  },

  isFreeEvent(ev) {
    if (!ev) return false;
    const priceLower = String(ev.price_str || ev.price || '').trim().toLowerCase();
    const tags = this.getEventTags(ev);
    if (/^(free|free entry|free event|\$0)\b/.test(priceLower) || priceLower.includes('free entry')) return true;
    if (priceLower.includes('free') && !priceLower.includes('trial') && !/\$\d/.test(priceLower)) return true;
    return tags.some(t => ['free', 'free entry', 'free event'].includes(t));
  },

  isBudgetOrFreeEvent(ev) {
    if (!ev) return false;
    if (this.isFreeEvent(ev)) return true;
    const priceLower = String(ev.price_str || ev.price || '').toLowerCase();
    const m = priceLower.match(/\$(\d+)/);
    const minDollar = m ? parseInt(m[1], 10) : null;
    const tags = this.getEventTags(ev);
    if (priceLower === '$' || (minDollar !== null && minDollar <= 30)) return true;
    return tags.some(t => ['budget', 'budget friendly', 'cheap'].includes(t));
  },

  isLateNightEvent(ev) {
    if (!ev) return false;
    const tags = this.getEventTags(ev);
    if (tags.some(t => ['late night', 'late-night', 'night event', 'late night desserts'].includes(t))) return true;
    const timeText = `${ev.time_str || ''} ${ev.start_date || ''}`;
    if (/\b(20|21|22|23):\d{2}\b|\b(8|9|10|11)(:\d{2})?\s*pm\b|\bpast 8pm\b/i.test(timeText)) return true;
    return this.matchWords(`${ev.title || ''} ${tags.join(' ')}`, ['speakeasy', 'cocktail lounge', 'whisky den', 'piano lounge']);
  },

  /**
   * Purposeful Intent & Sub-Intent Classifier shared across Discover, Swiper, and the 15s Date Concierge.
   * Aligns strictly with event category badges & structured tags so cards never appear under mismatched labels.
   */
  matchEventIntent(ev, intent = 'all', subIntent = 'all') {
    if (!ev || !intent || intent === 'all') return true;
    const sub = subIntent || 'all';
    const tagList = this.getEventTags(ev);
    const tagsStr = tagList.join(' ');
    const cat = String(ev.category || '').trim().toLowerCase();
    const core = `${ev.title || ''} ${ev.category || ''} ${tagsStr} ${ev.source || ''} ${ev.vibe || ''}`.toLowerCase();
    const locStr = `${ev.location || ''} ${ev.location_name || ''} ${ev.area || ''} ${ev.suburb || ''}`.toLowerCase();
    const t = `${core} ${locStr} ${ev.description || ''} ${ev.price_str || ev.price || ''} ${ev.time_str || ''}`.toLowerCase();
    const hasAny = (keywords) => this.matchWords(t, keywords);
    const hasCore = (keywords) => this.matchWords(core, keywords);
    const hasTag = (keywords) => tagList.some(tg => keywords.includes(tg));

    // --- SPECIAL EVENTS (1-to-1 aligned with card category badges) ---
    if (intent === 'special_music') {
      if (cat !== 'music & concerts') return false;
      if (sub === 'candlelight') return hasAny(['candlelight', 'symphony', 'classical', 'orchestra', 'brass', 'chamber']);
      if (sub === 'arena_outdoor') return hasAny(['suncorp', 'riverstage', 'entertainment centre', 'boondall', 'outdoor', 'open air', 'stadium', 'amphitheatre', 'the gabba', 'cbus super stadium', 'people first stadium', 'eatons hill']);
      if (sub === 'club_theatre') return hasAny(['fortitude music hall', 'tivoli', 'triffid', 'princess theatre', 'powerhouse', 'qpac', 'jazz club', 'saloon', 'basement', 'zoo', 'brightside', 'crowbar', 'lefty', 'felons', 'miami marketta', 'hota', 'nightquarter', 'soundgarden', 'lyric']);
      return true;
    }

    if (intent === 'special_sports') {
      if (cat !== 'sports & active') return false;
      const sportText = `${ev.title || ''} ${locStr} ${ev.source || ''} ${tagsStr}`.toLowerCase();
      const hasSport = (kws) => this.matchWords(sportText, kws);
      if (sub === 'cricket') {
        if (hasSport(['baseball', 'bandits', 'abl'])) return false;
        return hasSport(['brisbane heat', 'bbl', 'wbbl', 't20', 't20i', 'sheffield', 'bulls', 'cricket', 'gabba']);
      }
      if (sub === 'basketball') return hasSport(['bullets', 'nbl', 'basketball']);
      if (sub === 'football_rugby') return hasSport(['roar', 'a-league', 'reds', 'super rugby', 'rugby', 'rlwc26', 'nrl', 'afl', 'football', 'soccer', 'suncorp']);
      if (sub === 'racing_tennis') return hasSport(['raceday', 'races', 'racecourse', 'eagle farm', 'doomben', 'tennis', 'brisbane international', 'bandits', 'baseball', 'abl']);
      return true;
    }

    if (intent === 'special_shows') {
      if (cat !== 'comedy & shows') return false;
      if (sub === 'theatre_ballet') return hasAny(['theatre', 'musical', 'ballet', 'opera', 'qpac', 'dracula', 'macbeth', 'nutcracker', 'six', 'la boite', 'maestro', 'studio sessions']);
      if (sub === 'comedy') return hasAny(['comedy', 'gala', 'stand-up', 'standup', 'des bishop', 'good chat', 'sit down']);
      if (sub === 'cinema_movies' || sub === 'comedy_cinema') return hasAny(['cinema', 'movie', 'film', 'palace', 'dendy', 'cinebar', 'moonlight', 'flicks', 'screen']);
      return true;
    }

    if (intent === 'special_festivals') {
      if (cat !== 'arts & culture') return false;
      if (sub === 'exhibitions') return hasAny(['exhibition', 'gallery', 'museum', 'goma', 'qagoma', 'art', 'photography', 'sculpture', 'display', 'precious', 'craft', 'painting', 'pottery']);
      if (sub === 'film_screenings') return hasAny(['film', 'movie', 'cinema', 'screening', 'documentary']);
      if (sub === 'festivals_tours') return hasAny(['festival', 'tour', 'talk', 'workshop', 'heritage', 'history', 'club', 'up late', 'working bee', 'social', 'cultural', 'sunset', 'community']);
      return true;
    }

    if (intent === 'special_outdoors') {
      if (!['outdoor & adventure', 'sightseeing & nature'].includes(cat)) return false;
      if (sub === 'nature') return cat === 'sightseeing & nature' || hasAny(['walk', 'trail', 'parkrun', 'garden', 'nature', 'pollinator', 'bird', 'koala', 'botanic', 'train', 'heritage', 'bush', 'wildlife', 'plant', 'park']);
      if (sub === 'adventure') return hasAny(['kayak', 'canoe', 'paddle', 'abseil', 'climb', 'bmx', 'bike', 'cycling', 'cycle', 'camp', 'open day', '4wd', 'stunt', 'archery', 'sail', 'swim', 'aqua', 'surf', 'run', 'skate', 'scooter', 'roller', 'bowling', 'bowls', 'soccer', 'basketball', 'tennis', 'pickleball', 'martial', 'box', 'hike']);
      if (sub === 'fitness') return hasAny(['yoga', 'tai chi', 'qigong', 'pilates', 'zumba', 'dance', 'dancing', 'fitness', 'aerobics', 'exercise', 'workout', 'gym', 'meditation', 'breathwork', 'stretching', 'strength', 'balance', 'ballet']);
      return true;
    }

    if (intent === 'special_markets') {
      return cat === 'markets & pop-ups';
    }

    // --- ANYTIME EVENTS (1-to-1 aligned with card category badges) ---
    const ANYTIME_CATEGORY_MAP = {
      anytime_food: ['food & drink'],
      anytime_date_night: ['date night specials'],
      anytime_sports: ['sports & active'],
      anytime_sightseeing: ['sightseeing & nature'],
      anytime_arts: ['arts & culture'],
      anytime_outdoor: ['outdoor & adventure'],
      anytime_markets: ['markets & pop-ups'],
      anytime_music: ['music & concerts'],
      anytime_shows: ['comedy & shows'],
      anytime_workshops: ['workshops & classes']
    };
    if (ANYTIME_CATEGORY_MAP[intent]) {
      return ANYTIME_CATEGORY_MAP[intent].includes(cat);
    }

    // --- CONCIERGE & SPOTLIGHT INTENTS ---
    if (intent === 'eat_drink') {
      const isDiningSpecial = cat === 'date night specials'
        && hasCore(['restaurant', 'dining', 'bar', 'wine', 'whisky', 'whiskey', 'cocktail', 'rooftop', 'speakeasy', 'italian', 'japanese', 'izakaya', 'thai', 'greek', 'french', 'mexican', 'nikkei', 'bistro', 'sushi', 'tapas', 'gelato', 'dessert', 'patisserie', 'cafe', 'coffee', 'lounge', 'lobster', 'pasta', 'terrace', 'saloon', 'cellar', 'fireplace', 'romantic date dining'])
        && !hasCore(['arcade', 'pinball', 'bathhouse', 'onsen', 'planetarium', 'mini golf', 'putt putt']);
      const isFoodMarket = cat === 'markets & pop-ups' && hasCore(['eat street', 'farmers', 'feast', 'street food', 'food', 'gourmet', 'marketta']);
      const isEat = cat === 'food & drink' || cat === 'nightlife & bars' || isDiningSpecial || isFoodMarket;
      if (!isEat) return false;
      if (sub === 'dinner') return hasCore(['restaurant', 'dining', 'dinner', 'bistro', 'steak', 'italian', 'japanese', 'thai', 'greek', 'french', 'mexican', 'nikkei', 'izakaya', 'pasta', 'fine dining', 'degustation', 'wine bar', 'tapas', 'sashimi', 'trattoria', 'fireplace', 'romantic date dining']) || (!hasCore(['cafe', 'bakery', 'coffee', 'gelato', 'market']) && hasAny(['dinner', 'fine dining', 'degustation', 'three-course', 'set menu']));
      if (sub === 'drinks') return hasCore(['bar', 'rooftop', 'rooftops', 'cocktail', 'cocktails', 'wine', 'brewery', 'speakeasy', 'whisky', 'whiskey', 'gin', 'pub', 'cellar', 'drinks', 'saloon', 'lounge', 'spritz', 'poolside']) || hasAny(['cocktail', 'speakeasy', 'wine bar', 'whisky', 'brewery', 'sunset drinks']);
      if (sub === 'brunch') return hasCore(['cafe', 'bakery', 'bakeries', 'coffee', 'brunch', 'croissant', 'breakfast', 'pastry', 'pastries', 'patisserie', 'matcha', 'tea', 'sourdough']) || hasAny(['cafe', 'bakery', 'croissant', 'brunch', 'breakfast', 'coffee']);
      if (sub === 'casual') return cat === 'markets & pop-ups' || hasCore(['casual', 'cheap eats', 'street food', 'burger', 'pizza', 'ramen', 'dumpling', 'hotpot', 'taco', 'eat street', 'food truck', 'lobster rolls', 'markets']) || this.isBudgetOrFreeEvent(ev);
      if (sub === 'dessert') return hasCore(['dessert', 'desserts', 'gelato', 'ice cream', 'chocolate', 'sweet', 'bingsu', 'cookie', 'crepe', 'souffle', 'cake', 'choc tops']) || hasAny(['gelato', 'dessert', 'ice cream', 'chocolate', 'bingsu', 'patisserie', 'sweet treat']);
      return true;
    }

    if (intent === 'activity') {
      const isSpecialActivity = cat === 'date night specials' && hasCore(['arcade', 'pinball', 'board game', 'planetarium', 'stargazing', 'bathhouse', 'onsen', 'sauna', 'spa', 'mini golf', 'putt putt', 'cinema', 'piano lounge', 'jazz', 'live music', 'wine & slider']);
      const isAct = ['sports & active', 'arts & culture', 'workshops & classes', 'comedy & shows', 'music & concerts'].includes(cat) || isSpecialActivity;
      if (!isAct) return false;
      if (sub === 'games') return hasCore(['arcade', 'pinball', 'mini golf', 'putt', 'bowling', 'ten-pin', 'escape', 'axe', 'darts', 'billiards', 'karaoke', 'board game', 'co-op', 'trivia', 'laser', 'vr', 'kart']);
      if (sub === 'cinema') return hasCore(['cinema', 'movie', 'film', 'palace', 'dendy', 'cinebar', 'regal twin']);
      if (sub === 'creative') return cat === 'workshops & classes' || hasCore(['pottery', 'clay', 'ceramic', 'paint', 'wheel', 'class', 'workshop', 'mosaic', 'cooking', 'candle', 'tufting', 'florist', 'terrarium', 'portrait']);
      if (sub === 'active') return cat === 'sports & active' || hasCore(['mini golf', 'putt', 'pickleball', 'padel', 'tennis', 'squash', 'climb', 'bouldering', 'kayak', 'social sports', 'driving range', 'ice skating', 'barefoot bowls', 'badminton', 'beach volleyball', 'axe throwing']);
      if (sub === 'culture') return (['arts & culture', 'comedy & shows', 'music & concerts'].includes(cat) && !hasCore(['pottery', 'clay', 'ceramic', 'paint', 'mosaic', 'wheel', 'film', 'cinema'])) || hasCore(['gallery', 'museum', 'qagoma', 'planetarium', 'comedy', 'tivoli', 'triffid', 'jazz', 'piano']);
      if (sub === 'wellness') return hasCore(['bathhouse', 'onsen', 'sauna', 'spa', 'soak', 'float', 'massage', 'wellness', 'yoga', 'pilates', 'meditation', 'thermal']);
      return true;
    }

    if (intent === 'whats_on') {
      const isLive = !ev.ongoing || ['music & concerts', 'comedy & shows', 'markets & pop-ups'].includes(cat);
      if (!isLive) return false;
      if (sub === 'dated_only') return !ev.ongoing;
      if (sub === 'shows') return cat === 'comedy & shows';
      if (sub === 'music') return cat === 'music & concerts';
      if (sub === 'sports_live') return !ev.ongoing && cat === 'sports & active';
      if (sub === 'markets') return cat === 'markets & pop-ups';
      return true;
    }

    if (intent === 'outdoors') {
      const isOut = ['sightseeing & nature', 'outdoor & adventure'].includes(cat);
      if (!isOut) return false;
      if (sub === 'picnic') return hasAny(['lookout', 'picnic', 'sunset', 'cliffs', 'botanic', 'garden', 'lawn', 'riverwalk', 'citycat', 'ferry', 'river', 'panorama', 'koala', 'rose']);
      if (sub === 'walks') return hasAny(['walk', 'hike', 'trail', 'waterfall', 'national park', 'forest', 'summit', 'gorge', 'mount', 'mt', 'circuit', 'park']);
      if (sub === 'water') return hasAny(['beach', 'island', 'moreton', 'stradbroke', 'bayside', 'manly', 'redcliffe', 'sandgate', 'kayak', 'river', 'swim', 'lagoon', 'creek', 'cruise', 'noosa', 'mooloolaba']);
      if (sub === 'daytrip') return hasAny(['day trip', 'day trips', 'hinterland', 'tamborine', 'maleny', 'montville', 'noosa', 'gold coast', 'sunshine coast', 'moreton', 'stradbroke', 'scenic rim', 'winery', 'retreat', 'ipswich', 'farm']);
      return true;
    }

    if (intent === 'low_key') {
      const isFreeBudget = this.isBudgetOrFreeEvent(ev);
      const isIndoor = hasTag(['indoor', 'air conditioned', 'air-con', 'stay-in']) || ['comedy & shows', 'workshops & classes'].includes(cat);
      const isLateNight = this.isLateNightEvent(ev);
      const isStayIn = hasTag(['stay-in', 'at home', 'at-home']) || hasCore(['stay-in', 'at home']);
      if (!(isFreeBudget || isIndoor || isLateNight || isStayIn)) return false;
      if (sub === 'free_budget') return isFreeBudget;
      if (sub === 'indoor') return isIndoor;
      if (sub === 'late_night') return isLateNight;
      if (sub === 'stay_in') return isStayIn;
      return true;
    }

    return true;
  },

  /** Purges legacy synthetic `deep-scan-*`, numbered `#123` filler, or search-link items from localStorage. */
  purgeLegacySyntheticCustomEvents() {
    try {
      const raw = localStorage.getItem('twodo_custom_events');
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      const cleaned = list.filter(ev => {
        if (!ev || !ev.title) return false;
        const idStr = String(ev.id || '');
        if (idStr.startsWith('deep-scan-')) return false;
        if (/#\d+/.test(ev.title)) return false;
        // User-added custom ideas (is_custom === 1) are allowed if they added a link or explicitly created it,
        // but any auto-scraped item without a valid source URL is purged.
        if (!ev.is_custom && !this.hasValidSourceUrl(ev)) return false;
        return true;
      });
      if (cleaned.length !== list.length) {
        localStorage.setItem('twodo_custom_events', JSON.stringify(cleaned));
      }
    } catch (e) {}
  },

  getLocalEnrichedEvents(params = {}) {
    this.purgeLegacySyntheticCustomEvents();

    const rawSeeds = (typeof PRELOADED_EVENTS !== 'undefined' && Array.isArray(PRELOADED_EVENTS)) 
      ? PRELOADED_EVENTS 
      : [];

    // Load any daily live-pulled events
    let dailyLiveEvents = [];
    try {
      dailyLiveEvents = (typeof window !== 'undefined' && Array.isArray(window.LIVE_FEED_EVENTS))
        ? window.LIVE_FEED_EVENTS
        : JSON.parse(localStorage.getItem('twodo_daily_live_events') || '[]');
    } catch (e) {}

    // Load any custom added events
    let customEvents = [];
    try {
      customEvents = JSON.parse(localStorage.getItem('twodo_custom_events') || '[]');
    } catch (e) {}

    const fbCustoms = (typeof firebaseService !== 'undefined' && firebaseService.customEvents) ? firebaseService.customEvents : [];
    const allEventsRaw = [...fbCustoms, ...customEvents, ...dailyLiveEvents, ...rawSeeds];

    // Load couple profile & identity
    const profile = (typeof firebaseService !== 'undefined' && firebaseService.profile)
      ? firebaseService.profile
      : JSON.parse(localStorage.getItem('twodo_profile') || '{"user1_name":"Emma","user2_name":"Jordan"}');
    
    const isSolo = (typeof firebaseService !== 'undefined') 
      ? firebaseService.isSolo 
      : (localStorage.getItem('twodo_user_profile') ? JSON.parse(localStorage.getItem('twodo_user_profile'))?.couple_id == null : false);

    const activeSoloName = (typeof firebaseService !== 'undefined' && firebaseService.userProfile?.name)
      ? firebaseService.userProfile.name
      : (localStorage.getItem('twodo_user_name') || 'You');

    const u1 = isSolo ? activeSoloName : (profile.user1_name || (window.app && app.profile?.user1_name) || 'Emma');
    const u2 = isSolo ? 'Partner' : (profile.user2_name || (window.app && app.profile?.user2_name) || 'Jordan');

    // Load votes & notes (merge Firebase real-time votes with local storage)
    let votes = {};
    let notes = {};
    try {
      votes = JSON.parse(localStorage.getItem('twodo_votes') || '{}');
      notes = JSON.parse(localStorage.getItem('twodo_notes') || '{}');
    } catch (e) {}
    if (typeof firebaseService !== 'undefined' && firebaseService.votesMap) {
      votes = { ...votes, ...firebaseService.votesMap };
    }
    if (typeof firebaseService !== 'undefined' && firebaseService.notesMap) {
      notes = { ...notes, ...firebaseService.notesMap };
    }

    // Title normalizer for deduplication & vote inheritance
    const norm = t => (t || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();

    // Case-insensitive / trimmed voter lookup so "Emma" vs "emma " never misses a vote,
    // and NEVER cross-contaminates u1 with u2!
    const getVoteForUser = (map, evId, userName) => {
      if (!userName) return undefined;
      const exact = map[`${evId}_${userName}`];
      if (exact !== undefined) return exact;
      const trimmed = userName.trim();
      if (map[`${evId}_${trimmed}`] !== undefined) return map[`${evId}_${trimmed}`];
      const prefix = `${evId}_`;
      const targetLower = trimmed.toLowerCase();
      for (const k of Object.keys(map)) {
        if (k.startsWith(prefix) && k.slice(prefix.length).trim().toLowerCase() === targetLower) {
          return map[k];
        }
      }
      return undefined;
    };

    // Map votes and notes by normalized title so aliases and duplicates share their votes!
    const votesByNormTitle = {};
    const notesByNormTitle = {};

    for (const raw of allEventsRaw) {
      if (!raw || !raw.title || !raw.id) continue;
      const key = norm(raw.title);
      if (!key) continue;

      const v_u1 = getVoteForUser(votes, raw.id, u1);
      const v_u2 = isSolo ? undefined : getVoteForUser(votes, raw.id, u2);
      const v_solo = getVoteForUser(votes, raw.id, activeSoloName);

      if (v_u1 && !votesByNormTitle[`${key}_${u1}`]) votesByNormTitle[`${key}_${u1}`] = v_u1;
      if (v_u2 && !votesByNormTitle[`${key}_${u2}`]) votesByNormTitle[`${key}_${u2}`] = v_u2;
      if (v_solo && !votesByNormTitle[`${key}_solo`]) votesByNormTitle[`${key}_solo`] = v_solo;
    }

    // Deduplicate all events: each unique activity appears AT MOST ONCE
    const allEvents = [];
    const seenTitles = new Set();
    const seenIds = new Set();

    for (const raw of allEventsRaw) {
      if (!raw || !raw.title || !raw.id) continue;
      if (/#\d+/.test(raw.title)) continue;
      // Enforce link requirement: catalog/scraped events must have a real official source_url
      if (!raw.is_custom && !this.hasValidSourceUrl(raw)) continue;
      // Never let a finished session occupy a dedup slot over an active later listing
      if (this.isPastEvent(raw)) continue;
      const normTitle = norm(raw.title);
      const datePart = raw.ongoing ? 'ongoing' : (String(raw.start_date || '').slice(0, 10) || 'undated');
      const key = `${normTitle}_${datePart}`;
      const idKey = String(raw.id);

      if (seenTitles.has(key) || seenIds.has(idKey)) {
        continue; // Skip repeated / duplicate events!
      }
      seenTitles.add(key);
      seenIds.add(idKey);
      allEvents.push(raw);
    }

    // Load planner items
    let planner = [];
    if (typeof firebaseService !== 'undefined' && firebaseService.plannerItems && firebaseService.plannerItems.length > 0) {
      planner = firebaseService.plannerItems;
    } else {
      try {
        planner = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
      } catch (e) {}
    }
    const plannerMap = new Map();
    planner.forEach(p => plannerMap.set(p.event_id, p));

    // Parse categories (support single, array, or comma-separated)
    let selectedCats = [];
    if (params.category && params.category !== 'All') {
      selectedCats = Array.isArray(params.category)
        ? params.category.filter(c => c && c !== 'All')
        : params.category.split(',').map(c => c.trim()).filter(c => c && c !== 'All');
    }

    // Parse suburbs
    let selectedSubs = [];
    if (params.suburb && params.suburb !== 'All') {
      selectedSubs = Array.isArray(params.suburb)
        ? params.suburb.filter(s => s && s !== 'All').map(s => s.toLowerCase())
        : params.suburb.split(',').map(s => s.trim().toLowerCase()).filter(s => s && s !== 'all');
    }

    // Parse vibes
    let selectedVibes = [];
    if (params.vibe && params.vibe !== 'All') {
      selectedVibes = Array.isArray(params.vibe)
        ? params.vibe.filter(v => v && v !== 'All').map(v => v.toLowerCase())
        : params.vibe.split(',').map(v => v.trim().toLowerCase()).filter(v => v && v !== 'all');
    }

    const search = (params.search || '').trim().toLowerCase();
    const dateRange = params.date_range || 'all';
    const filter = params.filter || 'all';

    const results = [];

    for (const raw of allEvents) {
      const ev = { ...raw };
      ev.image_url = this.sanitizeImageUrl(ev.image_url);
      ev.source_url = this.sanitizeSourceUrl(ev.source_url, ev);
      ev.location_name = ev.location_name || ev.location || 'Brisbane';
      ev.location = ev.location || ev.location_name;
      ev.price_str = ev.price_str || ev.price || '$$';
      ev.price = ev.price || ev.price_str;

      // Feed Mode filter: 'anytime' (always-on places) vs 'special' (dated ticketed events/matches/shows)
      if (params.feed_mode === 'anytime' && !ev.ongoing) {
        continue;
      }
      if (params.feed_mode === 'special' && ev.ongoing) {
        continue;
      }

      // Primary Intent + Sub-Intent filter (Eat & Drink, Do an Activity, What's On, Outdoors, Low-Key)
      if (params.intent && params.intent !== 'all') {
        if (!this.matchEventIntent(ev, params.intent, params.sub_intent || 'all')) {
          continue;
        }
      }

      // Category filter (matches exact card category badges & structured aliases)
      if (selectedCats.length > 0) {
        const evCat = String(ev.category || '').trim().toLowerCase();
        const evTags = this.getEventTags(ev);
        const matchesCat = selectedCats.some(sel => {
          const s = String(sel || '').trim().toLowerCase();
          if (evCat === s) return true;
          if (s === 'outdoors & nature') return evCat === 'outdoor & adventure' || evCat === 'sightseeing & nature';
          if (s === 'nightlife & bars') return evCat === 'nightlife & bars' || (evCat === 'date night specials' && this.matchWords(`${ev.title || ''} ${evTags.join(' ')}`, ['bar', 'bars', 'cocktail', 'cocktails', 'rooftop', 'speakeasy', 'whisky', 'whiskey', 'wine', 'saloon', 'lounge']));
          if (s === 'workshops & classes') return evTags.includes('creative workshops');
          return false;
        });
        if (!matchesCat) {
          continue;
        }
      }

      // Suburb / Region filter (word-boundary matching on structured location/area fields)
      if (selectedSubs.length > 0) {
        const evSubLoc = `${ev.suburb || ''} ${ev.area || ''} ${ev.location_name || ''} ${ev.location || ''}`.toLowerCase();
        const evTitleTags = `${ev.title || ''} ${(Array.isArray(ev.tags) ? ev.tags.join(' ') : '')}`.toLowerCase();
        const evLocCombined = `${evSubLoc} ${evTitleTags}`;
        const evArea = (ev.area || '').toLowerCase();

        const SUBURB_ALIASES = {
          'fortitude valley': ['fortitude valley', 'james st', 'james street', 'bowen hills', 'brunswick st', 'chinatown', 'triffid', 'the triffid', 'fortitude music hall', 'tivoli', 'the tivoli', 'netherworld', 'ad astra', 'calile', 'howard smith'],
          'south bank': ['south bank', 'south brisbane', 'qpac', 'qagoma', 'goma', 'fish lane', 'queensland museum', 'cultural precinct', 'brisbane convention'],
          'west end': ['west end', 'highgate hill', 'davies park', 'montague rd', 'boundary st'],
          'brisbane cbd': ['brisbane cbd', 'brisbane city', 'cbd', 'riverfront', 'queen st', 'queen street', 'eagle st', 'eagle street', 'customs house', 'city hall', "queen's wharf", 'queens wharf', 'burnett lane', 'adelaide st', 'george st', 'roma st', 'roma street', 'elizabeth picture', 'museum of brisbane'],
          'new farm': ['new farm', 'teneriffe', 'newstead', 'gasworks', 'powerhouse', 'brisbane powerhouse', 'merthyr', 'howard smith', 'triffid', 'wilson outlook'],
          'paddington': ['paddington', 'petrie terrace', 'good chat comedy', 'rosalie', 'milton', 'red hill', 'bardon', 'latrobe terrace', 'given terrace', 'caxton st', 'suncorp stadium', 'suncorp', 'sit down comedy', 'paddo tavern', 'blue room cinebar', "lefty's"],
          'woolloongabba': ['woolloongabba', 'kangaroo point', 'the gabba', 'gabba', 'east brisbane', 'coorparoo', 'stones corner', 'princess theatre', 'morrison hotel', 'story bridge', 'captain burke', 'riverlife'],
          'bulimba': ['bulimba', 'hawthorne', 'morningside', 'balmoral', 'oxford st', 'murarrie'],
          'hamilton': ['hamilton', 'ascot', 'northshore', 'eat street', 'portside', 'dendy portside', 'hendra', 'eagle farm', 'doomben', 'racecourse rd'],
          'sunnybank': ['sunnybank', 'macgregor', 'robertson', 'eight mile plains', 'runcorn', 'karawatha', 'mt gravatt', 'mount gravatt', 'qsac', 'nathan', 'upper mt gravatt', 'garden city'],
          'inner north': ['inner north', 'albion', 'windsor', 'kedron', 'nundah', 'clayfield', 'newmarket', 'enoggera', 'ashgrove', 'everton park', 'wilston', 'northgate', 'herston', 'victoria park', 'chermside', 'zillmere', 'eatons hill', 'northey st', 'boondall', 'entertainment centre'],
          'bayside': ['bayside', 'manly', 'wynnum', 'sandgate', 'shorncliffe', 'redcliffe', 'scarborough', 'woody point', 'wellington point', 'cleveland', 'boondall', 'entertainment centre', 'sleeman', 'chandler', 'moreton bay'],
          'mount coot-tha': ['mount coot-tha', 'mt coot-tha', 'coot-tha', 'toowong', 'st lucia', 'indooroopilly', 'graceville', 'sherwood', 'yeerongpilly', 'kenmore', 'brookfield', 'planetarium'],
          'gold coast': ['gold coast', 'burleigh', 'surfers paradise', 'broadbeach', 'coolangatta', 'southport', 'miami marketta', 'currumbin', 'robina', 'cbus super stadium', 'people first stadium', 'hota'],
          'sunshine coast': ['sunshine coast', 'noosa', 'mooloolaba', 'maroochydore', 'caloundra', 'coolum', 'eumundi', 'nightquarter'],
          'ipswich': ['ipswich', 'springfield', 'brookwater', 'swanbank', 'goodna', 'oxley', 'inala'],
          'logan': ['logan', 'daisy hill', 'springwood', 'beenleigh', 'flagstone', 'loganholme', 'acacia ridge'],
          'seq day escape': ['seq day escape', 'islands, coast & hinterland', 'moreton island', 'tangalooma', 'north stradbroke', 'point lookout', 'tamborine', 'maleny', 'montville', 'glass house', 'springbrook', 'canungra', 'kooroomba', "o'reilly"],
          'stay-in': ['stay-in', 'at home']
        };

        const matchesAnySub = selectedSubs.some(s => {
          if (s === 'brisbane' || s === 'all brisbane') {
            const isNonBrisbane = evArea.includes('gold coast') || evArea.includes('sunshine coast') || evArea.includes('ipswich') || evArea.includes('logan') || evArea.includes('islands, coast') || evArea.includes('at home') || this.matchWords(evSubLoc, ['gold coast', 'sunshine coast', 'noosa', 'surfers paradise', 'burleigh', 'ipswich', 'logan', 'stay-in']);
            return !isNonBrisbane;
          }
          const terms = SUBURB_ALIASES[s] || [s];
          return this.matchWords(evLocCombined, terms);
        });
        if (!matchesAnySub) {
          continue;
        }
      }

      // Price Tier filter ('free' | 'budget')
      const priceTier = String(params.price_tier || 'any').toLowerCase();
      if (priceTier === 'free' && !this.isFreeEvent(ev)) {
        continue;
      }
      if (priceTier === 'budget' && !this.isBudgetOrFreeEvent(ev)) {
        continue;
      }

      // Vibe filter (reuses structured tags, price & late-night checks)
      if (selectedVibes.length > 0) {
        const evTags = this.getEventTags(ev);
        const evTagsStr = evTags.join(' ');
        const evStructured = `${ev.vibe || ''} ${ev.category || ''} ${ev.price_str || ''} ${ev.time_str || ''} ${evTagsStr} ${ev.title || ''}`.toLowerCase();

        const matchesAnyVibe = selectedVibes.some(v => {
          if (v === 'free') return this.isFreeEvent(ev);
          if (v === 'budget') return this.isBudgetOrFreeEvent(ev);
          if (v === 'late night') return this.isLateNightEvent(ev);
          if (v === 'stay-in') return evTags.includes('stay-in') || this.matchWords(`${evStructured} ${ev.location || ''}`, ['stay-in', 'at home']);
          if (v === 'rooftop') return this.matchWords(evStructured, ['rooftop', 'rooftops', 'skyline', 'sky deck', 'overwater']);
          if (v === 'bakery') return this.matchWords(evStructured, ['bakery', 'bakeries', 'croissant', 'pastry', 'pastries', 'patisserie', 'sourdough', 'brunch']);
          if (v === 'pottery') return this.matchWords(evStructured, ['pottery', 'clay', 'ceramic', 'wheel', 'paint & sip', 'paint and sip', 'creative workshops', 'workshop', 'mosaic', 'tufting', 'candle']);
          return this.matchWords(evStructured, [v]) || evTags.includes(v);
        });
        if (!matchesAnyVibe) {
          continue;
        }
      }

      // Search filter
      if (search) {
        const str = `${ev.title} ${ev.description} ${ev.location_name} ${ev.area || ''} ${(ev.tags || []).join(' ')} ${ev.source} ${ev.category || ''} ${ev.suburb || ''} ${ev.vibe || ''}`.toLowerCase();
        if (!str.includes(search)) {
          continue;
        }
      }

      // Never show events that have already finished (ongoing venues never expire)
      if (this.isPastEvent(ev)) {
        continue;
      }

      // Date Range filter (ongoing venues are available any day)
      if (!ev.ongoing && !this.matchesDateRange(ev.start_date || ev.time_str, dateRange, params.custom_start, params.custom_end, ev.end_date, false, params.selected_dates)) {
        continue;
      }

      // Voting and Match calculation (strictly per-user; never fall back u1 to u2 or vice versa)
      const key = norm(ev.title);
      const directV1 = getVoteForUser(votes, ev.id, u1);
      const v1 = directV1 !== undefined
        ? directV1
        : (votesByNormTitle[`${key}_${u1}`] !== undefined
          ? votesByNormTitle[`${key}_${u1}`]
          : (isSolo ? (getVoteForUser(votes, ev.id, activeSoloName) || votesByNormTitle[`${key}_solo`] || null) : null));

      const directV2 = isSolo ? undefined : getVoteForUser(votes, ev.id, u2);
      const v2 = isSolo ? null : (directV2 !== undefined
        ? directV2
        : (votesByNormTitle[`${key}_${u2}`] !== undefined
          ? votesByNormTitle[`${key}_${u2}`]
          : null));

      const myVote = isSolo 
        ? (getVoteForUser(votes, ev.id, activeSoloName) || votesByNormTitle[`${key}_solo`] || v1)
        : ((typeof app !== 'undefined' && app.getActiveVoterName && app.getActiveVoterName() === u1) ? v1 : v2);

      ev.u1_vote = v1;
      ev.u2_vote = v2;
      ev.my_vote = myVote;
      ev.u1_note = ev.u1_note || getVoteForUser(notes, ev.id, u1) || (isSolo ? getVoteForUser(notes, ev.id, activeSoloName) : '') || '';
      ev.u2_note = isSolo ? '' : (ev.u2_note || getVoteForUser(notes, ev.id, u2) || '');
      ev.user1_name = u1;
      ev.user2_name = u2;

      // STRICT MATCH RULE: Only both voting 'love' is a match!
      const isMatch = Boolean(v1 === 'love' && v2 === 'love');
      const matchLevel = isMatch ? 'double_love' : ((['love', 'maybe'].includes(v1) && ['love', 'maybe'].includes(v2)) ? 'mutual_interest' : 'none');
      ev.is_match = isMatch;
      ev.match_level = matchLevel;

      // Planner linkage
      const plannerItem = plannerMap.get(ev.id);
      if (plannerItem) {
        ev.planner_id = plannerItem.id;
        ev.planner_status = plannerItem.status;
        ev.planner_date = plannerItem.scheduled_date;
        ev.planner_slot = plannerItem.time_slot;
        ev.planner_notes = plannerItem.notes;
        ev.planner_budget = plannerItem.budget;
      } else {
        ev.planner_id = null;
      }

      if (filter === 'in_planner') {
        if (!ev.planner_id) continue;
      }

      results.push(ev);
    }

    const dateCtx = this.resolveDateFilterContext(params);
    const prioritizeSpecificDates = params.feed_mode === 'special' && dateCtx.mode !== 'all';
    const sortBy = params.sort_by || 'recommended';

    results.sort((a, b) => {
      const score = x => {
        let s = 0;
        if (x.match_level === 'double_love') s += 100;
        else if (x.match_level === 'mutual_interest') s += 50;
        if (x.u1_vote === 'love' || x.u2_vote === 'love') s += 10;
        return s;
      };
      if (sortBy === 'free_first') {
        const priceRank = x => (this.isFreeEvent(x) ? 0 : (this.isBudgetOrFreeEvent(x) ? 1 : 2));
        const pDiff = priceRank(a) - priceRank(b);
        if (pDiff !== 0) return pDiff;
      }
      if (sortBy === 'soonest' && params.feed_mode === 'special') {
        if (prioritizeSpecificDates) {
          const tierDiff = this.getDatePriorityTier(a, dateCtx) - this.getDatePriorityTier(b, dateCtx);
          if (tierDiff !== 0) return tierDiff;
          return this.getEffectiveSortKey(a, dateCtx).localeCompare(this.getEffectiveSortKey(b, dateCtx));
        }
        return String(a.start_date || '9999-12-31').localeCompare(String(b.start_date || '9999-12-31'));
      }
      if (prioritizeSpecificDates) {
        const tierDiff = this.getDatePriorityTier(a, dateCtx) - this.getDatePriorityTier(b, dateCtx);
        if (tierDiff !== 0) return tierDiff;
        const dtDiff = this.getEffectiveSortKey(a, dateCtx).localeCompare(this.getEffectiveSortKey(b, dateCtx));
        if (dtDiff !== 0) return dtDiff;
        return score(b) - score(a);
      }
      const diffScore = score(b) - score(a);
      if (diffScore !== 0) return diffScore;
      if (params.feed_mode === 'special') {
        const da = String(a.start_date || '9999-12-31');
        const db = String(b.start_date || '9999-12-31');
        return da.localeCompare(db);
      }
      return 0;
    });

    return { events: results, count: results.length, source: 'client-storage' };
  },

  /** Normalize `selected_dates` param (Array or comma-separated YYYY-MM-DD) into sorted unique dates. */
  parseSelectedDatesParam(val) {
    if (!val) return [];
    const arr = Array.isArray(val) ? val : String(val).split(',');
    const valid = arr
      .map(s => String(s || '').trim().slice(0, 10))
      .filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s));
    return Array.from(new Set(valid)).sort();
  },

  /** UTC calendar-day difference between two YYYY-MM-DD strings (immune to DST). */
  calendarDaysBetween(startYmd, endYmd) {
    if (!startYmd || !endYmd) return 0;
    const [sy, sm, sd] = startYmd.split('-').map(Number);
    const [ey, em, ed] = endYmd.split('-').map(Number);
    return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000);
  },

  /** Resolve structured date filter window/set from query params or discover bounds. */
  resolveDateFilterContext(params = {}) {
    const selDates = this.parseSelectedDatesParam(params.selected_dates);
    const range = params.date_range || 'all';
    if (range === 'multi_days' || selDates.length > 0) {
      return {
        mode: selDates.length > 0 ? 'multi_days' : 'all',
        selectedDates: selDates,
        selectedSet: new Set(selDates),
        startYmd: selDates[0] || null,
        endYmd: selDates[selDates.length - 1] || null
      };
    }
    if (!range || range === 'all') {
      return { mode: 'all', selectedDates: [], selectedSet: new Set(), startYmd: null, endYmd: null };
    }

    const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const parseLocal = (s) => {
      const mm = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/);
      return mm ? new Date(Number(mm[1]), Number(mm[2]) - 1, Number(mm[3])) : null;
    };

    if (range === 'custom' && params.custom_start && params.custom_end) {
      const s = parseLocal(params.custom_start);
      const e = parseLocal(params.custom_end);
      if (s && e) {
        const startYmd = s <= e ? fmt(s) : fmt(e);
        const endYmd = s <= e ? fmt(e) : fmt(s);
        return { mode: 'range', selectedDates: [], selectedSet: new Set(), startYmd, endYmd };
      }
    }

    if (typeof window !== 'undefined' && window.discover && typeof window.discover.getDateBounds === 'function') {
      const bounds = window.discover.getDateBounds(range);
      if (bounds && bounds.start && bounds.end) {
        return {
          mode: 'range',
          selectedDates: [],
          selectedSet: new Set(),
          startYmd: fmt(bounds.start),
          endYmd: fmt(bounds.end)
        };
      }
    }

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const addDays = (n) => {
      const d = new Date(now);
      d.setDate(d.getDate() + n);
      return fmt(d);
    };
    const dayMatch = String(range).match(/^day_(\d+)$/);
    if (range === 'today' || (dayMatch && Number(dayMatch[1]) === 0)) {
      const ymd = addDays(0);
      return { mode: 'range', selectedDates: [], selectedSet: new Set(), startYmd: ymd, endYmd: ymd };
    }
    if (range === 'tomorrow' || dayMatch) {
      const n = range === 'tomorrow' ? 1 : Number(dayMatch[1]);
      const ymd = addDays(n);
      return { mode: 'range', selectedDates: [], selectedSet: new Set(), startYmd: ymd, endYmd: ymd };
    }
    if (range === 'this_week' || range === 'next_7_days') {
      return { mode: 'range', selectedDates: [], selectedSet: new Set(), startYmd: addDays(0), endYmd: addDays(6) };
    }
    if (range === 'this_weekend') {
      const dow = now.getDay();
      const startOff = dow === 6 || dow === 5 ? 0 : (5 - dow + 7) % 7;
      const len = dow === 6 ? 1 : 2;
      return { mode: 'range', selectedDates: [], selectedSet: new Set(), startYmd: addDays(startOff), endYmd: addDays(startOff + len) };
    }
    if (range === 'this_month') {
      return { mode: 'range', selectedDates: [], selectedSet: new Set(), startYmd: addDays(0), endYmd: addDays(30) };
    }
    return { mode: 'all', selectedDates: [], selectedSet: new Set(), startYmd: null, endYmd: null };
  },

  /** Rank events: Tier 0 = only on chosen day(s), Tier 1 = short overlapping runs, Tier 2 = long-running/cinemas. */
  getDatePriorityTier(ev, dateCtx) {
    if (!ev || ev.ongoing || !dateCtx || dateCtx.mode === 'all') return 0;
    const startYmd = String(ev.start_date || '').slice(0, 10);
    const endYmd = String(ev.end_date || startYmd).slice(0, 10);
    if (!startYmd) return 2;

    const isOngoingSeasonText = /daily screenings|daily sessions|ongoing through/i.test(String(ev.time_str || ''));
    if (isOngoingSeasonText) return 2;

    const spanDays = this.calendarDaysBetween(startYmd, endYmd);
    if (spanDays <= 0) return 0; // Single-day event strictly on that day

    // Short multi-day event completely contained within the chosen day(s) belongs in Tier 0
    if (spanDays <= 3) {
      if (dateCtx.mode === 'range' && dateCtx.startYmd && dateCtx.endYmd) {
        if (startYmd >= dateCtx.startYmd && endYmd <= dateCtx.endYmd) return 0;
      } else if (dateCtx.mode === 'multi_days' && dateCtx.selectedSet && dateCtx.selectedSet.size > 0) {
        const [sy, sm, sd] = startYmd.split('-').map(Number);
        let allDaysSelected = true;
        for (let i = 0; i <= spanDays; i++) {
          const dt = new Date(Date.UTC(sy, sm - 1, sd + i));
          const ymd = dt.toISOString().slice(0, 10);
          if (!dateCtx.selectedSet.has(ymd)) {
            allDaysSelected = false;
            break;
          }
        }
        if (allDaysSelected) return 0;
      }
    }

    return spanDays <= 14 ? 1 : 2;
  },

  /** Chronological sort key anchored to the earliest matching chosen day. */
  getEffectiveSortKey(ev, dateCtx) {
    const rawStart = String(ev.start_date || '9999-12-31');
    const startYmd = rawStart.slice(0, 10);
    const endYmd = String(ev.end_date || startYmd).slice(0, 10);
    const startTime = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(rawStart) ? rawStart.slice(11, 16) : '23:59';

    if (dateCtx && dateCtx.mode === 'multi_days' && dateCtx.selectedDates.length > 0) {
      const firstHit = dateCtx.selectedDates.find(d => d >= startYmd && d <= endYmd);
      if (firstHit) return `${firstHit} ${startTime}`;
    } else if (dateCtx && dateCtx.mode === 'range' && dateCtx.startYmd) {
      const effYmd = startYmd >= dateCtx.startYmd ? startYmd : dateCtx.startYmd;
      return `${effYmd} ${startTime}`;
    }
    return rawStart;
  },

  /**
   * Check whether an event date string falls within a filter range (or selected multi-day list).
   * Uses local calendar date parsing to avoid UTC off-by-one-day issues.
   */
  matchesDateRange(evDateStr, range, customStart, customEnd, evEndStr = null, allowUndated = true, selectedDates = null) {
    const selList = this.parseSelectedDatesParam(selectedDates);
    if ((!range || range === 'all') && selList.length === 0) return true;
    if (!evDateStr) return allowUndated;

    const parseLocal = (s) => {
      const mm = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/);
      return mm ? new Date(Number(mm[1]), Number(mm[2]) - 1, Number(mm[3])) : null;
    };

    const target = parseLocal(evDateStr);
    if (!target || isNaN(target.getTime())) return allowUndated; // Undated items excluded from dated range filters when allowUndated=false
    const targetEnd = parseLocal(evEndStr) || target;

    if (range === 'multi_days' || selList.length > 0) {
      return selList.some(ymd => {
        const d = parseLocal(ymd);
        return d && target <= d && targetEnd >= d;
      });
    }

    const ctx = this.resolveDateFilterContext({
      date_range: range,
      custom_start: customStart,
      custom_end: customEnd,
      selected_dates: selectedDates
    });
    if (ctx.mode === 'range' && ctx.startYmd && ctx.endYmd) {
      const bStart = parseLocal(ctx.startYmd);
      const bEnd = parseLocal(ctx.endYmd);
      bEnd.setHours(23, 59, 59, 999);
      return target <= bEnd && targetEnd >= bStart;
    }
    return true;
  },

  /**
   * Automatic Once-A-Day Multi-Area Event Pull Engine
   * Runs automatically in the background once per day (or when forced via Sync Now).
   * 1. Purges any legacy synthetic or search-link items.
   * 2. Fetches live daily cloud feed from GitHub Actions (`live_events_feed.json`), falling back to local `/data/live_events_feed.json`.
   * 3. Queries OpenStreetMap Overpass API across Greater Brisbane precincts for real venues/attractions
   *    that have an explicit official `website` or `contact:website` tag, deduplicating against the catalog.
   */
  async autoDailyPull(force = false) {
    this.purgeLegacySyntheticCustomEvents();
    const today = this.todayYMD();
    const CATALOG_VERSION = '7.1';
    const lastPull = localStorage.getItem('twodo_last_daily_pull');
    const savedVer = localStorage.getItem('twodo_catalog_version');
    if (!force && lastPull === today && savedVer === CATALOG_VERSION) {
      return { skipped: true, date: today };
    }

    let newlyDiscovered = 0;
    let newlyDiscoveredThisWeek = 0;
    const norm = t => (t || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
    const evKey = e => `${norm(e.title)}_${e.ongoing ? 'ongoing' : (String(e.start_date || '').slice(0, 10) || 'undated')}`;
    const existingKeys = new Set(
      ((typeof PRELOADED_EVENTS !== 'undefined' && Array.isArray(PRELOADED_EVENTS)) ? PRELOADED_EVENTS : [])
        .map(evKey)
    );

    let livePool = [];
    if (savedVer === CATALOG_VERSION) {
      try {
        const cached = JSON.parse(localStorage.getItem('twodo_daily_live_events') || '[]');
        const preloadedIds = new Set(
          ((typeof PRELOADED_EVENTS !== 'undefined' && Array.isArray(PRELOADED_EVENTS)) ? PRELOADED_EVENTS : [])
            .map(e => String(e.id || ''))
        );
        livePool = cached
          .map(e => e ? { ...e, source_url: this.sanitizeSourceUrl(e.source_url, e) } : null)
          .filter(e => e && !preloadedIds.has(String(e.id || '')) && !existingKeys.has(evKey(e)) && this.hasValidSourceUrl(e) && !this.isPastEvent(e));
        livePool.forEach(e => existingKeys.add(evKey(e)));
      } catch (e) {
        livePool = [];
      }
    }

    // 1. Fetch daily CI-updated feed (try live GitHub raw feed first so nightly 4 AM updates appear without redeploy, fallback to local copy)
    const feedUrls = [
      `https://raw.githubusercontent.com/Jordan-Cam1991/Twodo/main/app/static/data/live_events_feed.json?t=${today}`,
      `data/live_events_feed.json?t=${today}`
    ];
    for (const feedUrl of feedUrls) {
      try {
        const feedRes = await fetch(feedUrl, { cache: 'no-store' });
        if (feedRes.ok) {
          const feedData = await feedRes.json();
          if (feedData && Array.isArray(feedData.events)) {
            if (feedData.meta) {
              window.EVENTS_CATALOG_META = feedData.meta;
            }
            for (const ev of feedData.events) {
              if (!ev || !ev.title || !this.hasValidSourceUrl(ev) || this.isPastEvent(ev)) continue;
              const k = evKey(ev);
              if (!existingKeys.has(k)) {
                existingKeys.add(k);
                livePool.push(ev);
                newlyDiscovered++;
                if (!ev.ongoing && this.matchesDateRange(ev.start_date || ev.time_str, 'this_week', null, null, ev.end_date)) {
                  newlyDiscoveredThisWeek++;
                }
              }
            }
            break; // Successfully ingested live feed
          }
        }
      } catch (e) {
        // Try next fallback feed
      }
    }

    // 2. Live Overpass multi-area Brisbane discovery (only keeps places with an official website URL)
    try {
      const areas = [
        { name: 'South Bank & West End', bbox: '-27.492,153.005,-27.470,153.030' },
        { name: 'Fortitude Valley & New Farm', bbox: '-27.472,153.030,-27.450,153.060' },
        { name: 'Paddington & Milton', bbox: '-27.472,152.990,-27.455,153.015' },
        { name: 'Bulimba & Kangaroo Point', bbox: '-27.485,153.032,-27.445,153.070' },
        { name: 'Sunnybank & Southside', bbox: '-27.585,153.045,-27.555,153.075' },
        { name: 'Manly & Bayside', bbox: '-27.465,153.170,-27.435,153.200' }
      ];
      // Pick 2 rotating areas per pull to keep response fast & light
      const dayHash = Number(today.replace(/-/g, '')) % areas.length;
      const chosen = [areas[dayHash], areas[(dayHash + 1) % areas.length]];
      const bboxUnion = chosen.map(a => `node["amenity"~"restaurant|bar|arts_centre|theatre"]["website"](${a.bbox});`).join('');
      const query = `[out:json][timeout:6];(${bboxUnion});out body 12;`;
      const osmRes = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      if (osmRes.ok) {
        const osmData = await osmRes.json();
        for (const el of (osmData.elements || [])) {
          const tags = el.tags || {};
          const name = (tags.name || '').trim();
          const website = (tags.website || tags['contact:website'] || '').trim();
          if (!name || !website.startsWith('http')) continue;
          const k = norm(name);
          if (existingKeys.has(k)) continue;

          const amenity = tags.amenity || 'restaurant';
          const cat = (amenity === 'bar') ? 'Nightlife & Bars' : (amenity === 'arts_centre' || amenity === 'theatre') ? 'Arts & Culture' : 'Food & Drink';
          const suburb = tags['addr:suburb'] || chosen[0].name;
          const cuisine = tags.cuisine ? tags.cuisine.replace(/;/g, ', ') : 'local favourites';

          const newEv = {
            id: `osm-live-${el.id}`,
            title: `${name}: ${suburb} Date Spot`,
            description: tags.description || `Discover ${name} in ${suburb} — a verified local Brisbane venue known for ${cuisine}.`,
            insider_tip: tags.opening_hours ? `Opening hours: ${tags.opening_hours}` : `Check ${name}'s official website for bookings and menus.`,
            category: cat,
            location: `${suburb}, Brisbane`,
            time_str: tags.opening_hours || 'Open Weekly · Check website for hours',
            start_date: null,
            end_date: null,
            ongoing: true,
            price: '$$',
            source: 'Brisbane Live Map',
            source_url: website,
            image_url: cat === 'Nightlife & Bars'
              ? 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80'
              : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
            tags: [suburb, cat, 'Live Pull']
          };
          if (this.hasValidSourceUrl(newEv)) {
            existingKeys.add(k);
            livePool.push(newEv);
            newlyDiscovered++;
          }
        }
      }
    } catch (e) {
      // Overpass API unreachable or blocked — ignore gracefully
    }

    window.LIVE_FEED_EVENTS = livePool;
    try {
      localStorage.setItem('twodo_daily_live_events', JSON.stringify(livePool.slice(-150)));
      localStorage.setItem('twodo_last_daily_pull', today);
      localStorage.setItem('twodo_catalog_version', CATALOG_VERSION);
    } catch (e) {}

    // Badge & Push Notification when new events are pulled for this week
    if (newlyDiscoveredThisWeek > 0) {
      try {
        const cur = parseInt(localStorage.getItem('twodo_new_this_week_count') || '0', 10) || 0;
        localStorage.setItem('twodo_new_this_week_count', (cur + newlyDiscoveredThisWeek).toString());
      } catch (e) {}

      if (typeof app !== 'undefined' && app.updateThisWeekBadges) {
        app.updateThisWeekBadges();
      }

      const notifMsg = 'New events have been added to this week, go and a look 🙂';
      if (typeof notifications !== 'undefined') {
        if (notifications.sendNotification) {
          notifications.sendNotification('✨ TwoDo', {
            body: notifMsg,
            icon: '/icons/icon-192.png',
            data: { tab: 'discover' }
          });
        }
        if (notifications.sendRemotePush) {
          notifications.sendRemotePush({
            title: '✨ TwoDo',
            message: notifMsg,
            tab: 'discover'
          });
        }
      }
    }

    return { skipped: false, date: today, newly_discovered_count: newlyDiscovered, newly_discovered_this_week: newlyDiscoveredThisWeek };
  },

  async refreshEvents(city, lat = null, lng = null) {
    let backendResult = null;
    if (this.serverAvailable !== false) {
      try {
        const res = await this.safeFetch(`${this.baseUrl}/api/events/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ city, lat, lng }),
          timeout: 4000
        });
        backendResult = await res.json();
      } catch (e) {
        this.serverAvailable = false;
      }
    }

    const pullRes = await this.autoDailyPull(true);
    const all = this.getLocalEnrichedEvents();
    const totalCount = all.count || all.events.length;
    const addedCount = (pullRes && pullRes.newly_discovered_count) || 0;
    const areaCount = (window.EVENTS_CATALOG_META && window.EVENTS_CATALOG_META.areas)
      ? Object.keys(window.EVENTS_CATALOG_META.areas).length
      : 15;

    return {
      events: all.events,
      newly_discovered_count: backendResult?.newly_discovered_count || addedCount,
      total_count: totalCount,
      last_pull_date: this.todayYMD(),
      message: `Synced ${totalCount} unique, link-verified events across ${areaCount} Greater Brisbane areas!`
    };
  },

  // ---------------------------------------------------------------------------
  // VOTING API (Supports Love Notes!)
  // ---------------------------------------------------------------------------
  async vote(eventId, userName, vote, note = null) {
    let votes = {};
    let notes = {};
    try {
      votes = JSON.parse(localStorage.getItem('twodo_votes') || '{}');
      notes = JSON.parse(localStorage.getItem('twodo_notes') || '{}');
    } catch (e) {}

    votes[`${eventId}_${userName}`] = vote;
    localStorage.setItem('twodo_votes', JSON.stringify(votes));
    if (note !== null) {
      notes[`${eventId}_${userName}`] = note;
      localStorage.setItem('twodo_notes', JSON.stringify(notes));
    }

    const profile = JSON.parse(localStorage.getItem('twodo_profile') || '{"user1_name":"Emma","user2_name":"Jordan"}');
    const u1 = profile.user1_name || 'Emma';
    const u2 = profile.user2_name || 'Jordan';

    const v1 = votes[`${eventId}_${u1}`];
    const v2 = votes[`${eventId}_${u2}`];
    const n1 = notes[`${eventId}_${u1}`] || '';
    const n2 = notes[`${eventId}_${u2}`] || '';

    // STRICT MATCH RULE: Only both voting 'love' is a match!
    const isMatch = Boolean(v1 === 'love' && v2 === 'love');
    const matchLevel = isMatch ? 'double_love' : ((['love', 'maybe'].includes(v1) && ['love', 'maybe'].includes(v2)) ? 'mutual_interest' : 'none');

    const result = {
      success: true,
      event_id: eventId,
      user_name: userName,
      vote: vote,
      note: note,
      u1_vote: v1,
      u2_vote: v2,
      u1_note: n1,
      u2_note: n2,
      is_match: isMatch,
      match_level: matchLevel
    };

    if (this.serverAvailable === false) {
      return result;
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/votes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, user_name: userName, vote, note })
      });
      return await res.json();
    } catch (e) {
      this.serverAvailable = false;
      return result;
    }
  },

  // ---------------------------------------------------------------------------
  // COUPLE CHAT API (Emma & Jordan Private Chat)
  // ---------------------------------------------------------------------------
  async getChatMessages() {
    if (this.serverAvailable === false) {
      if (typeof firebaseService !== 'undefined' && firebaseService.messages && firebaseService.messages.length > 0) {
        return firebaseService.messages;
      }
      try {
        return JSON.parse(localStorage.getItem('twodo_chat_messages') || '[]');
      } catch (err) {
        return [];
      }
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/chat`);
      const data = await res.json();
      if (data && Array.isArray(data.messages)) {
        localStorage.setItem('twodo_chat_messages', JSON.stringify(data.messages));
        return data.messages;
      }
      throw new Error('Invalid chat payload');
    } catch (e) {
      this.serverAvailable = false;
      try {
        return JSON.parse(localStorage.getItem('twodo_chat_messages') || '[]');
      } catch (err) {
        return [];
      }
    }
  },

  async sendChatMessage(senderName, text, activity = null) {
    const payload = {
      sender_name: senderName,
      text: text,
      activity_id: activity ? activity.id : null,
      activity_title: activity ? activity.title : null,
      activity_image: activity ? activity.image_url : null
    };

    if (this.serverAvailable === false) {
      const localMsg = {
        id: 'msg-' + Date.now(),
        sender_name: senderName,
        text: text,
        activity_id: payload.activity_id,
        activity_title: payload.activity_title,
        activity_image: payload.activity_image,
        created_at: new Date().toISOString()
      };
      let msgs = [];
      try {
        msgs = JSON.parse(localStorage.getItem('twodo_chat_messages') || '[]');
      } catch (err) {}
      msgs.push(localMsg);
      localStorage.setItem('twodo_chat_messages', JSON.stringify(msgs));
      return localMsg;
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data && data.message) {
        let msgs = [];
        try {
          msgs = JSON.parse(localStorage.getItem('twodo_chat_messages') || '[]');
        } catch (err) {}
        msgs.push(data.message);
        localStorage.setItem('twodo_chat_messages', JSON.stringify(msgs));
        return data.message;
      }
      throw new Error('Message send failed');
    } catch (e) {
      this.serverAvailable = false;
      const localMsg = {
        id: Date.now(),
        sender_name: senderName,
        text: text,
        activity_id: payload.activity_id,
        activity_title: payload.activity_title,
        activity_image: payload.activity_image,
        created_at: new Date().toISOString()
      };
      let msgs = [];
      try {
        msgs = JSON.parse(localStorage.getItem('twodo_chat_messages') || '[]');
      } catch (err) {}
      msgs.push(localMsg);
      localStorage.setItem('twodo_chat_messages', JSON.stringify(msgs));
      return localMsg;
    }
  },

  // ---------------------------------------------------------------------------
  // PLANNER API
  // ---------------------------------------------------------------------------
  async getPlanner() {
    // One-time client purge of hardcoded legacy demo plans (Eat Street & Rooftop Cinema)
    if (!localStorage.getItem('twodo_purged_demo_plans_v2')) {
      try {
        let cached = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
        cached = cached.filter(i => i.event_id !== 'bne-eat-street' && i.event_id !== 'bne-rooftop-cinema' && i.id !== 1 && i.id !== 2);
        localStorage.setItem('twodo_planner', JSON.stringify(cached));
      } catch (err) {}
      localStorage.setItem('twodo_purged_demo_plans_v2', 'true');
    }

    if (this.serverAvailable === false) {
      let items = [];
      if (typeof firebaseService !== 'undefined' && firebaseService.plannerItems && firebaseService.plannerItems.length > 0) {
        items = firebaseService.plannerItems;
      } else {
        try {
          items = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
          items = items.filter(i => i.event_id !== 'bne-eat-street' && i.event_id !== 'bne-rooftop-cinema');
        } catch (err) {}
      }
      return { items: items, count: items.length };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/planner`);
      const data = await res.json();
      if (data && Array.isArray(data.items)) {
        // Strip any residual demo events
        data.items = data.items.filter(i => i.event_id !== 'bne-eat-street' && i.event_id !== 'bne-rooftop-cinema');
        data.count = data.items.length;
        localStorage.setItem('twodo_planner', JSON.stringify(data.items));
        return data;
      }
      throw new Error('Invalid planner payload');
    } catch (e) {
      this.serverAvailable = false;
      let items = [];
      try {
        items = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
        items = items.filter(i => i.event_id !== 'bne-eat-street' && i.event_id !== 'bne-rooftop-cinema');
      } catch (err) {}
      return { items: items, count: items.length };
    }
  },

  async addToPlanner(payload) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
    } catch (e) {}

    // Find event details from preloaded catalog or custom events
    const allKnown = [
      ...(typeof PRELOADED_EVENTS !== 'undefined' ? PRELOADED_EVENTS : []),
      ...(typeof window !== 'undefined' && Array.isArray(window.LIVE_FEED_EVENTS) ? window.LIVE_FEED_EVENTS : []),
      ...(() => { try { return JSON.parse(localStorage.getItem('twodo_custom_events') || '[]'); } catch (e) { return []; } })()
    ];
    const ev = allKnown.find(e => e && String(e.id) === String(payload.event_id)) || {};

    const fbUid = (typeof firebaseService !== 'undefined' && firebaseService.currentUser?.uid) ? firebaseService.currentUser.uid : '';
    const rawCreatorName = (typeof firebaseService !== 'undefined' && (firebaseService.profile?.user1_name || firebaseService.userProfile?.name))
      || (typeof app !== 'undefined' && app.profile?.user1_name)
      || localStorage.getItem('twodo_user_name')
      || '';
    const cleanCreatorName = (String(rawCreatorName).trim() && !['you', 'partner'].includes(String(rawCreatorName).trim().toLowerCase()))
      ? String(rawCreatorName).trim()
      : '';

    const newItem = {
      id: Date.now(),
      event_id: payload.event_id,
      status: payload.status || 'bucket_list',
      scheduled_date: payload.scheduled_date || null,
      scheduled_time: payload.scheduled_time || null,
      duration_mins: payload.duration_mins || null,
      time_slot: payload.time_slot || 'evening',
      color: payload.color || null,
      style: payload.style || null,
      all_day: Boolean(payload.all_day),
      is_personal: Boolean(payload.is_personal || ev.is_personal),
      notes: payload.notes || '',
      budget: payload.budget || '',
      created_by_uid: payload.created_by_uid || fbUid,
      created_by_name: payload.created_by_name || cleanCreatorName,
      title: ev.title || payload.title || 'Couple Activity',
      description: ev.description || payload.description || '',
      category: ev.category || payload.category || 'General',
      location_name: ev.location || ev.location_name || payload.location_name || payload.location || '',
      location: ev.location || ev.location_name || payload.location || payload.location_name || '',
      source: ev.source || '',
      source_url: ev.source_url || '',
      time_str: ev.time_str || '',
      start_date: ev.start_date || null,
      end_date: ev.end_date || null,
      ongoing: Boolean(ev.ongoing),
      image_url: ev.image_url || payload.image_url || '',
      price_str: ev.price || ev.price_str || '$$',
      insider_tip: ev.insider_tip || '',
      tags: ev.tags || [],
      created_at: payload.created_at || new Date().toISOString(),
      completed_at: payload.completed_at || null,
      memory_rating: payload.memory_rating ?? null,
      memory_mood: payload.memory_mood || '',
      memory_highlight: payload.memory_highlight || '',
      memory_reflection: payload.memory_reflection || '',
      memory_prompt: payload.memory_prompt || '',
      memory_photo: payload.memory_photo || '',
      memory_photo_removed: Boolean(payload.memory_photo_removed)
    };

    items = items.filter(i => i.event_id !== payload.event_id);
    items.unshift(newItem);
    localStorage.setItem('twodo_planner', JSON.stringify(items));

    if (this.serverAvailable === false) {
      return { success: true, item: newItem };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/planner`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      this.serverAvailable = false;
      return { success: true, item: newItem };
    }
  },

  async updatePlanner(id, payload) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
      const idx = items.findIndex(i => String(i.id) === String(id));
      if (idx !== -1) {
        items[idx] = { ...items[idx], ...payload };
        localStorage.setItem('twodo_planner', JSON.stringify(items));
      }
    } catch (e) {}

    if (this.serverAvailable === false) {
      return { success: true };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/planner/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      this.serverAvailable = false;
      return { success: true };
    }
  },

  async deletePlannerItem(id) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
      items = items.filter(i => String(i.id) !== String(id));
      localStorage.setItem('twodo_planner', JSON.stringify(items));
    } catch (e) {}

    if (this.serverAvailable === false) {
      return { success: true };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/planner/${id}`, {
        method: 'DELETE'
      });
      return await res.json();
    } catch (e) {
      this.serverAvailable = false;
      return { success: true };
    }
  },

  async addCustomEvent(data) {
    const slug = 'cust-' + Date.now();
    const customEv = {
      id: slug,
      title: data.title,
      category: data.category || 'General',
      price_level: data.price_level || '$$',
      price_str: data.price_level || '$$',
      location_name: data.location_name || 'Brisbane',
      city: data.city || 'Brisbane',
      description: data.description || '',
      insider_tip: data.insider_tip || '',
      source_url: data.source_url || '',
      source: 'Emma & Jordan Custom',
      image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      tags: ['Custom Date', data.category || 'Activity'],
      is_custom: 1,
      created_at: new Date().toISOString()
    };

    let customs = [];
    try {
      customs = JSON.parse(localStorage.getItem('twodo_custom_events') || '[]');
      customs.unshift(customEv);
      localStorage.setItem('twodo_custom_events', JSON.stringify(customs));
    } catch (e) {}

    if (data.add_to_planner) {
      await this.addToPlanner({ event_id: slug, status: 'bucket_list' });
    }

    if (this.serverAvailable === false) {
      return { success: true, event: customEv };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/events/custom`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      this.serverAvailable = false;
      return { success: true, event: customEv };
    }
  },

  async getSummary() {
    if (this.serverAvailable === false) {
      const planner = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
      const lines = ['💑 TwoDo: Emma & Jordan Couple Itinerary', '====================================', ''];
      planner.forEach((it, idx) => {
        lines.push(`${idx + 1}. ${it.title}`);
        if (it.scheduled_date) lines.push(`   📅 Date: ${it.scheduled_date} (${it.time_slot || 'Evening'})`);
        if (it.location_name) lines.push(`   📍 Location: ${it.location_name}`);
        if (it.notes) lines.push(`   📝 Notes: ${it.notes}`);
        lines.push('');
      });
      return { summary: lines.join('\n') };
    }

    try {
      const res = await this.safeFetch(`${this.baseUrl}/api/export/summary`);
      return await res.json();
    } catch (e) {
      this.serverAvailable = false;
      const planner = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
      const lines = ['💑 TwoDo: Emma & Jordan Couple Itinerary', '====================================', ''];
      planner.forEach((it, idx) => {
        lines.push(`${idx + 1}. ${it.title}`);
        if (it.scheduled_date) lines.push(`   📅 Date: ${it.scheduled_date} (${it.time_slot || 'Evening'})`);
        if (it.location_name) lines.push(`   📍 Location: ${it.location_name}`);
        if (it.notes) lines.push(`   📝 Notes: ${it.notes}`);
        lines.push('');
      });
      return { summary: lines.join('\n') };
    }
  },

  exportCalendarUrl() {
    // If client side only, generate downloadable iCalendar blob
    if (this.serverAvailable === false) {
      return this.generateClientIcsBlobUrl();
    }
    return `${this.baseUrl}/api/export/ics`;
  },

  generateClientIcsBlobUrl() {
    const planner = JSON.parse(localStorage.getItem('twodo_planner') || '[]');
    const scheduled = planner.filter(p => p.status === 'scheduled' && p.scheduled_date);
    
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TwoDo//Couple Adventure Planner//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Emma & Jordan Date Itinerary'
    ];

    scheduled.forEach(item => {
      const dateClean = (item.scheduled_date || '').replace(/-/g, '');
      const uid = `twodo-${item.id}-${dateClean}@twodo.app`;
      const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${uid}`);
      lines.push(`DTSTAMP:${nowStamp}`);
      lines.push(`DTSTART;VALUE=DATE:${dateClean}`);
      lines.push(`DTEND;VALUE=DATE:${dateClean}`);
      lines.push(`SUMMARY:💑 Date: ${item.title}`);
      lines.push(`DESCRIPTION:${item.notes || item.description || ''}`);
      if (item.location_name) lines.push(`LOCATION:${item.location_name}`);
      lines.push('STATUS:CONFIRMED');
      lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    return URL.createObjectURL(blob);
  }
};
