/* Local account, logs, and the readings derived from them. */
(function () {
  const USERS_KEY = "wimt.users";
  const SESSION_KEY = "wimt.session";

  const PALETTE = ["#1f6f8b", "#2f7d4a", "#b86b3d", "#c4554a", "#7a4e9a", "#8d8378", "#4d6a8a", "#0f6e62", "#a33b4a", "#3d5a40"];

  const ZONES = [
    "Pacific/Honolulu", "America/Los_Angeles", "America/Denver", "America/Chicago", "America/New_York",
    "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin", "Africa/Lagos", "Africa/Johannesburg",
    "Asia/Dubai", "Asia/Kolkata", "Asia/Dhaka", "Asia/Bangkok", "Asia/Singapore", "Asia/Shanghai", "Asia/Tokyo",
    "Australia/Sydney", "Pacific/Auckland"
  ];

  function defaultCategories() {
    return [
      { id: "study", name: "Study", color: "#1f6f8b", activities: [
        { id: "study-studying", name: "Studying" },
        { id: "study-classes", name: "Classes" },
        { id: "study-assignments", name: "Assignments" },
        { id: "study-revision", name: "Revision" },
        { id: "study-reading", name: "Personal reading" }
      ]},
      { id: "hobbies", name: "Hobbies", color: "#c4554a", activities: [
        { id: "hobbies-general", name: "Hobbies" }
      ]},
      { id: "health", name: "Health", color: "#2f7d4a", activities: [
        { id: "health-exercise", name: "Exercise" },
        { id: "health-walking", name: "Walking" }
      ]},
      { id: "entertainment", name: "Entertainment", color: "#7a4e9a", activities: [
        { id: "ent-gaming", name: "Gaming" },
        { id: "ent-social", name: "Social media" }
      ]},
      { id: "personal", name: "Personal", color: "#b86b3d", activities: [
        { id: "personal-time", name: "Personal" }
      ]},
      { id: "rest", name: "Rest", color: "#8d8378", activities: [
        { id: "rest-sleep", name: "Sleep" },
        { id: "rest-breaks", name: "Breaks" }
      ]},
      { id: "other", name: "Other", color: "#4d6a8a", activities: [
        { id: "other-custom", name: "Custom" }
      ]}
    ];
  }

  function uid() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function hashPassword(password) {
    let h = 5381;
    const s = "wimt.v1:" + password;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
    return (h >>> 0).toString(16);
  }

  function readUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
    } catch (err) {
      return {};
    }
  }

  function writeUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function todayISO(date) {
    const d = date ? new Date(date) : new Date();
    return toISO(d);
  }

  function toISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function parseISO(iso) {
    const parts = iso.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function addDays(iso, n) {
    const d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }

  function hm(h, m) {
    return h * 60 + m;
  }

  function startOfWeek(iso) {
    const d = parseISO(iso);
    const offset = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - offset);
    return toISO(d);
  }

  function startOfMonth(iso) {
    const d = parseISO(iso);
    return toISO(new Date(d.getFullYear(), d.getMonth(), 1));
  }

  function daysInMonth(iso) {
    const d = parseISO(iso);
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  }

  function detectedZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
    } catch (err) {
      return "Asia/Kolkata";
    }
  }

  function zoneList() {
    const list = ZONES.slice();
    const detected = detectedZone();
    if (list.indexOf(detected) === -1) list.unshift(detected);
    return list;
  }

  function findActivity(categories, activityId) {
    for (let i = 0; i < categories.length; i++) {
      const act = categories[i].activities.find(function (a) { return a.id === activityId; });
      if (act) return { category: categories[i], activity: act };
    }
    return null;
  }

  function makeEntry(categories, spec) {
    const found = findActivity(categories, spec.activityId);
    const category = found ? found.category : null;
    const activity = found ? found.activity : null;
    return {
      id: spec.id || uid(),
      date: spec.date,
      categoryId: category ? category.id : spec.categoryId || "other",
      activityId: spec.activityId,
      categoryName: category ? category.name : spec.categoryName || "Other",
      activityName: activity ? activity.name : spec.activityName || "Activity",
      title: (spec.title || "").trim() || (activity ? activity.name : "Activity"),
      startMin: spec.startMin,
      endMin: spec.endMin
    };
  }

  function rngFor(seedText) {
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      seed ^= seedText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    return function () {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pushBlock(entries, categories, iso, activityId, title, start, dur, latest) {
    if (!findActivity(categories, activityId)) return start;
    if (dur < 15) return start;
    if (start + dur > latest) return start;
    entries.push(makeEntry(categories, {
      date: iso,
      activityId: activityId,
      title: title,
      startMin: start,
      endMin: start + dur
    }));
    return start + dur;
  }

  function generatedDay(categories, iso) {
    const rng = rngFor(iso);
    const dow = parseISO(iso).getDay();
    const weekend = dow === 0 || dow === 6;
    const entries = [];
    const sleepEnd = weekend ? hm(8, 10) + Math.floor(rng() * 50) : hm(6, 40) + Math.floor(rng() * 50);
    entries.push(makeEntry(categories, {
      date: iso, activityId: "rest-sleep", title: "Sleep", startMin: 0, endMin: sleepEnd
    }));
    let t = sleepEnd + 20 + Math.floor(rng() * 30);
    const gap = function () { return 15 + Math.floor(rng() * 35); };

    if (!weekend) {
      t = pushBlock(entries, categories, iso, "study-classes", "Classes", t, 80 + Math.floor(rng() * 50), hm(13, 0));
      t += gap();
      t = pushBlock(entries, categories, iso, rng() > 0.45 ? "study-assignments" : "study-studying", rng() > 0.5 ? "Assignment work" : "Focused study", t, 60 + Math.floor(rng() * 70), hm(15, 30));
      t += gap();
      if (rng() > 0.4) {
        t = pushBlock(entries, categories, iso, "study-revision", "Revision", t, 30 + Math.floor(rng() * 30), hm(17, 0));
        t += gap();
      }
      if (rng() > 0.35) {
        t = pushBlock(entries, categories, iso, "health-exercise", "Exercise", t, 35 + Math.floor(rng() * 30), hm(19, 0));
        t += gap();
      }
      if (rng() > 0.5) {
        t = pushBlock(entries, categories, iso, "personal-time", "Personal", t, 30 + Math.floor(rng() * 30), hm(20, 30));
        t += gap();
      }
      if (rng() > 0.25) {
        const social = rng() > 0.55;
        t = pushBlock(entries, categories, iso, social ? "ent-social" : "ent-gaming", social ? "Social media" : "Gaming", t, 40 + Math.floor(rng() * 50), hm(22, 40));
        t += gap();
      }
      if (rng() > 0.6) {
        pushBlock(entries, categories, iso, "health-walking", "Walk", t, 20 + Math.floor(rng() * 20), hm(23, 10));
      }
    } else {
      if (rng() > 0.25) {
        t = pushBlock(entries, categories, iso, "hobbies-general", "Hobbies", t, 70 + Math.floor(rng() * 70), hm(14, 0));
        t += gap();
      }
      if (rng() > 0.45) {
        t = pushBlock(entries, categories, iso, "study-reading", "Personal reading", t, 40 + Math.floor(rng() * 40), hm(16, 30));
        t += gap();
      }
      if (rng() > 0.4) {
        t = pushBlock(entries, categories, iso, "health-exercise", "Exercise", t, 40 + Math.floor(rng() * 25), hm(18, 30));
        t += gap();
      }
      t = pushBlock(entries, categories, iso, "ent-gaming", "Gaming", t, 60 + Math.floor(rng() * 50), hm(22, 30));
      t += gap();
      if (rng() > 0.5) pushBlock(entries, categories, iso, "health-walking", "Walk", t, 25, hm(23, 15));
    }
    return entries;
  }

  function scriptedToday(categories, iso) {
    const blocks = [
      ["rest-sleep", "Sleep", 0, hm(7, 30)],
      ["study-classes", "Morning lecture", hm(8, 0), hm(10, 0)],
      ["study-studying", "DSA practice", hm(10, 15), hm(12, 15)],
      ["health-exercise", "Strength session", hm(14, 0), hm(15, 0)],
      ["personal-time", "Errands and reading", hm(15, 30), hm(16, 30)],
      ["ent-gaming", "Evening game", hm(17, 0), hm(19, 0)],
      ["health-walking", "Neighborhood walk", hm(19, 30), hm(20, 0)],
      ["ent-social", "Catching up", hm(20, 15), hm(20, 45)]
    ];
    return blocks.filter(function (b) { return findActivity(categories, b[0]); }).map(function (b) {
      return makeEntry(categories, { date: iso, activityId: b[0], title: b[1], startMin: b[2], endMin: b[3] });
    });
  }

  function scriptedTwelfth(categories, iso) {
    const blocks = [
      ["rest-sleep", "Sleep", 0, hm(8, 30)],
      ["hobbies-general", "Sketching", hm(9, 30), hm(12, 0)],
      ["study-revision", "Course revision", hm(13, 0), hm(15, 0)],
      ["health-exercise", "Exercise", hm(16, 0), hm(17, 0)],
      ["health-walking", "Walk", hm(17, 30), hm(18, 15)],
      ["ent-gaming", "Gaming", hm(19, 0), hm(21, 0)],
      ["personal-time", "Personal time", hm(21, 15), hm(22, 0)]
    ];
    return blocks.filter(function (b) { return findActivity(categories, b[0]); }).map(function (b) {
      return makeEntry(categories, { date: iso, activityId: b[0], title: b[1], startMin: b[2], endMin: b[3] });
    });
  }

  function sampleBundle(categories, anchor) {
    const monthStart = startOfMonth(anchor);
    const count = Math.min(daysInMonth(anchor), parseISO(anchor).getDate());
    let entries = [];
    for (let day = 1; day <= count; day++) {
      const iso = addDays(monthStart, day - 1);
      if (iso === anchor) entries = entries.concat(scriptedToday(categories, iso));
      else if (day === 12 && day <= count) entries = entries.concat(scriptedTwelfth(categories, iso));
      else entries = entries.concat(generatedDay(categories, iso));
    }
    const goals = [
      { id: uid(), categoryId: "study", period: "daily", minutes: 240 },
      { id: uid(), categoryId: "health", period: "weekly", minutes: 180 },
      { id: uid(), categoryId: "hobbies", period: "weekly", minutes: 240 }
    ];
    const plans = {};
    plans[anchor] = [
      blockPlan(categories, "study-classes", "Morning lecture", hm(8, 0), hm(10, 0)),
      blockPlan(categories, "study-studying", "DSA practice", hm(10, 15), hm(12, 15)),
      blockPlan(categories, "health-exercise", "Strength session", hm(14, 0), hm(15, 0)),
      blockPlan(categories, "personal-time", "Personal reading", hm(16, 0), hm(17, 0)),
      blockPlan(categories, "health-walking", "Walk", hm(18, 0), hm(18, 30))
    ];
    return { entries: entries, goals: goals, plans: plans };
  }

  function blockPlan(categories, activityId, title, startMin, endMin) {
    const found = findActivity(categories, activityId);
    return {
      id: uid(),
      categoryId: found ? found.category.id : "other",
      activityId: activityId,
      title: title,
      startMin: startMin,
      endMin: endMin
    };
  }

  function blankData(profile, categories, useSample) {
    const cats = categories && categories.length ? categories : defaultCategories();
    const data = {
      profile: profile,
      categories: cats,
      entries: [],
      goals: [],
      plans: {},
      activeSession: null,
      usingSample: false
    };
    if (useSample) {
      const sample = sampleBundle(cats, todayISO());
      data.entries = sample.entries;
      data.goals = sample.goals;
      data.plans = sample.plans;
      data.usingSample = true;
    }
    return data;
  }

  function emailKey(email) {
    return String(email || "").trim().toLowerCase();
  }

  function currentEmail() {
    return localStorage.getItem(SESSION_KEY) || "";
  }

  function current() {
    const email = currentEmail();
    if (!email) return null;
    const users = readUsers();
    return users[email] ? users[email].data : null;
  }

  function save(data) {
    const email = currentEmail();
    if (!email) return;
    const users = readUsers();
    if (!users[email]) return;
    users[email].data = data;
    writeUsers(users);
  }

  function update(mutator) {
    const data = current();
    if (!data) return null;
    mutator(data);
    save(data);
    return data;
  }

  function register(draft) {
    const email = emailKey(draft.email);
    const users = readUsers();
    if (users[email]) return { ok: false, error: "An account with this email already exists. Log in instead." };
    if (!draft.displayName || !draft.displayName.trim()) return { ok: false, error: "Add a display name." };
    if (!email || email.indexOf("@") === -1) return { ok: false, error: "Enter an email address." };
    if (!draft.password || draft.password.length < 6) return { ok: false, error: "Use a password of at least 6 characters." };
    const categories = draft.categories && draft.categories.length ? draft.categories : defaultCategories();
    if (categories.some(function (c) { return !c.activities.length; })) {
      return { ok: false, error: "Each category needs at least one activity." };
    }
    const profile = {
      displayName: draft.displayName.trim(),
      email: email,
      timezone: draft.timezone || detectedZone(),
      dayStart: draft.dayStart || "06:00",
      dayEnd: draft.dayEnd || "23:00"
    };
    users[email] = {
      passwordHash: hashPassword(draft.password),
      data: blankData(profile, categories, !!draft.useSample)
    };
    writeUsers(users);
    localStorage.setItem(SESSION_KEY, email);
    return { ok: true };
  }

  function login(email, password) {
    const key = emailKey(email);
    const users = readUsers();
    const user = users[key];
    if (!user || user.passwordHash !== hashPassword(password || "")) {
      return { ok: false, error: "That email and password do not match." };
    }
    localStorage.setItem(SESSION_KEY, key);
    return { ok: true };
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  function destroyAccount() {
    const email = currentEmail();
    const users = readUsers();
    delete users[email];
    writeUsers(users);
    logout();
  }

  function isSleep(entry) {
    return entry.activityId === "rest-sleep" || (entry.activityName === "Sleep" && entry.categoryId === "rest");
  }

  function duration(entry) {
    return Math.max(0, entry.endMin - entry.startMin);
  }

  function entriesOn(data, iso) {
    return data.entries
      .filter(function (e) { return e.date === iso; })
      .sort(function (a, b) { return a.startMin - b.startMin || a.endMin - b.endMin; });
  }

  function trackedEntries(entries) {
    return entries.filter(function (e) { return !isSleep(e); });
  }

  function sumMinutes(entries) {
    return entries.reduce(function (total, e) { return total + duration(e); }, 0);
  }

  function categoryById(data, id) {
    return data.categories.find(function (c) { return c.id === id; }) || null;
  }

  function displayCategory(data, entry) {
    const cat = categoryById(data, entry.categoryId);
    return {
      name: cat ? cat.name : entry.categoryName,
      color: cat ? cat.color : "#8d8378",
      id: cat ? cat.id : entry.categoryId
    };
  }

  function displayActivity(data, entry) {
    const found = findActivity(data.categories, entry.activityId);
    return found ? found.activity.name : entry.activityName;
  }

  function totalsByCategory(data, entries) {
    const map = {};
    trackedEntries(entries).forEach(function (e) {
      const cat = displayCategory(data, e);
      if (!map[cat.id]) map[cat.id] = { id: cat.id, name: cat.name, color: cat.color, minutes: 0 };
      map[cat.id].minutes += duration(e);
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.minutes - a.minutes; });
  }

  function mergedIntervals(entries) {
    const sorted = entries.map(function (e) { return [e.startMin, e.endMin]; }).sort(function (a, b) { return a[0] - b[0]; });
    const out = [];
    sorted.forEach(function (pair) {
      if (!out.length || pair[0] > out[out.length - 1][1]) out.push([pair[0], pair[1]]);
      else out[out.length - 1][1] = Math.max(out[out.length - 1][1], pair[1]);
    });
    return out;
  }

  function gapsFor(entries) {
    const merged = mergedIntervals(entries);
    const gaps = [];
    let cursor = 0;
    merged.forEach(function (pair) {
      if (pair[0] - cursor >= 5) gaps.push({ startMin: cursor, endMin: pair[0] });
      cursor = Math.max(cursor, pair[1]);
    });
    if (1440 - cursor >= 5) gaps.push({ startMin: cursor, endMin: 1440 });
    return gaps;
  }

  function daySegments(entries) {
    const gaps = gapsFor(entries);
    const items = entries.map(function (e) {
      return { type: "entry", entry: e, startMin: e.startMin, endMin: e.endMin };
    }).concat(gaps.map(function (g) {
      return { type: "gap", startMin: g.startMin, endMin: g.endMin };
    }));
    items.sort(function (a, b) { return a.startMin - b.startMin || (a.type === "gap" ? 1 : 0); });
    return items;
  }

  function overlaps(a0, a1, b0, b1) {
    return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  }

  function comparePlan(blocks, entries) {
    const waking = trackedEntries(entries);
    const used = {};
    const rows = (blocks || []).map(function (block) {
      const planned = Math.max(0, block.endMin - block.startMin);
      let best = 0;
      let bestId = null;
      waking.forEach(function (e) {
        const same = e.activityId === block.activityId || (e.title && block.title && e.title.toLowerCase() === block.title.toLowerCase());
        if (!same) return;
        const ov = overlaps(block.startMin, block.endMin, e.startMin, e.endMin);
        const loose = e.categoryId === block.categoryId ? overlaps(block.startMin, block.endMin, e.startMin, e.endMin) : 0;
        const score = ov > 0 ? ov : (loose > 0 ? loose * 0.4 : 0);
        if (score > best) {
          best = score;
          bestId = e.id;
        }
      });
      if (bestId) used[bestId] = true;
      let status = "Not logged";
      if (planned && best >= planned * 0.7) status = "Close to plan";
      else if (best > 0) status = "Partly happened";
      return { block: block, planned: planned, matched: best, status: status };
    });
    const unplanned = waking.filter(function (e) { return !used[e.id]; });
    return { rows: rows, unplanned: unplanned };
  }

  function rangeDays(anchor, range) {
    if (range === "month") {
      const start = startOfMonth(anchor);
      const total = daysInMonth(anchor);
      const days = [];
      for (let i = 0; i < total; i++) days.push(addDays(start, i));
      return days;
    }
    const start = startOfWeek(anchor);
    const days = [];
    for (let i = 0; i < 7; i++) days.push(addDays(start, i));
    return days;
  }

  function entriesBetween(data, days) {
    const set = {};
    days.forEach(function (d) { set[d] = true; });
    return data.entries.filter(function (e) { return set[e.date]; });
  }

  function weekdayName(iso, width) {
    return parseISO(iso).toLocaleDateString("en-GB", { weekday: width || "short" });
  }

  function prettyDate(iso) {
    return parseISO(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }

  function monthLabel(iso) {
    return parseISO(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  }

  function fmtMinutes(mins) {
    const m = Math.max(0, Math.round(mins));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h && rem) return h + "h " + rem + "m";
    if (h) return h + "h";
    return rem + "m";
  }

  function fmtClock(mins) {
    const wrapped = ((mins % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function fmtElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = String(Math.floor(total / 3600)).padStart(2, "0");
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
    const s = String(total % 60).padStart(2, "0");
    return h + ":" + m + ":" + s;
  }

  function parseClock(value) {
    if (!value || value.indexOf(":") === -1) return null;
    const bits = value.split(":");
    const h = Number(bits[0]);
    const m = Number(bits[1]);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function clockInput(mins) {
    return fmtClock(mins);
  }

  function goalProgress(data, goal, anchor) {
    const cat = categoryById(data, goal.categoryId);
    let minutes = 0;
    if (goal.period === "weekly") {
      const days = rangeDays(anchor, "week").filter(function (d) { return d <= anchor; });
      minutes = sumMinutes(trackedEntries(entriesBetween(data, days)).filter(function (e) { return e.categoryId === goal.categoryId; }));
    } else {
      minutes = sumMinutes(trackedEntries(entriesOn(data, anchor)).filter(function (e) { return e.categoryId === goal.categoryId; }));
    }
    const target = goal.minutes || 0;
    return {
      goal: goal,
      category: cat,
      minutes: minutes,
      target: target,
      ratio: target ? Math.min(minutes / target, 1) : 0
    };
  }

  function average(nums) {
    if (!nums.length) return null;
    return nums.reduce(function (a, b) { return a + b; }, 0) / nums.length;
  }

  function buildInsights(data, anchor) {
    const week = rangeDays(anchor, "week");
    const lastWeek = rangeDays(addDays(startOfWeek(anchor), -1), "week");
    const thisEntries = entriesBetween(data, week);
    const lastEntries = entriesBetween(data, lastWeek);
    const thisCats = totalsByCategory(data, thisEntries);
    const lastCats = totalsByCategory(data, lastEntries);
    const lastMap = {};
    lastCats.forEach(function (c) { lastMap[c.id] = c.minutes; });
    const comparison = data.categories.map(function (cat) {
      const currentRow = thisCats.find(function (c) { return c.id === cat.id; });
      return {
        id: cat.id,
        name: cat.name,
        color: cat.color,
        thisWeek: currentRow ? currentRow.minutes : 0,
        lastWeek: lastMap[cat.id] || 0
      };
    }).filter(function (row) { return row.thisWeek || row.lastWeek; });

    const starts = [];
    const historyStart = addDays(anchor, -13);
    for (let iso = historyStart; iso <= anchor; iso = addDays(iso, 1)) {
      const waking = trackedEntries(entriesOn(data, iso));
      if (!waking.length) continue;
      const dow = parseISO(iso).getDay();
      starts.push({ date: iso, min: waking[0].startMin, weekend: dow === 0 || dow === 6 });
    }
    const weekdayAvg = average(starts.filter(function (s) { return !s.weekend; }).map(function (s) { return s.min; }));
    const weekendAvg = average(starts.filter(function (s) { return s.weekend; }).map(function (s) { return s.min; }));

    const weekBars = week.map(function (iso) {
      return {
        date: iso,
        label: weekdayName(iso, "short"),
        minutes: sumMinutes(trackedEntries(entriesOn(data, iso))),
        future: iso > anchor
      };
    });

    const observations = [];
    const loggedDays = starts.length;
    if (loggedDays < 2) {
      observations.push("Log a few different days and this page will start describing your routine in plain language. One day already shows where those hours went.");
    } else {
      if (weekdayAvg != null) {
        let line = "On weekdays, the first thing you log tends to begin around " + fmtClock(weekdayAvg) + ".";
        if (weekendAvg != null) line += " Weekend logs begin closer to " + fmtClock(weekendAvg) + ".";
        observations.push(line);
      }
      if (thisCats.length) {
        const top = thisCats[0];
        const weekTotal = thisCats.reduce(function (s, c) { return s + c.minutes; }, 0);
        const share = weekTotal ? Math.round((top.minutes / weekTotal) * 100) : 0;
        observations.push(top.name + " is the largest share of this week so far, about " + share + "% of tracked time (" + fmtMinutes(top.minutes) + ").");
      }
      const studyThis = studyAverage(data, week.filter(function (d) { return d <= anchor; }));
      const weekendDays = week.filter(function (d) { return d <= anchor && (parseISO(d).getDay() === 0 || parseISO(d).getDay() === 6); });
      const weekdayDays = week.filter(function (d) { return d <= anchor && parseISO(d).getDay() !== 0 && parseISO(d).getDay() !== 6; });
      if (weekdayDays.length && weekendDays.length) {
        const a = studyAverage(data, weekdayDays);
        const b = studyAverage(data, weekendDays);
        observations.push("Weekday study averages " + fmtMinutes(a) + " a day. Weekend study averages " + fmtMinutes(b) + ". The shape of the week is allowed to change; the calendar makes that visible.");
      } else if (studyThis) {
        observations.push("Across the days in view, study averages " + fmtMinutes(studyThis) + " on days that have a log.");
      }
      let mover = null;
      comparison.forEach(function (row) {
        const delta = row.thisWeek - row.lastWeek;
        if (!mover || Math.abs(delta) > Math.abs(mover.delta)) mover = { row: row, delta: delta };
      });
      if (mover && mover.row.lastWeek && Math.abs(mover.delta) >= 30) {
        const dir = mover.delta > 0 ? "more" : "less";
        observations.push("Compared with last week, " + mover.row.name.toLowerCase() + " is " + fmtMinutes(Math.abs(mover.delta)) + " " + dir + ".");
      }
    }

    const todayPlan = (data.plans && data.plans[anchor]) || [];
    if (todayPlan.length) {
      const cmp = comparePlan(todayPlan, entriesOn(data, anchor));
      const off = cmp.rows.filter(function (r) { return r.status !== "Close to plan"; }).length;
      if (off) {
        observations.push(off + " planned block" + (off === 1 ? "" : "s") + " for today " + (off === 1 ? "does" : "do") + " not closely match what was logged. Tomorrow can follow what you actually did, or what you still want.");
      } else if (cmp.rows.length) {
        observations.push("Today's logged blocks sit close to the plan. The useful question is whether that plan still deserves tomorrow.");
      }
    }

    const goals = (data.goals || []).map(function (g) { return goalProgress(data, g, anchor); });
    goals.forEach(function (g) {
      if (!g.category || !g.target) return;
      if (g.minutes >= g.target) {
        observations.push(g.category.name + " has reached the " + g.goal.period + " target of " + fmtMinutes(g.target) + ".");
      } else {
        observations.push(g.category.name + " is " + fmtMinutes(g.target - g.minutes) + " under the " + g.goal.period + " target of " + fmtMinutes(g.target) + ".");
      }
    });

    const todayWaking = trackedEntries(entriesOn(data, anchor));
    if (todayWaking.length) {
      const first = todayWaking[0].startMin;
      const last = todayWaking[todayWaking.length - 1].endMin;
      const span = last - first;
      const logged = sumMinutes(todayWaking);
      const missing = Math.max(0, span - logged);
      if (missing >= 20) {
        observations.push("Between the first and last log today, about " + fmtMinutes(missing) + " is still untracked. That may be rest, an errand, or a forgotten timer.");
      }
    }

    return {
      observations: observations.slice(0, 6),
      starts: starts,
      weekdayAvg: weekdayAvg,
      weekendAvg: weekendAvg,
      comparison: comparison,
      weekBars: weekBars,
      goals: goals
    };
  }

  function studyAverage(data, days) {
    if (!days.length) return 0;
    const total = days.reduce(function (sum, iso) {
      return sum + sumMinutes(trackedEntries(entriesOn(data, iso)).filter(function (e) { return e.categoryId === "study"; }));
    }, 0);
    return total / days.length;
  }

  function buildReport(data, anchor, range) {
    const days = rangeDays(anchor, range);
    const considered = days.filter(function (d) { return d <= todayISO() || d <= anchor; });
    const relevant = range === "month"
      ? days.filter(function (d) { return d.slice(0, 7) === anchor.slice(0, 7) && d <= todayISO(); })
      : days.filter(function (d) { return d <= todayISO(); });
    const entries = entriesBetween(data, relevant);
    const waking = trackedEntries(entries);
    const total = sumMinutes(waking);
    const activeDays = relevant.filter(function (d) { return trackedEntries(entriesOn(data, d)).length; });
    const byCategory = totalsByCategory(data, entries);
    const actMap = {};
    waking.forEach(function (e) {
      const key = e.activityId + "|" + e.title;
      if (!actMap[key]) actMap[key] = { title: e.title, activity: displayActivity(data, e), minutes: 0, color: displayCategory(data, e).color };
      actMap[key].minutes += duration(e);
    });
    const byActivity = Object.keys(actMap).map(function (k) { return actMap[k]; }).sort(function (a, b) { return b.minutes - a.minutes; }).slice(0, 6);
    const daily = (range === "month" ? days : days).map(function (iso) {
      return {
        date: iso,
        label: range === "month" ? String(parseISO(iso).getDate()) : weekdayName(iso, "short"),
        minutes: sumMinutes(trackedEntries(entriesOn(data, iso))),
        future: iso > todayISO()
      };
    });
    let longest = null;
    waking.forEach(function (e) {
      if (!longest || duration(e) > duration(longest)) longest = e;
    });
    const fullest = daily.filter(function (d) { return !d.future; }).slice().sort(function (a, b) { return b.minutes - a.minutes; })[0];
    const top = byCategory[0];
    let narrative = "Nothing is logged in this " + (range === "month" ? "month" : "week") + " yet.";
    if (total) {
      narrative = "You logged " + fmtMinutes(total) + " across " + activeDays.length + " day" + (activeDays.length === 1 ? "" : "s") + ".";
      if (top) narrative += " " + top.name + " accounts for " + Math.round((top.minutes / total) * 100) + "% of that time.";
      if (fullest && fullest.minutes) narrative += " " + prettyDate(fullest.date) + " is the fullest day, at " + fmtMinutes(fullest.minutes) + ".";
    }
    return {
      range: range,
      anchor: anchor,
      days: days,
      total: total,
      activeDays: activeDays.length,
      dailyAvg: activeDays.length ? total / activeDays.length : 0,
      byCategory: byCategory,
      byActivity: byActivity,
      daily: daily,
      longest: longest,
      narrative: narrative,
      title: range === "month" ? monthLabel(anchor) : "Week of " + prettyDate(days[0])
    };
  }

  function localParts(date) {
    return { iso: toISO(date), min: date.getHours() * 60 + date.getMinutes() };
  }

  function sessionToEntries(data, session, endDate) {
    const start = new Date(session.startedAt);
    const end = endDate || new Date();
    const s = localParts(start);
    const e = localParts(end);
    const title = session.title;
    const make = function (iso, a, b) {
      if (b <= a) return null;
      return makeEntry(data.categories, {
        date: iso,
        activityId: session.activityId,
        title: title,
        startMin: a,
        endMin: Math.min(b, 1440)
      });
    };
    if (s.iso === e.iso) {
      let endMin = e.min;
      if (endMin <= s.min) endMin = Math.min(s.min + 1, 1440);
      const row = make(s.iso, s.min, endMin);
      return row ? [row] : [];
    }
    const next = addDays(s.iso, 1);
    const rows = [];
    const first = make(s.iso, s.min, 1440);
    if (first) rows.push(first);
    if (e.iso === next) {
      const second = make(e.iso, 0, Math.max(e.min, 1));
      if (second) rows.push(second);
    }
    return rows;
  }

  window.WimtStore = {
    PALETTE: PALETTE,
    defaultCategories: defaultCategories,
    zoneList: zoneList,
    detectedZone: detectedZone,
    uid: uid,
    todayISO: todayISO,
    addDays: addDays,
    parseISO: parseISO,
    toISO: toISO,
    startOfWeek: startOfWeek,
    startOfMonth: startOfMonth,
    daysInMonth: daysInMonth,
    hm: hm,
    parseClock: parseClock,
    clockInput: clockInput,
    fmtMinutes: fmtMinutes,
    fmtClock: fmtClock,
    fmtElapsed: fmtElapsed,
    prettyDate: prettyDate,
    monthLabel: monthLabel,
    weekdayName: weekdayName,
    current: current,
    register: register,
    login: login,
    logout: logout,
    destroyAccount: destroyAccount,
    update: update,
    save: save,
    findActivity: findActivity,
    makeEntry: makeEntry,
    isSleep: isSleep,
    duration: duration,
    entriesOn: entriesOn,
    trackedEntries: trackedEntries,
    sumMinutes: sumMinutes,
    totalsByCategory: totalsByCategory,
    gapsFor: gapsFor,
    daySegments: daySegments,
    comparePlan: comparePlan,
    rangeDays: rangeDays,
    goalProgress: goalProgress,
    buildInsights: buildInsights,
    buildReport: buildReport,
    sessionToEntries: sessionToEntries,
    displayCategory: displayCategory,
    displayActivity: displayActivity,
    sampleBundle: sampleBundle,
    reloadSample: function () {
      return update(function (data) {
        const sample = sampleBundle(data.categories, todayISO());
        data.entries = sample.entries;
        data.goals = sample.goals;
        data.plans = sample.plans;
        data.activeSession = null;
        data.usingSample = true;
      });
    },
    clearEntries: function () {
      return update(function (data) {
        data.entries = [];
        data.plans = {};
        data.activeSession = null;
        data.usingSample = false;
      });
    }
  };
})();
