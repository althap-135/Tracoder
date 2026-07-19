'use strict';

// =====================================================================
// CONSTANTS
// =====================================================================
const STORAGE_KEYS = {
  STUDENTS: 'lct_students',
  USERS: 'lct_users',
  CACHE: 'lct_api_cache',
  THEME: 'lct_theme',
  CURRENT_USER: 'lct_current_user',
};

const LEETCODE_API = 'https://alfa-leetcode-api.onrender.com';
const LEETCODE_STATS_API = 'https://leetcode-stats-api.herokuapp.com';
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const DEPARTMENTS = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AIDS', 'AIML'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const SECTIONS = ['A', 'B', 'C', 'D'];

// =====================================================================
// HELPERS
// =====================================================================
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function generateMockCalendar(activeDays) {
  const cal = {};
  const now = Math.floor(Date.now() / 1000);
  let placed = 0;
  for (let i = 365; i >= 0 && placed < activeDays; i--) {
    if (Math.random() > 0.45) {
      const ts = now - i * 86400;
      cal[ts] = Math.floor(Math.random() * 8) + 1;
      placed++;
    }
  }
  return cal;
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// =====================================================================
// DEFAULT SYSTEM USERS
// =====================================================================
const DEFAULT_USERS = [
  {
    id: 'admin_1',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    name: 'System Administrator',
    email: 'admin@college.edu',
  },
  {
    id: 'faculty_1',
    username: 'faculty',
    password: 'faculty123',
    role: 'faculty',
    name: 'Dr. Priya Sharma',
    department: 'CSE',
    email: 'faculty@college.edu',
  },
  {
    id: 'faculty_2',
    username: 'faculty2',
    password: 'faculty123',
    role: 'faculty',
    name: 'Prof. Ramesh Kumar',
    department: 'IT',
    email: 'faculty2@college.edu',
  },
];

// =====================================================================
// SEED STUDENT DATA (pre-populated for demo)
// =====================================================================
const SEED_STUDENTS = [
  {
    id: 'stu_001',
    name: 'Arjun Krishnamurthy',
    registerNumber: 'CS2021001',
    department: 'CSE',
    year: '3rd Year',
    section: 'A',
    email: 'arjun.k@college.edu',
    leetcodeUsername: 'arjun_leet',
    leetcodeStats: {
      totalSolved: 342, easySolved: 120, mediumSolved: 180, hardSolved: 42,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 68.5, ranking: 1250, contestRating: 1841, contestRank: 3,
      totalActiveDays: 280, streak: 45, submissionCalendar: generateMockCalendar(280),
    },
    registeredAt: new Date(Date.now() - 86400000 * 90).toISOString(),
    lastUpdated: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'stu_002',
    name: 'Priya Venkataraman',
    registerNumber: 'CS2021002',
    department: 'CSE',
    year: '3rd Year',
    section: 'A',
    email: 'priya.v@college.edu',
    leetcodeUsername: 'priya_codes',
    leetcodeStats: {
      totalSolved: 215, easySolved: 98, mediumSolved: 102, hardSolved: 15,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 62.3, ranking: 8400, contestRating: 1523, contestRank: 45,
      totalActiveDays: 190, streak: 22, submissionCalendar: generateMockCalendar(190),
    },
    registeredAt: new Date(Date.now() - 86400000 * 80).toISOString(),
    lastUpdated: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'stu_003',
    name: 'Mohammed Farhan',
    registerNumber: 'IT2021010',
    department: 'IT',
    year: '3rd Year',
    section: 'B',
    email: 'farhan.m@college.edu',
    leetcodeUsername: 'farhan_dev',
    leetcodeStats: {
      totalSolved: 178, easySolved: 85, mediumSolved: 82, hardSolved: 11,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 58.1, ranking: 22000, contestRating: 1445, contestRank: 88,
      totalActiveDays: 145, streak: 7, submissionCalendar: generateMockCalendar(145),
    },
    registeredAt: new Date(Date.now() - 86400000 * 70).toISOString(),
    lastUpdated: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'stu_004',
    name: 'Kavitha Subramaniam',
    registerNumber: 'CS2022015',
    department: 'CSE',
    year: '2nd Year',
    section: 'B',
    email: 'kavitha.s@college.edu',
    leetcodeUsername: 'kavitha_s',
    leetcodeStats: {
      totalSolved: 89, easySolved: 58, mediumSolved: 28, hardSolved: 3,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 54.2, ranking: 85000, contestRating: 1223, contestRank: 320,
      totalActiveDays: 72, streak: 3, submissionCalendar: generateMockCalendar(72),
    },
    registeredAt: new Date(Date.now() - 86400000 * 45).toISOString(),
    lastUpdated: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'stu_005',
    name: 'Rohan Patel',
    registerNumber: 'EC2021005',
    department: 'ECE',
    year: '3rd Year',
    section: 'A',
    email: 'rohan.p@college.edu',
    leetcodeUsername: 'rohan_cp',
    leetcodeStats: {
      totalSolved: 267, easySolved: 105, mediumSolved: 138, hardSolved: 24,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 65.0, ranking: 3500, contestRating: 1720, contestRank: 18,
      totalActiveDays: 220, streak: 31, submissionCalendar: generateMockCalendar(220),
    },
    registeredAt: new Date(Date.now() - 86400000 * 85).toISOString(),
    lastUpdated: new Date(Date.now() - 5400000).toISOString(),
  },
  {
    id: 'stu_006',
    name: 'Sneha Raghunathan',
    registerNumber: 'CS2020001',
    department: 'CSE',
    year: '4th Year',
    section: 'A',
    email: 'sneha.r@college.edu',
    leetcodeUsername: 'sneha_algo',
    leetcodeStats: {
      totalSolved: 456, easySolved: 155, mediumSolved: 240, hardSolved: 61,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 71.2, ranking: 560, contestRating: 2045, contestRank: 1,
      totalActiveDays: 350, streak: 60, submissionCalendar: generateMockCalendar(350),
    },
    registeredAt: new Date(Date.now() - 86400000 * 120).toISOString(),
    lastUpdated: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'stu_007',
    name: 'Karthik Balaji',
    registerNumber: 'IT2022020',
    department: 'IT',
    year: '2nd Year',
    section: 'A',
    email: 'karthik.b@college.edu',
    leetcodeUsername: 'karthik_it',
    leetcodeStats: {
      totalSolved: 45, easySolved: 38, mediumSolved: 7, hardSolved: 0,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 49.8, ranking: 210000, contestRating: 1050, contestRank: 0,
      totalActiveDays: 35, streak: 0, submissionCalendar: generateMockCalendar(35),
    },
    registeredAt: new Date(Date.now() - 86400000 * 30).toISOString(),
    lastUpdated: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'stu_008',
    name: 'Divya Menon',
    registerNumber: 'AI2021008',
    department: 'AIDS',
    year: '3rd Year',
    section: 'A',
    email: 'divya.m@college.edu',
    leetcodeUsername: 'divya_ai',
    leetcodeStats: {
      totalSolved: 189, easySolved: 80, mediumSolved: 98, hardSolved: 11,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 60.4, ranking: 18000, contestRating: 1587, contestRank: 62,
      totalActiveDays: 160, streak: 18, submissionCalendar: generateMockCalendar(160),
    },
    registeredAt: new Date(Date.now() - 86400000 * 75).toISOString(),
    lastUpdated: new Date(Date.now() - 10800000).toISOString(),
  },
  {
    id: 'stu_009',
    name: 'Vishal Anand',
    registerNumber: 'CS2021025',
    department: 'CSE',
    year: '3rd Year',
    section: 'C',
    email: 'vishal.a@college.edu',
    leetcodeUsername: 'vishal_cp',
    leetcodeStats: {
      totalSolved: 301, easySolved: 110, mediumSolved: 158, hardSolved: 33,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 66.8, ranking: 2100, contestRating: 1892, contestRank: 8,
      totalActiveDays: 250, streak: 38, submissionCalendar: generateMockCalendar(250),
    },
    registeredAt: new Date(Date.now() - 86400000 * 95).toISOString(),
    lastUpdated: new Date(Date.now() - 2700000).toISOString(),
  },
  {
    id: 'stu_010',
    name: 'Aishwarya Nair',
    registerNumber: 'ML2021003',
    department: 'AIML',
    year: '3rd Year',
    section: 'A',
    email: 'aishwarya.n@college.edu',
    leetcodeUsername: 'aishwarya_ml',
    leetcodeStats: {
      totalSolved: 134, easySolved: 72, mediumSolved: 55, hardSolved: 7,
      totalQuestions: 3200, totalEasy: 800, totalMedium: 1700, totalHard: 700,
      acceptanceRate: 57.9, ranking: 42000, contestRating: 1320, contestRank: 185,
      totalActiveDays: 110, streak: 12, submissionCalendar: generateMockCalendar(110),
    },
    registeredAt: new Date(Date.now() - 86400000 * 60).toISOString(),
    lastUpdated: new Date(Date.now() - 43200000).toISOString(),
  },
];

// =====================================================================
// STORAGE SERVICE
// =====================================================================
const Storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  },
  remove(key) { localStorage.removeItem(key); },
};

