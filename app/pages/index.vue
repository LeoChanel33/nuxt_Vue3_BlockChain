<script setup lang="ts">
import '../css/landing.css'

const motionPaused = useState<boolean>('nexus-motion-paused', () => false)

useSeoMeta({
  title: 'NEXUS — AI × Ethereum｜讓信任，擁有智慧',
  description: '以 AI 對話探索鏈上資訊，連接錢包、管理合作帳戶，並在同一個工作空間整理交易操作。',
  themeColor: '#f4f5ef',
})
useHead({ htmlAttrs: { lang: 'zh-Hant' } })

const capabilities = [
  { number: '01', icon: '✳', title: '讓問題，找到脈絡。', label: 'AI-POWERED INTELLIGENCE', text: '用自然語言詢問區塊鏈、錢包與轉帳資訊。AI 助手結合對話脈絡整理答案，讓探索不必每次都從頭開始。', tags: ['自然語言互動', '延續對話脈絡'] },
  { number: '02', icon: '◇', title: '讓帳戶關係，一目了然。', label: 'TRUSTED ACCOUNT WORKFLOWS', text: '整理約定帳戶與合作夥伴名單，依公司快速挑選收款對象；送出前先核對地址，讓每一步更安心。', tags: ['合作夥伴分組', '收款帳號檢核'] },
  { number: '03', icon: '↗', title: '讓錢包操作，更順手。', label: 'A CONNECTED EXPERIENCE', text: '連接錢包後集中查看帳戶狀態、整理轉帳資訊，並從同一個工作空間進入常用管理功能。', tags: ['錢包連線', '集中管理'] },
  { number: '04', icon: '⌕', title: '讓交易資訊，更好追蹤。', label: 'CLEARER TRANSACTION CONTEXT', text: '將交易紀錄與區塊索引、交易 Hash 的查詢入口放在一起，方便整理操作脈絡、回看重要資訊。', tags: ['交易紀錄', '區塊與 Hash'] },
]
</script>

