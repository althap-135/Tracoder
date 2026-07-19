'use strict';

// =====================================================================
// APP STATE
// =====================================================================
const App = {
  currentView: 'login',
  currentUser: null,
  regData: {}, // temp registration data
  regLeetcodeStats: null,
  facultyFilters: { search: '', dept: '', year: '', section: '', sort: 'totalSolved', inactiveOnly: false },
};

// =====================================================================
// TOAST NOTIFICATION SYSTEM
// =====================================================================
function showToast(title, msg, type = 'info', duration = 4000) {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || '💬'}</div>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      ${msg ? `<div class="toast-msg">${msg}</div>` : ''}
    </div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 320);
  }, duration);
}

// =====================================================================
// ROUTER
// =====================================================================
function navigate(view) {
  const views = ['login', 'register', 'teacher-register', 'student', 'leaderboard', 'faculty', 'analytics'];
  views.forEach(v => {
    const el = document.getElementById(`${v}-view`);
    if (el) {
      el.classList.remove('active');
      el.style.display = 'none';
    }
  });

  const target = document.getElementById(`${view}-view`);
  if (target) {
    target.classList.add('active');
    // login-view uses flex layout for centering; all other views use block
    target.style.display = view === 'login' ? 'flex' : 'block';
  }

  App.currentView = view;
  updateNav(view);
  updateTopbar(view);

  if (view === 'student' && App.currentUser?.role === 'student') {
    renderStudentDashboard(App.currentUser.studentId);
  } else if (view === 'leaderboard') {
    renderLeaderboard();
  } else if (view === 'faculty') {
    renderFacultyDashboard();
  } else if (view === 'analytics') {
    renderAnalytics();
  }
}

function updateTopbar(view) {
  const sidebar = document.getElementById('sidebar');
  const topbar = document.getElementById('topbar');
  const mainContent = document.getElementById('main-content');

  const isAuth = view !== 'login' && view !== 'register' && view !== 'teacher-register';
  sidebar.classList.toggle('hidden', !isAuth);
  topbar.classList.toggle('hidden', !isAuth);
  mainContent.classList.toggle('full-width', !isAuth);

  const titles = {
    student: '🎓 My Dashboard',
    leaderboard: '🏆 Leaderboard',
    faculty: '👨‍🏫 Teacher Dashboard',
    analytics: '📊 Analytics',
  };
  const el = document.getElementById('topbar-title');
  if (el) el.textContent = titles[view] || 'LeetCode Tracker';
}

function updateNav(view) {
  const sidebar = document.getElementById('sidebar-nav');
  if (!sidebar || !App.currentUser) return;

  const role = App.currentUser.role;
  const navItems = [];

  if (role === 'student') {
    navItems.push(
      { icon: '🎓', label: 'My Dashboard', view: 'student' },
      { icon: '🏆', label: 'Leaderboard', view: 'leaderboard' },
      { icon: '📊', label: 'Analytics', view: 'analytics' },
    );
  } else if (role === 'faculty' || role === 'admin') {
    // Teachers (faculty) and legacy admin accounts both get teacher nav
    navItems.push(
      { icon: '👨‍🏫', label: 'Student View', view: 'faculty' },
      { icon: '🏆', label: 'Leaderboard', view: 'leaderboard' },
      { icon: '📊', label: 'Analytics', view: 'analytics' },
    );
  }

  sidebar.innerHTML = `
    <div class="nav-section-label">Navigation</div>
    ${navItems.map(item => `
      <div class="nav-item ${view === item.view ? 'active' : ''}" data-view="${item.view}">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </div>
    `).join('')}
  `;

  sidebar.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', () => {
      navigate(el.dataset.view);
      document.getElementById('sidebar').classList.remove('mobile-open');
      document.getElementById('mobile-overlay').classList.remove('active');
    });
  });

  // Update user info in sidebar footer
  const u = App.currentUser;
  document.getElementById('sidebar-avatar').textContent = u.name.charAt(0).toUpperCase();
  document.getElementById('sidebar-user-name').textContent = u.name;
  document.getElementById('sidebar-user-role').textContent = u.role === 'faculty' ? 'Teacher' : u.role;
}

// =====================================================================
// AUTH
// =====================================================================
function initAuth() {
  const user = AuthService.getCurrentUser();
  if (user) {
    App.currentUser = user;
    afterLogin(user);
  } else {
    navigate('login');
  }
}

function afterLogin(user) {
  App.currentUser = user;
  // admin accounts (legacy) are redirected to teacher dashboard
  const roleViews = { student: 'student', faculty: 'faculty', admin: 'faculty' };
  navigate(roleViews[user.role] || 'faculty');
}

// =====================================================================
// LOGIN FORM
// =====================================================================
function initLoginView() {
  let selectedRole = 'student';

  document.querySelectorAll('.role-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      selectedRole = tab.dataset.role;
      // Toggle registration links based on selected role
      const studentLink = document.getElementById('link-student-reg');
      const teacherLink = document.getElementById('link-teacher-reg');
      if (studentLink) studentLink.style.display = selectedRole === 'student' ? '' : 'none';
      if (teacherLink) teacherLink.style.display = selectedRole === 'faculty' ? '' : 'none';
    });
  });

  document.getElementById('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    btn.innerHTML = '<div class="loading-spinner"></div> Signing in...';
    btn.disabled = true;
    errEl.style.display = 'none';

    await sleep(300);

    const user = AuthService.login(username, password);
    if (!user) {
      errEl.textContent = '❌ Invalid username or password.';
      errEl.style.display = 'block';
      btn.innerHTML = 'Sign In →';
      btn.disabled = false;
      return;
    }

    btn.innerHTML = '✅ Welcome!';
    setTimeout(() => {
      btn.innerHTML = 'Sign In →';
      btn.disabled = false;
      afterLogin(user);
      showToast(`Welcome, ${user.name}!`, `Logged in as ${user.role === 'faculty' ? 'Teacher' : user.role}`, 'success');
    }, 500);
  });

  document.getElementById('go-register').addEventListener('click', () => navigate('register'));
  document.getElementById('go-teacher-register').addEventListener('click', () => navigate('teacher-register'));
  document.getElementById('login-theme-toggle').addEventListener('click', toggleTheme);
}