// =====================================================================
// AUTH SERVICE
// =====================================================================
const AuthService = {
  init() {
    let users = Storage.get(STORAGE_KEYS.USERS);
    if (!users || users.length === 0) {
      Storage.set(STORAGE_KEYS.USERS, DEFAULT_USERS);
    }
  },
  login(username, password) {
    const users = Storage.get(STORAGE_KEYS.USERS) || DEFAULT_USERS;
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      const session = { ...user };
      delete session.password;
      Storage.set(STORAGE_KEYS.CURRENT_USER, session);
      return session;
    }
    return null;
  },
  logout() {
    Storage.remove(STORAGE_KEYS.CURRENT_USER);
  },
  getCurrentUser() {
    return Storage.get(STORAGE_KEYS.CURRENT_USER);
  },
  isLoggedIn() {
    return !!Storage.get(STORAGE_KEYS.CURRENT_USER);
  },
  registerStudent(username, password, studentId) {
    const users = Storage.get(STORAGE_KEYS.USERS) || [];
    if (users.find(u => u.username === username)) return { error: 'Username already exists' };
    const newUser = {
      id: generateId('user'),
      username,
      password,
      role: 'student',
      studentId,
      name: username,
    };
    users.push(newUser);
    Storage.set(STORAGE_KEYS.USERS, users);
    return newUser;
  },
  changePassword(userId, oldPassword, newPassword) {
    const users = Storage.get(STORAGE_KEYS.USERS) || [];
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) return false;
    if (users[idx].password !== oldPassword) return false;
    users[idx].password = newPassword;
    Storage.set(STORAGE_KEYS.USERS, users);
    return true;
  },
};

