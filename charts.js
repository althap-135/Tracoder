'use strict';

// =====================================================================
// CHART MANAGER
// =====================================================================
const ChartManager = {
  instances: {},

  destroy(id) {
    if (this.instances[id]) {
      this.instances[id].destroy();
      delete this.instances[id];
    }
  },

  destroyAll() {
    Object.keys(this.instances).forEach(id => this.destroy(id));
  },

  register(id, chart) {
    this.destroy(id);
    this.instances[id] = chart;
    return chart;
  },
};

// =====================================================================
// CHART DEFAULTS
// =====================================================================
function getChartDefaults() {
  const theme = ThemeService.get();
  return {
    textColor: theme === 'dark' ? '#94a3b8' : '#64748b',
    gridColor: theme === 'dark' ? 'rgba(148,163,184,0.08)' : 'rgba(100,116,139,0.1)',
    tooltipBg: theme === 'dark' ? '#1e293b' : '#fff',
    tooltipText: theme === 'dark' ? '#f1f5f9' : '#1e293b',
  };
}

// =====================================================================
// DIFFICULTY DOUGHNUT CHART
// =====================================================================
function createDifficultyChart(canvasId, stats) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const d = getChartDefaults();
  const chart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Easy', 'Medium', 'Hard'],
      datasets: [{
        data: [stats.easySolved, stats.mediumSolved, stats.hardSolved],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderColor: ['#059669', '#d97706', '#dc2626'],
        borderWidth: 2,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '72%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: d.textColor,
            padding: 16,
            font: { family: 'Inter', size: 12 },
            usePointStyle: true,
            pointStyleWidth: 8,
          },
        },
        tooltip: {
          backgroundColor: d.tooltipBg,
          titleColor: d.tooltipText,
          bodyColor: d.tooltipText,
          borderColor: 'rgba(124,58,237,0.3)',
          borderWidth: 1,
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw} problems`,
          },
        },
      },
      animation: { animateRotate: true, duration: 800 },
    },
  });
  return ChartManager.register(canvasId, chart);
}

// =====================================================================
// DEPARTMENT BAR CHART
// =====================================================================
function createDeptBarChart(canvasId, students) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const d = getChartDefaults();

  const deptData = {};
  DEPARTMENTS.forEach(dept => { deptData[dept] = []; });
  students.forEach(s => {
    if (s.leetcodeStats && deptData[s.department] !== undefined) {
      deptData[s.department].push(s.leetcodeStats.totalSolved);
    }
  });

  const labels = [];
  const avgs = [];
  Object.entries(deptData).forEach(([dept, vals]) => {
    if (vals.length > 0) {
      labels.push(dept);
      avgs.push(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
    }
  });

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Avg Problems Solved',
        data: avgs,
        backgroundColor: labels.map((_, i) => `hsla(${260 + i * 20}, 70%, 60%, 0.8)`),
        borderColor: labels.map((_, i) => `hsl(${260 + i * 20}, 70%, 50%)`),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: d.tooltipBg,
          titleColor: d.tooltipText,
          bodyColor: d.tooltipText,
          borderColor: 'rgba(124,58,237,0.3)',
          borderWidth: 1,
        },
      },
      scales: {
        x: {
          grid: { color: d.gridColor },
          ticks: { color: d.textColor, font: { family: 'Inter', size: 11 } },
        },
        y: {
          grid: { color: d.gridColor },
          ticks: { color: d.textColor, font: { family: 'Inter', size: 11 } },
          beginAtZero: true,
        },
      },
      animation: { duration: 800 },
    },
  });
  return ChartManager.register(canvasId, chart);
}

// =====================================================================
// MONTHLY PROGRESS LINE CHART
// =====================================================================
function createProgressLineChart(canvasId, students) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const d = getChartDefaults();

  // Generate last 6 months labels
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    months.push(date.toLocaleString('default', { month: 'short' }));
  }

  // Approximate monthly data from submission calendars
  const topStudents = students
    .filter(s => s.leetcodeStats)
    .sort((a, b) => b.leetcodeStats.totalSolved - a.leetcodeStats.totalSolved)
    .slice(0, 3);

  const colors = ['#7c3aed', '#06b6d4', '#10b981'];

  const datasets = topStudents.map((student, i) => {
    const cal = student.leetcodeStats.submissionCalendar || {};
    const monthData = months.map((_, mi) => {
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - (5 - mi));
      monthStart.setDate(1);
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      return Object.entries(cal).reduce((acc, [ts, count]) => {
        const date = new Date(parseInt(ts) * 1000);
        return date >= monthStart && date < monthEnd ? acc + count : acc;
      }, 0);
    });
    return {
      label: student.name.split(' ')[0],
      data: monthData,
      borderColor: colors[i],
      backgroundColor: `${colors[i]}22`,
      borderWidth: 2.5,
      pointRadius: 4,
      pointHoverRadius: 7,
      tension: 0.4,
      fill: true,
    };
  });

  const chart = new Chart(canvas, {
    type: 'line',
    data: { labels: months, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: d.textColor,
            font: { family: 'Inter', size: 12 },
            usePointStyle: true,
          },
        },
        tooltip: {
          backgroundColor: d.tooltipBg,
          titleColor: d.tooltipText,
          bodyColor: d.tooltipText,
          borderColor: 'rgba(124,58,237,0.3)',
          borderWidth: 1,
        },
      },
      scales: {
        x: {
          grid: { color: d.gridColor },
          ticks: { color: d.textColor, font: { family: 'Inter' } },
        },
        y: {
          grid: { color: d.gridColor },
          ticks: { color: d.textColor, font: { family: 'Inter' } },
          beginAtZero: true,
        },
      },
      animation: { duration: 800 },
    },
  });
  return ChartManager.register(canvasId, chart);
}

// =====================================================================
// RADAR (SKILL PROFILE) CHART
// =====================================================================
function createRadarChart(canvasId, stats) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const d = getChartDefaults();

  const totalSolved = stats.totalSolved || 1;
  const easyPct = Math.min(100, Math.round((stats.easySolved / Math.max(stats.totalEasy, 1)) * 100 * 5));
  const medPct = Math.min(100, Math.round((stats.mediumSolved / Math.max(stats.totalMedium, 1)) * 100 * 10));
  const hardPct = Math.min(100, Math.round((stats.hardSolved / Math.max(stats.totalHard, 1)) * 100 * 30));
  const activePct = Math.min(100, Math.round((stats.totalActiveDays / 365) * 100));
  const contestPct = Math.min(100, Math.round(((stats.contestRating || 0) / 3000) * 100));
  const streakPct = Math.min(100, Math.round((stats.streak / 100) * 100));

  const chart = new Chart(canvas, {
    type: 'radar',
    data: {
      labels: ['Easy', 'Medium', 'Hard', 'Activity', 'Contest', 'Streak'],
      datasets: [{
        label: 'Your Profile',
        data: [easyPct, medPct, hardPct, activePct, contestPct, streakPct],
        borderColor: '#7c3aed',
        backgroundColor: 'rgba(124,58,237,0.15)',
        pointBackgroundColor: '#7c3aed',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#7c3aed',
        borderWidth: 2,
        pointRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: d.tooltipBg,
          titleColor: d.tooltipText,
          bodyColor: d.tooltipText,
          callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}%` },
        },
      },
      scales: {
        r: {
          min: 0, max: 100,
          grid: { color: d.gridColor },
          angleLines: { color: d.gridColor },
          ticks: {
            color: d.textColor,
            backdropColor: 'transparent',
            stepSize: 25,
            font: { size: 9 },
          },
          pointLabels: { color: d.textColor, font: { family: 'Inter', size: 11 } },
        },
      },
      animation: { duration: 800 },
    },
  });
  return ChartManager.register(canvasId, chart);
}