// =====================================================================
// REGISTRATION FORM
// =====================================================================
function initRegisterView() {
  let currentStep = 1;
  let leetcodeVerified = false;

  function goToStep(step) {
    [1, 2, 3].forEach(s => {
      document.getElementById(`reg-step-${s}`).style.display = s === step ? '' : 'none';
      const dot = document.getElementById(`step-${s}`);
      dot.classList.toggle('active', s === step);
      dot.classList.toggle('done', s < step);
    });
    [1, 2].forEach(l => {
      const line = document.getElementById(`step-line-${l}`);
      line.classList.toggle('done', l < step);
    });
    currentStep = step;
  }

  document.getElementById('back-to-login').addEventListener('click', () => navigate('login'));
  document.getElementById('reg-theme-toggle').addEventListener('click', toggleTheme);

  document.getElementById('reg-step1-next').addEventListener('click', () => {
    const name = document.getElementById('reg-name').value.trim();
    const regnum = document.getElementById('reg-regnum').value.trim();
    const dept = document.getElementById('reg-dept').value;
    const year = document.getElementById('reg-year').value;
    const section = document.getElementById('reg-section').value;
    const email = document.getElementById('reg-email').value.trim();

    if (!name || !regnum || !dept || !year || !section || !email) {
      showToast('Incomplete', 'Please fill all fields.', 'warning'); return;
    }

    if (StudentService.existsByRegisterNumber(regnum)) {
      showToast('Duplicate', `Register number ${regnum} already registered.`, 'error'); return;
    }

    App.regData = { name, registerNumber: regnum, department: dept, year, section, email };
    goToStep(2);
  });

  document.getElementById('reg-step2-back').addEventListener('click', () => goToStep(1));

  document.getElementById('verify-leetcode-btn').addEventListener('click', async () => {
    const username = document.getElementById('reg-leetcode').value.trim();
    if (!username) { showToast('Required', 'Enter your LeetCode username', 'warning'); return; }

    const btn = document.getElementById('verify-leetcode-btn');
    btn.innerHTML = '<div class="loading-spinner"></div>';
    btn.disabled = true;

    const stats = await LeetCodeAPI.fetchProfile(username);
    btn.innerHTML = 'Verify';
    btn.disabled = false;

    if (stats.error) {
      showToast('Not Found', stats.error, 'error');
      document.getElementById('reg-step2-next').disabled = true;
      document.getElementById('leetcode-preview').style.display = 'none';
      return;
    }

    App.regLeetcodeStats = stats;
    leetcodeVerified = true;
    document.getElementById('reg-step2-next').disabled = false;

    // Show preview
    const preview = document.getElementById('leetcode-preview');
    preview.style.display = '';
    preview.innerHTML = `
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
        <div class="user-avatar" style="width:44px;height:44px;font-size:18px;">${username.charAt(0).toUpperCase()}</div>
        <div>
          <div style="font-weight:700;">@${username}</div>
          <div style="font-size:12px; color:var(--text-muted);">LeetCode Profile Verified ✅</div>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:12px; text-align:center;">
        <div><div style="font-size:20px; font-weight:800; font-family:'JetBrains Mono',monospace;">${stats.totalSolved}</div><div style="font-size:11px; color:var(--text-muted);">Total</div></div>
        <div><div style="font-size:20px; font-weight:800; color:var(--easy-color);">${stats.easySolved}</div><div style="font-size:11px; color:var(--text-muted);">Easy</div></div>
        <div><div style="font-size:20px; font-weight:800; color:var(--medium-color);">${stats.mediumSolved}</div><div style="font-size:11px; color:var(--text-muted);">Medium</div></div>
        <div><div style="font-size:20px; font-weight:800; color:var(--hard-color);">${stats.hardSolved}</div><div style="font-size:11px; color:var(--text-muted);">Hard</div></div>
      </div>
    `;
    showToast('Verified!', `@${username} found on LeetCode`, 'success');
  });

  document.getElementById('reg-step2-next').addEventListener('click', () => {
    if (!leetcodeVerified) { showToast('Verify first', 'Please verify your LeetCode username', 'warning'); return; }
    App.regData.leetcodeUsername = document.getElementById('reg-leetcode').value.trim();
    goToStep(3);
  });

  document.getElementById('reg-step3-back').addEventListener('click', () => goToStep(2));

  document.getElementById('register-form').addEventListener('submit', async e => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-pass').value;
    const errEl = document.getElementById('reg-error');
    errEl.style.display = 'none';

    if (!username || !password) { showToast('Fill all fields', '', 'warning'); return; }
    if (password.length < 6) {
      errEl.textContent = 'Password must be at least 6 characters.';
      errEl.style.display = 'block'; return;
    }

    const student = StudentService.add({
      ...App.regData,
      leetcodeStats: App.regLeetcodeStats,
      registeredAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    });

    const result = AuthService.registerStudent(username, password, student.id);
    if (result.error) {
      // Remove the student we just added since registration failed
      StudentService.delete(student.id);
      errEl.textContent = result.error;
      errEl.style.display = 'block'; return;
    }

    showToast('Account Created!', `Welcome, ${App.regData.name || username}!`, 'success');

    // Build session directly from the registration result — avoids a second localStorage read
    const session = { ...result, studentId: student.id };
    delete session.password;
    Storage.set(STORAGE_KEYS.CURRENT_USER, session);

    const savedRegData = { ...App.regData };
    App.regData = {};
    App.regLeetcodeStats = null;
    goToStep(1);
    afterLogin(session);
  });
}