// =====================================================================
// STUDENT SERVICE
// =====================================================================
const StudentService = {
  init() {
    let students = Storage.get(STORAGE_KEYS.STUDENTS);
    if (!students || students.length === 0) {
      Storage.set(STORAGE_KEYS.STUDENTS, SEED_STUDENTS);
    }
  },
  getAll() {
    return Storage.get(STORAGE_KEYS.STUDENTS) || [];
  },
  getById(id) {
    return this.getAll().find(s => s.id === id) || null;
  },
  getByUsername(username) {
    return this.getAll().find(s => s.leetcodeUsername === username) || null;
  },
  add(student) {
    const students = this.getAll();
    const newStudent = { ...student, id: generateId('stu') };
    students.push(newStudent);
    Storage.set(STORAGE_KEYS.STUDENTS, students);
    return newStudent;
  },
  update(id, updates) {
    const students = this.getAll();
    const idx = students.findIndex(s => s.id === id);
    if (idx === -1) return null;
    students[idx] = { ...students[idx], ...updates };
    Storage.set(STORAGE_KEYS.STUDENTS, students);
    return students[idx];
  },
  delete(id) {
    const students = this.getAll().filter(s => s.id !== id);
    Storage.set(STORAGE_KEYS.STUDENTS, students);
  },
  getByDepartment(dept) {
    return this.getAll().filter(s => s.department === dept);
  },
  search(query, filters = {}) {
    let students = this.getAll();
    if (query) {
      const q = query.toLowerCase();
      students = students.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.registerNumber.toLowerCase().includes(q) ||
        s.leetcodeUsername.toLowerCase().includes(q)
      );
    }
    if (filters.department) students = students.filter(s => s.department === filters.department);
    if (filters.year) students = students.filter(s => s.year === filters.year);
    if (filters.section) students = students.filter(s => s.section === filters.section);
    return students;
  },
  getRanked(sortBy = 'totalSolved') {
    return this.getAll()
      .filter(s => s.leetcodeStats)
      .sort((a, b) => (b.leetcodeStats[sortBy] || 0) - (a.leetcodeStats[sortBy] || 0));
  },
  existsByRegisterNumber(regNum) {
    return this.getAll().some(s => s.registerNumber === regNum);
  },
};

