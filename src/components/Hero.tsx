import { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { Download, Mail } from 'lucide-react'
import { personal } from '../data'
import { useTypingEffect } from '../hooks/useTypingEffect'

const ParticleCanvas = lazy(() => import('./ParticleCanvas'))

const reducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Hero() {
  const typed = useTypingEffect(personal.roles)

  return (
    <section
      id="hero"
      className="min-h-screen flex items-center relative overflow-hidden"
      style={{ background: 'var(--bg)' }}
    >
      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, var(--accent), transparent)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, var(--accent2), transparent)' }} />

      <div className="section-pad w-full">
        <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-12 md:gap-16">

          {/* ── Left: text ── */}
          <motion.div
            className="flex-1 text-center md:text-left"
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <motion.p
              className="text-sm font-semibold uppercase tracking-widest mb-3"
              style={{ color: 'var(--accent)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              Welcome to my portfolio
            </motion.p>

            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-4">
              Hi, I'm <span className="gradient-text">Siri Chandana</span>
              <br />
              <span style={{ color: 'var(--text)' }}>Kanaparthi</span>
            </h1>

            <div className="text-xl md:text-2xl font-semibold h-8 mb-6" style={{ color: 'var(--accent)' }}>
              {typed}<span className="animate-pulse">|</span>
            </div>

            <p className="text-base leading-relaxed max-w-xl mb-8" style={{ color: 'var(--text-muted)' }}>
              B.Tech CSE (AI & ML) student building intelligent systems and scalable web applications.
              Turning ideas into reality with code.
            </p>

            <div className="flex flex-wrap gap-3 justify-center md:justify-start mb-8">
              <a href="./resume.pdf" download="Siri_Chandana_Resume.pdf" target="_blank" rel="noopener noreferrer" className="btn-primary">
                <Download size={16} /> Download Resume
              </a>
              <button
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-outline"
              >
                <Mail size={16} /> Contact Me
              </button>
            </div>

            {/* Labeled social links */}
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              {[
                { href: personal.github, label: 'GitHub' },
                { href: personal.linkedin, label: 'LinkedIn' },
                { href: personal.leetcode, label: 'LeetCode' },
              ].map(({ href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold px-4 py-2 rounded-full transition-all duration-200 hover:scale-105"
                  style={{
                    background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                    color: 'var(--accent)',
                  }}
                >
                  {label} ↗
                </a>
              ))}
            </div>
          </motion.div>

          {/* ── Right: Three.js particle illustration ── */}
          <motion.div
            className="flex-shrink-0 hidden md:block"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.3 }}
          >
            {/* Outer glow ring */}
            <div className="relative" style={{ width: 360, height: 300 }}>
              <div
                className="absolute inset-0 rounded-3xl blur-2xl opacity-15 pointer-events-none"
                style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
              />

              {/* Particle canvas fills this box */}
              <div className="relative w-full h-full rounded-3xl overflow-hidden">
                <Suspense fallback={null}>
                  <ParticleCanvas reducedMotion={reducedMotion} />
                </Suspense>
              </div>

              {/* Floating chips — sit on top of canvas */}
              {[
                { label: '🤖 AI', style: { top: '-14px', left: '12px' }, delay: 0 },
                { label: '⚛️ React', style: { top: '8px', right: '-14px' }, delay: 0.4 },
                { label: '🐍 Python', style: { bottom: '28px', left: '-14px' }, delay: 0.8 },
                { label: '☕ Java', style: { bottom: '8px', right: '12px' }, delay: 1.2 },
              ].map(({ label, style, delay }) => (
                <motion.div
                  key={label}
                  className="absolute glass text-xs font-bold px-3 py-1.5 rounded-full pointer-events-none"
                  style={{ ...style, color: 'var(--accent)', zIndex: 10 }}
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 2.5 + delay, delay, ease: 'easeInOut' }}
                >
                  {label}
                </motion.div>
              ))}

              {/* Stat badges */}
              <motion.div
                className="absolute -bottom-5 left-1/2 -translate-x-1/2 glass px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap pointer-events-none"
                style={{ color: 'var(--accent)', zIndex: 10 }}
                animate={{ y: [0, -5, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
              >
                ⭐ CGPA 9.03
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="flex justify-center mt-16"
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.8 }}
        >
          <div className="w-6 h-10 rounded-full border-2 flex items-start justify-center pt-1.5"
            style={{ borderColor: 'var(--accent)' }}>
            <div className="w-1.5 h-3 rounded-full" style={{ background: 'var(--accent)' }} />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
