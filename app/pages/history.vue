<template>
  <div class="container">
    <h1>📊 練習歷史記錄</h1>

    <!-- ========== Stats Overview ========== -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-number">{{ stats.totalCount }}</div>
        <div class="stat-label">總練習次數</div>
      </div>
      <div class="stat-card">
        <div class="stat-number accent">{{ stats.averageScore }}%</div>
        <div class="stat-label">平均分數</div>
      </div>
      <div class="stat-card">
        <div class="stat-number gold">{{ stats.bestScore }}%</div>
        <div class="stat-label">最佳分數</div>
      </div>
    </div>

    <!-- ========== Score Distribution ========== -->
    <div v-if="stats.totalCount > 0" class="distribution-card">
      <h2>分數分佈</h2>
      <div class="distribution-bars">
        <div class="dist-row">
          <span class="dist-label excellent">≥80% 太棒了</span>
          <div class="dist-bar-bg">
            <div class="dist-bar bar-excellent" :style="{ width: excellentPercent + '%' }"></div>
          </div>
          <span class="dist-count">{{ stats.excellentCount }}</span>
        </div>
        <div class="dist-row">
          <span class="dist-label good">50-79% 不錯</span>
          <div class="dist-bar-bg">
            <div class="dist-bar bar-good" :style="{ width: goodPercent + '%' }"></div>
          </div>
          <span class="dist-count">{{ stats.goodCount }}</span>
        </div>
        <div class="dist-row">
          <span class="dist-label needs-work">&lt;50% 加油</span>
          <div class="dist-bar-bg">
            <div class="dist-bar bar-needs-work" :style="{ width: needsWorkPercent + '%' }"></div>
          </div>
          <span class="dist-count">{{ stats.needsWorkCount }}</span>
        </div>
      </div>
    </div>

    <!-- ========== Trend Chart ========== -->
    <div v-if="stats.recentScores.length > 1" class="chart-card">
      <h2>最近趨勢（近 20 次）</h2>
      <div class="chart-wrapper">
        <svg
          class="trend-chart"
          :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
          preserveAspectRatio="none"
        >
          <!-- Grid lines -->
          <line x1="0" :y1="chartHeight * 0.2" :x2="chartWidth" :y2="chartHeight * 0.2" class="grid-line" />
          <line x1="0" :y1="chartHeight * 0.5" :x2="chartWidth" :y2="chartHeight * 0.5" class="grid-line" />
          <line x1="0" :y1="chartHeight * 0.8" :x2="chartWidth" :y2="chartHeight * 0.8" class="grid-line" />

          <!-- Area fill -->
          <path :d="areaPath" class="chart-area" />
          <!-- Line -->
          <polyline :points="chartPoints" class="chart-line" />
          <!-- Dots -->
          <circle
            v-for="(pt, idx) in chartDots"
            :key="idx"
            :cx="pt.x"
            :cy="pt.y"
            r="4"
            class="chart-dot"
          />
        </svg>
        <div class="chart-labels">
          <span>舊</span>
          <span>新</span>
        </div>
      </div>
    </div>

    <!-- ========== History List ========== -->
    <div class="history-section">
      <div class="history-header">
        <h2>詳細記錄</h2>
        <button v-if="history.length > 0" @click="handleClear" class="clear-history-btn">
          🗑️ 清除全部
        </button>
      </div>

      <div v-if="history.length === 0" class="empty-state">
        <p>還沒有練習記錄，快去首頁練習吧！</p>
        <NuxtLink to="/" class="go-practice-btn">開始練習 →</NuxtLink>
      </div>

      <div v-else class="history-list">
        <div v-for="(record, idx) in history" :key="idx" class="history-item">
          <div class="history-top">
            <span class="history-sentence">{{ record.sentence }}</span>
            <span :class="['history-score', scoreClass(record.score)]">{{ record.score }}%</span>
          </div>
          <div class="history-bottom">
            <span class="history-category">{{ record.category }}</span>
            <span class="history-spoken">說了："{{ record.recognizedText }}"</span>
            <span class="history-time">{{ formatTime(record.timestamp) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      history: [],
      stats: {
        totalCount: 0,
        averageScore: 0,
        bestScore: 0,
        recentScores: [],
        excellentCount: 0,
        goodCount: 0,
        needsWorkCount: 0
      },
      chartWidth: 400,
      chartHeight: 160
    };
  },
  computed: {
    excellentPercent() {
      return this.stats.totalCount ? (this.stats.excellentCount / this.stats.totalCount) * 100 : 0;
    },
    goodPercent() {
      return this.stats.totalCount ? (this.stats.goodCount / this.stats.totalCount) * 100 : 0;
    },
    needsWorkPercent() {
      return this.stats.totalCount ? (this.stats.needsWorkCount / this.stats.totalCount) * 100 : 0;
    },
    chartDots() {
      const scores = this.stats.recentScores;
      if (scores.length < 2) return [];
      const xStep = this.chartWidth / (scores.length - 1);
      return scores.map((s, i) => ({
        x: i * xStep,
        y: this.chartHeight - (s / 100) * this.chartHeight
      }));
    },
    chartPoints() {
      return this.chartDots.map((pt) => `${pt.x},${pt.y}`).join(' ');
    },
    areaPath() {
      const dots = this.chartDots;
      if (dots.length < 2) return '';
      let d = `M ${dots[0].x},${this.chartHeight}`;
      d += ` L ${dots[0].x},${dots[0].y}`;
      for (let i = 1; i < dots.length; i++) {
        d += ` L ${dots[i].x},${dots[i].y}`;
      }
      d += ` L ${dots[dots.length - 1].x},${this.chartHeight} Z`;
      return d;
    }
  },
  mounted() {
    this.loadData();
  },
  methods: {
    loadData() {
      this.history = getPracticeHistory();
      this.stats = getStats();
    },
    handleClear() {
      if (confirm('確定要清除所有練習記錄嗎？此操作無法復原。')) {
        clearHistory();
        this.loadData();
      }
    },
    scoreClass(score) {
      if (score >= 80) return 'text-excellent';
      if (score >= 50) return 'text-good';
      return 'text-needs-work';
    },
    formatTime(ts) {
      const d = new Date(ts);
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      const hour = d.getHours().toString().padStart(2, '0');
      const min = d.getMinutes().toString().padStart(2, '0');
      return `${month}/${day} ${hour}:${min}`;
    }
  }
};
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  font-family: 'Inter', 'Roboto', Arial, sans-serif;
  background: linear-gradient(135deg, #f0f4ff 0%, #fafbff 50%, #f5f0ff 100%);
  padding: 30px 20px 60px;
}

