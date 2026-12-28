const GA_MEASUREMENT_ID = 'G-RQLTBCHD7K';
const EMAILJS_CONFIG = window.TFF_EMAILJS_CONFIG || {};
const EMAILJS_PUBLIC_KEY = (window.EMAILJS_PUBLIC_KEY || EMAILJS_CONFIG.publicKey || 'KuO37tT32zhjcAtqT').trim();
const EMAILJS_SERVICE_ID = (window.EMAILJS_SERVICE_ID || EMAILJS_CONFIG.serviceId || 'service_hq6wnc5').trim();
const EMAILJS_TEMPLATE_ID = (window.EMAILJS_TEMPLATE_ID || EMAILJS_CONFIG.templateId || 'template_c280h0u').trim();

window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}

gtag('js', new Date());
gtag('config', GA_MEASUREMENT_ID, {
  page_title: document.title,
  page_location: window.location.href,
  page_path: window.location.pathname + window.location.search + window.location.hash
});

function trackEvent(action, details = {}) {
  gtag('event', action, {
    page_title: document.title,
    page_location: window.location.href,
    ...details
  });
}

function setActiveNav() {
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (!href || href.includes('#')) return;
    const hrefPath = href.split('#')[0].split('?')[0];
    const isHome = currentPath === 'index.html' && (hrefPath === 'index.html' || hrefPath === '');
    if (hrefPath === currentPath || isHome) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  document.querySelectorAll('.nav-links .dropdown-toggle').forEach((toggle) => {
    const href = toggle.getAttribute('href') || '';
    if (!href || href.includes('#')) return;
    const hrefPath = href.split('#')[0].split('?')[0];
    const isHome = currentPath === 'index.html' && (hrefPath === 'index.html' || hrefPath === '');
    if (hrefPath === currentPath || isHome) {
      toggle.classList.add('active');
    } else {
      toggle.classList.remove('active');
    }
  });
}

function setupMobileMenu() {
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('mmenu');
  if (burger && menu) {
    const header = document.querySelector('header');
    const setOpen = (open) => {
      menu.classList.toggle('open', open);
      header.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
    };
    burger.setAttribute('aria-controls', 'mmenu');
    setOpen(false);
    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    burger.addEventListener('click', () => {
      setOpen(!menu.classList.contains('open'));
      trackEvent('mobile_menu_toggle');
    });
  }
}

function setupDropdowns() {
  const closeAllDropdowns = () => {
    document.querySelectorAll('.dropdown.open').forEach((dropdown) => dropdown.classList.remove('open'));
    document.querySelectorAll('.dropdown-toggle').forEach((toggle) => {
      toggle.setAttribute('aria-expanded', 'false');
    });
  };

  document.querySelectorAll('.dropdown').forEach((dropdown) => {
    const toggle = dropdown.querySelector('.dropdown-toggle');
    const menu = dropdown.querySelector('.dropdown-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', (event) => {
      // "Our Cause" is a real page. With a mouse its menu is already open on
      // hover, so the click goes to the page; on touch the first tap opens
      // the menu and a second tap goes to the page.
      const isPageLink = toggle.tagName === 'A';
      if (isPageLink && (window.matchMedia('(hover: hover)').matches || dropdown.classList.contains('open'))) return;
      event.preventDefault();
      const shouldOpen = !dropdown.classList.contains('open');
      closeAllDropdowns();
      if (shouldOpen) {
        dropdown.classList.add('open');
        toggle.setAttribute('aria-expanded', 'true');
      }
    });

    menu.querySelectorAll('a').forEach((item) => {
      item.addEventListener('click', () => {
        closeAllDropdowns();
      });
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.dropdown')) {
      closeAllDropdowns();
    }
  });
}

// The header sits over the hero, then turns solid and follows the page.
function setupStickyHeader() {
  const header = document.querySelector('header');
  if (!header) return;
  const update = () => header.classList.toggle('is-stuck', window.scrollY > 140);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

function setupHandRise() {
  const hand = document.querySelector('.hand');
  if (!hand || !('IntersectionObserver' in window)) return;
  hand.classList.add('will-rise');
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    hand.classList.add('has-risen');
    observer.disconnect();
  }, { threshold: 0.35 });
  observer.observe(hand);
}

function setupCalendarMenu() {
  const menu = document.querySelector('.add-cal');
  if (!menu) return;
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.add-cal') || event.target.closest('.add-cal-menu a')) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
}

// Reads calendar.ics and returns the events marked CATEGORIES:Featured.
function parseFeaturedEvents(text) {
  const lines = text.replace(/\r?\n[ \t]/g, '');
  const blocks = lines.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || [];
  return blocks.map((block) => {
    const field = (name) => {
      const match = block.match(new RegExp(`^${name}[^:\\r\\n]*:(.*)$`, 'm'));
      return match ? match[1].trim().replace(/\\([,;\\])/g, '$1') : '';
    };
    const toDate = (value) => {
      const [, y, m, d, h = 5, min = 0] = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/) || [];
      return new Date(Date.UTC(y, m - 1, d, h, min)); // all-day dates start at midnight Eastern
    };
    return {
      title: field('SUMMARY'),
      location: field('LOCATION'),
      start: toDate(field('DTSTART')),
      end: toDate(field('DTEND')),
      allDay: field('DTSTART').length === 8,
      featured: /\bFeatured\b/.test(field('CATEGORIES'))
    };
  }).filter((event) => event.featured);
}