// =====================================================================
// STUDENT DASHBOARD
// =====================================================================
function renderStudentDashboard(studentId) {
  ChartManager.destroyAll();
  const student = StudentService.getById(studentId);
  const container = document.getElementById('student-view-content');

  if (!student) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">😕</div>
        <h3>Profile not found</h3>
        <p>Your student profile could not be loaded.</p>
      </div>`;
    return;
  }

  const stats = student.leetcodeStats || {};
  const badges = getEarnedBadges(stats);
  const totalSolved = stats.totalSolved || 0;
  const easyPct = stats.totalEasy ? Math.round((stats.easySolved / stats.totalEasy) * 100) : 0;
  const medPct = stats.totalMedium ? Math.round((stats.mediumSolved / stats.totalMedium) * 100) : 0;
  const hardPct = stats.totalHard ? Math.round((stats.hardSolved / stats.totalHard) * 100) : 0;

  // Get college rank
  const allRanked = StudentService.getRanked('totalSolved');
  const collegeRank = allRanked.findIndex(s => s.id === student.id) + 1;
  const deptRanked = StudentService.getRanked('totalSolved').filter(s => s.department === student.department);
  const deptRank = deptRanked.findIndex(s => s.id === student.id) + 1;

  container.innerHTML = `
    <!-- Profile Hero -->
    <div class="profile-hero">
      <div class="profile-avatar-lg">${student.name.charAt(0)}</div>
      <div class="profile-info">
        <div class="profile-name">${student.name}</div>
        <div class="profile-meta">
          <span class="profile-meta-item">📋 ${student.registerNumber}</span>
          <span class="tag tag-dept">${student.department}</span>
          <span class="tag tag-year">${student.year}</span>
          <span class="tag tag-section">Section ${student.section}</span>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <a class="leetcode-link" href="https://leetcode.com/${student.leetcodeUsername}" target="_blank">
            🟡 @${student.leetcodeUsername} ↗
          </a>
          <span class="tag" style="font-size:11px;">🏫 College Rank #${collegeRank}</span>
          <span class="tag" style="font-size:11px;">🏢 ${student.department} Rank #${deptRank}</span>
          ${stats.streak > 0 ? `<span class="tag tag-active">🔥 ${stats.streak} day streak</span>` : ''}
        </div>
      </div>
      <div style="text-align:right; flex-shrink:0;">
        <button class="btn btn-primary btn-sm" id="refresh-student-btn">🔄 Refresh Stats</button>
        <div style="font-size:11px; color:var(--text-muted); margin-top:6px;">
          Updated: ${student.lastUpdated ? timeAgo(student.lastUpdated) : 'Never'}
        </div>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="grid-4 mb-24">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(124,58,237,0.15);">🎯</div>
        <div>
          <div class="stat-value" id="sc-total">0</div>
          <div class="stat-label">Total Solved</div>
          <div class="stat-change up">of ${(stats.totalQuestions || 3200).toLocaleString()} problems</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15);">✅</div>
        <div>
          <div class="stat-value" id="sc-global">0</div>
          <div class="stat-label">Global Ranking</div>
          <div class="stat-change">LeetCode worldwide</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.15);">⚔️</div>
        <div>
          <div class="stat-value" id="sc-contest">0</div>
          <div class="stat-label">Contest Rating</div>
          <div class="stat-change">Rank #${(stats.contestRank || 0).toLocaleString()}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(6,182,212,0.15);">📅</div>
        <div>
          <div class="stat-value" id="sc-active">0</div>
          <div class="stat-label">Active Days</div>
          <div class="stat-change up">🔥 ${stats.streak || 0} day streak</div>
        </div>
      </div>
    </div>

    <!-- Charts + Progress Rings -->
    <div class="grid-2 mb-24">
      <div class="card">
        <div class="card-title">Difficulty Breakdown</div>
        <canvas id="difficulty-doughnut" style="max-height:220px;"></canvas>
      </div>

      <div class="card">
        <div class="card-title">Skill Profile</div>
        <canvas id="student-radar" style="max-height:220px;"></canvas>
      </div>
    </div>

    <!-- Difficulty Progress Rings -->
    <div class="card mb-24">
      <div class="card-title">Problem Completion</div>
      <div style="display:flex; gap:24px; flex-wrap:wrap; align-items:center;">
        <div id="ring-easy" class="progress-ring-wrap"></div>
        <div id="ring-medium" class="progress-ring-wrap"></div>
        <div id="ring-hard" class="progress-ring-wrap"></div>
        <div style="flex:1; min-width:200px;">
          <div class="mb-12">
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
              <span class="text-success">Easy</span><span>${stats.easySolved || 0} / ${stats.totalEasy || 800}</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar-fill" style="background:var(--easy-color); width:${easyPct}%;"></div>
            </div>
          </div>
          <div class="mb-12">
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
              <span class="text-warning">Medium</span><span>${stats.mediumSolved || 0} / ${stats.totalMedium || 1700}</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar-fill" style="background:var(--medium-color); width:${medPct}%;"></div>
            </div>
          </div>
          <div class="mb-12">
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
              <span class="text-danger">Hard</span><span>${stats.hardSolved || 0} / ${stats.totalHard || 700}</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar-fill" style="background:var(--hard-color); width:${hardPct}%;"></div>
            </div>
          </div>
          <div>
            <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:5px;">
              <span style="color:var(--primary-light);">Acceptance</span>
              <span>${stats.acceptanceRate ? stats.acceptanceRate.toFixed(1) : 0}%</span>
            </div>
            <div class="progress-bar-wrap">
              <div class="progress-bar-fill" style="background:var(--primary); width:${stats.acceptanceRate || 0}%;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Heatmap -->
    <div class="card mb-24">
      <div class="card-title">📅 Coding Activity (Last 6 Months)</div>
      <div class="heatmap-container" id="student-heatmap"></div>
      <div class="heatmap-legend">
        <span>Less</span>
        <div class="heatmap-legend-cells">
          <div class="legend-cell" style="background:rgba(255,255,255,0.05);"></div>
          <div class="legend-cell level-1"></div>
          <div class="legend-cell level-2"></div>
          <div class="legend-cell level-3"></div>
          <div class="legend-cell level-4"></div>
        </div>
        <span>More</span>
      </div>
    </div>

    <!-- Achievements -->
    <div class="card mb-24">
      <div class="card-title">🏅 Achievements (${badges.length}/${BADGES.length})</div>
      <div class="badges-grid">
        ${BADGES.map(b => {
          const earned = badges.some(eb => eb.id === b.id);
          return `<div class="badge-chip ${earned ? '' : 'locked'}" title="${b.desc}">
            ${b.icon} ${b.label}
          </div>`;
        }).join('')}
      </div>
    </div>
  `;

  // Animate counters
  setTimeout(() => {
    animateCounter(document.getElementById('sc-total'), totalSolved, 800);
    animateCounter(document.getElementById('sc-global'), stats.ranking || 0, 800);
    animateCounter(document.getElementById('sc-contest'), stats.contestRating || 0, 800);
    animateCounter(document.getElementById('sc-active'), stats.totalActiveDays || 0, 800);

    // Progress rings
    createProgressRing('ring-easy', stats.easySolved || 0, stats.totalEasy || 800, 'var(--easy-color)', 'Easy');
    createProgressRing('ring-medium', stats.mediumSolved || 0, stats.totalMedium || 1700, 'var(--medium-color)', 'Medium');
    createProgressRing('ring-hard', stats.hardSolved || 0, stats.totalHard || 700, 'var(--hard-color)', 'Hard');

    // Charts
    if (totalSolved > 0) {
      createDifficultyChart('difficulty-doughnut', stats);
      createRadarChart('student-radar', stats);
    }

    // Heatmap
    renderHeatmap('student-heatmap', stats.submissionCalendar);
  }, 50);

  // Refresh button
  document.getElementById('refresh-student-btn').addEventListener('click', () => refreshStudentStats(student));
}

async function refreshStudentStats(student) {
  const btn = document.getElementById('refresh-student-btn');
  if (!btn) return;
  btn.innerHTML = '<div class="loading-spinner"></div>';
  btn.disabled = true;

  LeetCodeAPI.clearCache(student.leetcodeUsername);
  const stats = await LeetCodeAPI.fetchProfile(student.leetcodeUsername);

  if (stats.error) {
    showToast('Failed', stats.error, 'error');
  } else {
    StudentService.update(student.id, {
      leetcodeStats: stats,
      lastUpdated: new Date().toISOString(),
    });
    showToast('Updated!', 'LeetCode stats refreshed successfully', 'success');
    renderStudentDashboard(student.id);
  }
  btn.innerHTML = '🔄 Refresh Stats';
  btn.disabled = false;
}

// =====================================================================
// LEADERBOARD
// =====================================================================
let lbActiveTab = 'overall';
let lbDeptFilter = '';
let lbYearFilter = '';

function renderLeaderboard() {
  populateFilterDropdown('lb-dept-filter', DEPARTMENTS);

  const tabs = document.querySelectorAll('.lb-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      lbActiveTab = tab.dataset.tab;
      renderLeaderboardTable();
    });
  });

  document.getElementById('lb-dept-filter').addEventListener('change', e => {
    lbDeptFilter = e.target.value;
    renderLeaderboardTable();
  });

  document.getElementById('lb-year-filter').addEventListener('change', e => {
    lbYearFilter = e.target.value;
    renderLeaderboardTable();
  });

  renderLeaderboardTable();
}

function renderLeaderboardTable() {
  let students = StudentService.getAll().filter(s => s.leetcodeStats);

  if (lbDeptFilter) students = students.filter(s => s.department === lbDeptFilter);
  if (lbYearFilter) students = students.filter(s => s.year === lbYearFilter);

  const sortKeys = {
    overall: 'totalSolved',
    dept: 'totalSolved',
    year: 'totalSolved',
    section: 'totalSolved',
    easy: 'easySolved',
    medium: 'mediumSolved',
    hard: 'hardSolved',
  };

  const sortKey = sortKeys[lbActiveTab] || 'totalSolved';
  students.sort((a, b) => (b.leetcodeStats[sortKey] || 0) - (a.leetcodeStats[sortKey] || 0));

  // Podium
  const top3 = students.slice(0, 3);
  renderPodium(top3, sortKey);

  // Table
  const tbody = document.getElementById('lb-tbody');
  if (!students.length) {
    tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><div class="empty-icon">🏆</div><h3>No students yet</h3></div></td></tr>`;
    return;
  }

  tbody.innerHTML = students.map((s, i) => {
    const st = s.leetcodeStats;
    const rankClass = i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : 'rank-other';
    const medals = ['🥇', '🥈', '🥉'];
    return `
      <tr style="cursor:pointer;" onclick="openStudentDetail('${s.id}')">
        <td><span class="rank-badge ${rankClass}">${i < 3 ? medals[i] : i + 1}</span></td>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="user-avatar" style="width:32px;height:32px;font-size:13px;">${s.name.charAt(0)}</div>
            <div>
              <div style="font-weight:600; font-size:13px;">${s.name}</div>
              <div style="font-size:11px; color:var(--text-muted);">@${s.leetcodeUsername}</div>
            </div>
          </div>
        </td>
        <td><span class="tag tag-dept">${s.department}</span></td>
        <td><span class="tag tag-year" style="font-size:10px;">${s.year}</span></td>
        <td><strong class="mono">${st.totalSolved || 0}</strong></td>
        <td class="text-success">${st.easySolved || 0}</td>
        <td class="text-warning">${st.mediumSolved || 0}</td>
        <td class="text-danger">${st.hardSolved || 0}</td>
        <td class="mono">${st.contestRating || '—'}</td>
        <td>${st.streak > 0 ? `🔥${st.streak}` : '—'}</td>
      </tr>
    `;
  }).join('');
}

