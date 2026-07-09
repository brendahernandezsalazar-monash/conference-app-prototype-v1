const apiBaseUrl = "https://script.google.com/macros/s/AKfycbwFNyUoQLTAthm6eE9DPKnSRJnyFasqTKSPofsZyhzhU02MGVLPSEwPntPJcZrD6S3a/exec";

const fallbackParticipants = [
  {
    participantId: 1,
    fullName: "Alex Tan",
    email: "alex.tan@example.com",
    institution: "Monash University"
  },
  {
    participantId: 2,
    fullName: "Jordan Patel",
    email: "jordan.patel@example.com",
    institution: "University of Melbourne"
  },
  {
    participantId: 3,
    fullName: "Samira Chen",
    email: "samira.chen@example.com",
    institution: "RMIT University"
  },
  {
    participantId: 4,
    fullName: "Taylor Nguyen",
    email: "taylor.nguyen@example.com",
    institution: "Deakin University"
  }
];

const fallbackBadges = [
  {
    badgeId: "stand-visit",
    badgeName: "Product Stand Visit",
    badgeType: "stand",
    description: "Visit the sponsor or product stand during registration.",
    code: "STAND01",
    points: 1
  },
  {
    badgeId: "poster-dr-smith",
    badgeName: "Poster - Dr Smith",
    badgeType: "poster",
    description: "Visit Dr Smith's poster and collect its badge.",
    code: "POSTER01",
    points: 1
  },
  {
    badgeId: "poster-a2",
    badgeName: "Poster A2",
    badgeType: "poster",
    description: "Visit poster station A2 and collect its badge.",
    code: "POSTER02",
    points: 1
  },
  {
    badgeId: "poster-b1",
    badgeName: "Poster B1",
    badgeType: "poster",
    description: "Visit poster station B1 and collect its badge.",
    code: "POSTER03",
    points: 1
  },
  {
    badgeId: "poster-b2",
    badgeName: "Poster B2",
    badgeType: "poster",
    description: "Visit poster station B2 and collect its badge.",
    code: "POSTER04",
    points: 1
  }
];

const fallbackProgram = [
  { timeLabel: "8:00am - 8:45am", startMinutes: 480, endMinutes: 525, session: "Registration & Coffee", location: "Foyer" },
  { timeLabel: "8:45am - 9:00am", startMinutes: 525, endMinutes: 540, session: "Welcome and Opening Remarks", location: "Main Auditorium" },
  { timeLabel: "9:00am - 9:40am", startMinutes: 540, endMinutes: 580, session: "Keynotes: Prof. Michelle Lazarus and Dr Pariece Nelligan", location: "Main Auditorium" },
  { timeLabel: "9:40am - 10:10am", startMinutes: 580, endMinutes: 610, session: "Morning Tea & Networking", location: "Foyer" },
  { timeLabel: "10:10am - 11:10am", startMinutes: 610, endMinutes: 670, session: "Workshop Session 1", location: "Breakout Rooms" },
  { timeLabel: "11:15am - 12:15pm", startMinutes: 675, endMinutes: 735, session: "Workshop Session 2", location: "Breakout Rooms" },
  { timeLabel: "12:15pm - 12:45pm", startMinutes: 735, endMinutes: 765, session: "Poster Wave A", location: "Dining Area" },
  { timeLabel: "12:45pm - 1:15pm", startMinutes: 765, endMinutes: 795, session: "Poster Wave B", location: "Dining Area" },
  { timeLabel: "1:30pm - 2:15pm", startMinutes: 810, endMinutes: 855, session: "Workshop Session 3", location: "Breakout Rooms" },
  { timeLabel: "2:20pm - 3:05pm", startMinutes: 860, endMinutes: 905, session: "Workshop Session 4", location: "Breakout Rooms" },
  { timeLabel: "3:05pm - 3:30pm", startMinutes: 905, endMinutes: 930, session: "Afternoon Tea", location: "Foyer" },
  { timeLabel: "3:30pm - 4:15pm", startMinutes: 930, endMinutes: 975, session: "Keynote: Prof. Claudia Krebs", location: "Main Auditorium" },
  { timeLabel: "4:15pm - 4:30pm", startMinutes: 975, endMinutes: 990, session: "Conference Closure & Door Prizes", location: "Main Auditorium" }
];

const storageKeys = {
  email: "conference_static_email",
  claims: "conference_static_claims"
};

