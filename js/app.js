(function () {
  const S = window.WimtStore;
  const R = window.WimtRender;
  const app = document.getElementById("app");
  let timerHandle = null;

  const ui = {
    notice: "",
    loginError: "",
    signupError: "",
    signup: null,
    menu: false,
    formError: "",
    trackActivityId: "study-studying",
    dayDate: S.todayISO(),
    daySelection: null,
    calView: "month",
    calCursor: S.todayISO(),
    calSelected: S.todayISO().slice(0, 8) + "12",
    planDate: S.addDays(S.todayISO(), 1),
    planBlocks: null,
    planLoadedFor: "",
    reportRange: "week",
    reportAnchor: S.todayISO(),
    modal: null
  };

  if (ui.calSelected > S.todayISO()) ui.calSelected = S.todayISO();

  function path() {
    const raw = (location.hash || "#/").replace(/^#/, "");
    return raw.split("?")[0] || "/";
  }

  function render() {
    const current = path();
    const privatePaths = ["/dashboard", "/track", "/day", "/calendar", "/insights", "/plan", "/reports", "/settings"];
    if (privatePaths.indexOf(current) !== -1 && !S.current()) {
      location.hash = "#/login";
      return;
    }
    if ((current === "/login" || current === "/signup") && S.current()) {
      location.hash = "#/dashboard";
      return;
    }
    if (current === "/signup" && !ui.signup) {
      ui.signup = {
        step: 1,
        displayName: "",
        email: "",
        password: "",
        timezone: S.detectedZone(),
        dayStart: "06:00",
        dayEnd: "23:00",
        categories: S.defaultCategories(),
        useSample: true
      };
    }
    if (current === "/plan") ensurePlan();
    app.innerHTML = R.page(current, ui);
    const anchor = { "/features": "features", "/how": "how", "/about": "about" }[current];
    if (anchor) {
      requestAnimationFrame(function () {
        const node = document.getElementById(anchor);
        if (node) node.scrollIntoView();
      });
    }
    clearInterval(timerHandle);
    if (S.current() && S.current().activeSession) {
      timerHandle = setInterval(tick, 1000);
    }
  }

  function tick() {
    const data = S.current();
    if (!data || !data.activeSession) return;
    const text = S.fmtElapsed(Date.now() - data.activeSession.startedAt);
    document.querySelectorAll("[data-live-timer]").forEach(function (node) {
      node.textContent = text;
    });
  }

  function ensurePlan() {
    const data = S.current();
    if (!data) return;
    if (ui.planLoadedFor === ui.planDate && ui.planBlocks) return;
    ui.planBlocks = ((data.plans && data.plans[ui.planDate]) || []).map(function (block) {
      return Object.assign({}, block);
    });
    ui.planLoadedFor = ui.planDate;
  }

  function scrapeCats() {
    const root = document.querySelector("[data-cat-editor]");
    if (!root) return null;
    const cats = [];
    root.querySelectorAll("[data-cat-id]").forEach(function (card) {
      const activities = [];
      card.querySelectorAll("[data-act-id]").forEach(function (row) {
        activities.push({
          id: row.dataset.actId,
          name: row.querySelector("[data-field=act-name]").value.trim() || "Untitled"
        });
      });
      cats.push({
        id: card.dataset.catId,
        name: card.querySelector("[data-field=cat-name]").value.trim() || "Untitled",
        color: card.dataset.color,
        activities: activities
      });
    });
    return cats;
  }

  function rememberCategories() {
    const cats = scrapeCats();
    if (!cats) return null;
    if (ui.signup && path() === "/signup") ui.signup.categories = cats;
    return cats;
  }

  function scrapePlan() {
    const blocks = [];
    document.querySelectorAll("[data-plan-block]").forEach(function (row) {
      const activityId = row.querySelector("[data-field=activity]").value;
      const data = S.current();
      const found = S.findActivity(data.categories, activityId);
      const start = S.parseClock(row.querySelector("[data-field=start]").value);
      const end = S.parseClock(row.querySelector("[data-field=end]").value);
      blocks.push({
        id: row.dataset.planBlock,
        activityId: activityId,
        categoryId: found ? found.category.id : "other",
        title: row.querySelector("[data-field=title]").value.trim(),
        startMin: start == null ? 9 * 60 : start,
        endMin: end == null ? 10 * 60 : end
      });
    });
    return blocks;
  }

  function captureSignupStep() {
    const d = ui.signup;
    if (!d) return;
    if (d.step === 1 && document.getElementById("su-name")) {
      d.displayName = document.getElementById("su-name").value.trim();
      d.email = document.getElementById("su-email").value.trim();
      d.password = document.getElementById("su-password").value;
    }
    if (d.step === 2 && document.getElementById("zone")) {
      d.timezone = document.getElementById("zone").value;
      d.dayStart = document.getElementById("day-start").value || "06:00";
      d.dayEnd = document.getElementById("day-end").value || "23:00";
    }
    if (d.step === 3) {
      rememberCategories();
      const chosen = document.querySelector('input[name="sample"]:checked');
      if (chosen) d.useSample = chosen.value === "yes";
    }
  }

  function clockOrNull(value) {
    return S.parseClock(value);
  }

  function readSpan(form) {
    const start = clockOrNull(form.start.value);
    let end = clockOrNull(form.end.value);
    const duration = Number(form.duration ? form.duration.value : "");
    if (start == null) return { error: "Enter a start time." };
    if ((end == null || form.end.value === "") && duration > 0) end = start + duration;
    if (end == null) return { error: "Enter an end time or a duration." };
    if (end <= start) return { error: "The end needs to be after the start." };
    if (end > 1440) return { error: "Keep the entry inside a single day." };
    return { start: start, end: end };
  }

  const actions = {
    "public-menu": function () {
      const nav = document.getElementById("public-links");
      if (nav) nav.classList.toggle("is-open");
    },
    "signup-next": function () {
      captureSignupStep();
      ui.signupError = "";
      if (ui.signup.step === 1) {
        if (!ui.signup.displayName) ui.signupError = "Add a display name.";
        else if (ui.signup.email.indexOf("@") === -1) ui.signupError = "Enter an email address.";
        else if (ui.signup.password.length < 6) ui.signupError = "Use a password of at least 6 characters.";
      }
      if (ui.signup.step === 2 && ui.signup.dayEnd <= ui.signup.dayStart) {
        ui.signupError = "Choose a day end that is later than the start.";
      }
      if (!ui.signupError) ui.signup.step += 1;
      render();
    },
    "signup-back": function () {
      captureSignupStep();
      ui.signupError = "";
      ui.signup.step = Math.max(1, ui.signup.step - 1);
      render();
    },
    "signup-finish": function () {
      captureSignupStep();
      const result = S.register(ui.signup);
      if (!result.ok) {
        ui.signupError = result.error;
        render();
        return;
      }
      ui.signup = null;
      location.hash = "#/dashboard";
    },
    "pick-activity": function (btn) {
      ui.trackActivityId = btn.dataset.id;
      ui.formError = "";
      render();
    },
    "start-session": function () {
      const data = S.current();
      const found = S.findActivity(data.categories, ui.trackActivityId);
      if (!found) {
        ui.formError = "Choose an activity first.";
        render();
        return;
      }
      if (data.activeSession) {
        ui.formError = "Stop the current session before starting another.";
        render();
        return;
      }
      const title = (document.getElementById("work-on").value || found.activity.name).trim();
      S.update(function (record) {
        record.activeSession = {
          activityId: found.activity.id,
          categoryId: found.category.id,
          title: title,
          startedAt: Date.now()
        };
      });
      ui.notice = "Tracking " + found.activity.name + ".";
      render();
    },
    "stop-session": function () {
      const data = S.current();
      if (!data.activeSession) return;
      const rows = S.sessionToEntries(data, data.activeSession, new Date());
      S.update(function (record) {
        rows.forEach(function (row) { record.entries.push(row); });
        record.activeSession = null;
      });
      ui.notice = rows.length ? "Session saved." : "That session was too short to save.";
      ui.dayDate = S.todayISO();
      render();
    },
    "edit-entry": function (btn) {
      ui.modal = btn.dataset.id;
      ui.formError = "";
      render();
    },
    "close-modal": function () {
      ui.modal = null;
      ui.formError = "";
      render();
    },
    "delete-entry": function (btn) {
      const id = btn.dataset.id;
      S.update(function (record) {
        record.entries = record.entries.filter(function (entry) { return entry.id !== id; });
      });
      ui.modal = null;
      if (ui.daySelection && ui.daySelection.id === id) ui.daySelection = null;
      ui.notice = "Entry deleted.";
      render();
    },
    "select-entry": function (btn) {
      ui.daySelection = { type: "entry", id: btn.dataset.id };
      ui.formError = "";
      if (path() !== "/day" && path() !== "/calendar") {
        ui.dayDate = S.todayISO();
        location.hash = "#/day";
        return;
      }
      render();
    },
    "select-gap": function (btn) {
      ui.daySelection = { type: "gap", start: Number(btn.dataset.start), end: Number(btn.dataset.end) };
      if (path() === "/calendar") ui.calView = "day";
      render();
    },
    "shift-day": function (btn) {
      ui.dayDate = S.addDays(ui.dayDate, Number(btn.dataset.dir));
      ui.daySelection = null;
      render();
    },
    "cal-view": function (btn) {
      ui.calView = btn.dataset.view;
      render();
    },
    "pick-day": function (btn) {
      ui.calSelected = btn.dataset.date;
      ui.calCursor = btn.dataset.date;
      render();
    },
    "shift-cal": function (btn) {
      const dir = Number(btn.dataset.dir);
      if (ui.calView === "month") {
        const d = S.parseISO(ui.calCursor);
        d.setMonth(d.getMonth() + dir);
        ui.calCursor = S.toISO(d);
      } else if (ui.calView === "week") {
        ui.calCursor = S.addDays(ui.calCursor, dir * 7);
      } else {
        ui.calCursor = S.addDays(ui.calCursor, dir);
      }
      render();
    },
    "open-day": function (btn) {
      ui.dayDate = btn.dataset.date;
      ui.daySelection = null;
      location.hash = "#/day";
    },
    "delete-goal": function (btn) {
      S.update(function (record) {
        record.goals = record.goals.filter(function (goal) { return goal.id !== btn.dataset.id; });
      });
      ui.notice = "Target removed.";
      render();
    },
    "draft-plan": function () {
      const data = S.current();
      const previous = S.addDays(ui.planDate, -1);
      ui.planBlocks = S.trackedEntries(S.entriesOn(data, previous)).map(function (entry) {
        return {
          id: S.uid(),
          activityId: entry.activityId,
          categoryId: entry.categoryId,
          title: entry.title,
          startMin: entry.startMin,
          endMin: entry.endMin
        };
      });
      ui.planLoadedFor = ui.planDate;
      ui.notice = ui.planBlocks.length ? "Draft copied from the previous day. Save it when it looks right." : "The previous day has no tracked activities to copy.";
      render();
    },
    "add-plan-block": function () {
      const data = S.current();
      ui.planBlocks = scrapePlan();
      const first = data.categories[0] && data.categories[0].activities[0];
      if (!first) return;
      ui.planBlocks.push({
        id: S.uid(),
        activityId: first.id,
        categoryId: data.categories[0].id,
        title: "",
        startMin: 9 * 60,
        endMin: 10 * 60
      });
      ui.planLoadedFor = ui.planDate;
      render();
    },
    "remove-plan-block": function (btn) {
      ui.planBlocks = scrapePlan().filter(function (block) { return block.id !== btn.dataset.id; });
      ui.planLoadedFor = ui.planDate;
      render();
    },
    "shift-plan": function (btn) {
      ui.planDate = S.addDays(ui.planDate, Number(btn.dataset.dir));
      ui.planBlocks = null;
      ui.planLoadedFor = "";
      render();
    },
    "report-range": function (btn) {
      ui.reportRange = btn.dataset.range;
      render();
    },
    "shift-report": function (btn) {
      const dir = Number(btn.dataset.dir);
      if (ui.reportRange === "month") {
        const d = S.parseISO(ui.reportAnchor);
        d.setMonth(d.getMonth() + dir);
        ui.reportAnchor = S.toISO(d);
      } else {
        ui.reportAnchor = S.addDays(ui.reportAnchor, dir * 7);
      }
      render();
    },
    "add-cat": function () {
      const cats = rememberCategories() || scrapeCats();
      if (!cats) return;
      cats.push({ id: S.uid(), name: "New category", color: S.PALETTE[cats.length % S.PALETTE.length], activities: [{ id: S.uid(), name: "New activity" }] });
      storeCats(cats);
    },
    "remove-cat": function (btn) {
      let cats = rememberCategories() || scrapeCats();
      cats = cats.filter(function (cat) { return cat.id !== btn.dataset.id; });
      if (!cats.length) {
        ui.signupError = "Keep at least one category.";
        ui.formError = "Keep at least one category.";
        render();
        return;
      }
      storeCats(cats);
    },
    "add-act": function (btn) {
      const card = btn.closest("[data-cat-id]");
      const name = card.querySelector("[data-field=new-act]").value.trim();
      const cats = rememberCategories() || scrapeCats();
      if (!name) return;
      cats.forEach(function (cat) {
        if (cat.id === btn.dataset.id) cat.activities.push({ id: S.uid(), name: name });
      });
      storeCats(cats);
    },
    "remove-act": function (btn) {
      const cats = rememberCategories() || scrapeCats();
      cats.forEach(function (cat) {
        if (cat.id === btn.dataset.cat) cat.activities = cat.activities.filter(function (act) { return act.id !== btn.dataset.id; });
      });
      storeCats(cats);
    },
    "paint-cat": function (btn) {
      const cats = rememberCategories() || scrapeCats();
      cats.forEach(function (cat) {
        if (cat.id === btn.dataset.id) cat.color = btn.dataset.color;
      });
      storeCats(cats);
    },
    "reload-sample": function () {
      S.reloadSample();
      ui.planBlocks = null;
      ui.planLoadedFor = "";
      ui.notice = "Sample week reloaded.";
      render();
    },
    "clear-data": function () {
      S.clearEntries();
      ui.planBlocks = null;
      ui.planLoadedFor = "";
      ui.notice = "Logs cleared. Categories and targets are still here.";
      render();
    },
    logout: function () {
      S.logout();
      location.hash = "#/";
    },
    "delete-account": function () {
      S.destroyAccount();
      ui.signup = null;
      location.hash = "#/";
    }
  };

  function storeCats(cats) {
    if (path() === "/settings") {
      S.update(function (record) { record.categories = cats; });
    }
    render();
  }

  document.body.addEventListener("click", function (event) {
    const btn = event.target.closest("[data-action]");
    if (!btn || btn.closest("form[data-action]") && btn.type === "submit") return;
    const fn = actions[btn.dataset.action];
    if (!fn) return;
    event.preventDefault();
    fn(btn);
  });

  document.body.addEventListener("submit", function (event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.dataset.action) return;
    event.preventDefault();
    ui.formError = "";
    const name = form.dataset.action;

    if (name === "login") {
      const result = S.login(form.email.value, form.password.value);
      if (!result.ok) {
        ui.loginError = result.error;
        render();
        return;
      }
      ui.loginError = "";
      location.hash = "#/dashboard";
      return;
    }

    if (name === "manual") {
      const span = readSpan(form);
      if (span.error) {
        ui.formError = span.error;
        ui.notice = span.error;
        render();
        return;
      }
      const activityId = form.activity.value;
      S.update(function (record) {
        record.entries.push(S.makeEntry(record.categories, {
          date: form.date.value,
          activityId: activityId,
          title: form.title.value,
          startMin: span.start,
          endMin: span.end
        }));
      });
      ui.notice = "Entry saved to " + S.prettyDate(form.date.value) + ".";
      render();
      return;
    }

    if (name === "save-edit" || name === "save-entry") {
      const id = form.id.value;
      const start = S.parseClock(form.start.value);
      const end = S.parseClock(form.end.value);
      if (start == null || end == null || end <= start) {
        ui.formError = "Check the start and end times.";
        ui.notice = ui.formError;
        render();
        return;
      }
      const date = form.date ? form.date.value : ui.dayDate;
      S.update(function (record) {
        record.entries = record.entries.map(function (entry) {
          if (entry.id !== id) return entry;
          return S.makeEntry(record.categories, {
            id: entry.id,
            date: date || entry.date,
            activityId: form.activity.value,
            title: form.title.value,
            startMin: start,
            endMin: end
          });
        });
      });
      ui.modal = null;
      ui.notice = "Entry updated.";
      render();
      return;
    }

    if (name === "save-gap") {
      const start = Number(form.start.value);
      const end = Number(form.end.value);
      S.update(function (record) {
        record.entries.push(S.makeEntry(record.categories, {
          date: ui.dayDate,
          activityId: form.activity.value,
          title: form.title.value,
          startMin: start,
          endMin: end
        }));
      });
      ui.daySelection = null;
      ui.notice = "Activity added to the open stretch.";
      render();
      return;
    }

    if (name === "split-entry") {
      const at = S.parseClock(form.at.value);
      const id = form.id.value;
      let error = "";
      S.update(function (record) {
        const entry = record.entries.find(function (item) { return item.id === id; });
        if (!entry || at == null || at <= entry.startMin || at >= entry.endMin) {
          error = "Pick a split time strictly inside the block.";
          return;
        }
        const second = S.makeEntry(record.categories, {
          date: entry.date,
          activityId: entry.activityId,
          title: entry.title,
          startMin: at,
          endMin: entry.endMin
        });
        entry.endMin = at;
        record.entries.push(second);
      });
      ui.notice = error || "Split into two blocks. You can rename either one.";
      render();
      return;
    }

    if (name === "goal") {
      const hours = Number(form.hours.value);
      if (!hours || hours <= 0) return;
      S.update(function (record) {
        record.goals.push({
          id: S.uid(),
          categoryId: form.category.value,
          period: form.period.value,
          minutes: Math.round(hours * 60)
        });
      });
      ui.notice = "Target saved.";
      render();
      return;
    }

    if (name === "save-plan") {
      const blocks = scrapePlan().filter(function (block) { return block.endMin > block.startMin; });
      ui.planBlocks = blocks;
      ui.planLoadedFor = ui.planDate;
      S.update(function (record) {
        if (!record.plans) record.plans = {};
        record.plans[ui.planDate] = blocks;
      });
      ui.notice = "Plan saved.";
      render();
      return;
    }

    if (name === "settings") {
      const cats = scrapeCats();
      if (!cats || !cats.length || cats.some(function (cat) { return !cat.activities.length; })) {
        ui.formError = "Each category needs a name and at least one activity.";
        render();
        return;
      }
      if (form.dayEnd.value <= form.dayStart.value) {
        ui.formError = "Choose a day end that is later than the start.";
        render();
        return;
      }
      S.update(function (record) {
        record.profile.displayName = form.name.value.trim() || record.profile.displayName;
        record.profile.timezone = form.timezone.value;
        record.profile.dayStart = form.dayStart.value;
        record.profile.dayEnd = form.dayEnd.value;
        record.categories = cats;
      });
      ui.notice = "Profile saved.";
      render();
    }
  });

  window.addEventListener("hashchange", render);
  render();
})();