// =====================================================================
// SECTION COMPARISON BAR CHART
// =====================================================================
function createSectionCompareChart(canvasId, students, department) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const d = getChartDefaults();

  const filtered = department ? students.filter(s => s.department === department) : students;
  const sectionData = {};
  SECTIONS.forEach(sec => { sectionData[sec] = []; });
  filtered.forEach(s => {
    if (s.leetcodeStats && sectionData[s.section] !== undefined) {
      sectionData[s.section].push(s.leetcodeStats.totalSolved);
    }
  });

  const labels = [];
  const avgData = [];
  Object.entries(sectionData).forEach(([sec, vals]) => {
    if (vals.length > 0) {
      labels.push(`Section ${sec}`);
      avgData.push(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
    }
  });

  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Avg Solved',
        data: avgData,
        backgroundColor: ['rgba(124,58,237,0.8)', 'rgba(6,182,212,0.8)', 'rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)'],
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: d.tooltipBg,
          titleColor: d.tooltipText,
          bodyColor: d.tooltipText,
        },
      },
      scales: {
        x: { grid: { color: d.gridColor }, ticks: { color: d.textColor } },
        y: { grid: { color: d.gridColor }, ticks: { color: d.textColor }, beginAtZero: true },
      },
    },
  });
  return ChartManager.register(canvasId, chart);
}

