// ==========================================================================
// Siyam Privacy Policy - Interactive JavaScript Controller
// Supports 48 languages (LLM.txt), Custom Select, TOC Tracking & Print/Copy
// ==========================================================================

(function () {
  'use strict';

  // RTL languages list defined in LLM.txt
  const RTL_LANGS = ['ar', 'ur', 'fa', 'ps', 'sd', 'ku'];

  // Cache default Arabic strings from HTML data-i18n attributes
  const AR_CACHE = {};
  document.querySelectorAll('[data-i18n]').forEach(el => {
    AR_CACHE[el.dataset.i18n] = el.innerHTML;
  });

  let currentLang = 'ar';

  // Elements
  const progressBar = document.getElementById('readingProgressBar');
  const backToTopBtn = document.getElementById('backToTopBtn');
  const copyToast = document.getElementById('copyToast');
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const printBtn = document.getElementById('printBtn');
  const tocLinks = document.querySelectorAll('.toc-link');

  // Custom Select Elements
  const langWrap = document.getElementById('langSelectWrap');
  const langBtn = document.getElementById('langSelectBtn');
  const langVal = document.getElementById('langSelectVal');
  const langDropdown = document.getElementById('langSelectDropdown');
  const nativeSel = document.getElementById('langSel');

  // ===== 1. Language Switching Logic =====
  function setLanguage(langCode) {
    const supported = window.APP_LANGUAGES || [];
    const langObj = supported.find(l => l.code === langCode);
    if (!langObj && langCode !== 'ar') return;

    currentLang = langCode;
    const isRtl = RTL_LANGS.includes(langCode);

    document.documentElement.lang = langCode;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';

    // Get translations dictionary
    const dict = (langCode === 'ar') ? AR_CACHE : ((window.T && window.T[langCode]) ? window.T[langCode] : null);

    if (dict) {
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        if (dict[key] !== undefined) {
          el.innerHTML = dict[key];
        }
      });

      // Update Document Title
      if (dict['doc_title']) {
        document.title = dict['doc_title'];
      }
    }

    // Update Select Dropdown UI
    updateCustomSelectUI(langCode);

    // Save to LocalStorage
    try {
      localStorage.setItem('siyam-privacy-lang', langCode);
    } catch (e) {}
  }

  // ===== 2. Custom Select Dropdown UI Controller =====
  function updateCustomSelectUI(val) {
    if (!langVal) return;
    const languages = window.APP_LANGUAGES || [];
    const item = languages.find(l => l.code === val);
    if (item) {
      langVal.textContent = item.name;
    } else if (val === 'ar') {
      langVal.textContent = 'Arabic';
    }

    if (nativeSel) {
      nativeSel.value = val;
    }

    if (langDropdown) {
      langDropdown.querySelectorAll('.custom-select-opt').forEach(el => {
        const isSel = (el.dataset.value === val);
        el.classList.toggle('selected', isSel);
        el.setAttribute('aria-selected', isSel ? 'true' : 'false');
      });
    }
  }

  function openDropdown() {
    if (!langWrap) return;
    langWrap.classList.add('open');
    if (langBtn) langBtn.setAttribute('aria-expanded', 'true');
    const selectedItem = langDropdown ? langDropdown.querySelector('.custom-select-opt.selected') : null;
    if (selectedItem) {
      selectedItem.scrollIntoView({ block: 'nearest' });
    }
  }

  function closeDropdown() {
    if (!langWrap) return;
    langWrap.classList.remove('open');
    if (langBtn) langBtn.setAttribute('aria-expanded', 'false');
  }

  function initLanguageDropdown() {
    const languages = window.APP_LANGUAGES || [
      { name: 'Arabic', code: 'ar', rtl: true },
      { name: 'English', code: 'en', rtl: false }
    ];

    if (!langDropdown || !nativeSel) return;

    langDropdown.innerHTML = '';
    nativeSel.innerHTML = '';

    languages.forEach(lang => {
      // Native select option
      const opt = document.createElement('option');
      opt.value = lang.code;
      opt.textContent = lang.name;
      nativeSel.appendChild(opt);

      // Custom select option
      const customOpt = document.createElement('div');
      customOpt.className = 'custom-select-opt';
      customOpt.dataset.value = lang.code;
      customOpt.setAttribute('role', 'option');
      customOpt.setAttribute('aria-selected', lang.code === currentLang ? 'true' : 'false');
      customOpt.textContent = lang.name; // STRICTLY without flags as per LLM.txt

      customOpt.addEventListener('click', (e) => {
        e.stopPropagation();
        setLanguage(lang.code);
        closeDropdown();
      });

      langDropdown.appendChild(customOpt);
    });

    if (langBtn) {
      langBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (langWrap.classList.contains('open')) {
          closeDropdown();
        } else {
          openDropdown();
        }
      });
    }

    nativeSel.addEventListener('change', (e) => {
      setLanguage(e.target.value);
    });

    document.addEventListener('click', (e) => {
      if (langWrap && !langWrap.contains(e.target)) {
        closeDropdown();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDropdown();
      }
    });

    // Load initial language
    let savedLang = 'ar';
    try {
      savedLang = localStorage.getItem('siyam-privacy-lang');
    } catch (e) {}

    const isValidSaved = savedLang && languages.some(l => l.code === savedLang);
    if (isValidSaved && savedLang !== 'ar') {
      setLanguage(savedLang);
    } else {
      updateCustomSelectUI('ar');
    }
  }

  // ===== 3. Reading Progress Bar & Back to Top =====
  function onScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
    }

    if (backToTopBtn) {
      if (scrollTop > 380) {
        backToTopBtn.classList.add('visible');
      } else {
        backToTopBtn.classList.remove('visible');
      }
    }

    // Active TOC link indicator
    updateActiveToc(scrollTop);
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ===== 4. Table of Contents ScrollSpy =====
  const sections = Array.from(document.querySelectorAll('section[id], div[id].verification-card, div[id].policy-card'));

  function updateActiveToc(scrollTop) {
    if (!tocLinks.length || !sections.length) return;
    const offset = 140;

    let currentSectionId = '';
    for (let i = sections.length - 1; i >= 0; i--) {
      const sec = sections[i];
      if (sec.offsetTop - offset <= scrollTop) {
        currentSectionId = sec.id;
        break;
      }
    }

    if (currentSectionId) {
      tocLinks.forEach(link => {
        const href = link.getAttribute('href');
        const isActive = (href === '#' + currentSectionId);
        link.classList.toggle('active', isActive);
        if (isActive) {
          link.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      });
    }
  }

  // ===== 5. Copy Email Action =====
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      const email = 'hossam.builds@gmail.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showToast).catch(() => fallbackCopy(email));
      } else {
        fallbackCopy(email);
      }
    });
  }

  function fallbackCopy(text) {
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    try {
      document.execCommand('copy');
      showToast();
    } catch (e) {}
    document.body.removeChild(input);
  }

  function showToast() {
    if (!copyToast) return;
    // Get translated toast text
    const dict = (currentLang === 'ar') ? AR_CACHE : ((window.T && window.T[currentLang]) ? window.T[currentLang] : null);
    const toastText = (dict && dict['toast_copied']) ? dict['toast_copied'] : 'تم نسخ البريد الإلكتروني بنجاح!';
    copyToast.textContent = '✓ ' + toastText;

    copyToast.classList.add('show');
    clearTimeout(copyToast._timeout);
    copyToast._timeout = setTimeout(() => {
      copyToast.classList.remove('show');
    }, 2800);
  }

  // ===== 6. Print Action =====
  if (printBtn) {
    printBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.print();
    });
  }

  // ===== Initialize =====
  document.addEventListener('DOMContentLoaded', () => {
    initLanguageDropdown();
    onScroll();
  });

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initLanguageDropdown();
    onScroll();
  }

})();
