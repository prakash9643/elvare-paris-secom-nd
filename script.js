/**
 * SARKAR STORE - 1:1 CLONE HERO SECTION SCRIPT
 * Handles carousel auto-play, manual slide controls, and 1:1 StickyHeader Web Component
 */

/* ==========================================================================
   STICKY HEADER WEB COMPONENT (EXACT REPLICATION FROM SARKAR.STORE)
   ========================================================================== */
class StickyHeader extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.header = document.querySelector('.section-header') || this.closest('.section-header') || this;
    this.announcementBar = document.querySelector('.announcement-bar-section') || document.querySelector('.announcement-bar');
    this.headerIsAlwaysSticky = this.getAttribute('data-sticky-type') === 'always' || this.getAttribute('data-sticky-type') === 'reduce-logo-size';
    this.headerBounds = {};
    this.setHeaderHeight();

    window.matchMedia('(max-width: 990px)').addEventListener('change', this.setHeaderHeight.bind(this));

    if (this.headerIsAlwaysSticky) {
      this.header.classList.add('shopify-section-header-sticky');
    }

    this.currentScrollTop = 0;
    this.preventReveal = false;

    this.onScrollHandler = this.onScroll.bind(this);
    this.hideHeaderOnScrollUp = () => (this.preventReveal = true);

    this.addEventListener('preventHeaderReveal', this.hideHeaderOnScrollUp);
    window.addEventListener('scroll', this.onScrollHandler, { passive: true });

    this.createObserver();
  }

  setHeaderHeight() {
    if (this.header) {
      document.documentElement.style.setProperty('--header-height', `${this.header.offsetHeight}px`);
    }
  }

  disconnectedCallback() {
    this.removeEventListener('preventHeaderReveal', this.hideHeaderOnScrollUp);
    window.removeEventListener('scroll', this.onScrollHandler);
  }

  createObserver() {
    if (!this.header) return;
    new IntersectionObserver((entries, observer2) => {
      this.headerBounds = entries[0].intersectionRect;
      observer2.disconnect();
    }).observe(this.header);
  }

  onScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const threshold = (this.announcementBar ? this.announcementBar.offsetHeight : 30);

    // Exact Sarkar frosted glass & border animation on scroll
    if (scrollTop > threshold) {
      this.header.classList.add('scrolled-past-header');
      this.classList.add('scrolled-past-header');
    } else {
      this.header.classList.remove('scrolled-past-header');
      this.classList.remove('scrolled-past-header');
    }

    // Scroll-direction hide/reveal animation for dynamic sticky modes
    if (!this.headerIsAlwaysSticky) {
      const bottomThreshold = (this.headerBounds && this.headerBounds.bottom) || 90;
      if (scrollTop > this.currentScrollTop && scrollTop > bottomThreshold) {
        if (this.preventHide) return;
        requestAnimationFrame(this.hide.bind(this));
      } else if (scrollTop < this.currentScrollTop && scrollTop > bottomThreshold) {
        if (this.preventReveal) {
          window.clearTimeout(this.isScrolling);
          this.isScrolling = setTimeout(() => {
            this.preventReveal = false;
          }, 66);
          requestAnimationFrame(this.hide.bind(this));
        } else {
          requestAnimationFrame(this.reveal.bind(this));
        }
      } else if (scrollTop <= (this.headerBounds && this.headerBounds.top ? this.headerBounds.top : threshold)) {
        requestAnimationFrame(this.reset.bind(this));
      }
    }

    this.currentScrollTop = scrollTop;
  }

  hide() {
    if (this.headerIsAlwaysSticky) return;
    this.header.classList.add('shopify-section-header-hidden', 'shopify-section-header-sticky');
  }

  reveal() {
    if (this.headerIsAlwaysSticky) return;
    this.header.classList.add('shopify-section-header-sticky', 'animate');
    this.header.classList.remove('shopify-section-header-hidden');
  }

  reset() {
    if (this.headerIsAlwaysSticky) return;
    this.header.classList.remove('shopify-section-header-hidden', 'shopify-section-header-sticky', 'animate');
  }
}

if (!customElements.get('sticky-header')) {
  customElements.define('sticky-header', StickyHeader);
}