function renderPodium(top3, sortKey) {
  const podium = document.getElementById('lb-podium');
  if (top3.length < 1) { podium.innerHTML = ''; return; }

  const order = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
  const rankClasses = top3.length >= 3 ? ['rank-2', 'rank-1', 'rank-3'] : ['rank-1'];
  const crowns = ['🥈', '🥇', '🥉'];
  const crownsMap = top3.length >= 3 ? crowns : ['🥇'];

  podium.innerHTML = order.map((s, i) => {
    if (!s) return '';
    const actualRank = top3.indexOf(s) + 1;
    const st = s.leetcodeStats;
    return `
      <div class="podium-card rank-${actualRank}">
        <div class="podium-crown">${['🥇', '🥈', '🥉'][actualRank - 1]}</div>
        <div class="podium-avatar">${s.name.charAt(0)}</div>
        <div class="podium-name">${s.name.split(' ')[0]}</div>
        <div class="podium-dept">${s.department} · ${s.year}</div>
        <div class="podium-score">${(st[sortKey] || 0).toLocaleString()}</div>
      </div>
    `;
  }).join('');
}

// =====================================================================
// FACULTY DASHBOARD
// =====================================================================
function renderFacultyDashboard() {
  ChartManager.destroyAll();

  // Populate department filter
  populateFilterDropdown('f-dept-filter', DEPARTMENTS);

  // Welcome message
  const u = App.currentUser;
  const welcome = document.getElementById('faculty-welcome');
  if (welcome) welcome.textContent = `Welcome, ${u.name}${u.department ? ` (${u.department})` : ''}`;

  // Render summary stats
  renderFacultySummary();

  // Render table
  renderFacultyTable();

  // Event listeners for filters
  const inputs = ['faculty-search', 'f-dept-filter', 'f-year-filter', 'f-section-filter', 'f-sort'];
  inputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => {
      App.facultyFilters.search = document.getElementById('faculty-search').value;
      App.facultyFilters.dept = document.getElementById('f-dept-filter').value;
      App.facultyFilters.year = document.getElementById('f-year-filter').value;
      App.facultyFilters.section = document.getElementById('f-section-filter').value;
      App.facultyFilters.sort = document.getElementById('f-sort').value;
      renderFacultyTable();
    });
  });

  document.getElementById('f-inactive-btn').addEventListener('click', () => {
    App.facultyFilters.inactiveOnly = !App.facultyFilters.inactiveOnly;
    document.getElementById('f-inactive-btn').classList.toggle('btn-danger', App.facultyFilters.inactiveOnly);
    renderFacultyTable();
  });

  document.getElementById('faculty-export-btn').addEventListener('click', () => {
    const students = StudentService.search(App.facultyFilters.search, {
      department: App.facultyFilters.dept,
      year: App.facultyFilters.year,
      section: App.facultyFilters.section,
    });
    ExportService.toCSV(students);
    showToast('Export Complete', 'CSV file downloaded', 'success');
  });

  document.getElementById('refresh-all-btn').addEventListener('click', () => refreshAllStats());
}