<template>
  <div class="nexus-page">
    <a class="nexus-skip" href="#main-content">跳至主要內容</a>
    <header class="nexus-header">
      <NuxtLink to="/" class="nexus-brand" aria-label="NEXUS 首頁">
        <svg class="nexus-mark" viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="M3 31V5L29 31V5M3 18L16 5L29 18L16 31Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" /></svg>
        <span>NEXUS<span class="brand-dot">®</span></span>
      </NuxtLink>
      <nav class="nexus-nav" aria-label="主要導覽">
        <a href="#vision">探索願景 <span>↘</span></a>
        <a href="#possibilities">核心應用 <span>↘</span></a>
      </nav>
      <NuxtLink class="nexus-nav-cta" to="/blockMain">進入交易平台 <span aria-hidden="true">↗</span></NuxtLink>
    </header>

    <main id="main-content">
      <div id="vision" class="nexus-experience">
        <div class="nexus-hero-video" aria-hidden="true">
          <FlowBackdrop :paused="motionPaused" />
        </div>
        <div class="nexus-scene-rail" aria-hidden="true">
          <div class="nexus-scene-frame"><EthereumScene :paused="motionPaused" /></div>
        </div>

        <section class="nexus-hero" aria-labelledby="hero-title">
          <div class="hero-topline"><span class="nexus-eyebrow"><i /> THE NEXT LAYER OF POSSIBILITY</span><div class="hero-top-controls"><span class="hero-edition">AI × ETHEREUM / 01</span><button class="hero-motion-toggle" :aria-pressed="motionPaused" :aria-label="motionPaused ? '播放背景動畫' : '暫停背景動畫'" @click="motionPaused = !motionPaused"><NexusIcon :name="motionPaused ? 'play' : 'pause'" :size="12" /><span>{{ motionPaused ? '播放背景' : '暫停背景' }}</span></button></div></div>
          <div class="hero-content">
            <div class="hero-kicker">INTELLIGENCE MEETS DECENTRALIZATION</div>
            <h1 id="hero-title">Intelligence,<br>built on <em>trust.</em><span class="hero-title-dot">✳</span></h1>
            <h2>讓信任，擁有智慧。</h2>
            <p class="hero-description">當 AI 的理解力，遇上 Ethereum 的信任基礎。<br class="desktop-break">一起探索更開放、更直覺的鏈上未來。</p>
            <div class="hero-actions"><NuxtLink class="nexus-button" to="/blockMain">開啟交易體驗 <span aria-hidden="true">↗</span></NuxtLink><a class="nexus-text-link" href="#intelligence">探索它如何運作 <span aria-hidden="true">↓</span></a></div>
            <div class="hero-note"><span class="note-symbol">◇</span> Built on ideas. Connected by trust.</div>
          </div>
          <div class="scene-label scene-label-top"><span class="label-cross">+</span> ETHEREUM CORE<span class="label-detail">DECENTRALIZED BY NATURE</span></div>
          <div class="scene-label scene-label-bottom"><span class="status-dot" /> AI × CONSENSUS<span class="label-detail">A NEW KIND OF CONNECTION</span></div>
          <div class="hero-bottom"><a href="#intelligence" class="scroll-cue"><span class="scroll-cue-icon">↓</span> SCROLL TO CONNECT</a><span class="hero-bottom-note">智慧與信任的交會，從這裡開始。</span><span class="hero-index">001 — 003</span></div>
        </section>

        <section id="intelligence" class="nexus-story" aria-labelledby="intelligence-title">
          <div class="story-copy"><span class="nexus-eyebrow"><span class="story-number">01 /</span> THE INTELLIGENCE LAYER</span><h2 id="intelligence-title">理解複雜。<br><span>發現可能。</span></h2><p>從區塊、地址到交易概念，<br>用自然對話探索你真正想知道的事。<br>保留對話脈絡，讓每次追問都更貼近你的需求。</p><div class="story-footnote"><span>✳</span> HUMAN CURIOSITY. MACHINE INTELLIGENCE.</div></div>
          <span class="story-side-note">01 — INTELLIGENCE</span>
        </section>

        <section class="nexus-story nexus-story-network" aria-labelledby="network-title">
          <div class="story-copy"><span class="nexus-eyebrow"><span class="story-number">02 /</span> THE TRUST LAYER</span><h2 id="network-title">每個操作。<br><span>都有依據。</span></h2><p>連接錢包、整理合作帳戶，<br>送出前先核對收款地址與金額。<br>把重要資訊放在眼前，再決定下一步。</p><div class="story-footnote"><span>◇</span> CLEAR INFORMATION. CONFIDENT DECISIONS.</div></div>
          <span class="story-side-note">02 — CONNECTION</span>
        </section>
      </div>

      <div class="nexus-principles" aria-label="設計理念"><span>HUMAN-CENTERED AI</span><span class="principle-star">✳</span><span>WALLET-FIRST WORKFLOWS</span><span class="principle-star">✳</span><span>CONNECTED POSSIBILITIES</span><span class="principle-star">✳</span><span>BUILT FOR WHAT'S NEXT</span></div>

      <section id="possibilities" class="nexus-capabilities" aria-labelledby="possibilities-title">
        <div class="capabilities-heading"><div><span class="nexus-eyebrow">THE POSSIBILITIES</span><h2 id="possibilities-title">從理解，到操作。<br>每一步都更清楚<span>。</span></h2></div><p>從 AI 對話與帳戶管理，<br>到轉帳前檢核和交易資訊整理。<br>需要的工具，就在同一個工作空間。</p></div>
        <div class="capabilities-grid"><article v-for="item in capabilities" :key="item.number" class="capability"><div class="capability-top"><span class="capability-icon" aria-hidden="true">{{ item.icon }}</span><span>{{ item.number }}</span></div><span class="capability-label">{{ item.label }}</span><h3>{{ item.title }}</h3><p>{{ item.text }}</p><div class="capability-tags"><span v-for="tag in item.tags" :key="tag">{{ tag }}</span></div></article></div>
      </section>

      <section class="nexus-launch" aria-labelledby="launch-title"><div class="launch-orbit" aria-hidden="true"><div /><div /><span>✳</span></div><div class="launch-content"><span class="nexus-eyebrow"><i /> YOUR NEXT CHAPTER</span><h2 id="launch-title">未來，不只想像。<br><span>親自連結。</span></h2><p>進入你的交易工作空間，讓下一個可能開始發生。</p><NuxtLink class="nexus-button nexus-button-light" to="/blockMain">前往交易主頁 <span aria-hidden="true">↗</span></NuxtLink><span class="launch-note">錢包連線 · 合作帳戶 · 交易資訊</span></div><span class="launch-coordinate">25.0330° N<br>121.5654° E</span></section>
    </main>

    <footer class="nexus-footer"><NuxtLink to="/" class="nexus-brand" aria-label="NEXUS 首頁"><svg class="nexus-mark" viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="M3 31V5L29 31V5M3 18L16 5L29 18L16 31Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" /></svg><span>NEXUS<span class="brand-dot">®</span></span></NuxtLink><span>AI × ETHEREUM. A MORE CONNECTED TOMORROW.</span><a href="#main-content">回到頂部 <span aria-hidden="true">↑</span></a><span class="footer-copyright">© {{ new Date().getFullYear() }} NEXUS</span></footer>
  </div>
</template>
