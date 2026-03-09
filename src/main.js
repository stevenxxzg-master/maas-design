import './style.css'
import { initShaderBackground } from './shader.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <canvas id="shader-bg" aria-hidden="true"></canvas>

  <div class="page-overlay">
    <header class="site-header">
      <a class="brand" href="#hero" aria-label="MaaS home">
        <span class="brand-mark"></span>
        <span class="brand-text">MAA/S</span>
      </a>
      <nav class="site-nav" aria-label="Primary">
        <a href="#capabilities">Capabilities</a>
        <a href="#ritual">Ritual</a>
        <a href="#signal">Signal</a>
      </nav>
      <div class="site-actions">
        <a class="text-link" href="#signal">Contact</a>
        <a class="button button-primary" href="#signal">Book a Demo</a>
      </div>
    </header>

    <main>
      <section class="hero" id="hero">
        <div class="hero-copy">
          <p class="eyebrow">MaaS / Model as a Service</p>
          <h1>
            Route every
            <span>model call</span>
            with unstoppable momentum.
          </h1>
          <p class="lede">
            Unified API gateway for 300+ LLMs. Smart routing, automatic failover, cost optimization — one endpoint to rule them all.
          </p>
          <div class="cta-row">
            <a class="button button-primary" href="#capabilities">Start Routing</a>
            <a class="button button-secondary" href="#ritual">Explore</a>
          </div>
          <div class="metrics" aria-label="Key metrics">
            <article>
              <strong>300+</strong>
              <span>Unified model endpoints</span>
            </article>
            <article>
              <strong>40%</strong>
              <span>Cost reduction via smart routing</span>
            </article>
            <article>
              <strong>24/7</strong>
              <span>Failover across providers</span>
            </article>
          </div>
        </div>
      </section>

      <section class="marquee" aria-label="Capability highlights">
        <div class="marquee-track">
          <span>LLM Routing</span>
          <span>Vision</span>
          <span>Realtime</span>
          <span>Video</span>
          <span>Fallback Chains</span>
          <span>Private Deploy</span>
          <span>Cost Policies</span>
          <span>Latency Tuning</span>
          <span>LLM Routing</span>
          <span>Vision</span>
          <span>Realtime</span>
          <span>Video</span>
          <span>Fallback Chains</span>
          <span>Private Deploy</span>
          <span>Cost Policies</span>
          <span>Latency Tuning</span>
        </div>
      </section>

      <section class="capabilities" id="capabilities">
        <div class="section-heading">
          <p class="eyebrow">Why MaaS</p>
          <h2>One gateway. Every model. Zero downtime.</h2>
        </div>
        <div class="capability-grid">
          <article class="glass-card capability-card">
            <p class="card-index">01</p>
            <h3>Intelligent Routing</h3>
            <p>Automatically select the best model for each request based on cost, latency, and capability requirements.</p>
          </article>
          <article class="glass-card capability-card">
            <p class="card-index">02</p>
            <h3>Seamless Failover</h3>
            <p>When a provider goes down, traffic instantly reroutes to alternatives. Your users never notice.</p>
          </article>
          <article class="glass-card capability-card">
            <p class="card-index">03</p>
            <h3>Cost Optimization</h3>
            <p>Set budget policies, track spend per team, and let the router find the cheapest path that meets your quality bar.</p>
          </article>
        </div>
      </section>

      <section class="signal" id="signal">
        <div class="signal-copy">
          <p class="eyebrow">Get started</p>
          <h2>Build faster. Route smarter. Keep climbing.</h2>
          <p>
            Integrate in minutes with our OpenAI-compatible API. Drop in your existing code and start routing across every major provider.
          </p>
        </div>
        <div class="signal-panel glass-card">
          <div>
            <span>Stack</span>
            <strong>Vite + WebGL2 + GLSL</strong>
          </div>
          <div>
            <span>Background</span>
            <strong>Sirenian Dawn terrain shader by nimitz</strong>
          </div>
          <div>
            <span>Visual mood</span>
            <strong>Mars dawn atmosphere with procedural terrain</strong>
          </div>
          <a class="button button-primary" href="#hero">Back to top</a>
        </div>
      </section>
    </main>
  </div>
`

// Initialize shader background
const canvas = document.getElementById('shader-bg')
let destroyShader = null

try {
  destroyShader = initShaderBackground(canvas)
} catch (err) {
  console.warn('WebGL2 shader failed, falling back to gradient:', err)
  canvas.style.display = 'none'
}

// Smooth scroll for anchor links
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const href = link.getAttribute('href')
    if (!href || href === '#') return
    const target = document.querySelector(href)
    if (!target) return
    event.preventDefault()
    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' })
  })
})

// Header scroll effect
const header = document.querySelector('.site-header')
let ticking = false

function updateHeader() {
  const scrolled = window.scrollY > 60
  header.classList.toggle('scrolled', scrolled)
  ticking = false
}

window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(updateHeader)
    ticking = true
  }
}, { passive: true })

window.addEventListener('beforeunload', () => {
  if (destroyShader) destroyShader()
})