// =====================================================================
// LEETCODE API SERVICE
// =====================================================================
const LeetCodeAPI = {
  _getCache(key) {
    const cache = Storage.get(STORAGE_KEYS.CACHE) || {};
    const entry = cache[key];
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) return entry.data;
    return null;
  },
  _setCache(key, data) {
    const cache = Storage.get(STORAGE_KEYS.CACHE) || {};
    cache[key] = { data, timestamp: Date.now() };
    // Keep cache small - max 50 entries
    const keys = Object.keys(cache);
    if (keys.length > 50) delete cache[keys[0]];
    Storage.set(STORAGE_KEYS.CACHE, cache);
  },

  async fetchProfile(username) {
    const cacheKey = `profile_${username}`;
    const cached = this._getCache(cacheKey);
    if (cached) return cached;

    try {
      const [profileRes, contestRes, calendarRes] = await Promise.allSettled([
        fetch(`${LEETCODE_API}/userProfile/${username}`),
        fetch(`${LEETCODE_API}/userContestRankingInfo/${username}`),
        fetch(`${LEETCODE_API}/${username}/calendar`),
      ]);

      let profileData = {}, contestData = {}, calendarData = {};

      if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
        profileData = await profileRes.value.json();
      } else {
        // Fallback to simpler API
        const fallback = await fetch(`${LEETCODE_STATS_API}/${username}`);
        if (fallback.ok) profileData = await fallback.json();
      }

      if (contestRes.status === 'fulfilled' && contestRes.value.ok) {
        const cd = await contestRes.value.json();
        contestData = cd.data?.userContestRanking || {};
      }

      if (calendarRes.status === 'fulfilled' && calendarRes.value.ok) {
        calendarData = await calendarRes.value.json();
      }

      if (!profileData || profileData.errors) {
        return { error: `User "${username}" not found on LeetCode` };
      }

      const stats = {
        totalSolved: profileData.totalSolved || 0,
        easySolved: profileData.easySolved || 0,
        mediumSolved: profileData.mediumSolved || 0,
        hardSolved: profileData.hardSolved || 0,
        totalQuestions: profileData.totalQuestions || 3200,
        totalEasy: profileData.totalEasy || 800,
        totalMedium: profileData.totalMedium || 1700,
        totalHard: profileData.totalHard || 700,
        acceptanceRate: profileData.acceptanceRate || 0,
        ranking: profileData.ranking || 0,
        contestRating: Math.round(contestData.rating || 0),
        contestRank: contestData.globalRanking || 0,
        totalActiveDays: calendarData.totalActiveDays || 0,
        streak: calendarData.streak || 0,
        submissionCalendar: calendarData.submissionCalendar
          ? (typeof calendarData.submissionCalendar === 'string'
            ? JSON.parse(calendarData.submissionCalendar)
            : calendarData.submissionCalendar)
          : {},
      };

      this._setCache(cacheKey, stats);
      return stats;
    } catch (err) {
      console.error('LeetCode API error:', err);
      return { error: 'Failed to fetch LeetCode data. Check your connection.' };
    }
  },

  clearCache(username) {
    const cache = Storage.get(STORAGE_KEYS.CACHE) || {};
    delete cache[`profile_${username}`];
    Storage.set(STORAGE_KEYS.CACHE, cache);
  },
};

