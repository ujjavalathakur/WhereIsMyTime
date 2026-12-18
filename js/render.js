(function () {
  const S = window.WimtStore;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mark() {
    return '<span class="mark" aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.8"></circle><path d="M16 8.5V16l5 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg></span>';
  }

  function brand() {
    return mark() + '<span>Where is my <em>time</em></span>';
  }

  function publicNav(logged) {
    const actions = logged
      ? '<a class="btn" href="#/dashboard">Open dashboard</a>'
      : '<a class="btn-text" href="#/login">Log in</a><a class="btn" href="#/signup">Get started</a>';
    return '<header class="wrap nav"><a class="brand" href="#/">' + brand() + '</a>' +
      '<button class="btn-ghost menu-btn" type="button" data-action="public-menu">Menu</button>' +
      '<nav class="nav-links" id="public-links">' +
      '<a href="#/">Home</a><a href="#/features">Features</a><a href="#/how">How it works</a><a href="#/about">About</a>' +
      '</nav><div class="nav-actions">' + actions + '</div></header>';
  }

  function donut(slices) {
    const total = slices.reduce(function (sum, slice) { return sum + slice.value; }, 0);
    if (!total) {
      return '<div class="donut-wrap"><svg viewBox="0 0 180 180" class="donut"><circle cx="90" cy="90" r="68" fill="none" stroke="#e4ddd2" stroke-width="18"></circle><text x="90" y="96" text-anchor="middle" class="donut-total">0h</text></svg><p class="muted">No tracked time yet. Sleep is kept separate from this chart.</p></div>';
    }
    const r = 68;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const rings = slices.map(function (slice) {
      const len = (slice.value / total) * c;
      const dash = Math.max(len - 2, 0) + " " + c;
      const node = '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="' + slice.color + '" stroke-width="18" stroke-dasharray="' + dash + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 90 90)"></circle>';
      offset += len;
      return node;
    }).join("");
    const legend = slices.map(function (slice) {
      return "<li><span><i style=\"background:" + slice.color + "\"></i> " + esc(slice.label) + "</span><b>" + esc(S.fmtMinutes(slice.value)) + "</b></li>";
    }).join("");
    return '<div class="donut-wrap"><svg viewBox="0 0 180 180" class="donut">' + rings +
      '<text x="90" y="84" text-anchor="middle" class="donut-kicker">TRACKED</text>' +
      '<text x="90" y="112" text-anchor="middle" class="donut-total">' + esc(S.fmtMinutes(total)) + '</text></svg><ul class="legend">' + legend + "</ul></div>";
  }

  function stats(items) {
    return '<div class="stats">' + items.map(function (item) {
      return '<article class="stat"><span>' + esc(item.label) + '</span><b>' + esc(item.value) + '</b></article>';
    }).join("") + "</div>";
  }

  function table(rows) {
    if (!rows.length) return '<p class="muted">Nothing logged for this day yet.</p>';
    return '<div class="table-wrap"><table><thead><tr><th>Activity</th><th>Category</th><th>Time</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return "<tr><td><strong>" + esc(row.title) + "</strong><div class=\"small\">" + esc(row.activity) + "</div></td><td>" + esc(row.category) + "</td><td>" + esc(row.time) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function demoDashboard() {
    const slices = [
      { label: "Study", value: 240, color: "#1f6f8b" },
      { label: "Health", value: 90, color: "#2f7d4a" },
      { label: "Personal", value: 60, color: "#b86b3d" },
      { label: "Entertainment", value: 150, color: "#7a4e9a" }
    ];
    const rows = [
      ["Morning lecture", "Classes", "Study", "2h"],
      ["DSA practice", "Studying", "Study", "2h"],
      ["Strength session", "Exercise", "Health", "1h"],
      ["Errands and reading", "Personal", "Personal", "1h"],
      ["Evening game", "Gaming", "Entertainment", "2h"],
      ["Neighborhood walk", "Walking", "Health", "30m"],
      ["Catching up", "Social media", "Entertainment", "30m"]
    ];
    return '<section class="wrap stage" aria-label="Dashboard preview"><div class="stage-top"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>Today · sample day</span></div><div class="stage-body">' +
      '<div class="stage-head"><div><p class="eyebrow">Good evening</p><h2>Here is your day at a glance</h2></div>' +
      '<div class="live-pill"><span class="pulse"></span> Studying · DSA practice · 00:42:18</div></div>' +
      stats([
        { label: "Time tracked", value: "9h" },
        { label: "Study time", value: "4h" },
        { label: "Personal activities", value: "1h" },
        { label: "Activities logged", value: "7" }
      ]) +
      '<div class="dash-main"><article class="card"><h3>Where did your tracked time go?</h3>' + donut(slices) + '</article><article class="card"><h3>Today’s activity summary</h3>' +
      table(rows.map(function (row) { return { title: row[0], activity: row[1], category: row[2], time: row[3] }; })) +
      "</article></div></div></section>";
  }

  function landing() {
    const logged = !!S.current();
    return publicNav(logged) +
      '<section class="wrap hero"><p class="eyebrow">Personal time intelligence</p>' +
      '<h1>Your 24 hours.<br>Where do they <em>really</em> go?</h1>' +
      '<p class="lede">Understand your time, discover your patterns, make room for what matters.</p>' +
      '<p class="lede">Track your day, discover patterns, understand your habits.</p>' +
      '<div class="cta"><a class="btn" href="' + (logged ? "#/dashboard" : "#/signup") + '">' + (logged ? "Open dashboard" : "Get started") + '</a><a class="btn-ghost" href="#/how">How it works</a></div></section>' +
      demoDashboard() +
      '<section class="wrap section"><h2>Questions worth seeing clearly</h2><p class="muted">The point is not a lecture about productivity. It is a clearer picture of the day you already lived.</p><ul class="questions">' +
      ["Where did my time go today?", "Which activities take up most of my time?", "Am I spending enough time on what matters to me?", "How does my actual routine compare with the plan?", "What could make tomorrow better?"].map(function (q) {
        return "<li>" + q + "</li>";
      }).join("") + "</ul></section>" +
      '<section class="wrap section" id="features"><h2>What you can do here</h2><div class="feature-grid">' +
      [
        ["01", "Track as you go, or afterwards", "Start a session while you work, or enter the start and end later when you forgot the timer. Wrong logs can be edited or deleted."],
        ["02", "See the day as a timeline", "Hours sit in order, from the first log to the last. Gaps stay marked as untracked, never as wasted time."],
        ["03", "Look across the calendar", "Daily, weekly, and monthly views show whether weekdays and weekends actually look alike."],
        ["04", "Read the pattern", "Starting times, category comparisons, and a weekly picture are written in plain language."],
        ["05", "Set targets that are yours", "Choose what matters, then watch a day or a week against that target."],
        ["06", "Plan tomorrow from yesterday", "Use the day you really had as the draft for the day you want next. Reports collect the week and the month."]
      ].map(function (item) {
        return "<article><span class=\"num\">" + item[0] + "</span><strong>" + item[1] + "</strong><p class=\"muted\">" + item[2] + "</p></article>";
      }).join("") + "</div></section>" +
      '<section class="wrap section" id="how"><h2>How it works</h2><div class="steps">' +
      [
        ["1", "Name your activities", "Start from study, health, hobbies, entertainment, and rest, then rename or remove whatever is not your life."],
        ["2", "Keep a log", "A running timer or a manual entry. Both become the same kind of record."],
        ["3", "Look, then decide", "The timeline, calendar, insights, and tomorrow’s plan all read that one log."]
      ].map(function (item) {
        return "<article><span class=\"num\">" + item[0] + "</span><strong>" + item[1] + "</strong><p class=\"muted\">" + item[2] + "</p></article>";
      }).join("") + "</div></section>" +
      '<section class="wrap section" id="about"><div class="about-grid"><div><h2>About</h2><p class="lede">Where is my time is a personal time awareness website: part tracker, part journal, part dashboard, part planner.</p><p class="muted" style="margin-top:12px">Your account and logs stay in this browser. Nothing is sent to a server. The same log can also be kept in the C program <code>whereismytime.c</code>, which adds, displays, searches, updates, and deletes activities, then summarises a day.</p></div>' +
      '<aside class="note"><strong>A day is allowed to be uneven.</strong><p class="muted">Rest, forgotten timers, and unplanned hours all belong in the picture. The site will not rename them for you.</p></aside></div></section>' +
      '<footer class="wrap site"><span>Where is my time</span><span>Personal time intelligence</span></footer>';
  }

  function login(ui) {
    return publicNav(false) + '<form class="auth-card" data-action="login"><p class="eyebrow">Welcome back</p><h2>Log in</h2>' +
      '<label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required>' +
      '<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required>' +
      (ui.loginError ? '<p class="error">' + esc(ui.loginError) + "</p>" : "") +
      '<div class="actions"><a class="btn-text" href="#/signup">Create an account</a><button class="btn" type="submit">Log in</button></div></form>';
  }

  function categoryEditor(categories) {
    return '<div data-cat-editor>' + categories.map(function (cat) {
      return '<section class="cat-card" data-cat-id="' + esc(cat.id) + '" data-color="' + esc(cat.color) + '"><div class="cat-head"><span class="swatch" style="background:' + esc(cat.color) + '"></span><input data-field="cat-name" value="' + esc(cat.name) + '" aria-label="Category name"><button class="icon-btn" type="button" data-action="remove-cat" data-id="' + esc(cat.id) + '">Remove</button></div>' +
        '<div class="swatches">' + S.PALETTE.map(function (color) {
          return '<button type="button" data-action="paint-cat" data-id="' + esc(cat.id) + '" data-color="' + color + '" style="background:' + color + '" aria-label="Use colour"></button>';
        }).join("") + "</div>" +
        cat.activities.map(function (act) {
          return '<div class="act-row" data-act-id="' + esc(act.id) + '"><input data-field="act-name" value="' + esc(act.name) + '" aria-label="Activity name"><button class="icon-btn" type="button" data-action="remove-act" data-cat="' + esc(cat.id) + '" data-id="' + esc(act.id) + '">Remove</button></div>';
        }).join("") +
        '<div class="act-row"><input data-field="new-act" placeholder="Add an activity"><button class="btn-ghost" type="button" data-action="add-act" data-id="' + esc(cat.id) + '">Add</button></div></section>';
    }).join("") + '<button class="btn-ghost" type="button" data-action="add-cat">Add category</button></div>';
  }

  function signup(ui) {
    const d = ui.signup;
    let body = "";
    if (d.step === 1) {
      body = '<label for="su-name">Display name</label><input id="su-name" value="' + esc(d.displayName) + '">' +
        '<label for="su-email">Email</label><input id="su-email" type="email" value="' + esc(d.email) + '">' +
        '<label for="su-password">Password</label><input id="su-password" type="password" value="' + esc(d.password) + '">' +
        '<div class="actions"><button class="btn" type="button" data-action="signup-next">Continue</button></div>';
    } else if (d.step === 2) {
      body = '<label for="zone">Time zone</label><select id="zone">' + S.zoneList().map(function (zone) {
        return '<option value="' + esc(zone) + '"' + (zone === d.timezone ? " selected" : "") + ">" + esc(zone.replace(/_/g, " ")) + "</option>";
      }).join("") + "</select>" +
        '<div class="row-2"><div><label for="day-start">Day starts</label><input id="day-start" type="time" value="' + esc(d.dayStart) + '"></div>' +
        '<div><label for="day-end">Day ends</label><input id="day-end" type="time" value="' + esc(d.dayEnd) + '"></div></div>' +
        '<p class="small">These are the hours you usually treat as your day. The timeline still shows all 24 hours.</p>' +
        '<div class="actions"><button class="btn-text" type="button" data-action="signup-back">Back</button><button class="btn" type="button" data-action="signup-next">Continue</button></div>';
    } else {
      body = "<p>Rename, remove, or add categories so the tracker matches your routine. Study, hobbies, health, entertainment, rest, and anything personal can all live here.</p>" +
        categoryEditor(d.categories) +
        '<label class="choice"><input type="radio" name="sample" value="yes"' + (d.useSample ? " checked" : "") + '> <strong>Explore with a sample week</strong><small>Fills the dashboard, calendar, and insights. You can clear it later.</small></label>' +
        '<label class="choice"><input type="radio" name="sample" value="no"' + (!d.useSample ? " checked" : "") + '> <strong>Start with an empty day</strong><small>A blank log, ready for the first activity.</small></label>' +
        '<div class="actions"><button class="btn-text" type="button" data-action="signup-back">Back</button><button class="btn" type="button" data-action="signup-finish">Enter my dashboard</button></div>';
    }
    return publicNav(false) + '<div class="auth-card' + (d.step === 3 ? " wide-card" : "") + '"><p class="eyebrow">Get started</p><h2>Make the day yours</h2><ol class="steps-bar"><li class="' + (d.step === 1 ? "is-on" : "") + '">Account</li><li class="' + (d.step === 2 ? "is-on" : "") + '">Your day</li><li class="' + (d.step === 3 ? "is-on" : "") + '">Activities</li></ol>' +
      (ui.signupError ? '<p class="error">' + esc(ui.signupError) + "</p>" : "") + body + "</div>";
  }

  function activityOptions(data, selected) {
    return data.categories.map(function (cat) {
      return '<optgroup label="' + esc(cat.name) + '">' + cat.activities.map(function (act) {
        return '<option value="' + esc(act.id) + '"' + (act.id === selected ? " selected" : "") + ">" + esc(act.name) + "</option>";
      }).join("") + "</optgroup>";
    }).join("");
  }

  function shell(data, path, inner, ui) {
    const items = [
      ["/dashboard", "Dashboard"],
      ["/track", "Track time"],
      ["/day", "My day"],
      ["/calendar", "Calendar"],
      ["/insights", "Insights"],
      ["/plan", "Plan"],
      ["/reports", "Reports"],
      ["/settings", "Profile"]
    ];
    const session = data.activeSession;
    const found = session ? S.findActivity(data.categories, session.activityId) : null;
    const sessionHtml = session ? '<div class="side-session"><div><div class="small">Tracking</div><strong>' + esc(found ? found.activity.name : "Activity") + '</strong><div data-live-timer>' + esc(S.fmtElapsed(Date.now() - session.startedAt)) + '</div></div><button class="btn" type="button" data-action="stop-session">Stop</button></div>' : "";
    const tabs = ["/dashboard", "/track", "/day", "/calendar", "/insights"].map(function (href) {
      const label = href.slice(1);
      return '<a href="#' + href + '"' + (path === href ? ' aria-current="page"' : "") + ">" + esc(label[0].toUpperCase() + label.slice(1)) + "</a>";
    }).join("");
    return '<div class="shell"><aside class="sidebar' + (ui.menu ? " is-open" : "") + '"><a class="brand" href="#/dashboard">' + brand() + '</a><nav class="side-nav">' +
      items.map(function (item) {
        return '<a href="#' + item[0] + '"' + (path === item[0] ? ' aria-current="page"' : "") + ">" + item[1] + "</a>";
      }).join("") + '</nav><div class="side-user"><strong>' + esc(data.profile.displayName) + '</strong><div class="small">' + esc(data.profile.email) + "</div>" + sessionHtml + "</div></aside>" +
      '<main class="content">' + (ui.notice ? '<p class="toast">' + esc(ui.notice) + "</p>" : "") + inner + "</main></div>" +
      '<nav class="tabbar">' + tabs + "</nav>" + (ui.modal ? modal(data, ui) : "");
  }

  function modal(data, ui) {
    const entry = data.entries.find(function (item) { return item.id === ui.modal; });
    if (!entry) return "";
    return '<div class="modal-back"><form class="modal" data-action="save-edit"><h3>Edit log</h3><input type="hidden" name="id" value="' + esc(entry.id) + '">' +
      '<label>Activity</label><select name="activity">' + activityOptions(data, entry.activityId) + "</select>" +
      '<label>What was it</label><input name="title" value="' + esc(entry.title) + '">' +
      '<div class="row-2"><div><label>Date</label><input type="date" name="date" value="' + esc(entry.date) + '"></div><div><label>Start</label><input type="time" name="start" value="' + esc(S.clockInput(entry.startMin)) + '"></div></div>' +
      '<label>End</label><input type="time" name="end" value="' + esc(S.clockInput(entry.endMin)) + '">' +
      (ui.formError ? '<p class="error">' + esc(ui.formError) + "</p>" : "") +
      '<div class="actions"><button class="btn-text" type="button" data-action="close-modal">Cancel</button><button class="btn-danger" type="button" data-action="delete-entry" data-id="' + esc(entry.id) + '">Delete</button><button class="btn" type="submit">Save</button></div></form></div>';
  }

  function dayStats(data, iso) {
    const all = S.entriesOn(data, iso);
    const waking = S.trackedEntries(all);
    return {
      all: all,
      waking: waking,
      tracked: S.sumMinutes(waking),
      study: S.sumMinutes(waking.filter(function (e) { return e.categoryId === "study"; })),
      personal: S.sumMinutes(waking.filter(function (e) { return e.categoryId === "personal"; })),
      count: waking.length,
      sleep: S.sumMinutes(all.filter(S.isSleep)),
      cats: S.totalsByCategory(data, all)
    };
  }

  function rowsFor(data, entries) {
    return S.trackedEntries(entries).map(function (entry) {
      const cat = S.displayCategory(data, entry);
      return {
        title: entry.title,
        activity: S.displayActivity(data, entry),
        category: cat.name,
        time: S.fmtClock(entry.startMin) + "–" + S.fmtClock(entry.endMin) + " · " + S.fmtMinutes(S.duration(entry))
      };
    });
  }

  function strip(data, entries) {
    if (!entries.length) return '<p class="small">The day strip fills in as soon as something is logged.</p>';
    const segs = S.daySegments(entries);
    return '<div class="strip-box"><div class="strip">' + segs.map(function (seg) {
      const left = (seg.startMin / 1440) * 100;
      const width = Math.max(((seg.endMin - seg.startMin) / 1440) * 100, 0.4);
      if (seg.type === "gap") return '<span class="strip-gap" style="left:' + left + '%;width:' + width + '%"></span>';
      const color = S.displayCategory(data, seg.entry).color;
      return '<button type="button" data-action="select-entry" data-id="' + esc(seg.entry.id) + '" title="' + esc(seg.entry.title) + '" style="left:' + left + '%;width:' + width + '%;background:' + color + '"></button>';
    }).join("") + '</div><div class="hours"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div>';
  }

  function greet(name) {
    const hour = new Date().getHours();
    const part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 21 ? "Good evening" : "Good night";
    return part + ", " + name;
  }

  function dashboard(data, ui) {
    const today = S.todayISO();
    const snap = dayStats(data, today);
    const session = data.activeSession;
    const found = session ? S.findActivity(data.categories, session.activityId) : null;
    const banner = data.usingSample ? '<div class="banner"><p>This sample week is here so the calendar and insights have something to read. Clear it from Profile when you want only your own logs.</p></div>' : "";
    const running = session ? '<div class="banner"><div><strong>Currently tracking</strong><div>' + esc(found ? found.activity.name : "Activity") + " · " + esc(session.title || "") + '</div></div><strong data-live-timer>' + esc(S.fmtElapsed(Date.now() - session.startedAt)) + '</strong></div>' : "";
    return '<div class="topbar"><div><p class="eyebrow">' + esc(S.prettyDate(today)) + "</p><h2>" + esc(greet(data.profile.displayName)) + '</h2><p class="muted">Here is your day at a glance.</p></div><a class="btn" href="#/track">Track time</a></div>' +
      banner + running +
      stats([
        { label: "Time tracked", value: S.fmtMinutes(snap.tracked) },
        { label: "Study time", value: S.fmtMinutes(snap.study) },
        { label: "Personal activities", value: S.fmtMinutes(snap.personal) },
        { label: "Activities logged", value: String(snap.count) }
      ]) +
      '<div class="dash-main"><article class="card"><h3>Where did your tracked time go?</h3>' +
      donut(snap.cats.map(function (cat) { return { label: cat.name, value: cat.minutes, color: cat.color }; })) +
      (snap.sleep ? '<p class="small">Sleep logged separately: ' + esc(S.fmtMinutes(snap.sleep)) + ".</p>" : "") +
      "</article><article class=\"card\"><h3>Today’s activity summary</h3>" + table(rowsFor(data, snap.all)) + "</article></div>" +
      '<article class="card" style="margin-top:14px"><h3>Shape of the day</h3>' + strip(data, snap.all) + '<a href="#/day">Open the timeline</a></article>';
  }

  function track(data, ui) {
    const today = S.todayISO();
    const session = data.activeSession;
    const groups = data.categories.map(function (cat) {
      return "<div><p class=\"kicker\">" + esc(cat.name) + '</p><div class="activity-group">' + cat.activities.map(function (act) {
        return '<button type="button" class="chip' + (ui.trackActivityId === act.id ? " is-on" : "") + '" data-action="pick-activity" data-id="' + esc(act.id) + '"><i style="background:' + esc(cat.color) + '"></i>' + esc(act.name) + "</button>";
      }).join("") + "</div></div>";
    }).join("");
    let starter = "";
    if (session) {
      const found = S.findActivity(data.categories, session.activityId);
      starter = '<div class="card"><p class="kicker">Currently tracking</p><h3>' + esc(found ? found.activity.name : "Activity") + "</h3><p>" + esc(session.title || "") + '</p><div class="timer" data-live-timer>' + esc(S.fmtElapsed(Date.now() - session.startedAt)) + '</div><button class="btn" type="button" data-action="stop-session">Stop and save</button></div>';
    } else {
      const selected = S.findActivity(data.categories, ui.trackActivityId);
      starter = '<div class="card"><h3>Start a new session</h3><p class="muted">Choose an activity' + (selected ? ": " + esc(selected.activity.name) : "") + '.</p><label for="work-on">What are you working on?</label><input id="work-on" placeholder="DSA practice"><p class="small">Ready to start. A saved session keeps running if you refresh this page.</p>' +
        (ui.formError ? '<p class="error">' + esc(ui.formError) + "</p>" : "") +
        '<button class="btn" type="button" data-action="start-session"' + (selected ? "" : " disabled") + ">Start tracking</button></div>";
    }
    const logs = S.trackedEntries(S.entriesOn(data, today));
    return '<div class="topbar"><div><p class="eyebrow">Track time</p><h2>What are you doing right now?</h2></div></div><div class="split" style="grid-template-columns: 1.1fr .9fr"><div class="card activity-grid">' + groups + "</div>" + starter + "</div>" +
      '<form class="card" data-action="manual" style="margin-top:14px"><h3>Add a missed block</h3><p class="muted">Use this when the timer never started. You can still edit or delete it afterwards.</p>' +
      '<div class="row-2"><div><label>Date</label><input type="date" name="date" value="' + today + '"></div><div><label>Activity</label><select name="activity">' + activityOptions(data, ui.trackActivityId) + '</select></div></div>' +
      '<label>What was it</label><input name="title" placeholder="Assignment, walk, call">' +
      '<div class="row-2"><div><label>Start</label><input type="time" name="start" value="09:00"></div><div><label>End</label><input type="time" name="end" value="10:00"></div></div>' +
      '<label>Or duration in minutes, if you leave the end time and fill this</label><input name="duration" type="number" min="1" max="1440" placeholder="90">' +
      '<div class="actions"><button class="btn" type="submit">Save entry</button></div></form>' +
      '<article class="card" style="margin-top:14px"><h3>Today’s logs</h3><div class="table-wrap"><table><thead><tr><th>Activity</th><th>Time</th><th></th></tr></thead><tbody>' +
      (logs.length ? logs.map(function (entry) {
        return "<tr><td><strong>" + esc(entry.title) + "</strong><div class=\"small\">" + esc(S.displayActivity(data, entry)) + " · " + esc(S.displayCategory(data, entry).name) + "</div></td><td>" + esc(S.fmtClock(entry.startMin) + "–" + S.fmtClock(entry.endMin)) + "</td><td><button class=\"btn-text\" type=\"button\" data-action=\"edit-entry\" data-id=\"" + esc(entry.id) + "\">Edit</button></td></tr>";
      }).join("") : '<tr><td colspan="3">No logs yet today.</td></tr>') + "</tbody></table></div></article>";
  }

  function timelineList(data, entries, ui) {
    if (!entries.length) {
      return '<div class="card"><h3>This day is empty</h3><p class="muted">Add the first activity, including rest if you want the night in the picture.</p><button class="btn" type="button" data-action="select-gap" data-start="480" data-end="540">Add an activity</button></div>';
    }
    return '<div class="timeline">' + S.daySegments(entries).map(function (seg) {
      const label = S.fmtClock(seg.startMin) + "–" + S.fmtClock(seg.endMin);
      if (seg.type === "gap") {
        const on = ui.daySelection && ui.daySelection.type === "gap" && ui.daySelection.start === seg.startMin;
        return '<button type="button" class="block is-gap' + (on ? " is-on" : "") + '" data-action="select-gap" data-start="' + seg.startMin + '" data-end="' + seg.endMin + '"><time>' + label + '</time><span class="block-copy"><strong>Untracked</strong><span>' + esc(S.fmtMinutes(seg.endMin - seg.startMin)) + "</span></span></button>";
      }
      const cat = S.displayCategory(data, seg.entry);
      const on = ui.daySelection && ui.daySelection.type === "entry" && ui.daySelection.id === seg.entry.id;
      return '<button type="button" class="block' + (on ? " is-on" : "") + '" data-action="select-entry" data-id="' + esc(seg.entry.id) + '"><time>' + label + '</time><span class="block-bar" style="background:' + cat.color + '"></span><span class="block-copy"><strong>' + esc(seg.entry.title) + "</strong><span>" + esc(S.displayActivity(data, seg.entry)) + " · " + esc(cat.name) + " · " + esc(S.fmtMinutes(S.duration(seg.entry))) + "</span></span></button>";
    }).join("") + "</div>";
  }

  function detail(data, ui) {
    const sel = ui.daySelection;
    if (!sel) return '<aside class="card"><h3>Activity details</h3><p class="muted">Choose a block to change its activity, split it, or remove it. Choose an untracked stretch to fill only the part you remember.</p></aside>';
    if (sel.type === "gap") {
      return '<aside class="card"><h3>Untracked ' + esc(S.fmtClock(sel.start)) + "–" + esc(S.fmtClock(sel.end)) + '</h3><p class="muted">There is no log here. That can be rest, an errand, or a timer you forgot. It is not labeled as wasted.</p><form data-action="save-gap"><input type="hidden" name="start" value="' + sel.start + '"><input type="hidden" name="end" value="' + sel.end + '"><label>Activity</label><select name="activity">' + activityOptions(data) + '</select><label>What was it</label><input name="title"><div class="actions"><button class="btn" type="submit">Add this activity</button></div></form></aside>';
    }
    const entry = data.entries.find(function (item) { return item.id === sel.id; });
    if (!entry) return '<aside class="card"><p>That log is no longer here.</p></aside>';
    const mid = Math.round((entry.startMin + entry.endMin) / 2);
    return '<aside class="card"><h3>' + esc(entry.title) + '</h3><p class="small">' + esc(S.fmtClock(entry.startMin)) + "–" + esc(S.fmtClock(entry.endMin)) + " · " + esc(S.fmtMinutes(S.duration(entry))) + '</p><form data-action="save-entry"><input type="hidden" name="id" value="' + esc(entry.id) + '"><label>Activity</label><select name="activity">' + activityOptions(data, entry.activityId) + '</select><label>Title</label><input name="title" value="' + esc(entry.title) + '"><div class="row-2"><div><label>Start</label><input type="time" name="start" value="' + esc(S.clockInput(entry.startMin)) + '"></div><div><label>End</label><input type="time" name="end" value="' + esc(S.clockInput(entry.endMin)) + '"></div></div><div class="actions"><button class="btn" type="submit">Save changes</button><button class="btn-danger" type="button" data-action="delete-entry" data-id="' + esc(entry.id) + '">Delete</button></div></form>' +
      '<form data-action="split-entry"><input type="hidden" name="id" value="' + esc(entry.id) + '"><label>Split at</label><input type="time" name="at" value="' + esc(S.clockInput(mid)) + '"><button class="btn-ghost" type="submit">Split into two</button></form></aside>';
  }

  function dayPage(data, ui) {
    const entries = S.entriesOn(data, ui.dayDate);
    return '<div class="topbar"><div><p class="eyebrow">My day</p><h2>' + esc(S.prettyDate(ui.dayDate)) + '</h2></div><div class="actions"><button class="btn-ghost" type="button" data-action="shift-day" data-dir="-1">Previous</button><button class="btn-ghost" type="button" data-action="shift-day" data-dir="1">Next</button></div></div>' +
      '<p class="page-intro">The day in the order it happened. Select any block for its start, end, and category. Untracked stretches are shown on their own.</p>' +
      strip(data, entries) + '<div class="day-layout" style="grid-template-columns: 1.2fr .8fr">' + timelineList(data, entries, ui) + detail(data, ui) + "</div>";
  }

  function shade(mins) {
    if (mins <= 0) return "";
    if (mins < 120) return " shade-1";
    if (mins < 240) return " shade-2";
    if (mins < 420) return " shade-3";
    return " shade-4";
  }

  function breakdown(data, iso) {
    const snap = dayStats(data, iso);
    const lines = snap.cats.map(function (cat) {
      return "<li><span>" + esc(cat.name) + "</span><b>" + esc(S.fmtMinutes(cat.minutes)) + "</b></li>";
    }).join("");
    return '<article class="card"><h3>' + esc(S.prettyDate(iso)) + "</h3><ul class=\"legend\"><li><span>Total tracked</span><b>" + esc(S.fmtMinutes(snap.tracked)) + "</b></li>" + lines + "</ul>" +
      (snap.sleep ? '<p class="small">Sleep: ' + esc(S.fmtMinutes(snap.sleep)) + "</p>" : "") +
      '<button class="btn" type="button" data-action="open-day" data-date="' + iso + '">Open this day</button></article>';
  }

  function calendar(data, ui) {
    const cursor = ui.calCursor;
    const views = ["day", "week", "month"].map(function (view) {
      return '<button type="button" class="' + (ui.calView === view ? "btn" : "btn-ghost") + '" data-action="cal-view" data-view="' + view + '">' + view[0].toUpperCase() + view.slice(1) + "</button>";
    }).join("");
    let body = "";
    if (ui.calView === "month") {
      const start = S.startOfMonth(cursor);
      const blanks = (S.parseISO(start).getDay() + 6) % 7;
      const count = S.daysInMonth(cursor);
      let cells = "";
      for (let i = 0; i < blanks; i++) cells += '<span class="day-cell is-out"></span>';
      for (let day = 1; day <= count; day++) {
        const iso = S.addDays(start, day - 1);
        const mins = S.sumMinutes(S.trackedEntries(S.entriesOn(data, iso)));
        cells += '<button type="button" class="day-cell' + shade(mins) + (iso === S.todayISO() ? " is-today" : "") + (iso === ui.calSelected ? " is-on" : "") + '" data-action="pick-day" data-date="' + iso + '"><strong>' + day + '</strong><div class="small">' + (mins ? esc(S.fmtMinutes(mins)) : "") + "</div></button>";
      }
      body = '<div class="month-grid">' + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(function (d) { return '<span class="dow">' + d + "</span>"; }).join("") + cells + "</div>";
    } else if (ui.calView === "week") {
      const days = S.rangeDays(cursor, "week");
      body = '<div class="week-grid">' + days.map(function (iso) {
        const entries = S.trackedEntries(S.entriesOn(data, iso));
        return '<button type="button" class="week-col' + (iso === S.todayISO() ? " is-today" : "") + '" data-action="pick-day" data-date="' + iso + '"><strong>' + esc(S.weekdayName(iso, "short")) + " " + iso.slice(8) + '</strong><div class="mini">' +
          entries.map(function (entry) {
            const cat = S.displayCategory(data, entry);
            return '<i style="background:' + cat.color + ";width:" + Math.max(20, Math.min(100, (S.duration(entry) / 180) * 100)) + '%"></i>';
          }).join("") + "</div></button>";
      }).join("") + "</div>";
    } else {
      ui.dayDate = cursor;
      body = timelineList(data, S.entriesOn(data, cursor), ui);
    }
    const selected = ui.calSelected || (ui.calView === "day" ? cursor : "");
    return '<div class="topbar"><div><p class="eyebrow">Calendar</p><h2>' + esc(S.monthLabel(cursor)) + '</h2></div><div class="actions"><button class="btn-ghost" type="button" data-action="shift-cal" data-dir="-1">Previous</button><button class="btn-ghost" type="button" data-action="shift-cal" data-dir="1">Next</button></div></div>' +
      '<div class="cal-switch">' + views + "</div>" +
      '<div class="cal-layout" style="grid-template-columns: 1.4fr .8fr;margin-top:14px"><div class="card">' + body + "</div>" + (selected ? breakdown(data, selected) : '<article class="card"><p class="muted">Select a date to see tracked time, study, hobbies, exercise, and the rest of that day.</p></article>') + "</div>";
  }

  function bars(items) {
    const max = Math.max.apply(null, items.map(function (item) { return item.minutes; }).concat([1]));
    return '<div class="bars">' + items.map(function (item) {
      const h = item.future ? 4 : Math.max(4, (item.minutes / max) * 140);
      return '<span style="height:' + h + 'px;opacity:' + (item.future ? 0.35 : 1) + '" title="' + esc(S.fmtMinutes(item.minutes)) + '"></span>';
    }).join("") + '</div><div class="bar-labels">' + items.map(function (item) { return "<span>" + esc(item.label) + "</span>"; }).join("") + "</div>";
  }

  function insights(data, ui) {
    const report = S.buildInsights(data, S.todayISO());
    const goals = report.goals.map(function (item) {
      if (!item.category) return "";
      return '<article class="goal"><div class="inline" style="justify-content:space-between"><strong>' + esc(item.category.name) + "</strong><span>" + esc(S.fmtMinutes(item.minutes)) + " / " + esc(S.fmtMinutes(item.target)) + " · " + esc(item.goal.period) + '</span></div><div class="goal-meter"><i style="width:' + (item.ratio * 100) + "%;background:" + item.category.color + '"></i></div><button class="btn-text" type="button" data-action="delete-goal" data-id="' + esc(item.goal.id) + '">Remove target</button></article>';
    }).join("");
    const maxCompare = Math.max.apply(null, report.comparison.reduce(function (list, row) {
      list.push(row.thisWeek, row.lastWeek);
      return list;
    }, [1]));
    return '<div class="topbar"><div><p class="eyebrow">Insights</p><h2>What the log is showing</h2></div></div><p class="page-intro">Observations come only from recorded activities. They describe the pattern. They do not tell you that a quiet hour was a mistake.</p>' +
      '<div class="obs">' + report.observations.map(function (line) { return "<p>" + esc(line) + "</p>"; }).join("") + "</div>" +
      '<div class="dash-main"><article class="card"><h3>Starting patterns</h3><p class="small">Each mark is the first logged activity of a day, between 05:00 and 12:00.</p>' +
      report.starts.map(function (start) {
        const clamped = Math.min(Math.max(start.min, 300), 720);
        const left = ((clamped - 300) / 420) * 100;
        return '<div class="start-row"><span>' + esc(start.date.slice(8) + " " + S.weekdayName(start.date, "short")) + '</span><div class="start-track"><i style="left:calc(' + left + '% - 7px);background:' + (start.weekend ? "#c4622d" : "#0f6e62") + '"></i></div></div>';
      }).join("") + (report.starts.length ? "" : "<p class=\"muted\">No starting times yet.</p>") +
      '</article><article class="card"><h3>Activity comparison</h3><p class="small">This week beside last week.</p><div class="compare">' +
      report.comparison.map(function (row) {
        return '<div class="track"><strong>' + esc(row.name) + '</strong><div class="meter"><i style="width:' + (row.thisWeek / maxCompare * 100) + "%;background:" + row.color + '"></i></div><div class="meter"><i style="width:' + (row.lastWeek / maxCompare * 100) + '%;background:#d9cfc2"></i></div><span class="small">This week ' + esc(S.fmtMinutes(row.thisWeek)) + " · Last week " + esc(S.fmtMinutes(row.lastWeek)) + "</span></div>";
      }).join("") + "</div></article></div>" +
      '<article class="card" style="margin-top:14px"><h3>Weekly time analysis</h3>' + bars(report.weekBars) + "</article>" +
      '<section style="margin-top:14px"><h3>Personal targets</h3><div class="obs" style="margin-top:10px">' + (goals || '<p class="muted">No targets yet.</p>') + "</div>" +
      '<form class="card" data-action="goal" style="margin-top:12px"><div class="row-2"><div><label>Category</label><select name="category">' + data.categories.map(function (cat) {
        return '<option value="' + esc(cat.id) + '">' + esc(cat.name) + "</option>";
      }).join("") + '</select></div><div><label>Every</label><select name="period"><option value="daily">Day</option><option value="weekly">Week</option></select></div></div><label>Hours</label><input name="hours" type="number" min="0.5" max="24" step="0.5" value="1"><div class="actions"><button class="btn" type="submit">Add target</button></div></form></section>';
  }

  function plan(data, ui) {
    const date = ui.planDate;
    const previous = S.addDays(date, -1);
    const yesterday = S.trackedEntries(S.entriesOn(data, previous));
    const blocks = ui.planBlocks || [];
    const cmp = S.comparePlan(blocks, S.entriesOn(data, date));
    return '<div class="topbar"><div><p class="eyebrow">Plan</p><h2>Plan ' + esc(S.prettyDate(date)) + '</h2></div><div class="actions"><button class="btn-ghost" type="button" data-action="shift-plan" data-dir="-1">Previous</button><button class="btn-ghost" type="button" data-action="shift-plan" data-dir="1">Next</button></div></div>' +
      '<p class="page-intro">Tomorrow starts from the day you actually had. Adjust the draft, then keep it as the plan.</p><div class="day-layout" style="grid-template-columns: .8fr 1.2fr">' +
      '<article class="card"><h3>' + esc(S.prettyDate(previous)) + '</h3><p class="small">' + esc(S.fmtMinutes(S.sumMinutes(yesterday))) + " tracked</p><div class=\"timeline\">" +
      (yesterday.length ? yesterday.map(function (entry) {
        return '<div class="plan-block"><strong>' + esc(entry.title) + "</strong><span class=\"small\">" + esc(S.fmtClock(entry.startMin)) + "–" + esc(S.fmtClock(entry.endMin)) + " · " + esc(S.displayCategory(data, entry).name) + "</span></div>";
      }).join("") : "<p>Nothing logged on this reference day.</p>") +
      '</div><button class="btn" type="button" data-action="draft-plan">Draft the plan from this day</button></article>' +
      '<form class="card" data-action="save-plan"><h3>Planned blocks</h3>' + blocks.map(function (block) {
        return '<div class="plan-row" data-plan-block="' + esc(block.id) + '" style="display:grid;grid-template-columns:1.2fr 1fr .7fr .7fr auto;margin-top:8px"><select data-field="activity">' + activityOptions(data, block.activityId) + '</select><input data-field="title" value="' + esc(block.title) + '" placeholder="Intention"><input data-field="start" type="time" value="' + esc(S.clockInput(block.startMin)) + '"><input data-field="end" type="time" value="' + esc(S.clockInput(block.endMin)) + '"><button class="icon-btn" type="button" data-action="remove-plan-block" data-id="' + esc(block.id) + '">Remove</button></div>';
      }).join("") + '<div class="actions"><button class="btn-ghost" type="button" data-action="add-plan-block">Add block</button><button class="btn" type="submit">Save plan</button></div></form></div>' +
      '<article class="card" style="margin-top:14px"><h3>Plan beside what was logged</h3>' +
      (cmp.rows.length ? '<ul class="legend">' + cmp.rows.map(function (row) {
        return "<li><span>" + esc(row.block.title || "Planned block") + " · " + esc(S.fmtMinutes(row.planned)) + "</span><b>" + esc(row.status) + "</b></li>";
      }).join("") + "</ul>" : "<p class=\"muted\">Save a plan, then this list shows which blocks happened.</p>") +
      (cmp.unplanned.length ? "<p class=\"small\">Logged and not in the plan: " + esc(cmp.unplanned.map(function (entry) { return entry.title; }).join(", ")) + ".</p>" : "") + "</article>";
  }

  function reports(data, ui) {
    const report = S.buildReport(data, ui.reportAnchor, ui.reportRange);
    return '<div class="topbar"><div><p class="eyebrow">Reports</p><h2>' + esc(report.title) + '</h2></div><div class="actions"><button class="' + (ui.reportRange === "week" ? "btn" : "btn-ghost") + '" type="button" data-action="report-range" data-range="week">Week</button><button class="' + (ui.reportRange === "month" ? "btn" : "btn-ghost") + '" type="button" data-action="report-range" data-range="month">Month</button><button class="btn-ghost" type="button" data-action="shift-report" data-dir="-1">Previous</button><button class="btn-ghost" type="button" data-action="shift-report" data-dir="1">Next</button></div></div>' +
      '<p class="page-intro">' + esc(report.narrative) + "</p>" +
      stats([
        { label: "Tracked", value: S.fmtMinutes(report.total) },
        { label: "Days with logs", value: String(report.activeDays) },
        { label: "Daily average", value: S.fmtMinutes(report.dailyAvg) },
        { label: "Longest block", value: report.longest ? S.fmtMinutes(S.duration(report.longest)) : "—" }
      ]) +
      '<article class="card" style="margin-top:14px"><h3>Each day</h3>' + bars(report.daily) + "</article>" +
      '<div class="dash-main"><article class="card"><h3>By category</h3>' + table(report.byCategory.map(function (cat) {
        return { title: cat.name, activity: report.total ? Math.round(cat.minutes / report.total * 100) + "% of tracked time" : "", category: cat.name, time: S.fmtMinutes(cat.minutes) };
      })) + '</article><article class="card"><h3>Longest activities</h3>' + table(report.byActivity.map(function (act) {
        return { title: act.title, activity: act.activity, category: "", time: S.fmtMinutes(act.minutes) };
      })) + "</article></div>";
  }

  function settings(data, ui) {
    const p = data.profile;
    return '<div class="topbar"><div><p class="eyebrow">Profile</p><h2>Settings</h2></div></div>' +
      '<form class="card" data-action="settings"><div class="row-2"><div><label>Display name</label><input name="name" value="' + esc(p.displayName) + '"></div><div><label>Time zone</label><select name="timezone">' + S.zoneList().map(function (zone) {
        return '<option value="' + esc(zone) + '"' + (zone === p.timezone ? " selected" : "") + ">" + esc(zone.replace(/_/g, " ")) + "</option>";
      }).join("") + '</select></div></div><div class="row-2"><div><label>Day starts</label><input type="time" name="dayStart" value="' + esc(p.dayStart) + '"></div><div><label>Day ends</label><input type="time" name="dayEnd" value="' + esc(p.dayEnd) + '"></div></div>' +
      "<h3>Categories and activities</h3><p class=\"small\">These names are yours. Renaming them updates the tracker. Logs keep the category you chose at the time.</p>" +
      categoryEditor(data.categories) +
      (ui.formError ? '<p class="error">' + esc(ui.formError) + "</p>" : "") +
      '<div class="actions"><button class="btn" type="submit">Save profile</button></div></form>' +
      '<article class="card" style="margin-top:14px"><h3>This browser</h3><p class="muted">Logs, plans, and targets stay on this computer. The C program in this folder keeps a separate text log if you want the same records outside the browser.</p><div class="actions"><button class="btn-ghost" type="button" data-action="reload-sample">Reload sample week</button><button class="btn-ghost" type="button" data-action="clear-data">Clear logs</button><button class="btn-text" type="button" data-action="logout">Log out</button><button class="btn-danger" type="button" data-action="delete-account">Delete account</button></div></article>';
  }

  function page(path, ui) {
    const data = S.current();
    const titles = {
      "/": "Where is my time",
      "/features": "Features · Where is my time",
      "/how": "How it works · Where is my time",
      "/about": "About · Where is my time",
      "/login": "Log in · Where is my time",
      "/signup": "Get started · Where is my time",
      "/dashboard": "Dashboard · Where is my time",
      "/track": "Track time · Where is my time",
      "/day": "My day · Where is my time",
      "/calendar": "Calendar · Where is my time",
      "/insights": "Insights · Where is my time",
      "/plan": "Plan · Where is my time",
      "/reports": "Reports · Where is my time",
      "/settings": "Profile · Where is my time"
    };
    document.title = titles[path] || "Where is my time";
    if (path === "/login") return login(ui);
    if (path === "/signup") return signup(ui);
    if (!data) return landing();
    if (path === "/dashboard") return shell(data, path, dashboard(data, ui), ui);
    if (path === "/track") return shell(data, path, track(data, ui), ui);
    if (path === "/day") return shell(data, path, dayPage(data, ui), ui);
    if (path === "/calendar") return shell(data, path, calendar(data, ui), ui);
    if (path === "/insights") return shell(data, path, insights(data, ui), ui);
    if (path === "/plan") return shell(data, path, plan(data, ui), ui);
    if (path === "/reports") return shell(data, path, reports(data, ui), ui);
    if (path === "/settings") return shell(data, path, settings(data, ui), ui);
    return landing();
  }

  window.WimtRender = { page: page, esc: esc };
})();