/* ==========================================================================
   HERO CAROUSEL & INTERACTIONS
   ========================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('sk-hero-template--29202738839831__home_hero_banner_3mdwGb');
  if (root) {
    var slides = root.querySelectorAll('.sk-hero__slide');
    var dots = root.querySelectorAll('.sk-hero__dot');
    if (slides.length >= 2) {
      var currentIndex = 0;
      var intervalTime = (parseInt(root.dataset.interval, 10) || 5) * 1000;
      var timer = null;

      function goToSlide(index) {
        slides[currentIndex].classList.remove('is-active');
        if (dots.length > currentIndex) {
          dots[currentIndex].classList.remove('is-active');
        }

        currentIndex = (index + slides.length) % slides.length;

        slides[currentIndex].classList.add('is-active');
        if (dots.length > currentIndex) {
          dots[currentIndex].classList.add('is-active');
        }
      }

      function nextSlide() {
        goToSlide(currentIndex + 1);
      }

      function startAutoplay() {
        if (root.dataset.autoplay !== 'true') return;
        if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
        stopAutoplay();
        timer = setInterval(nextSlide, intervalTime);
      }

      function stopAutoplay() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }

      dots.forEach(function (dot, idx) {
        dot.addEventListener('click', function () {
          goToSlide(idx);
          startAutoplay();
        });
      });

      root.addEventListener('mouseenter', stopAutoplay);
      root.addEventListener('mouseleave', startAutoplay);
      startAutoplay();
    }
  }

  // ==========================================================================
  // UNIFIED PRODUCT REGISTRY & LUXURY WHITE CART DRAWER STATE (1:1 SARKAR STYLE)
  // ==========================================================================
  var PRODUCT_CATALOG = {
    'scarlet-secret': {
      id: 'scarlet-secret',
      name: 'SCARLET SECRET',
      title: 'Scarlet Secret',
      badge: 'SIGNATURE',
      badgeType: 'gold',
      category: 'edp',
      concentration: 'Eau De Parfum',
      meta: 'EAU DE PARFUM · FLORAL · ALLURE',
      variant: '100ml · Eau De Parfum',
      price: 2499,
      comparePrice: 2999,
      image: 'images/scarlet_secret_main.png',
      hoverImage: 'images/scarlet_secret_hover.png',
      gallery: [
        'images/scarlet_secret_main.png',
        'images/scarlet_secret_hover.png',
        'images/scarlet_secret_notes.png'
      ],
      showcaseBg: {
        desktop: 'images/scarlet_secret_showcase_large.png',
        mobile: 'images/scarlet_secret_showcase_mobile.png'
      },
      descShowcaseBg: {
        desktop: 'images/scarlet_secret_featured.webp',
        mobile: 'images/scarlet_secret_pedestal.webp'
      },
      sizes: [
        { label: '50ml', variant: '50ml · Eau De Parfum', price: 1699, comparePrice: 2099 },
        { label: '100ml', variant: '100ml · Eau De Parfum', price: 2499, comparePrice: 2999 }
      ],
      shortDesc: 'Crisp Williams Pear, Pink Pepper, French Rose Damascena, and Bourbon Vanilla. Sensual, luminous, and unforgettable.',
      fullDesc: 'Scarlet Secret is an intimate Parisian confession bottled in crimson glass. Aged in Grasse for 90 days, it opens with crisp Williams pear and sparkling pink peppercorn before unfolding into velvet Rose Damascena and luminous Bourbon vanilla.',
      notes: {
        top: 'Williams Pear, Pink Pepper, Mandarin Zest',
        heart: 'French Rose Damascena, Peony, Jasmine Sambac',
        base: 'Bourbon Vanilla, Cashmere Wood, White Musk'
      },
      metrics: {
        longevity: '10+ Hours',
        sillage: 'Luminous Trail',
        concentration: '22% Pure Oils',
        season: 'Day to Midnight'
      },
      rating: '4.9',
      reviews: 164
    },
    'wild-soul': {
      id: 'wild-soul',
      name: 'WILD SOUL',
      title: 'Wild Soul',
      badge: 'BESTSELLER',
      badgeType: 'dark',
      category: 'extrait',
      concentration: 'Extrait De Parfum',
      meta: 'EXTRAIT DE PARFUM · WARM · AMBER',
      variant: '50ml · Extrait De Parfum',
      price: 1999,
      comparePrice: 2499,
      image: 'images/wild_soul_main.png',
      hoverImage: 'images/wild_soul_hover.png',
      gallery: [
        'images/wild_soul_main.png',
        'images/wild_soul_hover.png',
        'images/wild_soul_notes.png'
      ],
      showcaseBg: {
        desktop: 'images/wild_soul_showcase_large.png',
        mobile: 'images/wild_soul_showcase_mobile.png'
      },
      descShowcaseBg: {
        desktop: 'images/wild_soul_featured.webp',
        mobile: 'images/wild_soul_pedestal.webp'
      },
      sizes: [
        { label: '50ml', variant: '50ml · Extrait De Parfum', price: 1999, comparePrice: 2499 },
        { label: '100ml', variant: '100ml · Extrait De Parfum', price: 3299, comparePrice: 3999 }
      ],
      shortDesc: 'Bergamot, Golden Spices, Velvet Amber, and Haitian Vetiver. A magnetic statement of raw French elegance.',
      fullDesc: 'Wild Soul captures the untamed allure of midnight Paris. Compounded at a 25% Extrait concentration, radiant Calabrian bergamot and golden cardamom melt into molten amber resin, labdanum, and smoky Haitian vetiver.',
      notes: {
        top: 'Calabrian Bergamot, Golden Spices, Elemi',
        heart: 'Velvet Amber, Labdanum, Smoked Saffron',
        base: 'Haitian Vetiver, Sandalwood, Skin Musk'
      },
      metrics: {
        longevity: '12+ Hours',
        sillage: 'Commanding',
        concentration: '25% Pure Oils',
        season: 'Evening & All Season'
      },
      rating: '4.9',
      reviews: 128
    },
    'noble-vice': {
      id: 'noble-vice',
      name: 'NOBLE VICE',
      title: 'Noble Vice',
      badge: 'NEW ARRIVAL',
      badgeType: 'dark',
      category: 'edp',
      concentration: 'Eau De Parfum',
      meta: 'EAU DE PARFUM · SMOKY · LEATHER',
      variant: '100ml · Eau De Parfum',
      price: 2299,
      comparePrice: 2899,
      image: 'images/noble_vice_main.png',
      hoverImage: 'images/noble_vice_hover.png',
      gallery: [
        'images/noble_vice_main.png',
        'images/noble_vice_hover.png',
        'images/noble_vice_notes.png'
      ],
      showcaseBg: {
        desktop: 'images/noble_vice_showcase_large.png',
        mobile: 'images/noble_vice_showcase_mobile.png'
      },
      descShowcaseBg: {
        desktop: 'images/noble_vice_model.webp',
        mobile: 'images/noble_vice_pedestal.webp'
      },
      sizes: [
        { label: '50ml', variant: '50ml · Eau De Parfum', price: 1599, comparePrice: 1999 },
        { label: '100ml', variant: '100ml · Eau De Parfum', price: 2299, comparePrice: 2899 }
      ],
      shortDesc: 'Cured Tobacco Leaf, Tonka Bean, Bitter Cocoa, and Smoked Woods. An intoxicating study of nocturnal Parisian intrigue.',
      fullDesc: 'Tailored for velvet lounges and midnight avenues along Saint-Germain. Smooth cured tobacco leaf entwines with roasted tonka bean, dark bitter cocoa, and supple suede leather for a refined, unforgettable trail.',
      notes: {
        top: 'Cured Tobacco Leaf, Black Pepper, Bergamot',
        heart: 'Roasted Tonka Bean, Bitter Cocoa, Clove Bud',
        base: 'Smoked Guaiac Wood, Suede Leather, Dark Amber'
      },
      metrics: {
        longevity: '11+ Hours',
        sillage: 'Deep & Enveloping',
        concentration: '22% Pure Oils',
        season: 'Evening & Nights'
      },
      rating: '4.8',
      reviews: 94
    },
    'musk-prive': {
      id: 'musk-prive',
      name: 'MUSK PRIVÉ',
      title: 'Musk Privé',
      badge: 'LIMITED EDITION',
      badgeType: 'gold',
      category: 'extrait',
      concentration: 'Extrait De Parfum',
      meta: 'EXTRAIT DE PARFUM · REGAL · INTIMATE',
      variant: '50ml · Extrait De Parfum',
      price: 2799,
      comparePrice: 3299,
      image: 'images/musk_prive_main.png',
      hoverImage: 'images/musk_prive_hover.png',
      gallery: [
        'images/musk_prive_main.png',
        'images/musk_prive_hover.png',
        'images/musk_prive_notes.png'
      ],
      showcaseBg: {
        desktop: 'images/musk_prive_showcase_large.png',
        mobile: 'images/musk_prive_showcase_mobile.png'
      },
      descShowcaseBg: {
        desktop: 'images/musk_prive_pedestal.webp',
        mobile: 'images/musk_prive_model.webp'
      },
      sizes: [
        { label: '50ml', variant: '50ml · Extrait De Parfum', price: 2799, comparePrice: 3299 },
        { label: '100ml', variant: '100ml · Extrait De Parfum', price: 4199, comparePrice: 4999 }
      ],
      shortDesc: 'White Musk, Orris Butter, Cashmeran, and Mysore Sandalwood. Second-skin warmth with regal Parisian distinction.',
      fullDesc: 'Musk Privé is the quiet pinnacle of Maison Elvare. Florentine orris butter melts seamlessly into velvety white musk, spun cashmeran, and creamy Mysore sandalwood — an architectural aura that becomes unmistakably yours.',
      notes: {
        top: 'Ambrette Seed, Soft Aldehydes, White Tea',
        heart: 'Florentine Orris Butter, Cashmeran, Violet Leaf',
        base: 'Velvet White Musk, Mysore Sandalwood, Ambroxan'
      },
      metrics: {
        longevity: '12+ Hours',
        sillage: 'Intimate Aura',
        concentration: '25% Pure Oils',
        season: 'Year-Round Signature'
      },
      rating: '5.0',
      reviews: 112
    },
    'discovery-set': {
      id: 'discovery-set',
      name: 'PARISIAN COFFRET',
      title: 'The Parisian Coffret',
      badge: 'DISCOVERY SET',
      badgeType: 'dark',
      category: 'set',
      concentration: '4 × 12ml Discovery Set',
      meta: '4 × 12ML ATOMIZERS · SCENT CHAPTER',
      variant: 'Discovery Set · 4×12ml',
      price: 999,
      comparePrice: 1499,
      image: 'images/parisian_coffret_main.png',
      hoverImage: 'images/parisian_coffret_hover.png',
      gallery: [
        'images/parisian_coffret_main.png',
        'images/parisian_coffret_hover.png',
        'images/parisian_coffret_notes.png'
      ],
      showcaseBg: {
        desktop: 'images/parisian_coffret_showcase_large.png',
        mobile: 'images/parisian_coffret_showcase_mobile.png'
      },
      descShowcaseBg: {
        desktop: 'images/discovery_set_box.webp',
        mobile: 'images/discovery_set_bottles.webp'
      },
      sizes: [
        { label: '4 × 12ml', variant: 'Discovery Set · 4×12ml', price: 999, comparePrice: 1499 }
      ],
      shortDesc: 'Experience the entire Soul Collection: Noble Vice, Wild Soul, Musk Privé, and Scarlet Secret. Includes ₹999 discovery voucher.',
      fullDesc: 'Designed as your personal introduction to Haute Parfumerie. The Parisian Coffret houses four 12ml travel atomizers of our signature creations — Wild Soul, Scarlet Secret, Noble Vice, and Musk Privé — complete with a ₹999 redeemable voucher toward your next full bottle.',
      notes: {
        top: 'Wild Soul (12ml) & Scarlet Secret (12ml)',
        heart: 'Noble Vice (12ml) & Musk Privé (12ml)',
        base: 'Includes ₹999 Full-Bottle Voucher'
      },
      metrics: {
        longevity: '8–12+ Hours',
        sillage: 'Complete Wardrobe',
        concentration: '22%–25% Oils',
        season: 'Gift & Travel Ready'
      },
      rating: '4.9',
      reviews: 215
    }
  };

  var PROMO_CODES = {
    'PARIS20': { percent: 20, label: 'VIP 20% Off (PARIS20)' },
    'ELVARE10': { percent: 10, label: 'Welcome 10% Off (ELVARE10)' }
  };

  function resolveProduct(el) {
    if (!el) return PRODUCT_CATALOG['scarlet-secret'];
    var directId = el.getAttribute('data-add-to-cart') || el.getAttribute('data-product-id');
    if (directId && PRODUCT_CATALOG[directId]) {
      return PRODUCT_CATALOG[directId];
    }
    var raw = (
      el.getAttribute('data-product-name') ||
      directId ||
      el.getAttribute('aria-label') ||
      ''
    ).toLowerCase();

    if (raw.indexOf('wild') !== -1) return PRODUCT_CATALOG['wild-soul'];
    if (raw.indexOf('scarlet') !== -1) return PRODUCT_CATALOG['scarlet-secret'];
    if (raw.indexOf('noble') !== -1) return PRODUCT_CATALOG['noble-vice'];
    if (raw.indexOf('musk') !== -1) return PRODUCT_CATALOG['musk-prive'];
    if (raw.indexOf('scent chapter') !== -1) return null;
    if (raw.indexOf('discovery') !== -1 || raw.indexOf('coffret') !== -1 || raw.indexOf('combo') !== -1) {
      return PRODUCT_CATALOG['discovery-set'];
    }
    return PRODUCT_CATALOG['scarlet-secret'];
  }

  var cart = [];
  var activePromoCode = '';
  var shopifyCartState = null;

  function saveCart() {
    // Shopify owns cart persistence; only the cart ID is stored by the API bridge.
  }

  var cartCurrency = 'INR';
  function formatINR(amount) {
    return '₹ ' + Math.round(amount).toLocaleString('en-IN') + '.00';
  }

  function formatShopifyMoney(amount) {
    if (shopifyCartState) {
      var formatted = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: cartCurrency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount);
      return formatted.replace(/^([^\d]+)\s?/, '$1 ');
    }
    return formatINR(amount);
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[character];
    });
  }

  function showShopifyCartError(message) {
    var status = document.getElementById('shopifyCartStatus');
    if (!status) {
      status = document.createElement('p');
      status.id = 'shopifyCartStatus';
      status.className = 'elvare-form-status is-error';
      status.setAttribute('role', 'alert');
      var cartBody = document.getElementById('elvareCartBody');
      var pageItems = document.getElementById('cartPageItems');
      if (pageItems) pageItems.prepend(status);
      else if (cartBody) {
        cartBody.prepend(status);
        openCartDrawer();
      }
    }
    status.textContent = message;
  }

  function clearShopifyCartError() {
    var status = document.getElementById('shopifyCartStatus');
    if (status) status.remove();
  }

  // Cart Drawer UI Elements
  var cartDrawer = document.getElementById('elvareCartDrawer');
  var cartBackdrop = document.getElementById('elvareCartBackdrop');
  var cartCloseBtn = document.getElementById('elvareCartCloseBtn');
  var cartItemsList = document.getElementById('elvareCartItemsList');
  var cartEmptyView = document.getElementById('elvareCartEmpty');
  var cartFooter = document.getElementById('elvareCartFooter');
  var cartBonus = document.querySelector('.elvare-cart-drawer__bonus');
  var cartDrawerCount = document.getElementById('cartDrawerCount');
  var cartDrawerSubtotal = document.getElementById('cartDrawerSubtotal');
  var headerCartCount = document.getElementById('headerCartCount');
  var headerCartBtn = document.getElementById('headerCartBtn');
  var headerSoulCollectionBtn = document.getElementById('headerSoulCollectionBtn') || document.getElementById('headerBuyNowBtn');
  var cartContinueBtn = document.getElementById('elvareCartContinueBtn');
  var cartCheckoutBtn = document.getElementById('elvareCartCheckoutBtn');

  // Navigation Drawer UI Elements
  var menuBtn = document.querySelector('.header__menu-btn');
  var navDrawer = document.getElementById('elvareNavDrawer');
  var navBackdrop = document.getElementById('elvareNavBackdrop');
  var navCloseBtn = document.getElementById('elvareNavCloseBtn');

  function openNavDrawer() {
    if (!navDrawer) return;
    if (cartDrawer && cartDrawer.classList.contains('is-open')) {
      closeCartDrawer();
    }
    navDrawer.classList.add('is-open');
    navDrawer.setAttribute('aria-hidden', 'false');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeNavDrawer() {
    if (!navDrawer) return;
    navDrawer.classList.remove('is-open');
    navDrawer.setAttribute('aria-hidden', 'true');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (!cartDrawer || !cartDrawer.classList.contains('is-open')) {
      document.body.style.overflow = '';
    }
  }

  function openCartDrawer() {
    if (!cartDrawer) return;
    if (navDrawer && navDrawer.classList.contains('is-open')) {
      closeNavDrawer();
    }
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    if (headerCartBtn) headerCartBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    if (headerCartBtn) headerCartBtn.setAttribute('aria-expanded', 'false');
    if (!navDrawer || !navDrawer.classList.contains('is-open')) {
      document.body.style.overflow = '';
    }
  }

  function renderCart() {
    var totalQty = 0;
    var subtotal = 0;

    if (shopifyCartState) {
      totalQty = shopifyCartState.totalQuantity;
      subtotal = Number(shopifyCartState.cost.subtotalAmount.amount);
    } else {
      cart.forEach(function (it) {
        totalQty += it.qty;
        subtotal += (it.price * it.qty);
      });
    }

    if (cartDrawerCount) {
      cartDrawerCount.textContent = '(' + totalQty + ')';
    }

    if (headerCartCount) {
      headerCartCount.textContent = totalQty;
      headerCartCount.style.display = totalQty > 0 ? 'inline-flex' : 'none';
    }

    var navCartCount = document.getElementById('navCartCount');
    if (navCartCount) {
      navCartCount.textContent = totalQty;
    }

    if (cartDrawerSubtotal) {
      cartDrawerSubtotal.textContent = formatShopifyMoney(subtotal);
    }

    var perkFill = document.querySelector('.elvare-cart-drawer__perk-fill');
    var perkText = document.querySelector('.elvare-cart-drawer__perk-text');
    if (shopifyCartState) {
      if (perkFill) perkFill.style.width = '0%';
      if (perkText) perkText.textContent = '✦ SHIPPING IS CALCULATED AT CHECKOUT';
      var drawerShipping = document.querySelector('.elvare-cart-drawer__total-row--shipping .elvare-cart-drawer__total-val');
      if (drawerShipping) drawerShipping.textContent = 'CALCULATED AT CHECKOUT';
    } else if (perkFill && perkText) {
      if (subtotal >= 1500) {
        perkFill.style.width = '100%';
        perkText.innerHTML = '<span>✦</span> COMPLIMENTARY EXPRESS SHIPPING UNLOCKED';
      } else if (subtotal > 0) {
        var pct = Math.min(100, Math.round((subtotal / 1500) * 100));
        perkFill.style.width = pct + '%';
        var remaining = 1500 - subtotal;
        perkText.innerHTML = '<span>✦</span> ADD ₹' + remaining.toLocaleString('en-IN') + ' FOR COMPLIMENTARY SHIPPING';
      } else {
        perkFill.style.width = '0%';
        perkText.innerHTML = '<span>✦</span> COMPLIMENTARY EXPRESS SHIPPING ON ORDERS ₹1,500+';
      }
    }

    if (cart.length === 0) {
      if (cartItemsList) {
        cartItemsList.innerHTML = '';
        cartItemsList.style.display = 'none';
      }
      if (cartEmptyView) cartEmptyView.classList.add('is-visible');
      if (cartFooter) cartFooter.style.display = 'none';
      if (cartBonus) cartBonus.style.display = 'none';
    } else {
      if (cartEmptyView) cartEmptyView.classList.remove('is-visible');
      if (cartFooter) cartFooter.style.display = 'block';
      if (cartBonus) cartBonus.style.display = 'flex';
      if (cartItemsList) {
        cartItemsList.style.display = 'block';
        var html = '';
        for (var i = 0; i < cart.length; i++) {
          var item = cart[i];
          var key = item.cartKey || item.id;
          var linePrice = formatShopifyMoney(item.lineTotal || item.price * item.qty);
          var detailUrl = 'product-details.html?id=' + encodeURIComponent(item.id);
          var safeName = escapeHTML(item.name);
          var safeVariant = escapeHTML(item.variant);
          var safeImage = escapeHTML(item.image);
          var safeId = escapeHTML(item.id);
          var safeKey = escapeHTML(key);
          html += '<div class="elvare-cart-item" data-product-id="' + safeId + '" data-cart-key="' + safeKey + '">' +
            '<a href="' + detailUrl + '" class="elvare-cart-item__media elvare-cart-item__media-link" aria-label="View ' + safeName + '">' +
              '<img src="' + safeImage + '" alt="' + safeName + '" width="76" height="76" class="elvare-cart-item__img">' +
            '</a>' +
            '<div class="elvare-cart-item__details">' +
              '<div class="elvare-cart-item__header-row">' +
                '<h3 class="elvare-cart-item__name"><a href="' + detailUrl + '" class="elvare-cart-item__name-link">' + safeName + '</a></h3>' +
                '<button type="button" class="elvare-cart-item__remove" data-action="remove" data-key="' + safeKey + '" aria-label="Remove ' + safeName + '">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' +
                    '<line x1="18" y1="6" x2="6" y2="18"></line>' +
                    '<line x1="6" y1="6" x2="18" y2="18"></line>' +
                  '</svg>' +
                '</button>' +
              '</div>' +
              '<div class="elvare-cart-item__variant">' + safeVariant + '</div>' +
              '<div class="elvare-cart-item__bottom-row">' +
                '<div class="elvare-cart-item__qty">' +
                  '<button type="button" class="elvare-cart-qty-btn" data-action="decrease" data-key="' + safeKey + '" aria-label="Decrease quantity">−</button>' +
                  '<span class="elvare-cart-qty-val">' + item.qty + '</span>' +
                  '<button type="button" class="elvare-cart-qty-btn" data-action="increase" data-key="' + safeKey + '" aria-label="Increase quantity">+</button>' +
                '</div>' +
                '<div class="elvare-cart-item__price">' + linePrice + '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        }

        cartItemsList.innerHTML = html;
      }
    }

    // Keep full Cart Page in live sync if present
    renderCartPage();
  }

  window.addEventListener('elvare:shopify-cart-updated', function (event) {
    var cartData = event.detail;
    shopifyCartState = cartData;
    cartCurrency = cartData ? cartData.cost.subtotalAmount.currencyCode : 'INR';
    activePromoCode = cartData
      ? ((cartData.discountCodes || []).find(function (discount) { return discount.applicable; }) || {}).code || ''
      : '';
    var promoInput = document.getElementById('elvarePromoInput');
    var promoMessage = document.getElementById('elvarePromoMsg');
    if (promoInput && !promoInput.dataset.shopifyDirty) promoInput.value = activePromoCode;
    if (promoMessage && activePromoCode) {
      promoMessage.textContent = '✓ ' + activePromoCode + ' applied by Shopify.';
      promoMessage.className = 'elvare-promo-msg is-success';
    }
    var giftNote = document.getElementById('elvareGiftNote');
    if (giftNote && !giftNote.dataset.shopifyDirty) giftNote.value = cartData ? (cartData.note || '') : '';
    cart = cartData ? cartData.lines.nodes.map(function (line) {
      var variant = line.merchandise;
      var product = variant.product;
      return {
        id: product.handle,
        cartKey: line.id,
        name: product.title,
        variant: variant.title === 'Default Title' ? '' : variant.title,
        price: Number(variant.price.amount),
        lineTotal: Number(line.cost.totalAmount.amount),
        qty: line.quantity,
        image: (variant.image && variant.image.url) || (product.featuredImage && product.featuredImage.url) || ''
      };
    }) : [];
    clearShopifyCartError();
    renderCart();
  });

  window.addEventListener('elvare:shopify-cart-error', function (event) {
    showShopifyCartError(event.detail);
  });

  function renderCartPage() {
    var pageItemsEl = document.getElementById('cartPageItems');
    if (!pageItemsEl) return;

    var layoutEl = document.getElementById('cartPageLayout');
    var emptyEl = document.getElementById('cartPageEmpty');
    var countEl = document.getElementById('cartPageCount');
    var subEl = document.getElementById('cartPageSubtotal');
    var discountRow = document.getElementById('cartPageDiscountRow');
    var discountLabel = document.getElementById('cartPageDiscountLabel');
    var discountVal = document.getElementById('cartPageDiscountVal');
    var shippingEl = document.getElementById('cartPageShipping');
    var totalEl = document.getElementById('cartPageTotal');
    var perkFill = document.getElementById('cartPagePerkFill');
    var perkText = document.getElementById('cartPagePerkText');
    var perkPctEl = document.getElementById('cartPagePerkPct');

    var totalQty = 0;
    var subtotal = 0;
    if (shopifyCartState) {
      totalQty = shopifyCartState.totalQuantity;
      subtotal = Number(shopifyCartState.cost.subtotalAmount.amount);
    } else {
      cart.forEach(function (it) {
        totalQty += it.qty;
        subtotal += (it.price * it.qty);
      });
    }

    if (countEl) {
      countEl.textContent = totalQty + (totalQty === 1 ? ' Creation in Your Bag' : ' Creations in Your Bag');
    }

    if (shopifyCartState) {
      if (perkFill) perkFill.style.width = '0%';
      if (perkText) perkText.textContent = '✦ SHIPPING IS CALCULATED AT CHECKOUT';
      if (perkPctEl) perkPctEl.textContent = '—';
    } else if (perkFill && perkText) {
      if (subtotal >= 1500) {
        perkFill.style.width = '100%';
        perkText.innerHTML = '✦ COMPLIMENTARY EXPRESS SHIPPING UNLOCKED';
        if (perkPctEl) perkPctEl.textContent = '100%';
      } else if (subtotal > 0) {
        var pct = Math.min(100, Math.round((subtotal / 1500) * 100));
        perkFill.style.width = pct + '%';
        perkText.innerHTML = '✦ ADD ₹' + (1500 - subtotal).toLocaleString('en-IN') + ' MORE FOR COMPLIMENTARY EXPRESS SHIPPING';
        if (perkPctEl) perkPctEl.textContent = pct + '%';
      } else {
        perkFill.style.width = '0%';
        perkText.innerHTML = '✦ COMPLIMENTARY EXPRESS SHIPPING ON ORDERS ABOVE ₹1,500';
        if (perkPctEl) perkPctEl.textContent = '0%';
      }
    }

    if (cart.length === 0) {
      if (layoutEl) layoutEl.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }

    if (layoutEl) layoutEl.style.display = 'grid';
    if (emptyEl) emptyEl.style.display = 'none';

    var html = '';
    for (var i = 0; i < cart.length; i++) {
      var item = cart[i];
      var key = item.cartKey || item.id;
      var detailUrl = 'product-details.html?id=' + encodeURIComponent(item.id);
      var lineTotal = item.lineTotal || item.price * item.qty;
      var safeName = escapeHTML(item.name);
      var safeVariant = escapeHTML(item.variant);
      var safeImage = escapeHTML(item.image);
      var safeKey = escapeHTML(key);

      html += '<div class="elvare-cart-page-row" data-cart-key="' + safeKey + '">' +
        '<div class="elvare-cart-page-product">' +
          '<a href="' + detailUrl + '" class="elvare-cart-page-thumb" aria-label="View ' + safeName + '">' +
            '<img src="' + safeImage + '" alt="' + safeName + '" width="96" height="96">' +
          '</a>' +
          '<div class="elvare-cart-page-info">' +
            '<h3><a href="' + detailUrl + '">' + safeName + '</a></h3>' +
            '<div class="elvare-cart-page-variant">' + safeVariant + '</div>' +
            '<div class="elvare-cart-page-unit">' + formatShopifyMoney(item.price) + ' each</div>' +
          '</div>' +
        '</div>' +
        '<div class="elvare-cart-page-qty">' +
          '<div class="elvare-cart-item__qty">' +
            '<button type="button" class="elvare-cart-qty-btn" data-action="decrease" data-key="' + safeKey + '" aria-label="Decrease quantity">−</button>' +
            '<span class="elvare-cart-qty-val">' + item.qty + '</span>' +
            '<button type="button" class="elvare-cart-qty-btn" data-action="increase" data-key="' + safeKey + '" aria-label="Increase quantity">+</button>' +
          '</div>' +
        '</div>' +
        '<div class="elvare-cart-page-lineprice">' + formatShopifyMoney(lineTotal) + '</div>' +
        '<button type="button" class="elvare-cart-page-remove" data-action="remove" data-key="' + safeKey + '" aria-label="Remove ' + safeName + '">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' +
            '<line x1="18" y1="6" x2="6" y2="18"></line>' +
            '<line x1="6" y1="6" x2="18" y2="18"></line>' +
          '</svg>' +
        '</button>' +
      '</div>';
    }
    pageItemsEl.innerHTML = html;

    var promo = activePromoCode && PROMO_CODES[activePromoCode] ? PROMO_CODES[activePromoCode] : null;
    var discountAmount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
    var shippingCost = subtotal >= 1500 ? 0 : 149;
    var grandTotal = Math.max(0, subtotal - discountAmount + shippingCost);

    if (subEl) subEl.textContent = formatShopifyMoney(subtotal);
    if (discountRow) {
      if (shopifyCartState) {
        discountRow.style.display = 'none';
      } else if (promo) {
        discountRow.style.display = 'flex';
        if (discountLabel) discountLabel.textContent = promo.label;
        if (discountVal) discountVal.textContent = '− ' + formatINR(discountAmount);
      } else {
        discountRow.style.display = 'none';
      }
    }
    if (shippingEl) {
      shippingEl.textContent = shopifyCartState ? 'CALCULATED AT CHECKOUT' : shippingCost === 0 ? 'COMPLIMENTARY' : formatINR(shippingCost);
      shippingEl.style.color = shopifyCartState || shippingCost !== 0 ? '#000000' : '#0f7c3e';
    }
    if (totalEl) totalEl.textContent = formatShopifyMoney(
      shopifyCartState ? Number(shopifyCartState.cost.totalAmount.amount) : grandTotal,
    );
  }

  function addToCart(product, openDrawer, qtyToAdd) {
    if (!product) return;
    var addQty = typeof qtyToAdd === 'number' && qtyToAdd > 0 ? qtyToAdd : 1;
    var variant = product.variant || '100ml · Eau De Parfum';
    if (window.elvareShopifyCart) {
      var addRequest = product.merchandiseId
        ? window.elvareShopifyCart.addVariant(product.merchandiseId, addQty, {
          productTitle: product.name || product.title || '',
          productId: product.shopifyProductId || '',
          variantTitle: variant
        })
        : window.elvareShopifyCart.addByHandle(product.id, variant, addQty);
      return addRequest.then(function () {
        if (openDrawer !== false) openCartDrawer();
      }).catch(function (error) {
        showShopifyCartError(error instanceof Error ? error.message : String(error));
        throw error;
      });
    }
    var key = product.cartKey || (product.id + '__' + variant);
    var existing = null;
    for (var i = 0; i < cart.length; i++) {
      if ((cart[i].cartKey || cart[i].id) === key || (cart[i].id === product.id && cart[i].variant === variant)) {
        existing = cart[i];
        break;
      }
    }
    if (existing) {
      existing.qty += addQty;
    } else {
      cart.push({
        id: product.id,
        cartKey: key,
        name: product.name,
        variant: variant,
        price: product.price,
        qty: addQty,
        image: product.image
      });
    }
    saveCart();
    renderCart();
    if (openDrawer !== false) {
      openCartDrawer();
    }
  }

  function updateQty(keyOrId, delta) {
    if (window.elvareShopifyCart) {
      var line = cart.find(function (item) { return item.cartKey === keyOrId || item.id === keyOrId; });
      if (!line) return;
      var update = line.qty + delta < 1
        ? window.elvareShopifyCart.removeLine(line.cartKey)
        : window.elvareShopifyCart.updateLine(line.cartKey, line.qty + delta);
      update.catch(function (error) {
        showShopifyCartError(error instanceof Error ? error.message : String(error));
      });
      return;
    }
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].cartKey === keyOrId || cart[i].id === keyOrId) {
        cart[i].qty += delta;
        if (cart[i].qty <= 0) {
          cart.splice(i, 1);
        }
        break;
      }
    }
    saveCart();
    renderCart();
  }

  function removeCartItem(keyOrId) {
    if (window.elvareShopifyCart) {
      var line = cart.find(function (item) { return item.cartKey === keyOrId || item.id === keyOrId; });
      if (!line) return;
      window.elvareShopifyCart.removeLine(line.cartKey).catch(function (error) {
        showShopifyCartError(error instanceof Error ? error.message : String(error));
      });
      return;
    }
    cart = cart.filter(function (it) {
      return it.cartKey !== keyOrId && it.id !== keyOrId;
    });
    saveCart();
    renderCart();
  }

  // Initialize Cart UI
  renderCart();

  // Cart Items Event Delegation (+, -, remove) for both Mini Cart & Full Cart Page
  function bindCartItemActions(container) {
    if (!container) return;
    container.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var action = btn.getAttribute('data-action');
      var key = btn.getAttribute('data-key') || btn.getAttribute('data-id');
      if (!action || !key) return;

      if (action === 'increase') {
        updateQty(key, 1);
      } else if (action === 'decrease') {
        updateQty(key, -1);
      } else if (action === 'remove') {
        removeCartItem(key);
      }
    });
  }

  bindCartItemActions(cartItemsList);
  bindCartItemActions(document.getElementById('cartPageItems'));

  // Cart Drawer Open/Close Listeners
  if (headerCartBtn) {
    headerCartBtn.addEventListener('click', function (e) {
      e.preventDefault();
      openCartDrawer();
    });
  }

  if (headerSoulCollectionBtn) {
    headerSoulCollectionBtn.addEventListener('click', function (e) {
      var href = headerSoulCollectionBtn.getAttribute('href');
      if (href && href.startsWith('#')) {
        var target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  }

  if (cartCloseBtn) {
    cartCloseBtn.addEventListener('click', function (e) {
      e.preventDefault();
      closeCartDrawer();
    });
  }

  if (cartBackdrop) {
    cartBackdrop.addEventListener('click', function () {
      closeCartDrawer();
    });
  }

  if (cartContinueBtn) {
    cartContinueBtn.addEventListener('click', function (e) {
      var href = cartContinueBtn.getAttribute('href');
      closeCartDrawer();
      if (href && href.startsWith('#')) {
        var target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          setTimeout(function () {
            target.scrollIntoView({ behavior: 'smooth' });
          }, 300);
        }
      }
    });
  }

  if (cartCheckoutBtn) {
    cartCheckoutBtn.addEventListener('click', function () {
      if (window.elvareShopifyCart) {
        closeCartDrawer();
        window.elvareShopifyCart.checkout().catch(function (error) {
          showShopifyCartError(error instanceof Error ? error.message : String(error));
        });
        return;
      }
      var modal = document.getElementById('elvareCheckoutModal');
      if (modal) {
        closeCartDrawer();
        modal.classList.add('is-open');
        return;
      }
      window.location.href = 'cart.html';
    });
  }

  // ==========================================================================
  // UNIVERSAL PRODUCT CARD CLICK -> OPEN PRODUCT DETAILS PAGE
  // ==========================================================================
  function initProductCardNavigation() {
    var cards = document.querySelectorAll('.elvare-prod-card, .elvare-collection__card');
    cards.forEach(function (card) {
      if (card.dataset.pdpNavInit) return;
      card.dataset.pdpNavInit = 'true';

      var btn = card.querySelector('[data-add-to-cart], [data-collection-add], [data-product-name]');
      var shopifyHandle = card.getAttribute('data-shopify-handle')
        || (btn && btn.getAttribute('data-shopify-handle'));
      var prod = shopifyHandle ? null : resolveProduct(card.getAttribute('data-product-id') ? card : (btn || card));
      var productId = shopifyHandle || (prod && prod.id);
      if (!productId) return;
      var targetUrl = card.getAttribute('data-product-url') || ('product-details.html?id=' + encodeURIComponent(productId));

      card.addEventListener('click', function (e) {
        if (e.target.closest('button, a, input, select')) return;
        window.location.href = targetUrl;
      });
    });
  }

  // ==========================================================================
  // PRODUCT DETAILS PAGE (product-details.html) DYNAMIC CONTROLLER
  // ==========================================================================
  function initializeShopifyProductDetails(root, handle) {
    var contentNodes = Array.prototype.slice.call(root.children);
    contentNodes.forEach(function (node) { node.style.display = 'none'; });
    var breadcrumb = document.getElementById('pdpBreadcrumbCurrent');
    if (breadcrumb) breadcrumb.textContent = '';
    var showcaseSection = document.getElementById('pdpShowcaseBg');
    var relatedSection = document.querySelector('.elvare-related-section');
    var accordionSection = document.querySelector('.elvare-pdp-accordions-section');
    var supplementalSections = [showcaseSection, relatedSection, accordionSection].filter(Boolean);
    supplementalSections.forEach(function (section) { section.style.display = 'none'; });

    var status = document.createElement('p');
    status.className = 'elvare-form-status';
    status.setAttribute('role', 'status');
    status.textContent = 'Loading product details…';
    root.insertBefore(status, root.firstChild);
    root.style.visibility = 'visible';
    root.setAttribute('aria-busy', 'true');

    function getTagValue(tags, prefix) {
      var tag = tags.find(function (value) {
        return value.toLowerCase().indexOf(prefix) === 0;
      });
      return tag ? tag.slice(prefix.length).trim() : '';
    }

    function formatStorefrontMoney(money) {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: money.currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(Number(money.amount));
    }

    function setValue(id, value, hideWhenEmpty) {
      var element = document.getElementById(id);
      if (!element) return;
      element.textContent = value || '';
      if (hideWhenEmpty) {
        var group = element.closest('.elvare-pdp-note-tier, .elvare-pdp-metric');
        if (group) group.style.display = value ? '' : 'none';
      }
    }

    function showFailure(error) {
      contentNodes.forEach(function (node) { node.style.display = 'none'; });
      status.className = 'elvare-form-status is-error';
      status.setAttribute('role', 'alert');
      status.textContent = error instanceof Error ? error.message : 'Could not load this Shopify product.';
      root.setAttribute('aria-busy', 'false');
    }

    window.elvareShopifyCart.getProduct(handle).then(function (product) {
      if (!product || !Array.isArray(product.variants?.nodes)) {
        throw new Error('Shopify returned incomplete product details.');
      }

      var tags = Array.isArray(product.tags) ? product.tags : [];
      var descriptionDocument = new DOMParser().parseFromString(product.descriptionHtml || '', 'text/html');
      var description = (descriptionDocument.body.textContent || '').trim();
      var eyebrow = document.getElementById('pdpEyebrow');
      var title = document.getElementById('pdpTitle');
      var descriptionElement = document.getElementById('pdpDesc');
      var storyDescription = document.getElementById('pdpStoryDesc');
      var rating = document.querySelector('.elvare-pdp-rating');
      var mainImage = document.getElementById('pdpMainImg');
      var thumbs = document.getElementById('pdpThumbs');
      var badge = document.getElementById('pdpBadge');
      var sizes = document.getElementById('pdpSizes');
      var priceElement = document.getElementById('pdpPrice');
      var compareElement = document.getElementById('pdpComparePrice');
      var savePill = document.getElementById('pdpSavePill');
      var selectedLabel = document.getElementById('pdpSelectedSizeLabel');
      var addButton = document.getElementById('pdpAddBtn');
      var buyButton = document.getElementById('pdpBuyNowBtn');
      var feedback = document.getElementById('pdpFeedback');
      var quantityValue = document.getElementById('pdpQtyVal');
      var quantity = 1;
      var productVariants = product.variants.nodes;
      var selectedVariant = productVariants.find(function (variant) { return variant.availableForSale; }) || productVariants[0];

      document.title = product.title + ' — Elvare Paris Haute Parfumerie';
      if (breadcrumb) breadcrumb.textContent = product.title;
      if (title) title.textContent = product.title;
      if (eyebrow) eyebrow.textContent = product.productType || '';
      if (descriptionElement) descriptionElement.textContent = description;
      if (storyDescription) storyDescription.textContent = description;
      if (rating) rating.style.display = 'none';

      var badgeTag = getTagValue(tags, 'badge:');
      if (badge) {
        badge.textContent = badgeTag.replace(/[-_]/g, ' ').toUpperCase();
        badge.style.display = badgeTag ? '' : 'none';
        badge.className = 'elvare-pdp-badge' + (tags.some(function (tag) {
          return tag.toLowerCase() === 'badge-style:gold';
        }) ? ' elvare-pdp-badge--gold' : '');
      }

      var images = product.images && Array.isArray(product.images.nodes) ? product.images.nodes.slice() : [];
      if (!images.length && product.featuredImage) images.push(product.featuredImage);
      if (mainImage) {
        if (images[0]) {
          mainImage.src = images[0].url;
          mainImage.alt = images[0].altText || product.title;
          mainImage.style.display = '';
        } else {
          mainImage.removeAttribute('src');
          mainImage.style.display = 'none';
        }
      }
      if (thumbs) {
        thumbs.replaceChildren();
        thumbs.setAttribute('data-thumb-count', String(images.length));
        thumbs.style.display = images.length < 2 ? 'none' : '';
        images.forEach(function (image, index) {
          var button = document.createElement('button');
          var thumbnail = document.createElement('img');
          button.type = 'button';
          button.className = 'elvare-pdp-thumb' + (index === 0 ? ' is-active' : '');
          button.setAttribute('aria-label', 'View image ' + (index + 1));
          thumbnail.src = image.url;
          thumbnail.alt = image.altText || product.title + ' image ' + (index + 1);
          button.appendChild(thumbnail);
          button.addEventListener('click', function () {
            if (mainImage) {
              mainImage.style.opacity = '0.35';
              window.setTimeout(function () {
                mainImage.src = image.url;
                mainImage.alt = image.altText || product.title;
                mainImage.style.opacity = '1';
              }, 120);
            }
            thumbs.querySelectorAll('.elvare-pdp-thumb').forEach(function (item) { item.classList.remove('is-active'); });
            button.classList.add('is-active');
          });
          thumbs.appendChild(button);
        });
      }

      function variantLabel(variant) {
        var optionValues = variant.selectedOptions.map(function (option) { return option.value; });
        return optionValues.length ? optionValues.join(' · ') : variant.title;
      }

      function updateVariantDisplay() {
        if (!selectedVariant) return;
        var variantImage = selectedVariant.image || images[0];
        if (mainImage && variantImage) {
          mainImage.src = variantImage.url;
          mainImage.alt = variantImage.altText || product.title;
          mainImage.style.display = '';
        }
        if (priceElement) priceElement.textContent = formatStorefrontMoney(selectedVariant.price);
        if (selectedLabel) selectedLabel.textContent = variantLabel(selectedVariant);
        var compareAtPrice = selectedVariant.compareAtPrice;
        if (compareElement) {
          compareElement.textContent = compareAtPrice ? formatStorefrontMoney(compareAtPrice) : '';
          compareElement.style.display = compareAtPrice ? '' : 'none';
        }
        if (savePill) {
          var price = Number(selectedVariant.price.amount);
          var comparePrice = compareAtPrice ? Number(compareAtPrice.amount) : 0;
          var discount = comparePrice > price ? Math.round((comparePrice - price) / comparePrice * 100) : 0;
          savePill.textContent = discount ? 'SAVE ' + discount + '%' : '';
          savePill.style.display = discount ? '' : 'none';
        }
        if (addButton) addButton.disabled = !selectedVariant.availableForSale;
        if (buyButton) buyButton.disabled = !selectedVariant.availableForSale;
        if (sizes) {
          sizes.querySelectorAll('.elvare-pdp-size-btn').forEach(function (button) {
            button.classList.toggle('is-active', button.dataset.variantId === selectedVariant.id);
          });
        }
      }

      if (sizes) {
        sizes.replaceChildren();
        productVariants.forEach(function (variant) {
          var button = document.createElement('button');
          var label = document.createElement('span');
          var price = document.createElement('small');
          button.type = 'button';
          button.className = 'elvare-pdp-size-btn';
          button.dataset.variantId = variant.id;
          button.disabled = !variant.availableForSale;
          button.setAttribute('aria-label', variantLabel(variant) + (variant.availableForSale ? '' : ', sold out'));
          label.textContent = variantLabel(variant);
          price.textContent = variant.availableForSale ? formatStorefrontMoney(variant.price) : 'SOLD OUT';
          button.append(label, price);
          button.addEventListener('click', function () {
            if (!variant.availableForSale) return;
            selectedVariant = variant;
            updateVariantDisplay();
          });
          sizes.appendChild(button);
        });
      }
      updateVariantDisplay();
      if (!selectedVariant) {
        if (addButton) addButton.disabled = true;
        if (buyButton) buyButton.disabled = true;
        if (feedback) {
          feedback.textContent = 'This product has no available purchase options.';
          feedback.setAttribute('role', 'status');
        }
      }

      var quantityDecrease = document.getElementById('pdpQtyDec');
      var quantityIncrease = document.getElementById('pdpQtyInc');
      if (quantityDecrease) {
        quantityDecrease.addEventListener('click', function () {
          if (quantity > 1) {
            quantity -= 1;
            if (quantityValue) quantityValue.textContent = String(quantity);
          }
        });
      }
      if (quantityIncrease) {
        quantityIncrease.addEventListener('click', function () {
          if (quantity < 10) {
            quantity += 1;
            if (quantityValue) quantityValue.textContent = String(quantity);
          }
        });
      }

      function purchase(openDrawer, button) {
        if (!selectedVariant || !selectedVariant.availableForSale || !button) return;
        var variantToAdd = selectedVariant;
        var variantTitleToAdd = variantLabel(variantToAdd);
        var quantityToAdd = quantity;
        if (window.elvareShopifyCart && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
          console.debug('[Shopify product] Purchase selection', {
            productTitle: product.title,
            shopifyProductId: product.id,
            selectedVariantTitle: variantTitleToAdd,
            merchandiseId: variantToAdd.id,
            quantity: quantityToAdd
          });
        }
        var originalContent = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<span>ADDING TO BAG...</span><span>✦</span>';
        addToCart({
          id: product.handle,
          shopifyProductId: product.id,
          merchandiseId: variantToAdd.id,
          variant: variantTitleToAdd,
          name: product.title,
          price: Number(variantToAdd.price.amount),
          image: images[0] ? images[0].url : ''
        }, openDrawer, quantityToAdd).then(function () {
          if (feedback) {
            feedback.textContent = quantityToAdd + ' × ' + product.title + ' (' + variantTitleToAdd + ') added to your bag.';
            feedback.setAttribute('role', 'status');
          }
          if (openDrawer) {
            button.innerHTML = '<span>ADDED TO BAG ✓</span><span>→</span>';
            window.setTimeout(function () {
              button.disabled = false;
              button.innerHTML = originalContent;
            }, 1500);
          } else {
            window.location.href = 'cart.html';
          }
        }).catch(function (error) {
          if (feedback) {
            feedback.className = 'elvare-pdp-feedback is-error';
            feedback.textContent = error instanceof Error ? error.message : 'Could not add this product to your bag.';
            feedback.setAttribute('role', 'alert');
          }
          button.disabled = false;
          button.innerHTML = originalContent;
        });
      }

      if (addButton) addButton.addEventListener('click', function () { purchase(true, addButton); });
      if (buyButton) buyButton.addEventListener('click', function () { purchase(false, buyButton); });

      var notes = [
        ['pdpNoteTop', 'note-top:'],
        ['pdpNoteHeart', 'note-heart:'],
        ['pdpNoteBase', 'note-base:']
      ];
      var hasNotes = false;
      notes.forEach(function (entry) {
        var value = getTagValue(tags, entry[1]);
        if (value) hasNotes = true;
        setValue(entry[0], value, true);
      });
      var notesBox = root.querySelector('.elvare-pdp-notes-box');
      if (notesBox) notesBox.style.display = hasNotes ? '' : 'none';
      var notesOrigin = root.querySelector('.elvare-pdp-notes-origin');
      if (notesOrigin) {
        var origin = getTagValue(tags, 'origin:');
        notesOrigin.textContent = origin;
        notesOrigin.style.display = origin ? '' : 'none';
      }

      var metrics = [
        ['pdpMetricLongevity', 'metric:longevity:'],
        ['pdpMetricSillage', 'metric:sillage:'],
        ['pdpMetricConcentration', 'metric:concentration:'],
        ['pdpMetricSeason', 'metric:occasion:']
      ];
      var hasMetrics = false;
      metrics.forEach(function (entry) {
        var value = getTagValue(tags, entry[1]);
        if (value) hasMetrics = true;
        setValue(entry[0], value, true);
      });
      var metricsBox = root.querySelector('.elvare-pdp-metrics');
      if (metricsBox) metricsBox.style.display = hasMetrics ? '' : 'none';

      var legacyPresentation = PRODUCT_CATALOG[handle];
      var showcaseMobile = document.getElementById('pdpShowcaseMobileSrc');
      var showcaseDesktop = document.getElementById('pdpShowcaseDesktopImg');
      if (legacyPresentation && legacyPresentation.showcaseBg) {
        if (showcaseSection) showcaseSection.style.display = '';
        if (showcaseMobile && legacyPresentation.showcaseBg.mobile) {
          showcaseMobile.setAttribute('srcset', encodeURI(legacyPresentation.showcaseBg.mobile));
        }
        if (showcaseDesktop && legacyPresentation.showcaseBg.desktop) {
          showcaseDesktop.src = encodeURI(legacyPresentation.showcaseBg.desktop);
          showcaseDesktop.alt = product.title + ' — Elvare Paris Showcase';
        }
      } else if (showcaseSection) {
        showcaseSection.style.display = 'none';
      }

      status.remove();
      contentNodes.forEach(function (node) { node.style.display = ''; });
      if (relatedSection) relatedSection.style.display = '';
      if (accordionSection) accordionSection.style.display = '';
      root.setAttribute('aria-busy', 'false');
    }).catch(showFailure);
  }

  function initProductDetailsPage() {
    var root = document.getElementById('elvarePdpRoot');
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var requestedId = params.get('id') || 'scarlet-secret';
    if (window.elvareShopifyCart) {
      initializeShopifyProductDetails(root, requestedId);
      return;
    }
    var product = PRODUCT_CATALOG[requestedId] || PRODUCT_CATALOG['scarlet-secret'];

    document.title = product.title + ' — Elvare Paris Haute Parfumerie';

    var breadcrumbCurrent = document.getElementById('pdpBreadcrumbCurrent');
    var mainImg = document.getElementById('pdpMainImg');
    var badgeEl = document.getElementById('pdpBadge');
    var thumbsWrap = document.getElementById('pdpThumbs');
    var eyebrowEl = document.getElementById('pdpEyebrow');
    var titleEl = document.getElementById('pdpTitle');
    var ratingEl = document.getElementById('pdpRatingText');
    var priceEl = document.getElementById('pdpPrice');
    var compareEl = document.getElementById('pdpComparePrice');
    var savePillEl = document.getElementById('pdpSavePill');
    var descEl = document.getElementById('pdpDesc');
    var sizesWrap = document.getElementById('pdpSizes');
    var sizeLabelEl = document.getElementById('pdpSelectedSizeLabel');
    var qtyValEl = document.getElementById('pdpQtyVal');
    var qtyDecBtn = document.getElementById('pdpQtyDec');
    var qtyIncBtn = document.getElementById('pdpQtyInc');
    var addBtn = document.getElementById('pdpAddBtn');
    var buyBtn = document.getElementById('pdpBuyNowBtn');
    var feedbackEl = document.getElementById('pdpFeedback');

    var noteTop = document.getElementById('pdpNoteTop');
    var noteHeart = document.getElementById('pdpNoteHeart');
    var noteBase = document.getElementById('pdpNoteBase');
    var metricLongevity = document.getElementById('pdpMetricLongevity');
    var metricSillage = document.getElementById('pdpMetricSillage');
    var metricConc = document.getElementById('pdpMetricConcentration');
    var metricSeason = document.getElementById('pdpMetricSeason');
    var storyDesc = document.getElementById('pdpStoryDesc');
    var showcaseMobileSrc = document.getElementById('pdpShowcaseMobileSrc');
    var showcaseDesktopImg = document.getElementById('pdpShowcaseDesktopImg');
    var relatedGrid = document.getElementById('pdpRelatedGrid');

    var selectedSize = product.sizes[product.sizes.length - 1];
    // Match default catalog price size
    for (var sIdx = 0; sIdx < product.sizes.length; sIdx++) {
      if (product.sizes[sIdx].price === product.price) {
        selectedSize = product.sizes[sIdx];
        break;
      }
    }
    var selectedQty = 1;

    if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.title;
    if (eyebrowEl) eyebrowEl.textContent = product.meta;
    if (titleEl) titleEl.textContent = product.title;
    if (ratingEl) ratingEl.textContent = product.rating + ' (' + product.reviews + ' Verified Reviews)';
    if (descEl) descEl.textContent = product.fullDesc;
    if (storyDesc) storyDesc.textContent = product.fullDesc + ' Hand-blended and cold-macerated in Grasse, France for 90 days before bottling.';

    if (badgeEl) {
      badgeEl.textContent = product.badge;
      badgeEl.className = 'elvare-pdp-badge' + (product.badgeType === 'gold' ? ' elvare-pdp-badge--gold' : '');
    }

    if (noteTop) noteTop.textContent = product.notes.top;
    if (noteHeart) noteHeart.textContent = product.notes.heart;
    if (noteBase) noteBase.textContent = product.notes.base;
    if (metricLongevity) metricLongevity.textContent = product.metrics.longevity;
    if (metricSillage) metricSillage.textContent = product.metrics.sillage;
    if (metricConc) metricConc.textContent = product.metrics.concentration;
    if (metricSeason) metricSeason.textContent = product.metrics.season;

    // Dynamic full-width showcase images (separate desktop & mobile, zero crop)
    if (product.showcaseBg) {
      if (showcaseMobileSrc && product.showcaseBg.mobile) {
        showcaseMobileSrc.setAttribute('srcset', encodeURI(product.showcaseBg.mobile));
      }
      if (showcaseDesktopImg && product.showcaseBg.desktop) {
        showcaseDesktopImg.src = encodeURI(product.showcaseBg.desktop);
        showcaseDesktopImg.alt = product.title + ' — Elvare Paris Showcase';
      }
    }

    // Gallery rendering (adaptive layout for 1, 2, 3, 4+ images)
    var gallery = (product.gallery || []).filter(Boolean);
    if (!gallery.length && product.image) {
      gallery = [product.image];
    }
    if (mainImg && gallery[0]) {
      mainImg.src = gallery[0];
      mainImg.alt = product.title + ' — Elvare Paris';
    }
    if (thumbsWrap) {
      thumbsWrap.innerHTML = '';
      thumbsWrap.setAttribute('data-thumb-count', String(gallery.length));
      if (!gallery.length) {
        thumbsWrap.style.display = 'none';
      } else {
        thumbsWrap.style.display = '';
        gallery.forEach(function (imgSrc, index) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'elvare-pdp-thumb' + (index === 0 ? ' is-active' : '');
          btn.setAttribute('aria-label', 'View image ' + (index + 1));
          btn.innerHTML = '<img src="' + imgSrc + '" alt="' + product.title + ' thumbnail ' + (index + 1) + '">';
          btn.addEventListener('click', function () {
            if (mainImg) {
              mainImg.style.opacity = '0.35';
              setTimeout(function () {
                mainImg.src = imgSrc;
                mainImg.style.opacity = '1';
              }, 120);
            }
            thumbsWrap.querySelectorAll('.elvare-pdp-thumb').forEach(function (t) { t.classList.remove('is-active'); });
            btn.classList.add('is-active');
          });
          thumbsWrap.appendChild(btn);
        });
      }
    }

    function updatePriceDisplay() {
      if (priceEl) priceEl.textContent = formatINR(selectedSize.price);
      if (compareEl) compareEl.textContent = formatINR(selectedSize.comparePrice);
      if (savePillEl) {
        var saved = selectedSize.comparePrice - selectedSize.price;
        var pct = Math.round((saved / selectedSize.comparePrice) * 100);
        savePillEl.textContent = 'SAVE ' + pct + '%';
      }
      if (sizeLabelEl) sizeLabelEl.textContent = selectedSize.variant;
    }

    if (sizesWrap) {
      sizesWrap.innerHTML = '';
      product.sizes.forEach(function (sz) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'elvare-pdp-size-btn' + (sz.label === selectedSize.label ? ' is-active' : '');
        btn.innerHTML = '<span>' + sz.label + '</span><small>' + formatINR(sz.price) + '</small>';
        btn.addEventListener('click', function () {
          selectedSize = sz;
          sizesWrap.querySelectorAll('.elvare-pdp-size-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          updatePriceDisplay();
        });
        sizesWrap.appendChild(btn);
      });
    }
    updatePriceDisplay();

    if (qtyDecBtn) {
      qtyDecBtn.addEventListener('click', function () {
        if (selectedQty > 1) {
          selectedQty--;
          if (qtyValEl) qtyValEl.textContent = selectedQty;
        }
      });
    }

    if (qtyIncBtn) {
      qtyIncBtn.addEventListener('click', function () {
        if (selectedQty < 10) {
          selectedQty++;
          if (qtyValEl) qtyValEl.textContent = selectedQty;
        }
      });
    }

    function buildCartPayload() {
      return {
        id: product.id,
        cartKey: product.id + '__' + selectedSize.variant,
        name: product.name,
        variant: selectedSize.variant,
        price: selectedSize.price,
        image: product.image
      };
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var orig = addBtn.innerHTML;
        addBtn.disabled = true;
        addBtn.innerHTML = '<span>ADDING TO BAG...</span><span>✦</span>';
        if (window.elvareShopifyCart) {
          addToCart(buildCartPayload(), true, selectedQty).then(function () {
            addBtn.innerHTML = '<span>ADDED TO BAG ✓</span><span>→</span>';
            if (feedbackEl) {
              feedbackEl.textContent = selectedQty + ' × ' + product.title + ' (' + selectedSize.label + ') added to your bag.';
              feedbackEl.setAttribute('role', 'status');
            }
            setTimeout(function () {
              addBtn.disabled = false;
              addBtn.innerHTML = orig;
            }, 1500);
          }).catch(function (error) {
            showShopifyCartError(error instanceof Error ? error.message : String(error));
            if (feedbackEl) feedbackEl.textContent = 'This option could not be added. Please try again.';
            addBtn.disabled = false;
            addBtn.innerHTML = orig;
          });
          return;
        }
        setTimeout(function () {
          addToCart(buildCartPayload(), true, selectedQty);
          addBtn.innerHTML = '<span>ADDED TO BAG ✓</span><span>→</span>';
          if (feedbackEl) {
            feedbackEl.textContent = selectedQty + ' × ' + product.title + ' (' + selectedSize.label + ') added to your bag.';
          }
          setTimeout(function () {
            addBtn.disabled = false;
            addBtn.innerHTML = orig;
          }, 1500);
        }, 250);
      });
    }

    if (buyBtn) {
      buyBtn.addEventListener('click', function () {
        if (window.elvareShopifyCart) {
          buyBtn.disabled = true;
          addToCart(buildCartPayload(), false, selectedQty).then(function () {
            window.location.href = 'cart.html';
          }).catch(function (error) {
            showShopifyCartError(error instanceof Error ? error.message : String(error));
            buyBtn.disabled = false;
          });
          return;
        }
        addToCart(buildCartPayload(), false, selectedQty);
        window.location.href = 'cart.html';
      });
    }

    // Related Creations Grid (show the other 4 products)
    if (relatedGrid) {
      var others = Object.keys(PRODUCT_CATALOG).filter(function (k) { return k !== product.id; });
      var rHtml = '';
      others.slice(0, 4).forEach(function (key) {
        var p = PRODUCT_CATALOG[key];
        var detailUrl = 'product-details.html?id=' + encodeURIComponent(p.id);
        rHtml += '<article class="elvare-prod-card" data-product-id="' + p.id + '" data-product-url="' + detailUrl + '">' +
          '<span class="elvare-prod-card__badge' + (p.badgeType === 'gold' ? ' elvare-prod-card__badge--gold' : '') + '">' + p.badge + '</span>' +
          '<a href="' + detailUrl + '" class="elvare-prod-card__media" aria-label="View ' + p.title + '">' +
            '<img src="' + p.image + '" alt="' + p.title + ' — Elvare Paris" width="500" height="500" class="elvare-prod-card__img elvare-prod-card__img--primary" loading="lazy">' +
            '<img src="' + (p.hoverImage || p.image) + '" alt="' + p.title + ' Bottle" width="500" height="500" class="elvare-prod-card__img elvare-prod-card__img--hover" loading="lazy">' +
          '</a>' +
          '<div class="elvare-prod-card__content">' +
            '<span class="elvare-prod-card__meta">' + p.meta + '</span>' +
            '<h3 class="elvare-prod-card__title"><a href="' + detailUrl + '" class="elvare-prod-card__title-link">' + p.title + '</a></h3>' +
            '<div class="elvare-prod-card__bottom">' +
              '<div class="elvare-prod-card__price-wrap">' +
                '<span class="elvare-prod-card__price">' + formatINR(p.price) + '</span>' +
                '<span class="elvare-prod-card__price-compare">' + formatINR(p.comparePrice) + '</span>' +
              '</div>' +
              '<span class="elvare-prod-card__vol">' + p.sizes[0].label + '</span>' +
            '</div>' +
            '<button type="button" class="elvare-prod-card__btn" data-add-to-cart="' + p.id + '" aria-label="Add ' + p.title + ' to Cart">' +
              '<span>ADD TO BAG</span><span>+</span>' +
            '</button>' +
          '</div>' +
        '</article>';
      });
      relatedGrid.innerHTML = rHtml;
      initAddToCartButtons();
      initProductCardNavigation();
    }
  }

  // ==========================================================================
  // FULL CART PAGE (cart.html) PROMO CODE, GIFT NOTE & CHECKOUT MODAL
  // ==========================================================================
  function initCartPage() {
    var promoForm = document.getElementById('elvarePromoForm');
    var promoInput = document.getElementById('elvarePromoInput');
    var promoMsg = document.getElementById('elvarePromoMsg');
    var giftNote = document.getElementById('elvareGiftNote');
    var pageCheckoutBtn = document.getElementById('cartPageCheckoutBtn');
    var modal = document.getElementById('elvareCheckoutModal');
    var modalClose = document.getElementById('elvareModalClose');
    var modalBackdrop = document.getElementById('elvareModalBackdrop');
    var modalForm = document.getElementById('elvareCheckoutForm');
    var modalStatus = document.getElementById('elvareCheckoutStatus');

    if (promoInput && activePromoCode) {
      promoInput.value = activePromoCode;
      if (promoMsg && PROMO_CODES[activePromoCode]) {
        promoMsg.textContent = 'Applied: ' + PROMO_CODES[activePromoCode].label;
        promoMsg.className = 'elvare-promo-msg is-success';
      }
    }

    if (promoForm) {
      if (promoInput && window.elvareShopifyCart) {
        promoInput.addEventListener('input', function () {
          promoInput.dataset.shopifyDirty = 'true';
        });
      }
      promoForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var code = promoInput ? promoInput.value.trim().toUpperCase() : '';
        if (window.elvareShopifyCart) {
          window.elvareShopifyCart.applyDiscount(code).then(function (updatedCart) {
            var applied = code && (updatedCart.discountCodes || []).some(function (discount) {
              return discount.code.toUpperCase() === code && discount.applicable;
            });
            activePromoCode = applied ? code : '';
            if (promoMsg) {
              promoMsg.textContent = !code
                ? 'Discount code removed.'
                : applied ? '✓ Discount code applied by Shopify.' : 'Shopify could not apply that discount code.';
              promoMsg.className = 'elvare-promo-msg' + (applied ? ' is-success' : code ? ' is-error' : '');
            }
            if (promoInput) delete promoInput.dataset.shopifyDirty;
          }).catch(function (error) {
            showShopifyCartError(error instanceof Error ? error.message : String(error));
          });
          return;
        }
        if (!code) {
          activePromoCode = '';
          saveCart();
          renderCartPage();
          if (promoMsg) {
            promoMsg.textContent = 'Promo code cleared.';
            promoMsg.className = 'elvare-promo-msg';
          }
          return;
        }
        if (PROMO_CODES[code]) {
          activePromoCode = code;
          saveCart();
          renderCartPage();
          if (promoMsg) {
            promoMsg.textContent = '✓ ' + PROMO_CODES[code].label + ' applied to your bag.';
            promoMsg.className = 'elvare-promo-msg is-success';
          }
        } else {
          if (promoMsg) {
            promoMsg.textContent = 'Invalid code. Try PARIS20 (20% off) or ELVARE10 (10% off).';
            promoMsg.className = 'elvare-promo-msg is-error';
          }
        }
      });
    }

    if (giftNote) {
      if (window.elvareShopifyCart) {
        var savedNote = window.elvareShopifyCart.getSnapshot();
        if (savedNote) giftNote.value = savedNote.note || '';
        giftNote.addEventListener('change', function () {
          giftNote.dataset.shopifyDirty = 'true';
          window.elvareShopifyCart.updateNote(giftNote.value).then(function () {
            delete giftNote.dataset.shopifyDirty;
          }).catch(function (error) {
            showShopifyCartError(error instanceof Error ? error.message : String(error));
          });
        });
      } else {
      try {
        giftNote.value = localStorage.getItem('elvare_gift_note_v1') || '';
        giftNote.addEventListener('input', function () {
          localStorage.setItem('elvare_gift_note_v1', giftNote.value);
        });
      } catch (e) {}
      }
    }

    function closeCheckoutModal() {
      if (modal) modal.classList.remove('is-open');
    }

    if (pageCheckoutBtn && window.elvareShopifyCart) {
      pageCheckoutBtn.addEventListener('click', function () {
        window.elvareShopifyCart.checkout().catch(function (error) {
          showShopifyCartError(error instanceof Error ? error.message : String(error));
        });
      });
    } else if (pageCheckoutBtn && modal) {
      pageCheckoutBtn.addEventListener('click', function () {
        if (cart.length === 0) return;
        modal.classList.add('is-open');
      });
    }

    if (modalClose) modalClose.addEventListener('click', closeCheckoutModal);
    if (modalBackdrop) modalBackdrop.addEventListener('click', closeCheckoutModal);

    if (modalForm) {
      modalForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (window.elvareShopifyCart) {
          showShopifyCartError('Orders are completed securely through Shopify checkout.');
          return;
        }
        var nameInput = document.getElementById('checkoutName');
        var emailInput = document.getElementById('checkoutEmail');
        var submitBtn = document.getElementById('checkoutConfirmBtn');
        var orderId = 'ELV-' + Math.floor(100000 + Math.random() * 900000);

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span>CONFIRMING ORDER...</span><span>🔒</span>';
        }

        setTimeout(function () {
          if (modalStatus) {
            modalStatus.className = 'elvare-form-status is-success';
            modalStatus.innerHTML = '<strong>Merci, ' + ((nameInput && nameInput.value) || 'Guest') + '!</strong> Order <strong>' + orderId + '</strong> confirmed. A receipt & tracking link has been sent to ' + ((emailInput && emailInput.value) || 'your email') + '.';
          }
          cart = [];
          activePromoCode = '';
          saveCart();
          renderCart();
          if (submitBtn) {
            submitBtn.innerHTML = '<span>ORDER CONFIRMED ✓</span><span>✦</span>';
          }
        }, 700);
      });
    }
  }

  // ==========================================================================
  // CONTACT PAGE CONCIERGE FORM (contact.html)
  // ==========================================================================
  function initContactPage() {
    var form = document.getElementById('elvareContactForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = document.getElementById('contactName');
      var emailEl = document.getElementById('contactEmail');
      var messageEl = document.getElementById('contactMessage');
      var statusEl = document.getElementById('contactFormStatus');
      var submitBtn = document.getElementById('contactSubmitBtn');

      var name = nameEl ? nameEl.value.trim() : '';
      var email = emailEl ? emailEl.value.trim() : '';
      var message = messageEl ? messageEl.value.trim() : '';
      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!name || !emailRegex.test(email) || message.length < 6) {
        if (statusEl) {
          statusEl.className = 'elvare-form-status is-error';
          statusEl.textContent = 'Please enter your name, a valid email address, and your message.';
        }
        return;
      }

      var orig = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>SENDING TO CONCIERGE...</span><span>✦</span>';

      setTimeout(function () {
        var ticketId = 'ELV-2026-' + Math.floor(1000 + Math.random() * 9000);
        submitBtn.innerHTML = '<span>MESSAGE SENT ✓</span><span>→</span>';
        if (statusEl) {
          statusEl.className = 'elvare-form-status is-success';
          statusEl.innerHTML = '<strong>Thank you, ' + name + '.</strong> Our Parisian Concierge has received your inquiry (Ref: <strong>' + ticketId + '</strong>) and will respond within 4 business hours.';
        }
        form.reset();
        setTimeout(function () {
          submitBtn.disabled = false;
          submitBtn.innerHTML = orig;
        }, 2500);
      }, 600);
    });
  }

  // ==========================================================================
  // UNIFIED ADD-TO-CART INTERACTIONS (COMBO, FEATURED, CURATED & COLLECTION)
  // ==========================================================================
  var shopifyProductLookups = Object.create(null);

  function getShopifyCardProduct(handle) {
    if (!shopifyProductLookups[handle]) {
      shopifyProductLookups[handle] = window.elvareShopifyCart.getProduct(handle).catch(function (error) {
        delete shopifyProductLookups[handle];
        throw error;
      });
    }
    return shopifyProductLookups[handle];
  }

  function formatShopifyCardMoney(money) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: money.currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(money.amount)).replace(/^([^\d]+)\s?/, '$1 ');
  }

  function hydrateShopifyProductButton(button, handle) {
    var card = button.closest('.elvare-collection__card, .sarkar-featured__card, .sarkar-combo__details');
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');

    getShopifyCardProduct(handle).then(function (product) {
      var variants = product.variants.nodes;
      var variant = variants.find(function (item) { return item.availableForSale; });
      var variantLabel = variant
        ? variant.selectedOptions.map(function (option) { return option.value; }).join(' · ') || variant.title
        : '';
      var image = product.featuredImage || (product.images.nodes && product.images.nodes[0]);

      button.dataset.shopifyProductId = product.id;
      button.dataset.shopifyProductTitle = product.title;
      button.dataset.shopifyVariantId = variant ? variant.id : '';
      button.dataset.shopifyVariantTitle = variantLabel;
      button.disabled = !variant;
      button.removeAttribute('aria-busy');
      button.setAttribute('aria-label', variant
        ? 'Add ' + product.title + ' (' + variantLabel + ') to Cart'
        : product.title + ' is sold out');
      if (!variant) button.textContent = 'SOLD OUT';

      if (!card) return;
      var title = card.querySelector('.elvare-collection__item-title, .sarkar-featured__title-price h3 a, .sarkar-combo__title a');
      if (title) {
        title.textContent = product.title + (variantLabel ? ' (' + variantLabel + ')' : '');
      }
      var primaryImage = card.querySelector('.elvare-collection__img--primary, .sarkar-featured__image img, .sarkar-combo__image img');
      if (primaryImage && image) {
        primaryImage.src = image.url;
        primaryImage.alt = image.altText || product.title;
      }
      var currentPrice = card.querySelector('.elvare-price-current, .sarkar-featured__prices strong');
      if (currentPrice && variant) currentPrice.textContent = formatShopifyCardMoney(variant.price);
      var comparePrice = card.querySelector('.elvare-price-compare');
      if (comparePrice) {
        comparePrice.textContent = variant && variant.compareAtPrice
          ? formatShopifyCardMoney(variant.compareAtPrice)
          : '';
        comparePrice.style.display = variant && variant.compareAtPrice ? '' : 'none';
      }
    }).catch(function (error) {
      button.disabled = true;
      button.removeAttribute('aria-busy');
      var message = card && card.querySelector('.sarkar-combo__message, [data-featured-message], .elvare-collection__feedback');
      if (message) message.textContent = error instanceof Error ? error.message : 'Could not load this Shopify product.';
    });
  }

  function initAddToCartButtons() {
    var selectors = ['[data-combo-add]', '[data-featured-add]', '[data-collection-add]', '[data-add-to-cart]'];
    var buttons = document.querySelectorAll(selectors.join(','));

    buttons.forEach(function (button) {
      if (button.dataset.cartInitialized) return;
      button.dataset.cartInitialized = 'true';

      var productHandle = button.getAttribute('data-shopify-handle')
        || (button.closest('[data-shopify-handle]') || {}).getAttribute?.('data-shopify-handle');
      var prod = productHandle ? null : resolveProduct(button);
      var card = button.closest('.sarkar-combo__details, .sarkar-featured__info, .elvare-collection__content, .elvare-prod-card');
      var message = card ? card.querySelector('.sarkar-combo__message, [data-featured-message], .elvare-collection__feedback') : null;

      if (productHandle && window.elvareShopifyCart) {
        hydrateShopifyProductButton(button, productHandle);
      }

      button.addEventListener('click', function () {
        if (productHandle && !window.elvareShopifyCart) {
          showShopifyCartError('Shopify product data is unavailable. Please refresh and try again.');
          return;
        }
        if (!productHandle && !prod) {
          showShopifyCartError('This product is not mapped to a Shopify product.');
          return;
        }
        var original = button.innerHTML;
        button.disabled = true;
        button.style.opacity = '0.75';
        button.innerHTML = '<span>ADDING...</span>';
        if (message) message.textContent = '';

        if (window.elvareShopifyCart) {
          var addRequest;
          if (productHandle) {
            var merchandiseId = button.dataset.shopifyVariantId;
            if (!merchandiseId) {
              button.disabled = false;
              button.style.opacity = '';
              button.innerHTML = original;
              showShopifyCartError('No available Shopify variant was found for this product.');
              return;
            }
            addRequest = window.elvareShopifyCart.addVariant(merchandiseId, 1, {
              productTitle: button.dataset.shopifyProductTitle || '',
              productId: button.dataset.shopifyProductId || '',
              variantTitle: button.dataset.shopifyVariantTitle || ''
            }).then(function (cart) {
              if (window.openCartDrawer) window.openCartDrawer();
              return cart;
            });
          } else {
            addRequest = addToCart(prod, true);
          }
          addRequest.then(function () {
            button.innerHTML = '<span>ADDED ✓</span>';
            if (message) {
              message.textContent = productHandle
                ? (button.dataset.shopifyProductTitle || 'Product') + ' (' + (button.dataset.shopifyVariantTitle || 'Default variant') + ') added to your bag.'
                : prod.name + ' added to your bag.';
              message.style.color = '#16a34a';
            }
            setTimeout(function () {
              button.innerHTML = original;
              button.disabled = false;
              button.style.opacity = '';
            }, 1800);
          }).catch(function (error) {
            showShopifyCartError(error instanceof Error ? error.message : String(error));
            button.innerHTML = original;
            button.disabled = false;
            button.style.opacity = '';
          });
          return;
        }

        setTimeout(function () {
          button.innerHTML = '<span>ADDED ✓</span>';
          if (message) {
            message.textContent = prod.name + ' added to your bag.';
            message.style.color = '#16a34a';
          }
          addToCart(prod, true);

          setTimeout(function () {
            button.innerHTML = original;
            button.disabled = false;
            button.style.opacity = '';
            if (message) {
              setTimeout(function () { message.textContent = ''; }, 3000);
            }
          }, 1800);
        }, 320);
      });
    });
  }

  initAddToCartButtons();

  // ==========================================================================
  // SECTION 11: SOUL COLLECTION INTERNAL PAGE FILTER & SORT CONTROLLER
  // ==========================================================================
  function initCollectionPage() {
    if (window.elvareShopifyCollectionActive) return;
    var grid = document.getElementById('collectionGrid');
    if (!grid) return;

    var filterButtons = document.querySelectorAll('.elvare-filter-btn');
    var cards = document.querySelectorAll('.elvare-prod-card');
    var sortSelect = document.getElementById('collectionSortSelect');
    var countLabel = document.getElementById('productCountLabel');

    // Filter handling
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterButtons.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        var filter = btn.getAttribute('data-filter');
        var visibleCount = 0;

        cards.forEach(function (card) {
          var cat = card.getAttribute('data-category');
          if (filter === 'all' || cat === filter) {
            card.style.display = 'flex';
            visibleCount++;
          } else {
            card.style.display = 'none';
          }
        });

        if (countLabel) {
          countLabel.textContent = visibleCount + (visibleCount === 1 ? ' Creation' : ' Creations');
        }
      });
    });

    // Sort handling
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        var val = this.value;
        var cardsArray = Array.from(cards);

        if (val === 'price-asc') {
          cardsArray.sort(function (a, b) {
            return parseFloat(a.getAttribute('data-price')) - parseFloat(b.getAttribute('data-price'));
          });
        } else if (val === 'price-desc') {
          cardsArray.sort(function (a, b) {
            return parseFloat(b.getAttribute('data-price')) - parseFloat(a.getAttribute('data-price'));
          });
        } else if (val === 'bestselling') {
          cardsArray.sort(function (a, b) {
            return parseFloat(b.getAttribute('data-popularity')) - parseFloat(a.getAttribute('data-popularity'));
          });
        }

        cardsArray.forEach(function (card) {
          grid.appendChild(card);
        });
      });
    }

    // Hover preview via query param (?hover=true)
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get('hover') === 'true') {
        cards.forEach(function (card) {
          card.classList.add('is-hovered');
        });
      }
    } catch (e) {}
  }

  initCollectionPage();
  initProductCardNavigation();
  initProductDetailsPage();
  initCartPage();
  initContactPage();

  // ==========================================================================
  // SECTION 7: JOIN NOW / VIP 20% OFF FORM INTERACTION
  // ==========================================================================
  var vipForm = document.getElementById('elvare-vip-form');
  if (vipForm) {
    vipForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var emailInput = document.getElementById('elvare-vip-email');
      var btn = document.getElementById('elvare-vip-btn');
      var msg = document.getElementById('elvare-vip-msg');
      var email = emailInput ? emailInput.value.trim() : '';

      // Simple email validation regex
      var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        if (msg) {
          msg.textContent = 'Please enter a valid email address.';
          msg.className = 'elvare-join-banner__message is-error';
        }
        if (emailInput) emailInput.focus();
        return;
      }

      // Successful subscription
      btn.disabled = true;
      btn.style.opacity = '0.75';
      btn.innerHTML = '<span>JOINING...</span>';

      setTimeout(function () {
        btn.innerHTML = '<span>JOINED ✓</span>';
        if (msg) {
          msg.textContent = 'Welcome to Privé! Use code "PARIS20" at checkout for 20% off.';
          msg.className = 'elvare-join-banner__message is-success';
        }
        if (emailInput) {
          emailInput.value = '';
          emailInput.disabled = true;
          emailInput.placeholder = 'CODE: PARIS20 (20% OFF)';
        }

        setTimeout(function () {
          btn.disabled = false;
          btn.style.opacity = '';
        }, 2500);
      }, 500);
    });
  }

  // ==========================================================================
  // SECTION 8: FAQ ACCORDION INTERACTION (SMOOTH EXCLUSIVE EXPANSION)
  // ==========================================================================
  var faqItems = document.querySelectorAll('.elvare-faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) {
        faqItems.forEach(function (other) {
          if (other !== item && other.open) {
            other.removeAttribute('open');
          }
        });
      }
    });
  });

  // ==========================================================================
  // SECTION 5B: CINEMATIC BRAND FILM AUDIO & PLAYBACK CONTROLS
  // Autoplay, Continuous Loop, Initially Muted with Universal Audio Option
  // ==========================================================================
  var filmVideo = document.getElementById('elvareCinematicVideo');
  var soundBtn = document.getElementById('elvareSoundBtn');

  if (filmVideo && soundBtn) {
    var iconMuted = soundBtn.querySelector('.elvare-film__sound-icon--muted');
    var iconActive = soundBtn.querySelector('.elvare-film__sound-icon--active');
    var soundLabel = soundBtn.querySelector('.elvare-film__sound-label');

    function updateSoundUI(isMuted) {
      if (isMuted) {
        if (iconMuted) iconMuted.style.display = 'inline-flex';
        if (iconActive) iconActive.style.display = 'none';
        if (soundLabel) soundLabel.textContent = 'SOUND OFF';
        soundBtn.classList.remove('elvare-film__sound-toggle--active');
        soundBtn.setAttribute('aria-label', 'Turn sound on');
        soundBtn.setAttribute('title', 'Turn sound on');
      } else {
        if (iconMuted) iconMuted.style.display = 'none';
        if (iconActive) iconActive.style.display = 'inline-flex';
        if (soundLabel) soundLabel.textContent = 'SOUND ON';
        soundBtn.classList.add('elvare-film__sound-toggle--active');
        soundBtn.setAttribute('aria-label', 'Turn sound off');
        soundBtn.setAttribute('title', 'Turn sound off');
      }
    }

    function handleSoundToggle(e) {
      if (e) {
        e.stopPropagation();
      }

      if (filmVideo.muted || filmVideo.volume === 0) {
        // Universal unmute: essential for Safari, iOS, and Chromium
        filmVideo.defaultMuted = false;
        filmVideo.removeAttribute('muted');
        filmVideo.muted = false;
        filmVideo.volume = 1.0;

        // Ensure active playback
        var playPromise = filmVideo.play();
        if (playPromise !== undefined) {
          playPromise.then(function () {
            updateSoundUI(false);
          }).catch(function (err) {
            console.warn('Playback error on unmute:', err);
            updateSoundUI(false);
          });
        } else {
          updateSoundUI(false);
        }
      } else {
        filmVideo.muted = true;
        updateSoundUI(true);
      }
    }

    // Direct click listener (with touch-action: manipulation on button for instant mobile response)
    soundBtn.addEventListener('click', handleSoundToggle);

    // Keep UI synced if volume/mute changes externally
    filmVideo.addEventListener('volumechange', function () {
      updateSoundUI(filmVideo.muted || filmVideo.volume === 0);
    });

    // Clicking the video itself also toggles audio
    filmVideo.addEventListener('click', function (e) {
      handleSoundToggle(e);
    });

    // Mobile guard: pause video if on mobile screen (<= 739px)
    function checkMobilePlayback() {
      if (window.innerWidth <= 739) {
        filmVideo.pause();
        return false;
      }
      return true;
    }

    // Ensure playback stays active when scrolled into view (desktop/tablet only)
    if ('IntersectionObserver' in window) {
      var filmObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && filmVideo.paused && checkMobilePlayback()) {
            filmVideo.play().catch(function () {});
          }
        });
      }, { threshold: 0.01, rootMargin: '200px 0px 200px 0px' });
      filmObserver.observe(filmVideo);
    }

    // Guarantee continuous initial autoplay on desktop/tablet
    function startMutedPlayback() {
      if (!checkMobilePlayback()) return;
      filmVideo.muted = true;
      var p = filmVideo.play();
      if (p !== undefined) {
        p.catch(function () {});
      }
    }
    if (filmVideo.readyState >= 2) {
      startMutedPlayback();
    } else {
      filmVideo.addEventListener('loadeddata', startMutedPlayback, { once: true });
      filmVideo.addEventListener('canplay', startMutedPlayback, { once: true });
    }

    window.addEventListener('resize', function () {
      if (window.innerWidth <= 739) {
        filmVideo.pause();
      }
    }, { passive: true });
  }

  // ==========================================================================
  // NAVIGATION DRAWER INTERACTIVITY & ESCAPE KEY HANDLER
  // ==========================================================================
  if (menuBtn && navDrawer) {
    menuBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openNavDrawer();
    });

    if (navCloseBtn) {
      navCloseBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        closeNavDrawer();
      });
    }

    if (navBackdrop) {
      navBackdrop.addEventListener('click', function () {
        closeNavDrawer();
      });
    }

    // Close drawer when clicking any anchor link inside it and smoothly scroll to target
    var navLinks = navDrawer.querySelectorAll('a[href^="#"]');
    navLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var targetId = this.getAttribute('href');
        closeNavDrawer();
        if (targetId && targetId !== '#') {
          var targetEl = document.querySelector(targetId);
          if (targetEl) {
            e.preventDefault();
            setTimeout(function () {
              targetEl.scrollIntoView({ behavior: 'smooth' });
            }, 300);
          }
        }
      });
    });
  }

  // Universal Escape key listener: closes any active drawer
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (cartDrawer && cartDrawer.classList.contains('is-open')) {
        closeCartDrawer();
      }
      if (navDrawer && navDrawer.classList.contains('is-open')) {
        closeNavDrawer();
      }
    }
  });

  // Expose key API to window for multi-page integration
  window.PRODUCT_CATALOG = PRODUCT_CATALOG;
  window.addToCart = addToCart;
  window.openCartDrawer = openCartDrawer;
  window.closeCartDrawer = closeCartDrawer;
  window.openNavDrawer = openNavDrawer;
  window.closeNavDrawer = closeNavDrawer;
  window.renderCart = renderCart;
  window.initAddToCartButtons = initAddToCartButtons;
  window.initCollectionPage = initCollectionPage;

  // Legal Pages: TOC Scrollspy & Mobile Section Jump Select
  if (document.body.classList.contains('elvare-legal-page')) {
    var legalSections = Array.prototype.slice.call(document.querySelectorAll('.elvare-legal-section[id]'));
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.elvare-legal-toc__link'));
    var jumpSelect = document.getElementById('legalSectionJump');

    var setActiveLegalSection = function (id) {
      if (!id) return;
      tocLinks.forEach(function (link) {
        var isMatch = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', isMatch);
      });
      if (jumpSelect && jumpSelect.value !== id) {
        jumpSelect.value = id;
      }
    };

    if (jumpSelect) {
      jumpSelect.addEventListener('change', function () {
        var target = document.getElementById(this.value);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setActiveLegalSection(this.value);
        }
      });
    }

    if (legalSections.length && 'IntersectionObserver' in window) {
      var legalObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            setActiveLegalSection(entry.target.id);
          }
        });
      }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });

      legalSections.forEach(function (sec) {
        legalObserver.observe(sec);
      });
    }

    if (window.location.hash) {
      setActiveLegalSection(window.location.hash.replace('#', ''));
    } else if (legalSections.length) {
      setActiveLegalSection(legalSections[0].id);
    }
  }

  // Become a Distributor Page: Enquiry Form Validation & Section Scrollspy
  if (document.body.classList.contains('elvare-distributor-page')) {
    var distForm = document.getElementById('elvareDistributorForm');
    if (distForm) {
      var distSubmissionInProgress = false;
      var distSubmissionId = '';
      distForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fullName = (document.getElementById('distFullName') || {}).value || '';
        var company = (document.getElementById('distCompany') || {}).value || '';
        var email = (document.getElementById('distEmail') || {}).value || '';
        var phone = (document.getElementById('distPhone') || {}).value || '';
        var location = (document.getElementById('distLocation') || {}).value || '';
        var businessType = (document.getElementById('distBusinessType') || {}).value || '';
        var territory = (document.getElementById('distTerritory') || {}).value || '';
        var statusEl = document.getElementById('distFormStatus');
        var submitBtn = document.getElementById('distSubmitBtn');

        var emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
        var phoneDigits = phone.replace(/\D/g, '');

        if (!fullName.trim() || !company.trim() || !emailValid || phoneDigits.length < 7 || phoneDigits.length > 15 || !location.trim() || !businessType.trim() || !territory.trim()) {
          if (statusEl) {
            statusEl.className = 'elvare-form-status is-error';
            statusEl.textContent = 'Please complete all required fields (*) with a valid email address and phone number before submitting.';
          }
          return;
        }

        if (distSubmissionInProgress) return;
        if (!distSubmissionId) {
          distSubmissionId = window.crypto && window.crypto.randomUUID
            ? window.crypto.randomUUID()
            : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (character) {
              var random = Math.random() * 16 | 0;
              return (character === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
            });
        }
        distSubmissionInProgress = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<span>SENDING ENQUIRY...</span><span>→</span>';
        }

        if (statusEl) {
          statusEl.className = 'elvare-form-status';
          statusEl.textContent = '';
        }

        var formData = new FormData(distForm);
        var payload = {};
        formData.forEach(function (value, key) {
          if (typeof value === 'string') payload[key] = value;
        });
        payload.submissionId = distSubmissionId;

        fetch('/api/distributor-enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (response) {
          return response.json().catch(function () {
            throw new Error('The enquiry service returned an invalid response. Please try again.');
          }).then(function (result) {
            if (!response.ok || !result || result.ok !== true) {
              throw new Error(result && typeof result.message === 'string'
                ? result.message
                : 'We could not submit your enquiry. Please try again.');
            }
            return result;
          });
        }).then(function () {
          if (statusEl) {
            statusEl.className = 'elvare-form-status is-success';
            statusEl.textContent = 'Thank you, ' + fullName.trim() + '. Your distributor enquiry for ' + company.trim() + ' has been received. Our commercial team will review your profile and respond within 1–2 business days.';
          }
          distForm.reset();
          distSubmissionId = '';
        }).catch(function (error) {
          if (statusEl) {
            statusEl.className = 'elvare-form-status is-error';
            statusEl.textContent = error && error.message
              ? error.message
              : 'We could not submit your enquiry. Your details are still here; please try again.';
          }
        }).finally(function () {
          distSubmissionInProgress = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>SEND MY ENQUIRY</span><span>→</span>';
          }
        });
      });
    }

    var distNavTabs = Array.prototype.slice.call(document.querySelectorAll('.elvare-dist-nav-tab'));
    var distSections = distNavTabs
      .map(function (tab) { return document.querySelector(tab.getAttribute('href')); })
      .filter(Boolean);

    if (distSections.length && 'IntersectionObserver' in window) {
      var distObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = '#' + entry.target.id;
            distNavTabs.forEach(function (t) {
              t.classList.toggle('is-active', t.getAttribute('href') === id);
            });
          }
        });
      }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });

      distSections.forEach(function (sec) { distObserver.observe(sec); });
    }
  }

  // URL Query Param Support for Verification (?drawer=nav or ?drawer=cart)
  try {
    var urlParams = new URLSearchParams(window.location.search);
    var testDrawer = urlParams.get('drawer');
    if (testDrawer === 'nav' && navDrawer) {
      navDrawer.style.transition = 'none';
      var nContainer = navDrawer.querySelector('.elvare-nav-drawer__container');
      if (nContainer) nContainer.style.transition = 'none';
      var nBackdrop = navDrawer.querySelector('.elvare-nav-drawer__backdrop');
      if (nBackdrop) nBackdrop.style.transition = 'none';
      openNavDrawer();
    } else if (testDrawer === 'cart' && cartDrawer) {
      cartDrawer.style.transition = 'none';
      var cContainer = cartDrawer.querySelector('.elvare-cart-drawer__container');
      if (cContainer) cContainer.style.transition = 'none';
      var cBackdrop = cartDrawer.querySelector('.elvare-cart-drawer__backdrop');
      if (cBackdrop) cBackdrop.style.transition = 'none';
      openCartDrawer();
    }
  } catch (err) {}
})();
