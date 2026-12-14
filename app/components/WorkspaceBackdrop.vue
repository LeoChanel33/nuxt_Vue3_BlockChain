<template>
  <div class="workspace-backdrop" aria-hidden="true">
    <div class="workspace-background-wash" />
    <svg
      class="workspace-background-lines"
      viewBox="0 0 1200 900"
      preserveAspectRatio="none"
      fill="none"
    >
      <g class="workspace-background-wave-one">
        <path d="M-160 180C190-30 390 380 730 190S1080 20 1370 250" />
        <path d="M-160 210C190 0 390 410 730 220S1080 50 1370 280" />
        <path d="M-160 240C190 30 390 440 730 250S1080 80 1370 310" />
      </g>
      <g class="workspace-background-wave-two">
        <path d="M-160 620C170 800 370 400 710 650S1080 810 1370 590" />
        <path d="M-160 650C170 830 370 430 710 680S1080 840 1370 620" />
        <path d="M-160 680C170 860 370 460 710 710S1080 870 1370 650" />
      </g>
    </svg>
    <AmbientScene variant="particles" />
  </div>
</template>

<style scoped>
.workspace-backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  background: #f0f4e9;
}
.workspace-background-wash {
  position: absolute;
  inset: -12%;
  background-image:
    radial-gradient(ellipse at 20% 25%, #b8d39785, transparent 52%),
    radial-gradient(ellipse at 85% 65%, #a9ccb477, transparent 50%),
    radial-gradient(ellipse at 50% 80%, #e4e7c8bb, transparent 55%);
  background-size:
    150% 160%,
    170% 150%,
    150% 180%;
  animation: workspace-background-drift 16s ease-in-out infinite alternate;
}
.workspace-background-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  stroke: #8fae79;
  stroke-width: 0.8;
  opacity: 0.26;
}
.workspace-background-wave-one {
  animation: workspace-background-wave 13s ease-in-out infinite alternate;
}
.workspace-background-wave-two {
  animation: workspace-background-wave 19s ease-in-out -7s infinite
    alternate-reverse;
}
@keyframes workspace-background-drift {
  from {
    background-position:
      0% 15%,
      100% 90%,
      40% 0%;
    transform: translate(-1%, -1%);
  }
  to {
    background-position:
      100% 75%,
      0% 15%,
      60% 100%;
    transform: translate(2%, 2%);
  }
}
@keyframes workspace-background-wave {
  from {
    transform: translate(-35px, -22px);
  }
  to {
    transform: translate(45px, 26px);
  }
}
@media (max-width: 760px) {
  .workspace-background-lines {
    opacity: 0.2;
  }
}
@media (prefers-reduced-motion: reduce) {
  .workspace-background-wash,
  .workspace-background-wave-one,
  .workspace-background-wave-two {
    animation: none;
  }
}
</style>