// =====================================================================
// ACHIEVEMENTS ENGINE
// =====================================================================
const BADGES = [
  { id: 'first_solve', label: 'First Blood', desc: 'Solved your first problem', icon: '🩸', condition: s => s.totalSolved >= 1 },
  { id: 'ten_club', label: '10-Club', desc: 'Solved 10+ problems', icon: '🔟', condition: s => s.totalSolved >= 10 },
  { id: 'fifty_club', label: '50-Club', desc: 'Solved 50+ problems', icon: '💎', condition: s => s.totalSolved >= 50 },
  { id: 'century', label: 'Century', desc: 'Solved 100+ problems', icon: '💯', condition: s => s.totalSolved >= 100 },
  { id: 'double_century', label: '200-Club', desc: 'Solved 200+ problems', icon: '🚀', condition: s => s.totalSolved >= 200 },
  { id: 'triple_century', label: 'Legend', desc: 'Solved 300+ problems', icon: '👑', condition: s => s.totalSolved >= 300 },
  { id: 'hard_cracker', label: 'Hard Cracker', desc: 'Solved 10+ hard problems', icon: '⚡', condition: s => s.hardSolved >= 10 },
  { id: 'streak_30', label: '30-Day Streak', desc: '30+ day streak', icon: '🔥', condition: s => s.streak >= 30 },
  { id: 'contest_ace', label: 'Contest Ace', desc: 'Contest rating 1500+', icon: '🏆', condition: s => s.contestRating >= 1500 },
  { id: 'active_warrior', label: 'Active Warrior', desc: '100+ active days', icon: '⚔️', condition: s => s.totalActiveDays >= 100 },
];

function getEarnedBadges(stats) {
  if (!stats) return [];
  return BADGES.filter(b => b.condition(stats));
}

// =====================================================================
// EXPORT SERVICE
// =====================================================================
const ExportService = {
  toCSV(students) {
    const headers = [
      'Name', 'Register Number', 'Department', 'Year', 'Section', 'Email',
      'LeetCode Username', 'Total Solved', 'Easy', 'Medium', 'Hard',
      'Acceptance Rate', 'Global Rank', 'Contest Rating', 'Streak', 'Active Days',
    ];
    const rows = students.map(s => {
      const st = s.leetcodeStats || {};
      return [
        s.name, s.registerNumber, s.department, s.year, s.section, s.email,
        s.leetcodeUsername, st.totalSolved || 0, st.easySolved || 0,
        st.mediumSolved || 0, st.hardSolved || 0,
        st.acceptanceRate ? st.acceptanceRate.toFixed(1) + '%' : 'N/A',
        st.ranking || 'N/A', st.contestRating || 'N/A',
        st.streak || 0, st.totalActiveDays || 0,
      ].map(v => `"${v}"`).join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leetcode_tracker_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};

// =====================================================================
// THEME SERVICE
// =====================================================================
const ThemeService = {
  get() { return Storage.get(STORAGE_KEYS.THEME) || 'dark'; },
  set(theme) { Storage.set(STORAGE_KEYS.THEME, theme); },
  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.set(theme);
  },
  toggle() {
    const current = this.get();
    const next = current === 'dark' ? 'light' : 'dark';
    this.apply(next);
    return next;
  },
};