// =====================================================================
// CODING HEATMAP
// =====================================================================
function renderHeatmap(containerId, submissionCalendar) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const cal = submissionCalendar || {};
  const weeks = 27; // ~6 months
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - weeks * 7);

  // Find max for intensity scaling
  const values = Object.values(cal).map(Number);
  const maxVal = Math.max(...values, 1);

  let html = '<div class="heatmap-grid">';

  // Day labels
  const dayLabels = ['Sun', '', 'Tue', '', 'Thu', '', 'Sat'];
  html += '<div class="heatmap-days">';
  dayLabels.forEach(d => { html += `<span>${d}</span>`; });
  html += '</div>';

  html += '<div class="heatmap-weeks">';

  for (let w = 0; w < weeks; w++) {
    html += '<div class="heatmap-week">';
    for (let d = 0; d < 7; d++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + w * 7 + d);
      if (date > now) {
        html += '<div class="heatmap-cell empty"></div>';
        continue;
      }
      const ts = Math.floor(date.getTime() / 1000);
      // Check nearby timestamps (±1 day tolerance)
      let count = 0;
      for (let offset = -86400; offset <= 86400; offset += 3600) {
        if (cal[ts + offset]) { count = cal[ts + offset]; break; }
      }
      const intensity = count === 0 ? 0 : Math.ceil((count / maxVal) * 4);
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      html += `<div class="heatmap-cell level-${intensity}" title="${dateStr}: ${count} submission${count !== 1 ? 's' : ''}"></div>`;
    }
    html += '</div>';
  }

  html += '</div></div>';

  // Month labels
  html += '<div class="heatmap-months">';
  const monthLabels = [];
  for (let w = 0; w < weeks; w += 4) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + w * 7);
    monthLabels.push(date.toLocaleString('default', { month: 'short' }));
  }
  monthLabels.forEach(m => { html += `<span>${m}</span>`; });
  html += '</div>';

  container.innerHTML = html;
}

// =====================================================================
// ANIMATED COUNTER
// =====================================================================
function animateCounter(element, target, duration = 1000, prefix = '', suffix = '') {
  if (!element) return;
  const start = 0;
  const startTime = performance.now();
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const value = Math.round(start + (target - start) * easeOut(progress));
    element.textContent = `${prefix}${value.toLocaleString()}${suffix}`;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// =====================================================================
// SVG CIRCULAR PROGRESS RING
// =====================================================================
function createProgressRing(containerId, value, max, color, label) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(value / Math.max(max, 1), 1);
  const offset = circumference * (1 - pct);
  const displayPct = Math.round(pct * 100);

  container.innerHTML = `
    <svg viewBox="0 0 88 88" class="progress-ring-svg">
      <circle cx="44" cy="44" r="${radius}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="8"/>
      <circle cx="44" cy="44" r="${radius}" fill="none"
        stroke="${color}" stroke-width="8"
        stroke-linecap="round"
        stroke-dasharray="${circumference}"
        stroke-dashoffset="${circumference}"
        transform="rotate(-90 44 44)"
        class="progress-ring-fill"
        style="--target-offset: ${offset}; --circumference: ${circumference}">
      </circle>
      <text x="44" y="40" text-anchor="middle" class="ring-value">${value}</text>
      <text x="44" y="54" text-anchor="middle" class="ring-label">${label}</text>
    </svg>
  `;

  // Trigger animation
  requestAnimationFrame(() => {
    const circle = container.querySelector('.progress-ring-fill');
    if (circle) {
      circle.style.strokeDashoffset = offset;
    }
  });
}