function renderFacultySummary() {
  const students = StudentService.getAll();
  const withStats = students.filter(s => s.leetcodeStats);
  const totalSolved = withStats.reduce((acc, s) => acc + (s.leetcodeStats.totalSolved || 0), 0);
  const avgSolved = withStats.length ? Math.round(totalSolved / withStats.length) : 0;
  const active = students.filter(s => s.leetcodeStats && (s.leetcodeStats.streak || 0) > 0);

  document.getElementById('faculty-summary-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(124,58,237,0.15);">🎓</div>
      <div>
        <div class="stat-value">${students.length}</div>
        <div class="stat-label">Total Students</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.15);">🎯</div>
      <div>
        <div class="stat-value">${avgSolved}</div>
        <div class="stat-label">Avg Problems Solved</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(245,158,11,0.15);">🔥</div>
      <div>
        <div class="stat-value">${active.length}</div>
        <div class="stat-label">Currently Active</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(239,68,68,0.15);">⚠️</div>
      <div>
        <div class="stat-value">${students.length - active.length}</div>
        <div class="stat-label">Inactive Students</div>
      </div>
    </div>
  `;
}

function renderFacultyTable() {
  const f = App.facultyFilters;
  let students = StudentService.search(f.search, {
    department: f.dept, year: f.year, section: f.section,
  });

  if (f.inactiveOnly) {
    students = students.filter(s => !s.leetcodeStats || !(s.leetcodeStats.streak > 0));
  }

  // Sort
  students.sort((a, b) => {
    const aVal = a.leetcodeStats ? (a.leetcodeStats[f.sort] || 0) : 0;
    const bVal = b.leetcodeStats ? (b.leetcodeStats[f.sort] || 0) : 0;
    return bVal - aVal;
  });

  const tbody = document.getElementById('faculty-tbody');
  if (!students.length) {
    tbody.innerHTML = `<tr><td colspan="11"><div class="empty-state" style="padding:32px;"><div class="empty-icon">🔍</div><h3>No students found</h3></div></td></tr>`;
    return;
  }

  tbody.innerHTML = students.map((s, i) => {
    const st = s.leetcodeStats || {};
    const isInactive = !st.streak || st.streak === 0;
    return `
      <tr>
        <td>${i + 1}</td>
        <td>
          <div style="display:flex; align-items:center; gap:9px;">
            <div class="user-avatar" style="width:30px;height:30px;font-size:12px;">${s.name.charAt(0)}</div>
            <div>
              <div style="font-weight:600;font-size:13px;">${s.name}</div>
              <a style="font-size:11px; color:var(--accent);" href="https://leetcode.com/${s.leetcodeUsername}" target="_blank">@${s.leetcodeUsername}</a>
            </div>
          </div>
        </td>
        <td class="mono" style="font-size:12px;">${s.registerNumber}</td>
        <td><span class="tag tag-dept">${s.department}</span></td>
        <td>
          <span class="tag tag-year" style="font-size:10px;">${s.year}</span>
          <span class="tag tag-section" style="font-size:10px;">§${s.section}</span>
        </td>
        <td><strong class="mono">${st.totalSolved || 0}</strong></td>
        <td>
          <span class="text-success">${st.easySolved || 0}</span> /
          <span class="text-warning">${st.mediumSolved || 0}</span> /
          <span class="text-danger">${st.hardSolved || 0}</span>
        </td>
        <td class="mono">${st.contestRating || '—'}</td>
        <td>${st.totalActiveDays || 0}</td>
        <td>
          <span class="${isInactive ? 'tag tag-inactive' : 'tag tag-active'}">
            ${isInactive ? '⚠️ Inactive' : `🔥${st.streak}d`}
          </span>
        </td>
        <td>
          <div style="display:flex; gap:5px;">
            <button class="btn btn-secondary btn-sm" onclick="openStudentDetail('${s.id}')">👁</button>
            <button class="btn btn-accent btn-sm" onclick="refreshOneStudent('${s.id}')">🔄</button>
            <button class="btn btn-danger btn-sm" onclick="deleteStudent('${s.id}')">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function refreshAllStats() {
  const btn = document.getElementById('refresh-all-btn');
  btn.innerHTML = '<div class="loading-spinner"></div> Refreshing...';
  btn.disabled = true;

  const students = StudentService.getAll();
  let updated = 0;

  for (const s of students) {
    LeetCodeAPI.clearCache(s.leetcodeUsername);
    const stats = await LeetCodeAPI.fetchProfile(s.leetcodeUsername);
    if (!stats.error) {
      StudentService.update(s.id, { leetcodeStats: stats, lastUpdated: new Date().toISOString() });
      updated++;
    }
    await sleep(500); // Rate limit
  }

  showToast('Done!', `Updated ${updated}/${students.length} student profiles`, 'success');
  renderFacultyDashboard();
  btn.innerHTML = '🔄 Refresh All Stats';
  btn.disabled = false;
}

async function refreshOneStudent(studentId) {
  const s = StudentService.getById(studentId);
  if (!s) return;
  showToast('Refreshing...', `Fetching @${s.leetcodeUsername}`, 'info');
  LeetCodeAPI.clearCache(s.leetcodeUsername);
  const stats = await LeetCodeAPI.fetchProfile(s.leetcodeUsername);
  if (stats.error) {
    showToast('Failed', stats.error, 'error');
  } else {
    StudentService.update(studentId, { leetcodeStats: stats, lastUpdated: new Date().toISOString() });
    showToast('Updated', `${s.name}'s stats refreshed`, 'success');
    renderFacultyTable();
  }
}

function deleteStudent(studentId) {
  const s = StudentService.getById(studentId);
  if (!s) return;
  if (!confirm(`Delete ${s.name} (${s.registerNumber})? This cannot be undone.`)) return;
  StudentService.delete(studentId);
  showToast('Deleted', `${s.name} removed`, 'warning');
  renderFacultyDashboard();
}

// =====================================================================
// ANALYTICS
// =====================================================================
function renderAnalytics() {
  ChartManager.destroyAll();

  const students = StudentService.getAll().filter(s => s.leetcodeStats);

  // Populate dept dropdown
  const select = document.getElementById('analytics-dept-select');
  if (select && select.options.length <= 1) {
    DEPARTMENTS.forEach(d => {
      const o = document.createElement('option');
      o.value = d; o.text = d;
      select.appendChild(o);
    });
    select.addEventListener('change', () => {
      renderAnalyticsSummary(select.value);
      setTimeout(() => createSectionCompareChart('section-bar-chart', students, select.value), 50);
    });
  }

  renderAnalyticsSummary('');

  // Department bar chart
  setTimeout(() => {
    createDeptBarChart('dept-bar-chart', students);
    createProgressLineChart('monthly-line-chart', students);
    createSectionCompareChart('section-bar-chart', students, '');

    // Aggregate doughnut
    const totalEasy = students.reduce((a, s) => a + (s.leetcodeStats.easySolved || 0), 0);
    const totalMedium = students.reduce((a, s) => a + (s.leetcodeStats.mediumSolved || 0), 0);
    const totalHard = students.reduce((a, s) => a + (s.leetcodeStats.hardSolved || 0), 0);
    createDifficultyChart('analytics-doughnut', { easySolved: totalEasy, mediumSolved: totalMedium, hardSolved: totalHard });
  }, 50);

  renderDeptSummaryTable(students);
}

function renderAnalyticsSummary(deptFilter) {
  let students = StudentService.getAll().filter(s => s.leetcodeStats);
  if (deptFilter) students = students.filter(s => s.department === deptFilter);

  const totalSolved = students.reduce((a, s) => a + (s.leetcodeStats.totalSolved || 0), 0);
  const avgSolved = students.length ? Math.round(totalSolved / students.length) : 0;
  const topStudent = students.sort((a, b) => b.leetcodeStats.totalSolved - a.leetcodeStats.totalSolved)[0];
  const avgContest = students.length
    ? Math.round(students.reduce((a, s) => a + (s.leetcodeStats.contestRating || 0), 0) / students.length)
    : 0;

  document.getElementById('analytics-summary').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(124,58,237,0.15);">📊</div>
      <div>
        <div class="stat-value">${students.length}</div>
        <div class="stat-label">${deptFilter || 'Total'} Students</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.15);">🎯</div>
      <div>
        <div class="stat-value">${avgSolved}</div>
        <div class="stat-label">Avg Problems Solved</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(245,158,11,0.15);">⚔️</div>
      <div>
        <div class="stat-value">${avgContest}</div>
        <div class="stat-label">Avg Contest Rating</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(6,182,212,0.15);">👑</div>
      <div>
        <div class="stat-value">${topStudent ? topStudent.leetcodeStats.totalSolved : 0}</div>
        <div class="stat-label">Top: ${topStudent ? topStudent.name.split(' ')[0] : '—'}</div>
      </div>
    </div>
  `;
}

function renderDeptSummaryTable(students) {
  const tbody = document.getElementById('dept-summary-tbody');
  const deptMap = {};

  DEPARTMENTS.forEach(d => { deptMap[d] = []; });
  students.forEach(s => {
    if (deptMap[s.department]) deptMap[s.department].push(s);
  });

  const rows = Object.entries(deptMap)
    .filter(([, arr]) => arr.length > 0)
    .map(([dept, arr]) => {
      const avg = f => Math.round(arr.reduce((a, s) => a + (s.leetcodeStats[f] || 0), 0) / arr.length);
      const top = arr.sort((a, b) => b.leetcodeStats.totalSolved - a.leetcodeStats.totalSolved)[0];
      return `
        <tr>
          <td><strong>${dept}</strong></td>
          <td>${arr.length}</td>
          <td class="mono">${avg('totalSolved')}</td>
          <td class="text-success">${avg('easySolved')}</td>
          <td class="text-warning">${avg('mediumSolved')}</td>
          <td class="text-danger">${avg('hardSolved')}</td>
          <td class="mono">${avg('contestRating')}</td>
          <td>
            <div style="font-size:12px; font-weight:600;">${top.name}</div>
            <div style="font-size:11px; color:var(--text-muted);">${top.leetcodeStats.totalSolved} solved</div>
          </td>
        </tr>
      `;
    }).join('');

  tbody.innerHTML = rows || `<tr><td colspan="8"><div class="empty-state" style="padding:24px;"><div class="empty-icon">📊</div><h3>No data</h3></div></td></tr>`;
}

// =====================================================================
// ADMIN PANEL
// =====================================================================
function renderAdminPanel() {
  const students = StudentService.getAll();
  const users = (Storage.get(STORAGE_KEYS.USERS) || []).filter(u => u.role !== 'student');
  const active = students.filter(s => s.leetcodeStats && s.leetcodeStats.streak > 0);

  document.getElementById('admin-total-students').textContent = students.length;
  document.getElementById('admin-total-users').textContent = users.length;
  document.getElementById('admin-active-students').textContent = active.length;

  // System users list
  const usersList = document.getElementById('admin-users-list');
  usersList.innerHTML = users.map(u => `
    <div class="admin-user-row">
      <div class="user-avatar" style="width:34px;height:34px;font-size:14px;">${u.name.charAt(0)}</div>
      <div style="flex:1;">
        <div style="font-weight:600; font-size:13px;">${u.name}</div>
        <div style="font-size:11px; color:var(--text-muted);">${u.username} · ${u.role}${u.department ? ` · ${u.department}` : ''}</div>
      </div>
      ${u.role !== 'admin' ? `<button class="btn btn-danger btn-sm" onclick="removeFaculty('${u.id}')">Remove</button>` : '<span class="tag">Admin</span>'}
    </div>
  `).join('');

  // Student list
  renderAdminStudentList('');

  document.getElementById('admin-search').addEventListener('input', e => {
    renderAdminStudentList(e.target.value);
  });

  // Add faculty
  document.getElementById('add-faculty-btn').addEventListener('click', addFaculty);

  // Clear all data
  document.getElementById('clear-data-btn').addEventListener('click', () => {
    if (!confirm('⚠️ This will DELETE all student data and reset to demo data. Continue?')) return;
    Storage.remove(STORAGE_KEYS.STUDENTS);
    Storage.remove(STORAGE_KEYS.USERS);
    Storage.remove(STORAGE_KEYS.CACHE);
    StudentService.init();
    AuthService.init();
    showToast('Reset Complete', 'All data reset to demo state', 'warning');
    renderAdminPanel();
  });
}

function renderAdminStudentList(query) {
  const students = StudentService.search(query);
  const list = document.getElementById('admin-students-list');
  list.innerHTML = students.slice(0, 20).map(s => `
    <div class="admin-user-row">
      <div class="user-avatar" style="width:30px;height:30px;font-size:12px;">${s.name.charAt(0)}</div>
      <div style="flex:1;">
        <div style="font-weight:600; font-size:12px;">${s.name}</div>
        <div style="font-size:11px; color:var(--text-muted);">${s.registerNumber} · ${s.department}</div>
      </div>
      <span class="mono" style="font-size:13px; font-weight:700;">${s.leetcodeStats ? s.leetcodeStats.totalSolved : '—'}</span>
      <button class="btn btn-danger btn-sm" onclick="deleteStudent('${s.id}'); renderAdminPanel();">🗑</button>
    </div>
  `).join('') || '<div class="empty-state" style="padding:24px;"><div class="empty-icon">🔍</div><h3>No results</h3></div>';
}

function addFaculty() {
  const name = document.getElementById('new-faculty-name').value.trim();
  const username = document.getElementById('new-faculty-username').value.trim();
  const password = document.getElementById('new-faculty-pass').value;
  const dept = document.getElementById('new-faculty-dept').value;

  if (!name || !username || !password) { showToast('Fill all fields', '', 'warning'); return; }

  const users = Storage.get(STORAGE_KEYS.USERS) || [];
  if (users.find(u => u.username === username)) { showToast('Username taken', '', 'error'); return; }

  users.push({ id: generateId('faculty'), username, password, role: 'faculty', name, department: dept, email: '' });
  Storage.set(STORAGE_KEYS.USERS, users);
  showToast('Faculty Added', `${name} can now login as faculty`, 'success');

  ['new-faculty-name', 'new-faculty-username', 'new-faculty-pass'].forEach(id => { document.getElementById(id).value = ''; });
  renderAdminPanel();
}

function removeFaculty(userId) {
  if (!confirm('Remove this faculty user?')) return;
  const users = (Storage.get(STORAGE_KEYS.USERS) || []).filter(u => u.id !== userId);
  Storage.set(STORAGE_KEYS.USERS, users);
  showToast('Removed', 'Faculty account removed', 'warning');
  renderAdminPanel();
}

// =====================================================================
// STUDENT DETAIL MODAL
// =====================================================================
function openStudentDetail(studentId) {
  const s = StudentService.getById(studentId);
  if (!s) return;
  const st = s.leetcodeStats || {};
  const badges = getEarnedBadges(st);

  document.getElementById('detail-modal-title').textContent = s.name;
  document.getElementById('detail-modal-body').innerHTML = `
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px;">
      <div>
        <div class="profile-meta-item mb-8">📋 <strong>${s.registerNumber}</strong></div>
        <div class="profile-meta-item mb-8">🏢 ${s.department} · ${s.year} · Sec ${s.section}</div>
        <div class="profile-meta-item mb-8">📧 ${s.email}</div>
        <a class="leetcode-link" href="https://leetcode.com/${s.leetcodeUsername}" target="_blank" style="display:inline-flex;">🟡 @${s.leetcodeUsername} ↗</a>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div style="text-align:center;">
          <div style="font-size:24px; font-weight:800; font-family:'JetBrains Mono',monospace;">${st.totalSolved || 0}</div>
          <div style="font-size:11px; color:var(--text-muted);">Total Solved</div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:24px; font-weight:800; font-family:'JetBrains Mono',monospace; color:var(--primary-light);">${st.contestRating || 0}</div>
          <div style="font-size:11px; color:var(--text-muted);">Contest Rating</div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:24px; font-weight:800; font-family:'JetBrains Mono',monospace; color:var(--warning);">🔥${st.streak || 0}</div>
          <div style="font-size:11px; color:var(--text-muted);">Day Streak</div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:24px; font-weight:800; font-family:'JetBrains Mono',monospace; color:var(--accent);">${st.totalActiveDays || 0}</div>
          <div style="font-size:11px; color:var(--text-muted);">Active Days</div>
        </div>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-bottom:20px;">
      <div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.2); border-radius:10px; padding:12px; text-align:center;">
        <div style="font-size:22px; font-weight:800; color:var(--easy-color);">${st.easySolved || 0}</div>
        <div style="font-size:11px; color:var(--text-muted);">Easy</div>
      </div>
      <div style="background:rgba(245,158,11,0.1); border:1px solid rgba(245,158,11,0.2); border-radius:10px; padding:12px; text-align:center;">
        <div style="font-size:22px; font-weight:800; color:var(--medium-color);">${st.mediumSolved || 0}</div>
        <div style="font-size:11px; color:var(--text-muted);">Medium</div>
      </div>
      <div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.2); border-radius:10px; padding:12px; text-align:center;">
        <div style="font-size:22px; font-weight:800; color:var(--hard-color);">${st.hardSolved || 0}</div>
        <div style="font-size:11px; color:var(--text-muted);">Hard</div>
      </div>
    </div>

    ${badges.length > 0 ? `
      <div style="margin-bottom:16px;">
        <div class="card-title mb-8">🏅 Badges</div>
        <div class="badges-grid">
          ${badges.map(b => `<div class="badge-chip">${b.icon} ${b.label}</div>`).join('')}
        </div>
      </div>` : ''}

    <div style="font-size:11px; color:var(--text-muted); text-align:right;">
      Registered: ${new Date(s.registeredAt).toLocaleDateString()} ·
      Updated: ${s.lastUpdated ? timeAgo(s.lastUpdated) : 'Never'}
    </div>
  `;

  document.getElementById('student-detail-modal').classList.remove('hidden');
}

// =====================================================================
// UTILITIES
// =====================================================================
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function timeAgo(isoString) {
  const seconds = Math.floor((Date.now() - new Date(isoString)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function toggleTheme() {
  const newTheme = ThemeService.toggle();
  const icons = document.querySelectorAll('.theme-toggle');
  icons.forEach(el => { el.textContent = newTheme === 'dark' ? '🌙' : '☀️'; });
}

function populateFilterDropdown(selectId, options) {
  const select = document.getElementById(selectId);
  if (!select || select.options.length > 1) return;
  options.forEach(o => {
    const el = document.createElement('option');
    el.value = o; el.text = o;
    select.appendChild(el);
  });
}

// =====================================================================
// GLOBAL EVENT LISTENERS
// =====================================================================
function initGlobalListeners() {
  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    AuthService.logout();
    App.currentUser = null;
    ChartManager.destroyAll();
    navigate('login');
    showToast('Signed Out', 'See you next time!', 'info');
  });

  // Theme toggle (topbar)
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  // Refresh (topbar)
  document.getElementById('refresh-btn').addEventListener('click', () => {
    if (App.currentUser?.role === 'student') {
      const s = StudentService.getById(App.currentUser.studentId);
      if (s) refreshStudentStats(s);
    } else {
      navigate(App.currentView);
    }
  });

  // Close detail modal
  document.getElementById('close-detail-modal').addEventListener('click', () => {
    document.getElementById('student-detail-modal').classList.add('hidden');
  });

  document.getElementById('student-detail-modal').addEventListener('click', e => {
    if (e.target.id === 'student-detail-modal') {
      document.getElementById('student-detail-modal').classList.add('hidden');
    }
  });

  // Mobile menu
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('main-content');
    const overlay = document.getElementById('mobile-overlay');

    if (window.innerWidth <= 768) {
      // Mobile: slide-in drawer behaviour
      sidebar.classList.toggle('mobile-open');
      overlay.classList.toggle('active');
    } else {
      // Desktop: collapse / expand sidebar
      sidebar.classList.toggle('collapsed');
      mainContent.classList.toggle('sidebar-hidden');
    }
  });

  document.getElementById('mobile-overlay').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('mobile-overlay').classList.remove('active');
  });
}

// =====================================================================
// TEACHER REGISTRATION
// =====================================================================
function initTeacherRegisterView() {
  document.getElementById('treg-back-login').addEventListener('click', () => navigate('login'));
  document.getElementById('treg-theme-toggle').addEventListener('click', toggleTheme);

  document.getElementById('teacher-reg-form').addEventListener('submit', async e => {
    e.preventDefault();
    const name     = document.getElementById('treg-name').value.trim();
    const email    = document.getElementById('treg-email').value.trim();
    const password = document.getElementById('treg-password').value;
    const errEl    = document.getElementById('treg-error');
    const btn      = document.getElementById('treg-submit-btn');
    errEl.style.display = 'none';

    if (!name || !email || !password) {
      showToast('Fill all fields', '', 'warning'); return;
    }
    if (password.length < 6) {
      errEl.textContent = 'Password must be at least 6 characters.';
      errEl.style.display = 'block'; return;
    }

    btn.innerHTML = '<div class="loading-spinner"></div> Creating...';
    btn.disabled = true;

    // Use email prefix as username (unique enough)
    const username = email.split('@')[0] + '_' + Date.now().toString().slice(-4);

    const users = Storage.get(STORAGE_KEYS.USERS) || [];
    if (users.find(u => u.email === email)) {
      errEl.textContent = 'An account with this email already exists.';
      errEl.style.display = 'block';
      btn.innerHTML = 'Register as Teacher →';
      btn.disabled = false;
      return;
    }

    const newTeacher = {
      id: generateId('teacher'),
      username,
      password,
      role: 'faculty',
      name,
      email,
    };
    users.push(newTeacher);
    Storage.set(STORAGE_KEYS.USERS, users);

    // Create session
    const session = { ...newTeacher };
    delete session.password;
    Storage.set(STORAGE_KEYS.CURRENT_USER, session);

    showToast('Account Created!', `Welcome, ${name}!`, 'success');

    // Clear form
    document.getElementById('treg-name').value = '';
    document.getElementById('treg-email').value = '';
    document.getElementById('treg-password').value = '';
    btn.innerHTML = 'Register as Teacher →';
    btn.disabled = false;

    afterLogin(session);
  });
}

// =====================================================================
// INIT
// =====================================================================
function init() {
  // Initialize services
  AuthService.init();
  StudentService.init();

  // Apply saved theme
  ThemeService.apply(ThemeService.get());
  const themeIcon = ThemeService.get() === 'dark' ? '🌙' : '☀️';
  document.querySelectorAll('.theme-toggle').forEach(el => el.textContent = themeIcon);

  // Init views
  initLoginView();
  initRegisterView();
  initTeacherRegisterView();
  initGlobalListeners();

  // Auth check
  initAuth();
}

document.addEventListener('DOMContentLoaded', init);
