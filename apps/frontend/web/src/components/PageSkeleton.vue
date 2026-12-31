<script setup lang="ts">
import { PAGE_SKELETON_CARD_COUNT } from '@/constant'
import SceneCardSkeleton from '@/components/SceneCardSkeleton.vue'
</script>

<template>
  <div class="page-skeleton" role="status" aria-live="polite" aria-label="页面加载中">
    <header class="page-skeleton__header">
      <span class="page-skeleton__block page-skeleton__logo" />
      <span class="page-skeleton__block page-skeleton__brand" />
      <span class="page-skeleton__block page-skeleton__nav" />
      <span class="page-skeleton__block page-skeleton__nav" />
      <span class="page-skeleton__spacer" />
      <span class="page-skeleton__block page-skeleton__round" />
      <span class="page-skeleton__block page-skeleton__user" />
    </header>

    <main class="page-skeleton__main">
      <section class="page-skeleton__intro">
        <span class="page-skeleton__block page-skeleton__heading" />
        <div class="page-skeleton__tools">
          <span class="page-skeleton__block page-skeleton__tool" />
          <span class="page-skeleton__block page-skeleton__tool" />
        </div>
      </section>

      <div class="page-skeleton__grid">
        <SceneCardSkeleton v-for="index in PAGE_SKELETON_CARD_COUNT" :key="index" />
      </div>
    </main>
  </div>
</template>

<style scoped>
.page-skeleton {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: var(--bg-color-container);
}

.page-skeleton__header {
  display: flex;
  align-items: center;
  gap: var(--app-space-sm);
  min-height: var(--app-header-height);
  padding: var(--app-space-xs) var(--app-space-18);
  background: var(--bg-color-container);
  border-bottom: var(--app-hairline) solid var(--app-border);
  flex: 0 0 auto;
}

.page-skeleton__spacer {
  flex: 1 1 auto;
}

.page-skeleton__main {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-10);
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: var(--app-space-xl) var(--app-space-18);
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.page-skeleton__intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--app-space-md);
  flex: 0 0 auto;
}

.page-skeleton__tools {
  display: flex;
  gap: var(--app-space-xs);
}

.page-skeleton__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--app-space-10);
  align-content: start;
  overflow: hidden;
}

.page-skeleton__block {
  display: block;
  border-radius: var(--app-control-radius);
  background: linear-gradient(
    90deg,
    var(--app-skeleton-base) 25%,
    var(--app-skeleton-highlight) 37%,
    var(--app-skeleton-base) 63%
  );
  background-size: 400% 100%;
  animation: page-skeleton-shimmer 1.4s ease infinite;
}

.page-skeleton__logo {
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
}

.page-skeleton__brand {
  width: 108px;
  height: 16px;
}

.page-skeleton__nav {
  width: 64px;
  height: 24px;
}

.page-skeleton__round {
  width: 32px;
  height: 32px;
  border-radius: 50%;
}

.page-skeleton__user {
  width: 120px;
  height: 28px;
}

.page-skeleton__heading {
  width: 132px;
  height: 22px;
}

.page-skeleton__tool {
  width: 76px;
  height: 28px;
}

@keyframes page-skeleton-shimmer {
  0% {
    background-position: 100% 50%;
  }

  100% {
    background-position: 0 50%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .page-skeleton__block {
    animation: none;
  }
}
</style>
