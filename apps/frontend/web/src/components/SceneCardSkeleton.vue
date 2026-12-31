<template>
  <div class="scene-card-skeleton" aria-hidden="true">
    <div class="scene-card-skeleton__row">
      <span class="scene-card-skeleton__block scene-card-skeleton__title" />
      <span class="scene-card-skeleton__block scene-card-skeleton__tag" />
    </div>

    <span class="scene-card-skeleton__block scene-card-skeleton__line" />
    <span
      class="scene-card-skeleton__block scene-card-skeleton__line scene-card-skeleton__line--short"
    />

    <div class="scene-card-skeleton__row">
      <span class="scene-card-skeleton__block scene-card-skeleton__meta" />
      <span class="scene-card-skeleton__block scene-card-skeleton__meta" />
    </div>

    <div class="scene-card-skeleton__row scene-card-skeleton__footer">
      <span class="scene-card-skeleton__block scene-card-skeleton__action" />
      <span class="scene-card-skeleton__block scene-card-skeleton__icon" />
    </div>
  </div>
</template>

<style scoped>
.scene-card-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-xs);
  min-height: 168px;
  padding: var(--app-space-md);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-panel-radius);
  background: var(--bg-color-container);
}

.scene-card-skeleton__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-xs);
}

.scene-card-skeleton__block {
  display: block;
  border-radius: var(--app-control-radius);
  background: linear-gradient(
    90deg,
    var(--app-skeleton-base) 25%,
    var(--app-skeleton-highlight) 37%,
    var(--app-skeleton-base) 63%
  );
  background-size: 400% 100%;
  animation: scene-card-shimmer 1.4s ease infinite;
}

.scene-card-skeleton__title {
  width: 58%;
  height: 16px;
}

.scene-card-skeleton__tag {
  width: 52px;
  height: 18px;
  border-radius: 999px;
  flex: 0 0 auto;
}

.scene-card-skeleton__line {
  height: 12px;
}

.scene-card-skeleton__line--short {
  width: 42%;
}

.scene-card-skeleton__meta {
  width: 64px;
  height: 12px;
}

.scene-card-skeleton__footer {
  margin-top: auto;
  padding-top: var(--app-space-2xs);
}

.scene-card-skeleton__action {
  width: 28px;
  height: 24px;
}

.scene-card-skeleton__icon {
  width: 24px;
  height: 24px;
}

@keyframes scene-card-shimmer {
  0% {
    background-position: 100% 50%;
  }

  100% {
    background-position: 0 50%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scene-card-skeleton__block {
    animation: none;
  }
}
</style>