async function setupNextEvent() {
  const box = document.querySelector('[data-next-event]');
  if (!box) return;
  try {
    const response = await fetch('calendar.ics');
    if (!response.ok) return;
    const next = parseFeaturedEvents(await response.text())
      .filter((event) => event.end > new Date())
      .sort((a, b) => a.start - b.start)[0];
    if (!next) return;

    const show = (date, options) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...options }).format(date);
    const time = (date) => show(date, { hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(/\s/g, '').toLowerCase();
    const isMeeting = next.title.includes('GBM');
    const title = next.title.replace('TFF GBM', 'general body meeting');
    const place = isMeeting ? 'Location will be posted on our website, GroupMe, and Instagram.' : (next.location ? `${next.location}.` : '');
    const when = show(next.start, { weekday: 'long' }) + (next.allDay ? '' : `, ${time(next.start)} to ${time(next.end)}`);
    const values = {
      month: show(next.start, { month: 'short' }),
      day: show(next.start, { day: 'numeric' }),
      title: title.charAt(0).toUpperCase() + title.slice(1),
      details: `${when}. ${place}`.trim()
    };
    Object.entries(values).forEach(([key, value]) => {
      box.querySelector(`[data-next="${key}"]`).textContent = value;
    });
    box.hidden = false;
  } catch (error) {
    console.error('Next event could not be loaded:', error);
  }
}

function setFooterYear() {
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
}

function setupAnchorTracking() {
  document.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href') || '';
      if (!href) return;
      if (href.startsWith('http') || href.startsWith('mailto:')) {
        trackEvent('outbound_click', { link_url: href });
      } else {
        trackEvent('internal_click', { link_url: href });
      }
    });
  });
}

function setFormStatus(message, type = 'success') {
  const status = document.getElementById('cf-status');
  if (!status) return;
  status.textContent = message;
  status.className = `form-status ${type}`;
}

function isEmailJsConfigured() {
  return Boolean(
    EMAILJS_PUBLIC_KEY &&
    EMAILJS_SERVICE_ID &&
    EMAILJS_TEMPLATE_ID &&
    !EMAILJS_PUBLIC_KEY.includes('YOUR_') &&
    !EMAILJS_SERVICE_ID.includes('YOUR_') &&
    !EMAILJS_TEMPLATE_ID.includes('YOUR_')
  );
}

function isLocalEnvironment() {
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  return protocol === 'file:' || hostname === '127.0.0.1' || hostname === 'localhost';
}

async function handleContactForm(event) {
  const form = document.getElementById('contactForm');
  const submitButton = document.getElementById('cf-submit');
  if (!form || !submitButton) return;

  event.preventDefault();
  const name = form.querySelector('[name="name"]').value.trim();
  const email = form.querySelector('[name="email"]').value.trim();
  const message = form.querySelector('[name="message"]').value.trim();

  setFormStatus('Sending your message...', 'info');
  submitButton.disabled = true;
  submitButton.textContent = 'Sending...';
  trackEvent('contact_form_submit', { contact_email: email });

  try {
    if (isLocalEnvironment()) {
      setFormStatus('Thanks — local preview skips sending and shows the confirmation page.', 'success');
      form.reset();
      window.setTimeout(() => {
        window.location.href = 'thank-you.html';
      }, 250);
      return;
    }

    // Capture the submission with the host's form handler (e.g. Netlify Forms)
    // while the fields still hold their values. Hosts without a form handler
    // reject the POST; that is fine as long as the EmailJS send below works.
    let captured = false;
    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      });
      captured = response.ok;
    } catch (captureError) {
      console.error('Form capture failed:', captureError);
    }

    let emailed = false;
    if (isEmailJsConfigured() && window.emailjs) {
      try {
        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
          name,
          email,
          message,
          from_name: name,
          from_email: email,
          reply_to: email,
          user_name: name,
          user_email: email,
          user_message: message,
          subject: 'New contact form submission'
        }, EMAILJS_PUBLIC_KEY);
        emailed = true;
      } catch (emailError) {
        console.error('EmailJS send failed:', emailError);
      }
    }

    if (!captured && !emailed) {
      throw new Error('Your message could not be delivered.');
    }

    form.reset();
    window.location.href = 'thank-you.html';
  } catch (error) {
    console.error('Form submission failed:', error);
    const detail = error?.text || error?.message || error?.statusText || String(error) || 'Please try again later.';
    setFormStatus(`Sorry, something went wrong: ${detail} You can also reach us directly at terpsfosteringfuturesumd@gmail.com.`, 'error');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Send message';
  }
}

function setupContactForm() {
  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', handleContactForm);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  setupStickyHeader();
  setupMobileMenu();
  setupDropdowns();
  setupHandRise();
  setupCalendarMenu();
  setupNextEvent();
  setFooterYear();
  setupAnchorTracking();
  setupContactForm();
  trackEvent('page_view');
});
