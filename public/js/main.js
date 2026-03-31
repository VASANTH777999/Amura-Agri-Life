/* ═══════════════════════════════════════════
   AMURA AGRI-LIFE FARMS — MAIN JAVASCRIPT
   ═══════════════════════════════════════════ */

'use strict';

// ═══ NAVBAR SCROLL ═══
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// ═══ HAMBURGER MENU ═══
const hamburger = document.getElementById('hamburger');
const navLinks  = document.querySelector('.nav-links');
hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});
document.addEventListener('click', (e) => {
  if (!navbar.contains(e.target)) navLinks.classList.remove('open');
});
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ═══ HERO PARTICLES ═══
function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const count = window.innerWidth < 768 ? 18 : 36;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 3 + 1;
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${size}px;
      height: ${size}px;
      animation-duration: ${8 + Math.random() * 12}s;
      animation-delay: ${Math.random() * 8}s;
      --drift: ${(Math.random() - 0.5) * 80}px;
    `;
    container.appendChild(p);
  }
}
createParticles();

// ═══ INTERSECTION OBSERVER — REVEAL ═══
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

// Hero animations
document.querySelectorAll('.animate-fade-up').forEach(el => {
  revealObserver.observe(el);
});

// General reveal
document.querySelectorAll([
  '.hook-pillar', '.concept-card', '.forest-feature',
  '.farm-card', '.loc-point', '.nature-stat',
  '.spec-row', '.why-card', '.cultural-point',
  '.lw', '.lifestyle-sub', '.proof-card',
  '.pc-include', '.map-conn'
].join(',')).forEach((el, i) => {
  el.classList.add('reveal');
  el.style.transitionDelay = `${(i % 4) * 0.1}s`;
  revealObserver.observe(el);
});

// Stagger grid children
function staggerReveal(selector) {
  document.querySelectorAll(selector).forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${i * 0.12}s`;
    revealObserver.observe(el);
  });
}
staggerReveal('.forest-feature');
staggerReveal('.farm-card');
staggerReveal('.why-card');
staggerReveal('.nature-stat');

// ═══ FORM TABS (CTA SECTION) ═══
const formTabs = document.querySelectorAll('.form-tab');
const formTypeInput = document.getElementById('form-type');
const formSubmitBtn = document.querySelector('.form-submit-btn');

formTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    formTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const tabType = tab.dataset.tab;
    if (formTypeInput) {
      formTypeInput.value = tabType === 'visit' ? 'site-visit' : 'call-request';
    }
    if (formSubmitBtn) {
      formSubmitBtn.textContent = tabType === 'visit' ? 'Schedule My Visit' : 'Request a Call Back';
    }
  });
});

// ═══ CTA FORM SUBMIT ═══
const ctaForm = document.getElementById('cta-form');
if (ctaForm) {
  ctaForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = ctaForm.querySelector('.form-submit-btn');
    const originalText = btn.textContent;
    btn.textContent = 'Submitting...';
    btn.disabled = true;

    const data = {
      name:    ctaForm.name.value,
      phone:   ctaForm.phone.value,
      email:   ctaForm.email.value,
      type:    ctaForm.type.value,
      message: ctaForm.message.value
    };

    try {
      const res = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.success) {
        showToast('✓ ' + json.message, 'success');
        ctaForm.reset();
      } else {
        showToast(json.message || 'Something went wrong.', 'error');
      }
    } catch {
      showToast('Network error. Please try again.', 'error');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

// ═══ MODAL ═══
const modal   = document.getElementById('modal');
const modalContent = document.getElementById('modal-content');

function openModal(type) {
  const isVisit = type === 'visit';
  modalContent.innerHTML = `
    <div class="modal-title">${isVisit ? 'Book a Site Visit' : 'Download Brochure'}</div>
    <div class="modal-sub">${isVisit
      ? 'Our team will arrange a personalised farm tour at Amura. No commitment required.'
      : 'We will share the official Amura brochure via WhatsApp within minutes.'
    }</div>
    <form class="modal-form" id="modal-form-inner">
      <div class="form-group">
        <input type="text" name="name" placeholder="Your Full Name *" required />
      </div>
      <div class="form-group">
        <input type="tel" name="phone" placeholder="WhatsApp / Phone *" required />
      </div>
      <div class="form-group">
        <input type="email" name="email" placeholder="Email Address (Optional)" />
      </div>
      <button type="submit" class="btn-primary btn-full">
        ${isVisit ? 'Confirm My Site Visit' : 'Send Me the Brochure'}
      </button>
      <div class="modal-note">No spam. Ever. We only call when you're ready.</div>
    </form>
  `;

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';

  const modalForm = document.getElementById('modal-form-inner');
  modalForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = modalForm.querySelector('button[type="submit"]');
    const origText = btn.textContent;
    btn.textContent = 'Sending...';
    btn.disabled = true;

    const endpoint = isVisit ? '/api/enquiry' : '/api/brochure';
    const payload = {
      name:  modalForm.name.value,
      phone: modalForm.phone.value,
      email: modalForm.email.value,
      type:  isVisit ? 'site-visit-modal' : 'brochure-download'
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        closeModal();
        showToast('✓ ' + json.message, 'success');
      } else {
        showToast(json.message || 'Something went wrong.', 'error');
        btn.textContent = origText;
        btn.disabled = false;
      }
    } catch {
      showToast('Network error. Please try again.', 'error');
      btn.textContent = origText;
      btn.disabled = false;
    }
  });
}

function closeModal() {
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

function closeModalOutside(e) {
  if (e.target === modal) closeModal();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// ═══ TOAST ═══
function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show ' + type;
  setTimeout(() => {
    toast.className = 'toast';
  }, 4000);
}

// ═══ SMOOTH SCROLL FOR NAV LINKS ═══
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = 80;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - offset,
        behavior: 'smooth'
      });
    }
  });
});

// ═══ PARALLAX HERO TEXT (subtle) ═══
window.addEventListener('scroll', () => {
  const hero = document.querySelector('.hero-content');
  if (hero && window.scrollY < window.innerHeight) {
    hero.style.transform = `translateY(${window.scrollY * 0.25}px)`;
    hero.style.opacity = 1 - (window.scrollY / (window.innerHeight * 0.75));
  }
});

// ═══ ACTIVE NAV HIGHLIGHT ═══
const sections = document.querySelectorAll('section[id], div[id]');
const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');

const navObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchors.forEach(a => {
        a.style.color = '';
        if (a.getAttribute('href') === '#' + entry.target.id) {
          if (!a.classList.contains('nav-cta')) a.style.color = 'var(--gold)';
        }
      });
    }
  });
}, { threshold: 0.5 });

sections.forEach(s => navObserver.observe(s));

// ═══ COUNTER ANIMATION (stat-num) ═══
function animateCounter(el, target, suffix) {
  let start = 0;
  const duration = 1800;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const text = el.textContent;
      const num = parseInt(text.replace(/\D/g, ''));
      const suffix = text.includes('+') ? '+' : (text.includes('L') ? 'L' : '');
      animateCounter(el, num, suffix);
      counterObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.spec-num').forEach(el => counterObserver.observe(el));

// ═══ INIT ═══
console.log('%cAmura Agri-Life Farms', 'color: #6b8f47; font-size: 18px; font-weight: bold;');
console.log('%cOwn Your Farm. Access a Living Ecosystem.', 'color: #c9a84c; font-size: 13px;');