h1 {
  color: #1e293b;
  margin-bottom: 28px;
  font-size: 1.8rem;
  letter-spacing: -0.5px;
}

h2 {
  color: #334155;
  font-size: 1.1rem;
  margin: 0 0 16px;
}

/* ─── Stats Grid ─────────────────────────────────── */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  max-width: 520px;
  width: 100%;
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 16px;
  padding: 20px 14px;
  text-align: center;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.stat-number {
  font-size: 32px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1;
  margin-bottom: 6px;
}

.stat-number.accent { color: #6366f1; }
.stat-number.gold { color: #f59e0b; }

.stat-label {
  font-size: 13px;
  color: #94a3b8;
  font-weight: 500;
}

/* ─── Distribution ───────────────────────────────── */
.distribution-card {
  background: white;
  border-radius: 18px;
  padding: 24px 28px;
  max-width: 520px;
  width: 100%;
  margin-bottom: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.distribution-bars {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dist-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dist-label {
  font-size: 13px;
  font-weight: 600;
  width: 110px;
  flex-shrink: 0;
}

.dist-label.excellent { color: #10b981; }
.dist-label.good { color: #f59e0b; }
.dist-label.needs-work { color: #ef4444; }

.dist-bar-bg {
  flex: 1;
  height: 14px;
  background: #f1f5f9;
  border-radius: 7px;
  overflow: hidden;
}

.dist-bar {
  height: 100%;
  border-radius: 7px;
  transition: width 0.6s ease;
  min-width: 2px;
}

.bar-excellent { background: linear-gradient(90deg, #10b981, #34d399); }
.bar-good { background: linear-gradient(90deg, #f59e0b, #fbbf24); }
.bar-needs-work { background: linear-gradient(90deg, #ef4444, #f87171); }

.dist-count {
  font-size: 14px;
  font-weight: 700;
  color: #475569;
  width: 30px;
  text-align: right;
}

/* ─── Trend Chart ────────────────────────────────── */
.chart-card {
  background: white;
  border-radius: 18px;
  padding: 24px 28px;
  max-width: 520px;
  width: 100%;
  margin-bottom: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.chart-wrapper {
  position: relative;
}

.trend-chart {
  width: 100%;
  height: 160px;
}

.grid-line {
  stroke: #f1f5f9;
  stroke-width: 1;
}

.chart-area {
  fill: url(#areaGradient);
  fill: rgba(99, 102, 241, 0.08);
}

.chart-line {
  fill: none;
  stroke: #6366f1;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chart-dot {
  fill: #6366f1;
  stroke: white;
  stroke-width: 2;
}

.chart-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
  margin-top: 4px;
}

/* ─── History List ───────────────────────────────── */
.history-section {
  max-width: 620px;
  width: 100%;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.history-header h2 {
  margin: 0;
}

.clear-history-btn {
  background: white;
  border: 1px solid #e2e8f0;
  color: #ef4444;
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-history-btn:hover {
  background: #fef2f2;
  border-color: #fecaca;
}

.empty-state {
  text-align: center;
  padding: 48px 24px;
  color: #94a3b8;
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
}

.empty-state p {
  margin-bottom: 16px;
  font-size: 16px;
}

.go-practice-btn {
  display: inline-block;
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: white;
  text-decoration: none;
  padding: 10px 24px;
  border-radius: 25px;
  font-weight: 600;
  font-size: 15px;
  transition: all 0.2s;
  box-shadow: 0 3px 10px rgba(99, 102, 241, 0.3);
}

.go-practice-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 16px rgba(99, 102, 241, 0.4);
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-item {
  background: white;
  padding: 16px 20px;
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(0, 0, 0, 0.04);
  transition: transform 0.15s ease;
}

.history-item:hover {
  transform: translateX(4px);
}

.history-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 8px;
}

.history-sentence {
  font-size: 15px;
  font-weight: 500;
  color: #1e293b;
  flex: 1;
}

.history-score {
  font-size: 18px;
  font-weight: 700;
  flex-shrink: 0;
}

.text-excellent { color: #10b981; }
.text-good { color: #f59e0b; }
.text-needs-work { color: #ef4444; }

.history-bottom {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 13px;
  color: #94a3b8;
}

.history-category {
  background: #f1f5f9;
  padding: 2px 10px;
  border-radius: 10px;
  font-weight: 500;
  color: #6366f1;
  font-size: 12px;
}

.history-spoken {
  flex: 1;
  font-style: italic;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 280px;
}

.history-time {
  flex-shrink: 0;
}
</style>
