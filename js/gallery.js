/* =============================================
   LEVY WEAR — gallery.js
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  const filterBtns = document.querySelectorAll('.gal-filter');
  const items      = document.querySelectorAll('.gal-item');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;
      items.forEach(item => {
        const match = filter === 'all' || item.dataset.cat === filter;
        if (match) {
          item.style.display = '';
          item.classList.remove('visible');
          requestAnimationFrame(() => {
            setTimeout(() => item.classList.add('visible'), 60);
          });
        } else {
          item.style.display = 'none';
        }
      });
    });
  });

});
