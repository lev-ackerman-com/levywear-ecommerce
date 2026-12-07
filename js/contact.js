/* =============================================
   LEVY WEAR — contact.js
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  const form    = document.getElementById('contactForm');
  const success = document.getElementById('formSuccess');

  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const btn = form.querySelector('.contact-submit');
      btn.textContent = 'SENDING…';
      btn.style.opacity = '0.6';
      btn.disabled = true;

      // Simulate send
      setTimeout(() => {
        form.reset();
        btn.textContent = 'SENT ✓';
        if (success) success.classList.add('show');
        setTimeout(() => {
          btn.textContent = 'SEND MESSAGE';
          btn.style.opacity = '';
          btn.disabled = false;
          if (success) success.classList.remove('show');
        }, 4000);
      }, 1200);
    });
  }

});
