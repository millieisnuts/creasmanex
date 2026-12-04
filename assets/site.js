/* Creasman Excavation & Hydroseeding: page behaviour (hero video, project filter, quote form). */
(function () {
  'use strict';
  var PHONE = '(423) 618-3172';

  /* ---------- Hero video: loops; after the first play-through it dims and the logo fades in over it ---------- */
  var video = document.querySelector('.hero-video');
  var hero = document.querySelector('.excavation-hero');
  var pauseBtn = document.querySelector('.excavation-hero .pause');
  if (video) {
    video.muted = true;
    var label = function (text, pressed) {
      if (!pauseBtn) return;
      pauseBtn.textContent = text;
      pauseBtn.setAttribute('aria-pressed', String(pressed));
    };
    var play = function () {
      var p = video.play();
      if (p && p.catch) p.catch(function () { label('Play video', true); });
      label('Pause video', false);
    };
    // Start dimming ~1.8s before the first loop ends, so the cut back to the start happens behind the dark layer
    video.addEventListener('timeupdate', function () {
      if (hero && !hero.classList.contains('is-ended') && video.duration && video.currentTime >= video.duration - 1.8) {
        hero.classList.add('is-ended');
      }
    });
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { video.removeAttribute('autoplay'); video.pause(); label('Play video', true); } else { play(); }
    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        if (video.paused) { play(); } else { video.pause(); label('Play video', true); }
      });
    }
  }

  /* ---------- Projects: filter cards by category ---------- */
  var filterGroup = document.querySelector('[aria-label="Filter projects by service"]');
  if (filterGroup) {
    var fButtons = Array.prototype.slice.call(filterGroup.querySelectorAll('button'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('article[data-if]'));
    cards.forEach(function (card) {
      var label = card.querySelector('p');
      card.setAttribute('data-cat', label ? label.textContent.trim() : '');
      card.removeAttribute('data-if');
    });
    var pickFilter = function (sel) {
      fButtons.forEach(function (b) {
        var on = b.textContent.trim() === sel;
        b.setAttribute('aria-pressed', String(on));
        b.style.background = on ? '#17150F' : '#fff';
        b.style.color = on ? '#fff' : '#17150F';
      });
      cards.forEach(function (card) {
        card.hidden = !(sel === 'All' || card.getAttribute('data-cat') === sel);
      });
    };
    fButtons.forEach(function (b) {
      b.addEventListener('click', function () { pickFilter(b.textContent.trim()); });
    });
    pickFilter('All');
  }

  /* ---------- Quote form ---------- */
  var form = document.getElementById('quote-form');
  if (!form) return;
  var success = document.querySelector('[data-if="sent"]');
  var errorBox = form.querySelector('[data-if="hasError"]');
  var photoNote = form.querySelector('[data-if="hasPhotos"]');
  var submitBtn = form.querySelector('button[type="submit"]');
  var photoInput = form.querySelector('#q-photos');
  var resetBtn = success ? success.querySelector('button') : null;
  var MAX_PHOTOS = 6;
  var MAX_BASE64 = 3400000; // keeps the request under Vercel's 4.5 MB body limit

  [success, errorBox, photoNote].forEach(function (el) { if (el) { el.hidden = true; el.removeAttribute('data-if'); } });
  form.removeAttribute('data-if');

  // Job-type buttons: toggle on/off
  var typeButtons = Array.prototype.slice.call(form.querySelectorAll('fieldset button[type="button"][aria-pressed]'));
  typeButtons.forEach(function (b) {
    b.setAttribute('data-label', b.textContent.replace(/^✓\s*/, '').trim());
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      b.textContent = (on ? '✓ ' : '') + b.getAttribute('data-label');
      b.style.background = on ? '#FCE3CC' : '#fff';
      b.style.borderColor = on ? '#E8751A' : '#8C877A';
      if (errorBox) errorBox.hidden = true;
    });
  });
  // Arriving from a "Get a quote for…" button on Services: preselect that job type (/contact?service=septic-install)
  var slugify = function (s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  try {
    var wanted = new URLSearchParams(window.location.search).get('service');
    if (wanted) {
      typeButtons.forEach(function (b) {
        if (slugify(b.getAttribute('data-label')) === slugify(wanted) && b.getAttribute('aria-pressed') !== 'true') b.click();
      });
    }
  } catch (e) { /* older browsers: nothing preselected */ }

  var pickedTypes = function () {
    return typeButtons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })
      .map(function (b) { return b.getAttribute('data-label'); });
  };

  var showError = function (msg) {
    if (!errorBox) { alert(msg); return; }
    errorBox.textContent = msg;
    errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (photoInput) {
    photoInput.addEventListener('change', function () {
      var n = photoInput.files ? photoInput.files.length : 0;
      if (!photoNote) return;
      if (!n) { photoNote.hidden = true; return; }
      photoNote.textContent = n > MAX_PHOTOS
        ? n + ' photos chosen. The first ' + MAX_PHOTOS + ' will be sent.'
        : n + (n === 1 ? ' photo added' : ' photos added');
      photoNote.hidden = false;
    });
  }

  // Shrink each photo in the browser (max 1600 px, JPEG) so uploads stay small and fast
  var shrink = function (file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s);
        c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var data = c.toDataURL('image/jpeg', 0.72);
        resolve({ filename: (file.name.replace(/\.[^.]+$/, '') || 'photo') + '.jpg', content: data.split(',')[1] });
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var val = function (k) { return String(d.get(k) || '').trim(); };
    var types = pickedTypes();
    var missing = [];
    if (!val('name')) missing.push('your name');
    if (!val('phone')) missing.push('a phone number');
    if (!types.length) missing.push('at least one type of work');
    if (!val('address')) missing.push('the property address');
    if (missing.length) {
      var list = missing.length > 1 ? missing.slice(0, -1).join(', ') + ' and ' + missing[missing.length - 1] : missing[0];
      showError('Please add ' + list + ' so we can quote your job.');
      return;
    }
    var email = val('email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError('Please check the email address, or leave it blank.'); return; }
    if (errorBox) errorBox.hidden = true;

    var county = val('county');
    var files = photoInput && photoInput.files ? Array.prototype.slice.call(photoInput.files, 0, MAX_PHOTOS) : [];
    submitBtn.disabled = true;
    var oldLabel = submitBtn.textContent;
    submitBtn.textContent = files.length ? 'Preparing photos…' : 'Sending…';

    Promise.all(files.map(shrink)).then(function (photos) {
      photos = photos.filter(Boolean);
      var total = 0;
      photos = photos.filter(function (p) { total += p.content.length; return total <= MAX_BASE64; });
      submitBtn.textContent = 'Sending…';
      return fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: val('name'), phone: val('phone'), email: email,
          address: val('address'), county: county === 'Choose one' ? '' : county,
          when: val('when'), details: val('details'), types: types,
          company: val('company'), photos: photos
        })
      });
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var first = success.querySelector('[data-first]');
      var phone = success.querySelector('[data-phone]');
      if (first) first.textContent = ', ' + val('name').split(/\s+/)[0];
      if (phone) phone.textContent = val('phone');
      form.hidden = true;
      success.hidden = false;
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).catch(function () {
      showError('Sorry, your request did not go through. Please try again, or call us at ' + PHONE + '.');
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = oldLabel;
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      form.reset();
      typeButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', 'false');
        b.textContent = b.getAttribute('data-label');
        b.style.background = '#fff';
        b.style.borderColor = '#8C877A';
      });
      if (photoNote) photoNote.hidden = true;
      success.hidden = true;
      form.hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
})();

/* Before/after sliders: handle right shows more "before", left shows more "after" */
(function () {
  document.querySelectorAll('.ba-range').forEach(function (r) {
    var box = r.closest('.ba');
    var tags = box.querySelectorAll('.ba-tag');
    function set() {
      var v = +r.value;
      box.style.setProperty('--pos', v + '%');
      // Hide a label once its photo is mostly covered
      if (tags[0]) tags[0].style.opacity = v < 22 ? 0 : 1;
      if (tags[1]) tags[1].style.opacity = v > 78 ? 0 : 1;
    }
    r.addEventListener('input', set);
    // Pointer drag anywhere on the photo (works the same on touch and mouse)
    var dragging = false;
    function fromX(e) {
      var rect = box.getBoundingClientRect();
      var v = Math.round(((e.clientX - rect.left) / rect.width) * 100);
      r.value = Math.max(0, Math.min(100, v));
      set();
    }
    r.addEventListener('pointerdown', function (e) {
      e.preventDefault(); dragging = true; fromX(e);
      if (r.setPointerCapture) r.setPointerCapture(e.pointerId);
    });
    r.addEventListener('pointermove', function (e) { if (dragging) fromX(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
      r.addEventListener(t, function () { dragging = false; });
    });
    set();
  });
})();