const state = {
  email: window.localStorage.getItem(storageKeys.email) || "",
  pendingCode: new URLSearchParams(window.location.search).get("code"),
  claims: loadClaims(),
  flashTimeout: null,
  activeView: "home",
  participants: fallbackParticipants,
  badges: fallbackBadges,
  program: fallbackProgram,
  loading: true
};

const authPanel = document.querySelector("#auth-panel");
const sidebarNav = document.querySelector("#sidebar-nav");
const flashMessage = document.querySelector("#flash-message");
const nowOnTitle = document.querySelector("#now-on-title");
const nowOnLocation = document.querySelector("#now-on-location");
const currentSessionDetail = document.querySelector("#current-session-detail");
const badgeCount = document.querySelector("#badge-count");
const badgePoints = document.querySelector("#badge-points");
const programBody = document.querySelector("#program-body");
const badgesBody = document.querySelector("#badges-body");
const claimsBody = document.querySelector("#claims-body");
const progressSummary = document.querySelector("#progress-summary");
const qrStatus = document.querySelector("#qr-status");
const badgeForm = document.querySelector("#badge-form");
const badgeCodeInput = document.querySelector("#badge-code");
const viewSections = {
  home: document.querySelector("#home-section"),
  program: document.querySelector("#program-section"),
  badge: document.querySelector("#badge-section"),
  progress: document.querySelector("#progress-section")
};

