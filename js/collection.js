/* =============================================
   LEVY WEAR — collection.js
   Filter tabs logic
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Category Filter ── */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards      = document.querySelectorAll('.product-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;
      cards.forEach(card => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.style.display = match ? '' : 'none';
        if (match) {
          card.classList.remove('visible');
          requestAnimationFrame(() => {
            setTimeout(() => card.classList.add('visible'), 60);
          });
        }
      });
    });
  });

  /* ── Load More (demo toggle) ── */
  const loadBtn  = document.getElementById('loadMoreBtn');
  if (loadBtn) {
    loadBtn.addEventListener('click', () => {
      loadBtn.textContent = 'ALL PIECES LOADED';
      loadBtn.disabled    = true;
      loadBtn.style.opacity = '0.8';
    });
  }

});
