'use strict';
/* The lively touches shared by every public page (see lively.css). Pure decoration: a page reads fine without it. */
(function () {
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hd = document.querySelector('header');
  if (hd) {
    var on = function () {
      hd.classList.toggle('scrolled', window.scrollY > 6);
    };
    window.addEventListener('scroll', on, { passive: true });
    on();
  }
  var groups = document.querySelectorAll('.who,.feats,.steps,.toolgrid');
  var blocks = document.querySelectorAll('.final,.flow,.tryit,.trust>div:first-child');
  var all = [];
  groups.forEach(function (g) {
    g.classList.add('rv');
    [].slice.call(g.children).forEach(function (c, i) {
      c.style.setProperty('--i', i);
    });
    all.push(g);
  });
  blocks.forEach(function (b) {
    b.classList.add('rvb');
    all.push(b);
  });
  if (!all.length) return;
  if (still || !('IntersectionObserver' in window)) {
    all.forEach(function (e) {
      e.classList.add('in');
    });
  } else {
    var io = new IntersectionObserver(
      function (list) {
        list.forEach(function (x) {
          if (x.isIntersecting) {
            x.target.classList.add('in');
            io.unobserve(x.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    all.forEach(function (e) {
      io.observe(e);
    });
  }
  /* the tap-to-try checklist on the home page */
  var card = document.querySelector('.tr-card');
  if (card) {
    var rows = [].slice.call(card.querySelectorAll('.tr-row')),
      n = card.querySelector('.tr-n');
    var upd = function () {
      var d = rows.filter(function (r) {
        return r.getAttribute('aria-pressed') === 'true';
      }).length;
      n.textContent = d + ' of ' + rows.length + ' done';
      card.classList.toggle('all', d === rows.length);
    };
    rows.forEach(function (r) {
      r.addEventListener('click', function () {
        r.setAttribute('aria-pressed', r.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        upd();
      });
    });
    upd();
  }
})();