function loadClaims() {
  try {
    const raw = window.localStorage.getItem(storageKeys.claims);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveClaims() {
  window.localStorage.setItem(storageKeys.claims, JSON.stringify(state.claims));
}

function findParticipant(email) {
  return state.participants.find((participant) => participant.email === email.toLowerCase()) || null;
}

function getCurrentMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function getActiveSession() {
  const currentMinutes = getCurrentMinutes();
  return state.program.find((item) => currentMinutes >= item.startMinutes && currentMinutes < item.endMinutes) || null;
}

function getClaimsForUser() {
  if (!state.email) {
    return [];
  }
  return state.claims.filter((claim) => claim.email === state.email);
}

function getTotalPoints() {
  return getClaimsForUser().reduce((sum, claim) => {
    const badge = state.badges.find((item) => item.badgeId === claim.badgeId);
    return sum + (badge?.points || 0);
  }, 0);
}

function normalizeParticipants(rows) {
  return rows.map((row) => ({
    participantId: Number(row.participant_id || row.participantId || 0),
    fullName: String(row.full_name || row.fullName || ""),
    email: String(row.email || "").trim().toLowerCase(),
    institution: String(row.institution || "")
  }));
}

function normalizeBadges(rows) {
  return rows.map((row) => ({
    badgeId: String(row.badge_id || row.badgeId || ""),
    badgeName: String(row.badge_name || row.badgeName || ""),
    badgeType: String(row.badge_type || row.badgeType || ""),
    description: String(row.description || ""),
    code: String(row.code || "").trim().toUpperCase(),
    points: Number(row.points || 0)
  }));
}

function normalizeProgram(rows) {
  return rows.map((row) => ({
    timeLabel: String(row.time_label || row.timeLabel || ""),
    startMinutes: Number(row.start_minutes || row.startMinutes || 0),
    endMinutes: Number(row.end_minutes || row.endMinutes || 0),
    session: String(row.session || ""),
    location: String(row.location || "")
  }));
}

function normalizeClaims(rows) {
  return rows.map((row) => ({
    email: String(row.email || "").trim().toLowerCase(),
    badgeId: String(row.badge_id || row.badgeId || ""),
    claimedAt: String(row.claimed_at || row.claimedAt || "")
  }));
}

async function loadBootstrapData() {
  const response = await fetch(`${apiBaseUrl}?action=bootstrap`);
  if (!response.ok) {
    throw new Error(`Bootstrap request failed with status ${response.status}`);
  }

  const payload = await response.json();
  const participants = normalizeParticipants(payload.participants || []);
  const badges = normalizeBadges(payload.badges || []);
  const program = normalizeProgram(payload.program || []);
  const claims = normalizeClaims(payload.badge_claims || []);

  state.participants = participants.length ? participants : fallbackParticipants;
  state.badges = badges.length ? badges : fallbackBadges;
  state.program = program.length ? program : fallbackProgram;
  state.claims = claims;
  state.loading = false;
}

function renderAuthPanel() {
  const participant = findParticipant(state.email);

  if (!participant) {
    authPanel.innerHTML = `
      <div class="auth-panel">
        <div class="auth-panel__header">
          <p class="eyebrow">Participant Login</p>
          <h2>Welcome Back</h2>
          <p class="auth-subtext">Enter your email once. This device will remember it for the conference.</p>
        </div>
        <form id="login-form" class="auth-panel">
          <label for="email">Email</label>
          <input id="email" name="email" type="email" placeholder="alex.tan@example.com" autocomplete="email">
          <button type="submit">Log in</button>
        </form>
      </div>
    `;

    document.querySelector("#login-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const email = String(formData.get("email") || "").trim().toLowerCase();

      if (!findParticipant(email)) {
        showFlash("That email is not on the participant list.", true);
        return;
      }

      state.email = email;
      window.localStorage.setItem(storageKeys.email, email);
      renderAll();
      showFlash(`Welcome ${findParticipant(email).fullName}`);
      processPendingCode();
    });

    return;
  }

  authPanel.innerHTML = `
    <div class="auth-panel">
      <div class="welcome-card">
        <p class="eyebrow">Participant</p>
        <h2>Welcome ${participant.fullName}</h2>
        <p>${participant.institution}</p>
      </div>
      <button id="logout-button" class="button--secondary" type="button">Log out</button>
    </div>
  `;

  document.querySelector("#logout-button").addEventListener("click", () => {
    state.email = "";
    state.pendingCode = new URLSearchParams(window.location.search).get("code");
    window.localStorage.removeItem(storageKeys.email);
    state.activeView = "home";
    renderAll();
    showFlash("You have been logged out.");
  });
}

function renderSidebarNav() {
  const participant = findParticipant(state.email);

  if (!participant) {
    sidebarNav.innerHTML = "";
    return;
  }

  sidebarNav.innerHTML = `
    <div class="sidebar-nav">
      <button class="sidebar-nav__button" type="button" data-view="home">Home</button>
      <button class="sidebar-nav__button" type="button" data-view="program">Full Program</button>
      <button class="sidebar-nav__button" type="button" data-view="badge">Badge Hunt</button>
      <button class="sidebar-nav__button" type="button" data-view="progress">My Progress</button>
    </div>
  `;

  sidebarNav.querySelectorAll("[data-view]").forEach((button) => {
    if (button.dataset.view === state.activeView) {
      button.style.background = "rgba(11, 44, 115, 0.14)";
    }

    button.addEventListener("click", () => {
      state.activeView = button.dataset.view;
      renderAll();
    });
  });
}

function renderActiveView() {
  Object.entries(viewSections).forEach(([key, element]) => {
    if (!element) {
      return;
    }

    element.classList.toggle("hidden", key !== state.activeView);
  });
}

function renderProgram() {
  const active = getActiveSession();

  if (active) {
    nowOnTitle.textContent = active.session;
    nowOnLocation.textContent = `${active.timeLabel} • ${active.location}`;
    currentSessionDetail.innerHTML = `
      <h3>${active.session}</h3>
      <p>${active.timeLabel}</p>
      <p>${active.location}</p>
    `;
  } else {
    nowOnTitle.textContent = "No session is active right now";
    nowOnLocation.textContent = "Check the full program below.";
    currentSessionDetail.innerHTML = `
      <h3>No session is active right now</h3>
      <p>The full program is still available below.</p>
    `;
  }

  const currentMinutes = getCurrentMinutes();
  programBody.innerHTML = state.program.map((item) => `
    <tr class="${currentMinutes >= item.startMinutes && currentMinutes < item.endMinutes ? "is-live" : ""}">
      <td>${item.timeLabel}</td>
      <td>${item.session}</td>
      <td>${item.location}</td>
    </tr>
  `).join("");
}

function renderBadges() {
  badgesBody.innerHTML = state.badges.map((badge) => `
    <tr>
      <td>${badge.badgeName}</td>
      <td>${badge.badgeType}</td>
      <td><code>${badge.code}</code></td>
      <td>${badge.points}</td>
    </tr>
  `).join("");
}

function renderProgress() {
  const participant = findParticipant(state.email);
  const userClaims = getClaimsForUser();
  const points = getTotalPoints();

  badgeCount.textContent = String(userClaims.length);
  badgePoints.textContent = `${points} point${points === 1 ? "" : "s"} so far`;

  if (!participant) {
    progressSummary.textContent = "Log in to see your progress and claim QR badges.";
    claimsBody.innerHTML = `
      <tr>
        <td colspan="4">No participant is logged in yet.</td>
      </tr>
    `;
    return;
  }

  progressSummary.textContent = `${participant.fullName} • ${participant.institution}`;

  if (userClaims.length === 0) {
    claimsBody.innerHTML = `
      <tr>
        <td colspan="4">No badges claimed yet.</td>
      </tr>
    `;
    return;
  }

  claimsBody.innerHTML = userClaims.map((claim) => {
    const badge = state.badges.find((item) => item.badgeId === claim.badgeId);
    return `
      <tr>
        <td>${badge?.badgeName || claim.badgeId}</td>
        <td>${badge?.badgeType || ""}</td>
        <td>${new Date(claim.claimedAt).toLocaleString()}</td>
        <td>${badge?.points || 0}</td>
      </tr>
    `;
  }).join("");
}

function renderQrStatus() {
  if (!state.pendingCode) {
    qrStatus.textContent = "No QR badge is waiting right now.";
    return;
  }

  if (!state.email) {
    qrStatus.textContent = `QR badge ${state.pendingCode.toUpperCase()} is ready. Log in on this device to collect it automatically.`;
    return;
  }

  qrStatus.textContent = `QR badge ${state.pendingCode.toUpperCase()} is ready for collection.`;
}

function claimBadge(code) {
  const normalizedCode = String(code || "").trim().toUpperCase();

  if (!state.email) {
    showFlash("Log in before collecting badges.", true);
    return Promise.resolve(false);
  }

  const badge = state.badges.find((item) => item.code === normalizedCode);

  if (!badge) {
    showFlash("That badge code was not recognised.", true);
    return Promise.resolve(false);
  }

  const duplicate = state.claims.some(
    (claim) => claim.email === state.email && claim.badgeId === badge.badgeId
  );

  if (duplicate) {
    showFlash("Badge already claimed.", true);
    return Promise.resolve(false);
  }

  return fetch(apiBaseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify({
      action: "claimBadge",
      email: state.email,
      badge_id: badge.badgeId,
      claimed_at: new Date().toISOString()
    })
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Claim request failed with status ${response.status}`);
      }
      return response.json();
    })
    .then((payload) => {
      if (!payload.ok) {
        showFlash(payload.message || "Could not claim badge.", true);
        return false;
      }

      state.claims.push({
        email: String(payload.claim.email || state.email).toLowerCase(),
        badgeId: payload.claim.badge_id,
        claimedAt: payload.claim.claimed_at
      });
      renderProgress();
      showFlash(`${payload.message} - ${badge.badgeName}`);
      return true;
    })
    .catch(() => {
      showFlash("Could not reach Google Sheets right now.", true);
      return false;
    });
}

function processPendingCode() {
  if (!state.pendingCode || !state.email) {
    renderQrStatus();
    return;
  }

  claimBadge(state.pendingCode).then((claimed) => {
    if (claimed) {
      state.activeView = "badge";
      const url = new URL(window.location.href);
      url.searchParams.delete("code");
      window.history.replaceState({}, "", url.toString());
      state.pendingCode = "";
    }
    renderQrStatus();
  });
}

function showFlash(message, isError = false) {
  window.clearTimeout(state.flashTimeout);
  flashMessage.textContent = message;
  flashMessage.classList.remove("hidden");
  flashMessage.style.background = isError ? "#fff1f0" : "#e6fff2";
  flashMessage.style.color = isError ? "#a3362b" : "#16724c";
  flashMessage.style.borderColor = isError ? "rgba(163, 54, 43, 0.18)" : "rgba(22, 114, 76, 0.18)";
  state.flashTimeout = window.setTimeout(() => {
    flashMessage.classList.add("hidden");
  }, 3200);
}

function renderAll() {
  renderAuthPanel();
  renderSidebarNav();
  renderActiveView();
  renderProgram();
  renderBadges();
  renderProgress();
  renderQrStatus();
}

badgeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const code = badgeCodeInput.value;
  claimBadge(code).then((claimed) => {
    if (claimed) {
      badgeCodeInput.value = "";
    }
  });
});

renderAll();
loadBootstrapData()
  .then(() => {
    renderAll();
    processPendingCode();
  })
  .catch(() => {
    state.loading = false;
    renderAll();
    showFlash("Using fallback demo data because Google Sheets could not be loaded.", true);
  });
window.setInterval(renderProgram, 300000);
