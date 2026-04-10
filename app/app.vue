<template>
  <div id="app-root">
    <!-- Global Navigation -->
    <nav class="main-nav">
      <div class="nav-inner">
        <NuxtLink to="/" class="nav-logo">🎯 Pattern Drill</NuxtLink>
        <div class="nav-links">
          <NuxtLink to="/" class="nav-link" active-class="active" :class="{ active: $route.path === '/' }">
            🎤 練習
          </NuxtLink>
          <NuxtLink to="/history" class="nav-link" active-class="active">
            📊 歷史
          </NuxtLink>
        </div>
      </div>
    </nav>

    <!-- Page Content -->
    <main class="page-content">
      <NuxtPage />
    </main>
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

/* ─── Global Reset & Font ───────────────────────── */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background: #f0f4ff;
}

#app-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* ─── Navigation ─────────────────────────────────── */
.main-nav {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-inner {
  max-width: 720px;
  margin: 0 auto;
  padding: 0 20px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav-logo {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
  text-decoration: none;
  letter-spacing: -0.5px;
}

.nav-links {
  display: flex;
  gap: 4px;
}

.nav-link {
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  color: #64748b;
  padding: 7px 14px;
  border-radius: 10px;
  transition: all 0.2s ease;
}

.nav-link:hover {
  background: #f1f5f9;
  color: #334155;
}

.nav-link.active {
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: white;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.25);
}

/* ─── Page Content ───────────────────────────────── */
.page-content {
  flex: 1;
}
</style>
