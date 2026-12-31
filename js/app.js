/**
 * PORTAFOLIO DIGITAL ACADÉMICO - LÓGICA PRINCIPAL (ES6+)
 * ---------------------------------------------------------------------------
 * Funcionalidades:
 * 1. Modo Claro / Modo Oscuro con persistencia en localStorage.
 * 2. Menú hamburguesa responsivo para dispositivos móviles.
 * 3. Conteo automático de evidencias (total, listas, pendientes y por sección).
 * 4. Filtros por categoría y saltos desde la barra de navegación.
 * 5. Aviso amigable si una tarjeta aún tiene el enlace de Google Drive pendiente.
 *
 * NOTA PARA ACTUALIZAR EVIDENCIAS:
 * No necesitas editar este archivo cada vez que agregues una tarjeta.
 * Basta con duplicar <article class="evidence-card"> en index.html y pegar
 * el enlace público de Google Drive en el atributo href="..." del botón.
 */

(() => {
  'use strict';

  const THEME_STORAGE_KEY = 'portafolio_digital_theme';
  const rootElement = document.documentElement;

  const themeToggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const themeText = document.getElementById('themeText');

  const navToggleBtn = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  const totalEvidenciasEl = document.getElementById('totalEvidencias');
  const totalListasEl = document.getElementById('totalListas');
  const totalPendientesEl = document.getElementById('totalPendientes');

  const filterButtons = document.querySelectorAll('[data-filter]');
  const evidenceSections = document.querySelectorAll('.evidence-section');
  const jumpLinks = document.querySelectorAll('[data-filter-jump]');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;

  /* -------------------------------------------------------------------------
   * 1. MODO CLARO / MODO OSCURO
   * ---------------------------------------------------------------------- */
  const applyTheme = (theme) => {
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    rootElement.setAttribute('data-theme', safeTheme);

    if (themeIcon && themeText) {
      themeIcon.textContent = safeTheme === 'dark' ? '☀️' : '🌙';
      themeText.textContent = safeTheme === 'dark' ? 'Modo claro' : 'Modo oscuro';
    }
  };

  const initTheme = () => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      applyTheme(savedTheme);
      return;
    }

    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  };

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const currentTheme = rootElement.getAttribute('data-theme');
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    });
  }

  /* -------------------------------------------------------------------------
   * 2. MENÚ MÓVIL HAMBURGUESA
   * ---------------------------------------------------------------------- */
  const closeMobileMenu = () => {
    if (!navMenu || !navToggleBtn) return;
    navMenu.classList.remove('is-open');
    navToggleBtn.setAttribute('aria-expanded', 'false');
  };

  if (navToggleBtn && navMenu) {
    navToggleBtn.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      navToggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMobileMenu();
    });
  }

  /* -------------------------------------------------------------------------
   * 3. CONTEO DINÁMICO DE EVIDENCIAS (PORTAFOLIO DIGITAL VS. FÍSICO)
   * ---------------------------------------------------------------------- */
  const isCardReady = (card) => {
    const link = card.querySelector('.drive-link');
    const href = link ? link.getAttribute('href')?.trim() : '';
    const hasValidUrl = Boolean(href && href !== '#' && /^https?:\/\//i.test(href));
    return hasValidUrl || card.dataset.status === 'ready';
  };

  const updateCounters = () => {
    let totalCards = 0;
    let readyCards = 0;
    let pendingCards = 0;

    evidenceSections.forEach((section) => {
      const category = section.dataset.category;
      const cards = section.querySelectorAll('.evidence-card');
      const count = cards.length;

      totalCards += count;

      cards.forEach((card) => {
        if (isCardReady(card)) {
          readyCards += 1;
        } else {
          pendingCards += 1;
        }
      });

      const sectionCounter = section.querySelector('.section-counter__value');
      if (sectionCounter) {
        sectionCounter.textContent = String(count);
      }

      const filterCountEl = document.querySelector(`[data-filter-count="${category}"]`);
      if (filterCountEl) {
        filterCountEl.textContent = String(count);
      }
    });

    const allFilterCountEl = document.querySelector('[data-filter-count="all"]');
    if (allFilterCountEl) {
      allFilterCountEl.textContent = String(totalCards);
    }

    if (totalEvidenciasEl) totalEvidenciasEl.textContent = String(totalCards);
    if (totalListasEl) totalListasEl.textContent = String(readyCards);
    if (totalPendientesEl) totalPendientesEl.textContent = String(pendingCards);
  };

  /* -------------------------------------------------------------------------
   * 4. FILTROS / PESTAÑAS POR CATEGORÍA
   * ---------------------------------------------------------------------- */
  const applyCategoryFilter = (selectedCategory) => {
    filterButtons.forEach((button) => {
      const isMatch = button.dataset.filter === selectedCategory;
      button.classList.toggle('is-active', isMatch);
      button.setAttribute('aria-selected', String(isMatch));
    });

    evidenceSections.forEach((section) => {
      const shouldShow =
        selectedCategory === 'all' || section.dataset.category === selectedCategory;
      section.hidden = !shouldShow;
    });
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter || 'all';
      applyCategoryFilter(category);
    });
  });

  // Asegura que al elegir una categoría desde el menú superior sea visible
  jumpLinks.forEach((link) => {
    link.addEventListener('click', () => {
      applyCategoryFilter('all');
    });
  });

  /* -------------------------------------------------------------------------
   * 5. CONTROL DE ENLACES PENDIENTES DE GOOGLE DRIVE
   * ---------------------------------------------------------------------- */
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3600);
  };

  document.addEventListener('click', (event) => {
    const driveLink = event.target.closest('.drive-link');
    if (!driveLink) return;

    const href = driveLink.getAttribute('href')?.trim();
    if (!href || href === '#') {
      event.preventDefault();
      showToast(
        'Enlace pendiente: pega la URL pública de Google Drive en el atributo href de esta tarjeta en index.html.'
      );
    }
  });

  // Inicialización
  initTheme();
  updateCounters();
})();
