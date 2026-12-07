/* =============================================
   LEVY WEAR — main.js
   Shared across all pages
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Navbar: hide on scroll down, show on scroll up ── */
  const navbar = document.querySelector('.navbar');
  let lastScroll = 0;
  let ticking = false;

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const current = window.scrollY;
        if (current > lastScroll && current > 80) {
          navbar.classList.add('hide');
        } else {
          navbar.classList.remove('hide');
        }
        if (current > 10) {
          navbar.classList.add('shadow');
        } else {
          navbar.classList.remove('shadow');
        }
        lastScroll = current <= 0 ? 0 : current;
        ticking = false;
      });
      ticking = true;
    }
  });

  /* ── Mobile menu toggle ── */
  const toggle   = document.querySelector('.nav-toggle');
  const overlay  = document.querySelector('.nav-mobile-overlay');
  const mobileLinks = document.querySelectorAll('.nav-mobile-overlay a');

  if (toggle && overlay) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      overlay.classList.toggle('open');
      document.body.style.overflow = overlay.classList.contains('open') ? 'hidden' : '';
    });
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        toggle.classList.remove('open');
        overlay.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  /* ── Active nav link ── */
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-center a, .nav-mobile-overlay a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  /* ── Scroll reveal (IntersectionObserver) ── */
  const revealEls = document.querySelectorAll('.fade-up, .fade-in');
  if (revealEls.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => observer.observe(el));
  }

  /* ── Footer subscribe (no-op demo) ── */
  document.querySelectorAll('.subscribe-form').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const input = form.querySelector('input');
      const btn   = form.querySelector('.subscribe-btn');
      if (input && input.value) {
        btn.textContent = 'Subscribed ✓';
        input.value = '';
        setTimeout(() => { btn.innerHTML = 'SUBSCRIBE &nbsp;→'; }, 3000);
      }
    });
  });

});
