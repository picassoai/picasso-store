/* Picasso Intelligence — storefront behaviour.
   Header/footer are injected from here so there is one copy of each.
   Each page declares its role with <body data-page="..."> and the
   matching initialiser runs on load. */

(function () {
  "use strict";

  var S = window.SITE, COLS = window.COLLECTIONS, PRODUCTS = window.PRODUCTS;
  var CART_KEY = "picassoai.cart.v1";
  /* The last order whose cart was cleared, so it is cleared once and not again. */
  var PAID_KEY = "picassoai.paid.v1";

  /* ---------- small helpers ------------------------------------------ */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Every list price is a whole number of dollars, so printing ".00" after
     each one is noise the reader has to look past. Cents still appear where
     they are real - tax that Stripe computed, a legacy order being re-shown. */
  function money(cents) {
    var n = Number(cents), whole = Math.abs(n % 1) < 0.005;
    return "$" + n.toLocaleString("en-US", {
      minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  }
  /* Volume breaks, printed whole and with the one this order has reached
     called out. A buyer refused the Checkout button wants to know what the
     quote is likely to say, not just that there will be one. Rounded to whole
     dollars: "$5,000+" reads as a threshold, "$5,000.00+" reads as a price. */
  function tierLine(sub) {
    var tiers = (window.SITE.volumeTiers || []);
    if (!tiers.length) return "";
    var reached = null;
    tiers.forEach(function (t) { if (sub >= t.from) reached = t; });
    return '<p class="note muted" style="font-size:12.5px;margin-top:10px">' +
      "Volume discount off list: " +
      tiers.map(function (t) {
        return "$" + t.from.toLocaleString("en-US") + "+ " + t.off + "%";
      }).join(" · ") +
      (reached ? ". This order reaches <strong>" + reached.off + "% off</strong>." : ".") +
      "</p>";
  }

  /* Generated static pages (tools/build-static.py) carry their route in
     window.ROUTE instead of a query string, so a crawler gets a real title and
     body in the source. A query string still wins when one is present. */
  function param(name) {
    var q = new URLSearchParams(location.search).get(name);
    if (q) return q;
    return (window.ROUTE && window.ROUTE[name]) || "";
  }
  /* Two pages send through Formspree now, so the POST lives in one place.
     Takes a FormData so callers can pass a real form or build one by hand. */
  function postForm(body) {
    if (!S.formEndpoint) {
      return Promise.reject(new Error("The form is not connected yet."));
    }
    return fetch(S.formEndpoint, {
      method: "POST", body: body, headers: { Accept: "application/json" }
    }).then(function (r) {
      if (r.ok) return true;
      return r.json().catch(function () { return {}; }).then(function (d) {
        throw new Error((d.errors || []).map(function (x) { return x.message; }).join(", ") ||
          "The form service returned " + r.status + ".");
      });
    });
  }

  /* An enquiry is the conversion that matters most here. The largest orders
     never touch the checkout at all - they arrive as a question from someone
     who wants a quotation and a lead time first - so a campaign optimised on
     Stripe orders alone would hunt for the small self-serve buyer and miss
     where the money is. The value is a flat expected worth of an enquiry, not
     a quoted price, and nothing about the enquirer is sent. The footer's
     mailing-list box deliberately does not call this: an address left for a
     newsletter is not somebody asking us to price a job. */
  function quoteConversion() {
    if (typeof gtag !== "function") return;
    gtag("event", "conversion", {
      send_to: "AW-18556985810/VUEYCNnnkbQdENLD1JBF",
      value: 150,
      currency: "USD"
    });
  }

  /* The query-string URL and its generated twin serve the same page, so point
     the query-string one at the twin and let the duplicate collapse into it. */
  function canonical(path) {
    if (window.ROUTE) return;
    var l = document.querySelector('link[rel="canonical"]');
    if (!l) { l = document.createElement("link"); l.rel = "canonical"; document.head.appendChild(l); }
    l.href = location.origin + "/" + path;
  }

  function collection(id) { return COLS.filter(function (c) { return c.id === id; })[0]; }
  function product(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  /* One motor sold with or without its driver board is two ids — the cart and
     the worker need to price them separately — but a listing showing both reads
     as the same product twice. Listings show the cheapest; the product page
     offers the choice. */
  function variants(p) {
    if (!p.variantGroup) return [p];
    return PRODUCTS.filter(function (x) { return x.variantGroup === p.variantGroup; })
                   .slice().sort(function (a, b) { return a.price - b.price; });
  }
  function isLeadVariant(p) { return !p.variantGroup || variants(p)[0].id === p.id; }
  function collapseVariants(list) { return list.filter(isLeadVariant); }

  /* A parent collection holds no products of its own: "integrated" gathers
     AK, AKE, AKA and AKH, so its page still answers for someone who has not
     narrowed to a series yet. */
  function inCollection(id) {
    var c = collection(id);
    var ids = [id].concat((c && c.children) || []);
    return collapseVariants(PRODUCTS.filter(function (p) {
      return ids.indexOf(p.collection) >= 0;
    }));
  }
  function application(id) { return (window.APPLICATIONS || []).filter(function (a) { return a.id === id; })[0]; }
  function inApplication(a) {
    return collapseVariants(a.products.map(product).filter(Boolean));
  }

  /* The four numbers people actually choose a motor on. Everything else is
     detail; these drive the cards, the filters, the sort, and the compare. */
  var CORE = {
    torque: "Rated Torque (N·m)",
    od:     "OD (mm)",
    weight: "Weight (g)",
    ratio:  "Reduction Ratio",
    kv:     "Kv (RPM/V)"
  };

  /* Direct-drive motors have no reduction ratio, which left two GL80 variants
     showing the same three figures at the same price when Kv — the thing that
     actually separates them — was the difference. Fall back to it. */
  function ratioOrKv(p) {
    var r = spec(p, CORE.ratio);
    if (r) return { value: r, label: "Gear ratio", unit: "" };
    var kv = spec(p, CORE.kv);
    if (kv) return { value: kv, label: "Kv", unit: "RPM/V" };
    return { value: "", label: "", unit: "" };
  }
  function spec(p, key) { return (p.specs && p.specs[key]) || ""; }
  /* Gimbal motors sit around 0.08 N·m, which reads as noise next to an
     actuator's 74. Below 1 N·m, switch to mN·m. */
  function torqueText(v) {
    var n = num(v);
    if (n == null) return { value: "", unit: "" };
    return n < 1
      ? { value: String(Math.round(n * 1000)), unit: "mN·m" }
      : { value: String(n), unit: "N·m" };
  }
  /* "9:1" and "1.3" both start with the number we want to sort on. */
  function num(v) { var m = String(v).match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; }
  function coreNum(p, which) { return num(spec(p, CORE[which])); }

  /* Compare selection survives the jump to compare.html but not the tab. */
  var COMPARE_KEY = "picassoai.compare.v1";
  var Compare = {
    read: function () {
      try { return JSON.parse(sessionStorage.getItem(COMPARE_KEY) || "[]"); }
      catch (e) { return []; }
    },
    write: function (ids) {
      try { sessionStorage.setItem(COMPARE_KEY, JSON.stringify(ids.slice(0, 4))); }
      catch (e) {}
    },
    toggle: function (id, on) {
      var ids = Compare.read().filter(function (x) { return x !== id; });
      if (on) ids.push(id);
      Compare.write(ids);
      return Compare.read();
    }
  };
  /* A product with no published price is quote-only: it never enters the cart. */
  function quoteOnly(p) { return p.price == null; }

  function quoteHref(p) { return "contact.html?model=" + encodeURIComponent(p.name); }

  var ICON = {
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.5a2 2 0 0 0 2-1.6L21 8H7"/><circle cx="10.5" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    burger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 9l7 7 7-7"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h11v10H2zM13 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 3H21v8.5L11 21.5 2.5 13z"/><circle cx="17" cy="7" r="1.4"/></svg>',
    /* Drawn rather than the 🇺🇸 emoji: Windows renders regional-indicator
       flags as the plain letters "US", so the emoji shows no flag at all. */
    flag: '<svg class="flag-svg" viewBox="0 0 38 20" aria-hidden="true">' +
      '<rect width="38" height="20" fill="#fff"/><g fill="#b22234">' +
      '<rect width="38" height="1.54"/><rect y="3.08" width="38" height="1.54"/>' +
      '<rect y="6.15" width="38" height="1.54"/><rect y="9.23" width="38" height="1.54"/>' +
      '<rect y="12.31" width="38" height="1.54"/><rect y="15.38" width="38" height="1.54"/>' +
      '<rect y="18.46" width="38" height="1.54"/></g>' +
      '<rect width="15.2" height="10.77" fill="#3c3b6e"/><g fill="#fff">' +
      '<circle cx="2.2" cy="1.7" r=".62"/><circle cx="5.2" cy="1.7" r=".62"/>' +
      '<circle cx="8.2" cy="1.7" r=".62"/><circle cx="11.2" cy="1.7" r=".62"/>' +
      '<circle cx="13.8" cy="1.7" r=".62"/><circle cx="3.7" cy="3.6" r=".62"/>' +
      '<circle cx="6.7" cy="3.6" r=".62"/><circle cx="9.7" cy="3.6" r=".62"/>' +
      '<circle cx="12.5" cy="3.6" r=".62"/><circle cx="2.2" cy="5.4" r=".62"/>' +
      '<circle cx="5.2" cy="5.4" r=".62"/><circle cx="8.2" cy="5.4" r=".62"/>' +
      '<circle cx="11.2" cy="5.4" r=".62"/><circle cx="13.8" cy="5.4" r=".62"/>' +
      '<circle cx="3.7" cy="7.2" r=".62"/><circle cx="6.7" cy="7.2" r=".62"/>' +
      '<circle cx="9.7" cy="7.2" r=".62"/><circle cx="12.5" cy="7.2" r=".62"/>' +
      '<circle cx="2.2" cy="9.1" r=".62"/><circle cx="5.2" cy="9.1" r=".62"/>' +
      '<circle cx="8.2" cy="9.1" r=".62"/><circle cx="11.2" cy="9.1" r=".62"/>' +
      '<circle cx="13.8" cy="9.1" r=".62"/></g></svg>'
  };

  /* ---------- cart ---------------------------------------------------- */

  var Cart = {
    read: function () {
      try {
        var raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
        if (!Array.isArray(raw)) return [];
        // drop anything no longer in the catalogue, and anything quote-only
        // (no price) that should never have reached the cart
        return raw.filter(function (l) {
            return l && product(l.id) && product(l.id).price != null && l.qty > 0;
          })
          .map(function (l) { return { id: l.id, qty: Math.min(999, Math.max(1, Math.floor(l.qty))) }; });
      } catch (e) { return []; }
    },
    write: function (lines) {
      try { localStorage.setItem(CART_KEY, JSON.stringify(lines)); } catch (e) {}
      document.dispatchEvent(new CustomEvent("cart:change"));
    },
    add: function (id, qty) {
      var lines = Cart.read(), hit = lines.filter(function (l) { return l.id === id; })[0];
      if (hit) hit.qty = Math.min(999, hit.qty + (qty || 1));
      else lines.push({ id: id, qty: qty || 1 });
      Cart.write(lines);
    },
    setQty: function (id, qty) {
      var lines = Cart.read();
      if (qty <= 0) lines = lines.filter(function (l) { return l.id !== id; });
      else lines.forEach(function (l) { if (l.id === id) l.qty = Math.min(999, qty); });
      Cart.write(lines);
    },
    remove: function (id) { Cart.setQty(id, 0); },
    clear: function () { Cart.write([]); },
    count: function () { return Cart.read().reduce(function (n, l) { return n + l.qty; }, 0); },
    subtotal: function () {
      return Cart.read().reduce(function (n, l) { return n + product(l.id).price * l.qty; }, 0);
    }
  };

  /* ---------- toast ---------------------------------------------------- */

  var toastTimer;
  function toast(msg, link) {
    var node = $(".toast") || document.body.appendChild(el('<div class="toast" role="status" aria-live="polite"></div>'));
    node.innerHTML = esc(msg) + (link ? ' <a href="' + esc(link.href) + '">' + esc(link.label) + "</a>" : "");
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove("show"); }, 3400);
  }

  /* ---------- header / footer ------------------------------------------ */

  /* Must stay in step with slugify() in tools/build-static.py, which names
     the generated pages: lowercase, runs of anything else become one dash. */
  function slug(name) {
    return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  function collectionHref(c) { return slug(c.name) + ".html"; }
  function applicationHref(a) { return "actuators-for-" + slug(a.name) + ".html"; }

  function renderHeader() {
    var mount = $("#site-header");
    if (!mount) return;
    var here = param("c"), hereApp = param("a");
    var apps = window.APPLICATIONS || [];

    /* Two dropdowns, one per axis: the series you already know, or the machine
       you are building. Both land on the same catalogue page. */
    var seriesMenu = COLS.filter(function (c) { return !c.group; })
      .map(function (c) {
        var row = '<li><a href="' + collectionHref(c) + '">' + esc(c.name) +
          '<span class="sub-note">' + esc(c.tease) + "</span></a></li>";
        /* Indented beneath their family rather than listed flat beside it, so
           the menu still reads as five choices and not nine. */
        return row + COLS.filter(function (k) { return k.group === c.id && k.listed !== false; })
          .map(function (k) {
            return '<li class="menu-sub"><a href="' + collectionHref(k) + '">' +
              esc(k.name) + '<span class="sub-note">' + esc(k.tease) +
              "</span></a></li>";
          }).join("");
      }).join("");

    var appMenu = apps.map(function (a) {
      return '<li><a href="' + applicationHref(a) + '">' + esc(a.name) + "</a></li>";
    }).join("");

    var seriesActive = COLS.some(function (c) { return c.id === here; });
    var appActive = apps.some(function (a) { return a.id === hereApp; });

    mount.outerHTML =
      '<div class="announce">' +
        S.announce.map(function (a, i) {
          return '<span class="ann">' +
            (i ? '<span class="sep">|</span>' : "") + esc(a) + "</span>";
        }).join("") +
      "</div>" +
      '<header class="site-header">' +
        '<div class="header-bar">' +
          '<button class="icon-btn burger" type="button" data-open-drawer aria-label="Open menu">' + ICON.burger + '</button>' +
          '<a class="brand" href="index.html" aria-label="' + esc(S.brand) + '">' +
            '<img class="brand-logo" src="assets/img/logo.svg" width="436" height="100" alt="' +
              esc(S.brand) + '">' +
            "</a>" +
          '<ul class="nav">' +
            '<li><a class="nav-link" href="integrated-actuators.html"' + (seriesActive ? ' aria-current="page"' : "") +
              '>Product series' + ICON.chev + '</a><ul class="submenu">' + seriesMenu + '</ul></li>' +
            '<li><a class="nav-link" href="' + (apps[0] ? applicationHref(apps[0]) : "#") + '"' +
              (appActive ? ' aria-current="page"' : "") +
              '>Applications' + ICON.chev + '</a><ul class="submenu">' + appMenu + '</ul></li>' +
            '<li><a class="nav-link nav-tool" href="select.html"' +
              (document.body.getAttribute("data-page") === "select" ? ' aria-current="page"' : "") +
              ">Find by spec</a></li>" +
            /* Thirty-eight generated comparison pages reachable only from the
               sitemap are thirty-eight pages nobody reads. */
            '<li><a class="nav-link nav-tool" href="comparisons.html"' +
              (document.body.getAttribute("data-page") === "comparisons" ? ' aria-current="page"' : "") +
              ">Compare</a></li>" +
          '</ul>' +
          '<div class="header-tools">' +
            '<button class="icon-btn" type="button" data-toggle-search aria-label="Search products">' + ICON.search + '</button>' +
            '<a class="icon-btn" href="cart.html" aria-label="Cart">' + ICON.cart +
              '<span class="cart-count" data-cart-count data-empty="true">0</span></a>' +
          '</div>' +
        '</div>' +
        '<div class="header-search" id="header-search">' +
          '<form action="search.html" method="get" role="search">' +
            '<label class="sr" for="q-head">Search products</label>' +
            '<input class="field" id="q-head" name="q" type="search" placeholder="Search by model, torque, or category…" autocomplete="off">' +
            '<button class="btn" type="submit">Search</button>' +
          '</form>' +
        '</div>' +
      '</header>' +
      drawerMarkup();

    wireHeader();
    paintCartCount();
  }

  function drawerMarkup() {
    return '<div class="drawer" id="drawer">' +
      '<div class="drawer-scrim" data-close-drawer></div>' +
      '<nav class="drawer-panel" aria-label="Menu">' +
        '<button class="icon-btn close" type="button" data-close-drawer aria-label="Close menu">' + ICON.close + '</button>' +
        '<div class="drawer-group">Product series</div>' +
        COLS.map(function (c) { return '<a class="sub" href="' + collectionHref(c) + '">' + esc(c.name) + '</a>'; }).join("") +
        '<div class="drawer-group">Applications</div>' +
        (window.APPLICATIONS || []).map(function (a) {
          return '<a class="sub" href="' + applicationHref(a) + '">' + esc(a.name) + '</a>';
        }).join("") +
        '<div class="drawer-group">Store</div>' +
        '<a href="select.html">Find by spec</a>' +
        '<a href="comparisons.html">Comparisons</a>' +
        '<a href="search.html">Search</a><a href="cart.html">Cart</a>' +
        '<a href="contact.html">Contact us</a>' +
      '</nav></div>';
  }

  function wireHeader() {
    $$("[data-open-drawer]").forEach(function (b) {
      b.addEventListener("click", function () { $("#drawer").classList.add("open"); document.body.style.overflow = "hidden"; });
    });
    $$("[data-close-drawer]").forEach(function (b) {
      b.addEventListener("click", function () { $("#drawer").classList.remove("open"); document.body.style.overflow = ""; });
    });
    var sb = $("[data-toggle-search]");
    if (sb) sb.addEventListener("click", function () {
      var box = $("#header-search");
      box.classList.toggle("open");
      if (box.classList.contains("open")) $("#q-head").focus();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var d = $("#drawer");
      if (d && d.classList.contains("open")) { d.classList.remove("open"); document.body.style.overflow = ""; }
      var box = $("#header-search");
      if (box) box.classList.remove("open");
    });
  }

  function renderFooter() {
    var mount = $("#site-footer");
    if (!mount) return;
    var shopLinks = COLS.filter(function (c) { return c.listed !== false; }).map(function (c) {
      return '<li><a href="' + collectionHref(c) + '">' + esc(c.name) + '</a></li>';
    }).join("");

    mount.outerHTML =
      '<footer class="site-footer">' +
        '<div class="wrap footer-grid">' +
          '<div class="footer-about">' +
            '<a class="brand" href="index.html" aria-label="' + esc(S.brand) + '">' +
              '<img class="brand-logo" src="assets/img/logo.svg" width="436" height="100" alt="' +
                esc(S.brand) + '">' +
              "</a>" +
            '<p>Robotic actuators, sized and supported in the US.</p>' +
          '</div>' +
          '<div><h4>Shop</h4><ul>' + shopLinks + '</ul></div>' +
          '<div><h4>Help</h4><ul>' +
            '<li><a href="contact.html">Contact us</a></li>' +
            '<li><a href="index.html#faq">FAQ</a></li>' +
            '<li><a href="shipping-policy.html">Shipping policy</a></li>' +
            '<li><a href="refund-policy.html">Return policy</a></li>' +
            '<li><a href="mailto:' + esc(S.email) + '">' + esc(S.email) + '</a></li>' +
          '</ul></div>' +
          '<div class="news"><h4>Get updates</h4>' +
            '<p>New models and price changes, when there are some. Leave your email and we will let you know.</p>' +
            '<form data-newsletter novalidate>' +
              '<label class="sr" for="news-email">Email</label>' +
              '<input class="field" id="news-email" name="email" type="email" placeholder="you@company.com" required>' +
              '<button class="btn" type="submit">Subscribe</button>' +
            '</form>' +
            '<p class="note" data-newsletter-note>No spam, and we do not share your address.</p>' +
          '</div>' +
        '</div>' +
        '<div class="wrap footer-legal">' +
          '<span>&copy; ' + S.year + " " + esc(S.brand) + '</span>' +
          '<nav>' +
            '<a href="comparisons.html">Comparisons</a>' +
            '<a href="part-numbers.html">How to read a part number</a>' +
            '<a href="terms-of-service.html">Terms</a>' +
            '<a href="privacy-policy.html">Privacy</a>' +
            '<a href="track.html">Track an order</a>' +
            '<a href="contact.html">Contact information</a>' +
            '<a href="' + esc(S.linkedin) + '">LinkedIn</a>' +
          '</nav>' +
        '</div>' +
      '</footer>';

    /* Signups go through the same Formspree endpoint as everything else, tagged
       so they are filterable in the inbox rather than mixed in with enquiries. */
    var form = $("[data-newsletter]");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("#news-email");
      var note = $("[data-newsletter-note]");
      if (!input.value || input.value.indexOf("@") < 0) { toast("Enter a valid email address."); return; }

      var btn = $('button[type="submit"]', form);
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "…"; }

      var fd = new FormData();
      fd.append("_subject", "Newsletter signup — " + input.value);
      fd.append("email", input.value);
      fd.append("form", "newsletter");

      postForm(fd).then(function () {
        note.textContent = "Thanks — we have your address.";
        input.value = "";
        toast("Got your email.");
      }).catch(function (err) {
        /* Say it failed rather than let them think we have their address. */
        note.textContent = "That did not go through. Email " + S.email + " and we will note it down.";
        toast("That did not send.");
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = label; }
      });
    });
  }

  /* Freight is priced per order from SITE.shippingZones — the same table the
     worker holds, so the total shown here is the total Stripe charges. */
  var ZONE_KEY = "pi.zone.v1";

  function zones() { return S.shippingZones || []; }

  function zoneByCode(code) {
    var list = zones();
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    return list[0] || null;
  }

  function chosenZone() {
    var saved = null;
    try { saved = localStorage.getItem(ZONE_KEY); } catch (e) {}
    return zoneByCode(saved);
  }

  function setZone(code) {
    try { localStorage.setItem(ZONE_KEY, code); } catch (e) {}
  }

  /* The first band the subtotal has not outgrown. The last band carries
     "upTo": null and catches everything above. */
  function freight(z, subtotalDollars) {
    if (!z || !z.rates) return null;
    for (var i = 0; i < z.rates.length; i++) {
      var r = z.rates[i];
      if (r.upTo === null || subtotalDollars < r.upTo) return r.cost;
    }
    return z.rates[z.rates.length - 1].cost;
  }

  /* What it costs to reach the next cheaper band, so the cart can say how much
     more it takes rather than just quoting the fee. */
  function nextBand(z, subtotalDollars) {
    if (!z || !z.rates) return null;
    for (var i = 0; i < z.rates.length; i++) {
      var r = z.rates[i];
      if (r.upTo !== null && subtotalDollars < r.upTo) {
        var next = z.rates[i + 1];
        return next && next.cost < r.cost
          ? { spend: r.upTo - subtotalDollars, cost: next.cost }
          : null;
      }
    }
    return null;
  }

  /* Charged once per order, not per line. Read from SITE so the cart, the
     product page and the worker cannot drift apart - the worker decides the
     real figure, this only has to agree with it. */
  function handlingFee(lines) {
    var r = S.specialHandling;
    if (!r || !r.fee) return 0;
    var hit = (lines || Cart.read()).some(function (l) {
      var p = product(l.id);
      return p && r.series.indexOf(p.series) !== -1;
    });
    return hit ? r.fee : 0;
  }

  /* "RI or RO Series", named from the rule and not from the product on
     screen: the fee is triggered by either line, so an RO page that named
     only RO would describe a narrower condition than the one charged. */
  function handlingSeries() {
    var r = S.specialHandling;
    return (r ? r.series : []).map(function (s) {
      return s.replace(" Series", "");
    }).join(" or ") + " Series";
  }

  /* The subtotal at which freight stops being charged, read from the band
     table rather than written into the sentence that quotes it. Prose that
     repeats a threshold goes stale silently: the shipping page was still
     promising a flat $10 two revisions after the bands had moved, and nothing
     failed to say so. Returns null when no band is free, 0 when every band is.
   */
  function freeFrom(z) {
    if (!z || !z.rates) return null;
    for (var i = 0; i < z.rates.length; i++) {
      if (z.rates[i].cost === 0) return i ? z.rates[i - 1].upTo : 0;
    }
    return null;
  }

  function shippingLabel(z, subtotalDollars) {
    var f = freight(z, subtotalDollars);
    if (f === null) return "Quoted per order";
    return f === 0 ? "Included" : money(f);
  }

  /* Sends ids and quantities only. The worker prices them and hands back a
     Stripe URL; nothing here can influence what is charged. */
  function wirePayNow(root) {
    var btn = $("[data-pay-now]", root || document);
    if (!btn) return;
    var note = $("[data-pay-note]", root || document);
    btn.addEventListener("click", function () {
      var lines = Cart.read();
      if (!lines.length) return;
      var z = chosenZone();
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Opening checkout…";

      fetch(S.checkoutEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: lines, zone: z ? z.code : null })
      }).then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok || !d.url) throw new Error(d.error || "Checkout could not be started.");
          window.location.href = d.url;
        });
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = label;
        if (note) {
          note.innerHTML = "<strong>" + esc(err.message) + "</strong> " +
            'You can still <a href="checkout.html">send us the order</a> and we will ' +
            "reply with an invoice you can pay online.";
        }
      });
    });
  }

  function paintCartCount() {
    var n = Cart.count();
    $$("[data-cart-count]").forEach(function (node) {
      node.textContent = n;
      node.setAttribute("data-empty", n === 0 ? "true" : "false");
    });
  }

  /* ---------- product card ------------------------------------------- */

  /* The generated page, not the renderer: build-static.py writes one per
     product, and it ships the title, description and canonical in the HTML
     rather than waiting for JavaScript. product.html?id= still works for
     anyone holding an older link. */
  function productHref(p) { return encodeURIComponent(p.id) + ".html"; }

  /* Real product photography from the manufacturer, at most three per model,
     in two cuts of the same shots:
       products/          maker's logo painted out — used in listings,
                          where a wall of repeated manufacturer logos is noise
       products-branded/  untouched — used on the product page, where showing
                          it is a genuine factory part is the point
     ART.render stays as the fallback for anything with no photo. */
  var IMG_DIR = "assets/img/products/";
  var IMG_DIR_BRANDED = "assets/img/products-branded/";
  function photos(p) { return (p && p.images) || []; }
  function photo(p, i, alt, lazy, branded) {
    var src = photos(p)[i || 0];
    if (!src) return window.ART.render(p.art, p.size, { alt: alt || p.name });
    /* R100 KV90 and R60 KV115 were photographed after the logo-painting pass,
       so their unbranded cut was never made and every listing that held them
       showed a broken image instead of a motor. ART.render does not catch it:
       the model has photos, they just are not on disk. Fall back to the
       branded cut once - a visible maker's mark on one card is a far smaller
       fault than no picture - and clear the handler so a file missing from
       both directories fails quietly rather than looping. */
    var onerr = branded ? "" : ' onerror="this.onerror=null;this.src=\'' +
      IMG_DIR_BRANDED + esc(src) + '\'"';
    return '<img src="' + (branded ? IMG_DIR_BRANDED : IMG_DIR) + esc(src) +
      '"' + onerr + ' alt="' + esc(alt || p.name) + '"' +
      (lazy === false ? "" : ' loading="lazy" decoding="async"') + ">";
  }
  /* One representative photo per group. Applications overlap heavily — the
     exoskeleton and quadruped lists start with the same actuator — so prefer a
     member no earlier group has already shown. */
  function groupPhotoPicker() {
    var used = {};
    return function (items, alt) {
      var withPhoto = items.filter(function (x) { return photos(x).length; });
      var p = withPhoto.filter(function (x) { return !used[x.id]; })[0] || withPhoto[0];
      if (!p) return "";
      used[p.id] = true;
      return photo(p, 0, alt);
    };
  }

  /* Rated torque leads, then the other three on one line. A buyer comparing
     twenty models should never have to open twenty pages to see these. */
  function cardSpecs(p) {
    var t = torqueText(spec(p, CORE.torque));
    var rest = [
      spec(p, CORE.od) && "Ф" + spec(p, CORE.od) + " mm",
      spec(p, CORE.weight) && spec(p, CORE.weight) + " g",
      (function () { var r = ratioOrKv(p); return r.value && (r.value + (r.unit ? " " + r.unit : "")); })()
    ].filter(Boolean);
    if (!t.value && !rest.length) return '<p class="spec-pending">Specifications on request</p>';
    return '<div class="card-specs">' +
      (t.value
        ? '<div class="card-torque">' + esc(t.value) +
          "<span>" + esc(t.unit) + " rated</span></div>"
        : "") +
      (rest.length ? '<div class="card-dims">' + esc(rest.join(" · ")) + "</div>" : "") +
      "</div>";
  }

  function card(p, opts) {
    var q = quoteOnly(p);
    var comparable = opts && opts.compare && !!p.specs && Object.keys(p.specs).length > 0;
    var checked = comparable && Compare.read().indexOf(p.id) >= 0;
    return '<article class="card">' +
      '<div class="card-media">' +
        /* The flag belongs to the support, not to the goods — the motors are
           made in China, so anything implying US origin or US stock is off. */
        '<span class="badge-us">' + ICON.flag + "<span>US-based<br>team</span></span>" +
        /* No "Available" label — stock is not guaranteed, so claiming it on
           every card would be a promise we cannot keep. The quote-only badge
           stays, because that is about pricing, not availability. */
        (q ? '<span class="badge quote">Quote</span>' : "") +
        '<a href="' + productHref(p) + '" tabindex="-1" aria-hidden="true">' +
          photo(p, 0) + '</a></div>' +
      '<div class="card-body">' +
        '<div class="card-series">' + esc(p.series) + "</div>" +
        /* A listing card stands for the whole family, so it carries the group
           name. Search is a lookup: the reader typed something specific and
           needs to see which variant answered, so it asks for the exact name
           and two cards from one group stay telling apart. */
        '<h3 class="card-title"><a href="' + productHref(p) + '">' +
          esc(!(opts && opts.exact) && variants(p).length > 1 && p.variantGroupName
            ? p.variantGroupName : p.name) + '</a></h3>' +
        cardSpecs(p) +
        '<div class="card-price' + (q ? " is-quote" : "") + '">' +
          (q ? "Request a quote"
             : (!(opts && opts.exact) && variants(p).length > 1
                 ? "From " + money(p.price) : money(p.price))) + "</div>" +
        (q
          ? '<a class="btn btn-ghost" href="' + quoteHref(p) + '">Request a quote</a>'
          : '<button class="btn btn-ghost" type="button" data-add="' + esc(p.id) + '">Add to cart</button>') +
        (comparable
          ? '<label class="compare-check"><input type="checkbox" data-cmp="' + esc(p.id) + '"' +
            (checked ? " checked" : "") + ">Compare</label>"
          : "") +
      '</div></article>';
  }

  function wireAddButtons(root) {
    $$("[data-add]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var p = product(b.getAttribute("data-add"));
        if (!p) return;
        Cart.add(p.id, 1);
        toast(p.name + " added.", { href: "cart.html", label: "View cart" });
      });
    });
  }

  /* ---------- carousel rail ------------------------------------------- */

  function rail(items) {
    var wrap = el('<div class="rail-wrap">' +
      '<button class="rail-btn prev" type="button" aria-label="Scroll left">' + ICON.left + '</button>' +
      '<div class="rail">' + items.map(card).join("") + '</div>' +
      '<button class="rail-btn next" type="button" aria-label="Scroll right">' + ICON.right + '</button>' +
      '</div>');
    var track = $(".rail", wrap), prev = $(".prev", wrap), next = $(".next", wrap);
    function step() { return Math.max(240, track.clientWidth * 0.8); }
    prev.addEventListener("click", function () { track.scrollBy({ left: -step(), behavior: "smooth" }); });
    next.addEventListener("click", function () { track.scrollBy({ left: step(), behavior: "smooth" }); });
    function sync() {
      prev.hidden = track.scrollLeft < 8;
      next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    }
    track.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    setTimeout(sync, 0);
    return wrap;
  }

  /* ---------- page: home --------------------------------------------- */

  function pageHome() {
    /* Two ways in, stacked rather than side by side, and given different card
       shapes so the axes never read as one list shown twice: series cards carry
       a description and a model count, application cards are picture-led. */
    var pickCat = groupPhotoPicker();
    var cg = $("[data-cat-grid]");
    /* home: N says which collections get a card and in what order. Six of
       them, all the same shape: AK on its own because it is 23 of the 30
       integrated actuators, and AKE/AKH/AKA together because seven models
       across three series would otherwise be three nearly empty cards. */
    if (cg) cg.innerHTML = COLS.filter(function (c) { return c.home; })
      .sort(function (a, b) { return a.home - b.home; })
      .map(function (c) {
        var items = inCollection(c.id);
        var n = items.length;
        /* A collection can name the photo that stands for it; otherwise the
           picker takes the first member that has one. */
        var named = c.hero && items.filter(function (p) { return p.id === c.hero; })[0];
        return '<a class="cat-card" href="' + collectionHref(c) + '">' +
          '<span class="badge-us compact">' + ICON.flag + "<span>US-based team</span></span>" +
          '<div class="thumb">' +
            (named ? photo(named, 0, c.name) : pickCat(items, c.name)) + "</div>" +
          "<h3>" + esc(c.name) + "</h3><p>" + esc(c.blurb) + "</p>" +
          '<span class="more">' + n + " model" + (n === 1 ? "" : "s") + " &rarr;</span></a>";
      }).join("");

    var pickApp = groupPhotoPicker();
    var ag = $("[data-app-grid]");
    if (ag) ag.innerHTML = (window.APPLICATIONS || []).map(function (a) {
      return '<a class="app-card" href="' + applicationHref(a) + '">' +
        '<span class="badge-us compact">' + ICON.flag + "<span>US-based team</span></span>" +
        '<span class="thumb">' + pickApp(inApplication(a), a.name) + "</span>" +
        "<h4>" + esc(a.name) + "</h4>" +
        "<p>" + esc(a.blurb) + "</p></a>";
    }).join("");

    $$("[data-rail]").forEach(function (mount) {
      var id = mount.getAttribute("data-rail");
      var c = collection(id);
      var head = el('<div class="section-head"><div><div class="eyebrow">' + esc(c.tease) + '</div>' +
        "<h2>" + esc(c.name) + '</h2><p>' + esc(c.blurb) + '</p></div>' +
        '<a href="' + collectionHref(c) + '">All ' + inCollection(id).length + " models &rarr;</a></div>");
      mount.appendChild(head);
      mount.appendChild(rail(inCollection(id)));
    });

    $("[data-faq]").innerHTML = window.FAQ.map(function (f, i) {
      return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(f.q) + "</summary>" +
        '<div class="answer">' + esc(f.a) + "</div></details>";
    }).join("");

    /* Lead with the flagship rather than a drawing. Not lazy — it is the
       first thing on the page. */
    var star = product("ak80-9-v3-0-kv100-without-driver") || PRODUCTS[0];
    $("[data-hero-art]").innerHTML = photo(star, 0, star.name, false);
    $$("[data-sku-count]").forEach(function (n) { n.textContent = PRODUCTS.length; });

    wireAddButtons(document);
  }

  /* ---------- page: collection ---------------------------------------- */

  /* Price bands were the wrong axis: nobody picks an actuator by price bracket.
     These are the four numbers people actually filter on.

     Torque needs two scales. Gimbal motors run 0.08–3 N·m and integrated
     actuators 1.3–74, so one fixed set of bands would drop every gimbal into
     "Under 5" and filter nothing. Thresholds stay in N·m; only the labels
     change. */
  var TORQUE_SCALES = {
    nm: { unit: "N·m", bands: [
      { key: "t1", label: "Under 5", lo: 0,  hi: 5 },
      { key: "t2", label: "5 – 20",  lo: 5,  hi: 20 },
      { key: "t3", label: "20 – 50", lo: 20, hi: 50 },
      { key: "t4", label: "Over 50", lo: 50, hi: Infinity }
    ] },
    mnm: { unit: "mN·m", bands: [
      { key: "t1", label: "Under 100",   lo: 0,   hi: 0.1 },
      { key: "t2", label: "100 – 300",   lo: 0.1, hi: 0.3 },
      { key: "t3", label: "300 – 1000",  lo: 0.3, hi: 1 },
      { key: "t4", label: "Over 1000",   lo: 1,   hi: Infinity }
    ] }
  };
  function torqueScale(values) {
    var max = values.length ? Math.max.apply(null, values) : 0;
    return max > 0 && max <= 5 ? TORQUE_SCALES.mnm : TORQUE_SCALES.nm;
  }

  var WEIGHT_BANDS = [
    { key: "w1", label: "Under 300 g", lo: 0,   hi: 300 },
    { key: "w2", label: "300 – 800 g", lo: 300, hi: 800 },
    { key: "w3", label: "Over 800 g",  lo: 800, hi: Infinity }
  ];

  /* Ratios span 6:1 to 64:1. Nine individual chips is a wall of numbers, and
     the choice people actually make is "backdrivable or not", so band them. */
  var RATIO_BANDS = [
    { key: "g1", label: "Under 10:1",  lo: 0,  hi: 10 },
    { key: "g2", label: "10:1 – 20:1", lo: 10, hi: 20 },
    { key: "g3", label: "20:1 – 50:1", lo: 20, hi: 50 },
    { key: "g4", label: "Over 50:1",   lo: 50, hi: Infinity }
  ];

  /* Diameters run 25 to 115 across 31 distinct values, but any one collection
     has far fewer — 11 integrated, 8 gimbal, 14 frameless. Those are printed
     outright (see INLINE_OD_MAX); the ranges below are for select.html, where
     all 31 are pooled and a row of exact chips would bury everything else. */
  var OD_BANDS = [
    { key: "d1", label: "Under 40",  lo: 0,   hi: 40 },
    { key: "d2", label: "40 – 60",   lo: 40,  hi: 60 },
    { key: "d3", label: "60 – 80",   lo: 60,  hi: 80 },
    { key: "d4", label: "80 – 100",  lo: 80,  hi: 100 },
    { key: "d5", label: "Over 100",  lo: 100, hi: Infinity }
  ];

  /* Above this many distinct diameters the row stops being scannable and
     falls back to ranges plus a fold. Frameless, the widest collection,
     has 14. */
  var INLINE_OD_MAX = 14;

  /* A row whose only option is "All" filters nothing — don't render it.
     An option marked { fold: true } starts a collapsed tail: the chips after
     it live behind a toggle, so a row of 32 exact diameters does not bury the
     five ranges most people actually want. */
  function chipRow(label, name, opts) {
    if (opts.length < 2) return "";
    var out = "", folded = false;
    [{ k: "all", l: "All" }].concat(opts).forEach(function (o) {
      if (o.fold) {
        folded = true;
        out += '<button class="chip chip-more" type="button" data-fold-toggle ' +
          'aria-expanded="false">' + esc(o.l) + "</button>" +
          '<span class="chips-fold" data-fold hidden>';
        return;
      }
      out += '<button class="chip" type="button" data-f="' + name + '" data-v="' + esc(o.k) +
        '" aria-pressed="' + (o.k === "all") + '">' + esc(o.l) + "</button>";
    });
    if (folded) out += "</span>";
    return '<div class="filter-row"><span class="filter-label">' + esc(label) + "</span>" +
      '<div class="chips">' + out + "</div></div>";
  }

  /* Only offer the bands and values that actually occur in this set. */
  function filterMarkup(items) {
    var torques = [], ods = [], ratios = [];
    items.forEach(function (p) {
      var t = coreNum(p, "torque"); if (t != null) torques.push(t);
      var o = coreNum(p, "od");     if (o != null && ods.indexOf(o) < 0) ods.push(o);
      var r = num(spec(p, CORE.ratio)); if (r != null) ratios.push(r);
    });
    ods.sort(function (a, b) { return a - b; });
    var scale = torqueScale(torques);

    var html = "";
    if (torques.length) {
      html += chipRow("Rated torque (" + scale.unit + ")", "torque",
        scale.bands.filter(function (b) {
          return torques.some(function (t) { return t >= b.lo && t < b.hi; });
        }).map(function (b) { return { k: b.key, l: b.label }; }));
    }
    if (ods.length) {
      var odRanges = OD_BANDS.filter(function (b) {
        return ods.some(function (o) { return o >= b.lo && o < b.hi; });
      }).map(function (b) { return { k: b.key, l: b.label }; });
      /* One range covering everything is the same as "All" — skip the row. */
      var exact = ods.map(function (o) { return { k: String(o), l: "Ф" + o }; });
      /* Few enough to read at a glance: print them and drop the ranges. A
         reader sizing a bore is better served by "Ф89" than by "80 – 100",
         and showing both would double the row to say the same thing. */
      var odOpts = exact.length <= INLINE_OD_MAX
        ? exact
        : odRanges.length > 1
        ? odRanges.concat([{ fold: true, l: "Exact Ф (" + exact.length + ")" }]).concat(exact)
        : exact;
      html += chipRow("Outer dia. (mm)", "od", odOpts);
    }
    /* Gear ratio only exists on geared families — an empty filter on the
       direct-drive sets would just be noise. */
    if (ratios.length) {
      html += chipRow("Gear ratio", "ratio", RATIO_BANDS.filter(function (b) {
        return ratios.some(function (r) { return r >= b.lo && r < b.hi; });
      }).map(function (b) { return { k: b.key, l: b.label }; }));
    }
    html += chipRow("Weight", "weight", WEIGHT_BANDS.filter(function (b) {
      return items.some(function (p) {
        var w = coreNum(p, "weight");
        return w != null && w >= b.lo && w < b.hi;
      });
    }).map(function (b) { return { k: b.key, l: b.label }; }));
    /* Accessories and Underwater have no numbers to filter on, so every row
       above came back empty. Returning the reset row on its own would draw a
       blank band with an invisible button in it. */
    if (html) {
      /* Undoing four filters used to mean finding "All" in four rows. The button
         appears only once something is actually filtered. */
      html += '<div class="filter-row"><span class="filter-label"></span><div class="chips">' +
        '<button class="chip chip-reset" type="button" data-reset-filters hidden>' +
        "Clear filters</button></div></div>";
    }
    return { html: html, ods: ods, scale: scale };
  }

  function inBand(bands, key, v) {
    if (key === "all") return true;
    if (v == null) return false;
    var b = bands.filter(function (x) { return x.key === key; })[0];
    return b && v >= b.lo && v < b.hi;
  }

  /* picked.od is either "all", a band key ("d3"), or an exact value ("46.1"). */
  function odMatches(picked, v) {
    if (picked === "all") return true;
    if (v == null) return false;
    if (/^d[0-9]+$/.test(picked)) return inBand(OD_BANDS, picked, v);
    return String(v) === picked;
  }

  function matchesFilters(p, picked, scale) {
    var bands = (scale || TORQUE_SCALES.nm).bands;
    return inBand(bands, picked.torque, coreNum(p, "torque")) &&
           inBand(WEIGHT_BANDS, picked.weight, coreNum(p, "weight")) &&
           inBand(RATIO_BANDS, picked.ratio, num(spec(p, CORE.ratio))) &&
           odMatches(picked.od, coreNum(p, "od"));
  }

  function wireFilters(mount, picked, redraw, resetExtra) {
    if (!mount) return;
    var reset = $("[data-reset-filters]", mount);

    function sync() {
      if (reset) {
        reset.hidden = !Object.keys(picked).some(function (k) { return picked[k] !== "all"; });
      }
    }

    $$("[data-f]", mount).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-f");
        picked[name] = btn.getAttribute("data-v");
        $$('[data-f="' + name + '"]', mount).forEach(function (o) {
          o.setAttribute("aria-pressed", o.getAttribute("data-v") === picked[name]);
        });
        sync();
        redraw();
      });
    });

    $$("[data-fold-toggle]", mount).forEach(function (btn) {
      var tail = btn.nextElementSibling;
      function open(v) {
        tail.hidden = !v;
        btn.setAttribute("aria-expanded", String(v));
      }
      btn.addEventListener("click", function () { open(tail.hidden); });
      /* A choice hidden inside a closed fold looks like no choice at all. */
      if (tail && $('[aria-pressed="true"]', tail)) open(true);
    });

    if (reset) reset.addEventListener("click", function () {
      /* Mutate in place: the click handlers above closed over this object. */
      Object.keys(picked).forEach(function (k) { picked[k] = "all"; });
      $$("[data-f]", mount).forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-v") === "all");
      });
      if (resetExtra) resetExtra();
      sync();
      redraw();
    });

    sync();
  }

  /* Real links, not buttons: the whole point of splitting humanoid work by
     joint is that "knee joint actuator" is something people search for, and a
     JS-only control is not a destination a crawler can reach. */
  function renderJointNav(app, active) {
    var mount = $("[data-joints]");
    if (!mount) return;
    if (!app || !app.joints || !app.joints.length) { mount.innerHTML = ""; return; }

    var base = applicationHref(app);
    var groups = [];
    app.joints.forEach(function (j) {
      var g = groups.filter(function (x) { return x.name === j.group; })[0];
      if (!g) { g = { name: j.group, joints: [] }; groups.push(g); }
      g.joints.push(j);
    });

    mount.innerHTML = '<nav class="joint-nav" aria-label="Joint">' +
      '<a class="chip" href="' + base + '"' + (active ? "" : ' aria-current="page"') +
        ">All joints</a>" +
      groups.map(function (g) {
        return '<span class="joint-group">' + esc(g.name) + "</span>" +
          g.joints.map(function (j) {
            var on = active && active.id === j.id;
            return '<a class="chip" href="' + base + "&j=" + encodeURIComponent(j.id) + '"' +
              (on ? ' aria-current="page"' : "") + ">" + esc(j.name) + "</a>";
          }).join("");
      }).join("") + "</nav>";
  }

  function pageCollection() {
    var app = application(param("a"));
    var c = app ? null : (collection(param("c")) || COLS[0]);
    /* A joint narrows the application set. It is a view, not a sub-collection:
       the same actuator legitimately appears under several joints. */
    var joint = app && app.joints
      ? app.joints.filter(function (j) { return j.id === param("j"); })[0]
      : null;
    var items = app
      ? (joint ? joint.products.map(product).filter(Boolean) : inApplication(app))
      : inCollection(c.id);
    var title = joint ? joint.name + " joint actuators" : (app ? app.name : c.name);
    var blurb = joint ? joint.note : (app ? app.blurb : c.long);

    if (!window.ROUTE) document.title = title + " — " + S.brand;
    if (joint) canonical(app.id + "-" + joint.id + "-joint-actuators.html");
    $("[data-col-name]").textContent = title;
    $("[data-col-blurb]").textContent = blurb;
    if (joint) {
      $("[data-crumb]").innerHTML = '<a href="' + applicationHref(app) + '">' + esc(app.name) +
        "</a><span>/</span>" + esc(joint.name);
    } else {
      $("[data-crumb]").textContent = title;
    }
    renderJointNav(app, joint);

    /* A parent collection is a choice between its children, not a list of
       everything beneath it: AKE, AKH and AKA differ by what they are for, and
       grouping their seven motors by outer diameter interleaves the three so
       that the distinction is the one thing the page fails to show. */
    var kids = c && c.children
      ? c.children.map(collection).filter(Boolean)
      : [];
    if (kids.length) {
      var g = $("[data-grid]");
      if (g) {
        /* Same picker the home page uses: it hands each card a different
           member's photo so three cards are not the same motor three times. */
        var pickKid = groupPhotoPicker();
        g.className = "cat-grid";
        g.innerHTML = kids.map(function (k) {
          var kit = inCollection(k.id), kn = kit.length;
          return '<a class="cat-card" href="' + collectionHref(k) + '">' +
            '<span class="badge-us compact">' + ICON.flag + "<span>US-based team</span></span>" +
            '<div class="thumb">' + pickKid(kit, k.name) + "</div>" +
            "<h3>" + esc(k.name) + "</h3><p>" + esc(k.blurb) + "</p>" +
            '<span class="more">' + kn + " model" + (kn === 1 ? "" : "s") + " &rarr;</span></a>";
        }).join("");
      }
      /* Nothing on the page to filter, sort or count. */
      [".filters", ".collection-bar"].forEach(function (sel) {
        var el = document.querySelector(sel);
        if (el) el.hidden = true;
      });
      return;
    }

    /* Every joint note is scale-dependent, so state the assumed machine size
       once rather than repeating the caveat in all seven. */
    var scale = $("[data-joint-scale]");
    if (scale) {
      scale.textContent = joint && app.jointScale ? app.jointScale : "";
      scale.hidden = !(joint && app.jointScale);
    }

    var torques = items.map(function (p) { return coreNum(p, "torque"); })
                       .filter(function (v) { return v != null; });
    var built = filterMarkup(items);
    var ods = built.ods;

    /* The live count already sits beside this, so give only the span it does
       not cover — repeating "N models" in both was pure duplication. */
    var range = $("[data-col-range]");
    if (range) {
      range.textContent = torques.length
        ? Math.min.apply(null, torques) + " to " + Math.max.apply(null, torques) + " N·m rated torque"
        : "";
    }

    var grid = $("[data-grid]");
    var mount = $("[data-filters]");
    var sort = $("[data-sort]");
    var picked = { torque: "all", od: "all", weight: "all", ratio: "all" };

    if (mount) mount.innerHTML = built.html;

    function keep(p) { return matchesFilters(p, picked, built.scale); }

    /* Products with no value for the sort key go last rather than sorting as 0. */
    function byNum(get, dir) {
      return function (a, b) {
        var x = get(a), y = get(b);
        if (x == null && y == null) return a.name.localeCompare(b.name);
        if (x == null) return 1;
        if (y == null) return -1;
        return dir * (x - y);
      };
    }
    var SORTS = {
      "od-asc":      byNum(function (p) { return coreNum(p, "od"); }, 1),
      "torque-asc":  byNum(function (p) { return coreNum(p, "torque"); }, 1),
      "torque-desc": byNum(function (p) { return coreNum(p, "torque"); }, -1),
      "weight-asc":  byNum(function (p) { return coreNum(p, "weight"); }, 1),
      "price-asc":   byNum(function (p) { return p.price; }, 1),
      "price-desc":  byNum(function (p) { return p.price; }, -1)
    };

    /* A diameter heading earns a row of its own when it collects several
       models under it - "Ф98 mm" over the four AK80/AK10 parts says something.
       Where every model is a different diameter, as the whole AKE series is,
       each group holds one card in a four-column grid and the page turns into
       one model per row with three quarters of every row empty. */
    function groupsEarnTheirKeep(view) {
      var seen = {}, most = 0;
      view.forEach(function (p) {
        var o = coreNum(p, "od");
        var k = o == null ? "other" : String(o);
        seen[k] = (seen[k] || 0) + 1;
        if (seen[k] > most) { most = seen[k]; }
      });
      return most > 1;
    }

    function draw() {
      var view = items.filter(keep);
      var mode = sort ? sort.value : "od-asc";
      if (SORTS[mode]) view = view.slice().sort(SORTS[mode]);

      if (!view.length) {
        grid.innerHTML = '<p class="muted">Nothing matches those filters. ' +
          '<button class="link-btn" type="button" data-reset>Clear filters</button></p>';
      } else if (mode === "od-asc" && ods.length && groupsEarnTheirKeep(view)) {
        /* Grouping only makes sense while the list is ordered by diameter;
           any other sort would have the rules cutting across the order. */
        var html = "", last = null;
        view.forEach(function (p) {
          var o = coreNum(p, "od");
          var head = o == null ? "Other" : "Ф" + o + " mm";
          if (head !== last) {
            if (last !== null) html += "</div>";
            html += '<div class="od-group"><b>' + esc(head) + "</b></div><div class=\"product-grid\">";
            last = head;
          }
          html += card(p, { compare: true });
        });
        grid.innerHTML = html + (last !== null ? "</div>" : "");
      } else {
        grid.innerHTML = '<div class="product-grid">' +
          view.map(function (p) { return card(p, { compare: true }); }).join("") + "</div>";
      }

      $("[data-col-count]").textContent = view.length + (view.length === 1 ? " model" : " models");
      wireAddButtons(grid);
      wireCompare(grid);
      var reset = $("[data-reset]", grid);
      if (reset) reset.addEventListener("click", function () {
        /* Mutate in place: wireFilters closed over this exact object. */
        Object.keys(picked).forEach(function (k) { picked[k] = "all"; });
        if (mount) $$("[data-f]", mount).forEach(function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-v") === "all");
        });
        draw();
      });
    }

    wireFilters(mount, picked, draw);
    if (sort) sort.addEventListener("change", draw);
    draw();
    paintCompareBar();

    var sib = $("[data-siblings]");
    if (sib) sib.innerHTML = COLS.filter(function (x) { return !c || x.id !== c.id; }).map(function (x) {
      return '<a class="chip" href="' + collectionHref(x) + '">' + esc(x.name) + "</a>";
    }).join("");
  }

  /* ---------- compare selection --------------------------------------- */

  function wireCompare(root) {
    $$("[data-cmp]", root).forEach(function (box) {
      box.addEventListener("change", function () {
        var ids = Compare.toggle(box.getAttribute("data-cmp"), box.checked);
        if (box.checked && ids.indexOf(box.getAttribute("data-cmp")) < 0) {
          box.checked = false;
          toast("Compare up to four models at a time.");
        }
        paintCompareBar();
      });
    });
  }

  function paintCompareBar() {
    var bar = $("[data-compare-bar]");
    if (!bar) return;
    var ids = Compare.read();
    bar.hidden = ids.length < 1;
    var count = $(".count", bar);
    if (count) count.textContent = ids.length + " selected";
    var go = $("[data-compare-go]", bar);
    if (go) go.disabled = ids.length < 2;
  }

  /* ---------- page: product ------------------------------------------- */

  /* The four selection parameters, given the weight they deserve. Anything
     with no value at all is dropped rather than rendered as an em dash. */
  /* Each variant keeps its own page, price and cart line — the switch is a
     link, not state, so a shared or bookmarked URL is unambiguous about which
     one was priced. */
  function variantSwitch(p) {
    var vs = variants(p);
    if (vs.length < 2) return "";
    return '<div class="variant-row">' +
      '<span class="variant-label">' + esc(p.variantAxis || "Options") + "</span>" +
      vs.map(function (v) {
        var on = v.id === p.id;
        return '<a class="chip" href="' + productHref(v) + '"' +
          (on ? ' aria-current="page"' : "") + ">" + esc(v.variantLabel || v.name) +
          ' <span class="variant-price">' + money(v.price) + "</span></a>";
      }).join("") + "</div>";
  }

  /* Which lead termination to buy, answered on the page instead of by email.

     Three RI-PH families ship a welded and a connector version at one price,
     and all the catalogue said was "This is the welded leads configuration",
     which settles nothing. Two questions get asked instead, and both were
     asked mid-order by a customer who had already paid: can the connector
     version be soldered to directly, and nobody thinks about the height
     until the actuator is drawn.

     Both millimetre figures are read from the two products' own specs rather
     than written here, because the gap is not a constant - the RI75 pair
     differ by 2.2 mm where the RI85 pair differ by 0.5 mm. */
  function leadTerminationNote(p) {
    var mine = p.specs && p.specs["Lead Termination"];
    if (!mine) return "";
    var other = variants(p).filter(function (v) {
      return v.id !== p.id && v.specs &&
        v.specs["Lead Termination"] && v.specs["Lead Termination"] !== mine;
    })[0];
    var h = parseFloat(p.specs["Height (mm)"]);
    var ho = other ? parseFloat(other.specs["Height (mm)"]) : NaN;
    var gap = "";
    if (isFinite(h) && isFinite(ho) && h !== ho) {
      gap = " It is " + Math.abs(ho - h).toFixed(1).replace(/\.0$/, "") + " mm " +
        (h < ho ? "shorter" : "taller") + " than the " +
        other.specs["Lead Termination"].toLowerCase() + " version, " +
        h + " mm against " + ho + " mm.";
    }
    var lead = /weld/i.test(mine)
      ? "The seven sensor nets end in bare pads on the board, so you run your " +
        "own wire in whatever gauge and length the build needs."
      : "The seven sensor nets come out on a fitted header and a plug-in " +
        "harness, so there is nothing to solder on that side. If you would " +
        "rather run your own sensor wire, buy the welded version — the " +
        "header sits on those pads.";
    return '<div class="addon"><div>' +
      '<span class="addon-label">Which version is this?</span>' +
      esc(lead + gap + " The three motor phase pads are bare on both versions, " +
          "so you solder those yourself either way.") + "</div></div>" +
      (p.variantFigure
        ? '<figure class="variant-figure">' +
            '<a href="assets/img/' + esc(p.variantFigure) + '" target="_blank" rel="noopener">' +
            '<img src="assets/img/' + esc(p.variantFigure) + '" alt="' + esc('RI85-PH KV85, the two versions compared: welded, AJD01010029, J1 pads bare, 31.5 mm; and connector, AJD01010032, seven-pin J1 header fitted with a 200 mm harness, 32 mm. The harness pin-out is shown below them, and the three motor phase pads are bare on both.') +
            '" loading="lazy" width="1500" height="1082"></a>' +
            "<figcaption>" + esc('The two versions side by side. Open the image to read the pin-out.') + "</figcaption></figure>"
        : "");
  }

  /* Answers the objection the price raises on its own, where it is raised.

     Our number is landed: duty, tariffs and clearance are inside it. A factory
     or marketplace listing of the same part is not, so ours reads dearer to
     anyone comparing stickers - and against the US competition it is not: the
     AK80-64 is $1,109 here against $1,197 at the nearest one.

     It names no rate on purpose. US duty on these motors runs a few points MFN
     plus a Section 301 add-on that sources put anywhere between fifteen and
     twenty-five points, and USTR has exclusions covering some 8501.31 DC
     motors running to January 2027 - so the true figure for a given part
     number might be any of those, or nothing at all. A wrong tariff number on
     a product page is a statement about US customs that a procurement engineer
     can check, so this says only what holds whatever the rate: there is duty,
     there is clearance, and both land on the buyer afterwards.

     The last sentence is the one with evidence behind it. A customer's cheaper
     marketplace order for these very parts was cancelled outright in November
     2026, and he paid us more to actually receive them. */
  function landedCostNote(p) {
    if (quoteOnly(p)) return "";
    return '<div class="addon"><div>' +
      '<span class="addon-label">What the price includes</span>' +
      esc('Our price is delivered duty paid. Import the same part yourself and you clear customs, pay duty and tariffs, and settle a carrier brokerage fee after the goods have shipped. The cheaper listing is only cheaper if it ships.') + "</div></div>";
  }

  /* The manufacturer's product film.

     preload="none" with a poster, so the page costs one still image and the
     video itself is only fetched when somebody presses play. Without that a
     product page would pull close to a megabyte on load and become the
     heaviest thing on the site by an order of magnitude, to show a clip most
     readers never start.

     playsinline keeps it in the page on iOS rather than throwing it into the
     system player full screen, which loses the page behind it. */
  function videoBlock(p) {
    var v = p.video;
    if (!v || !v.v) return "";
    return '<div class="pdp-video"><video controls preload="none" playsinline' +
      (v.p ? ' poster="assets/img/video-poster/' + esc(v.p) + '"' : "") +
      '><source src="assets/video/' + esc(v.v) + '" type="video/mp4">' +
      "Your browser cannot play this video.</video>" +
      '<p class="note">Manufacturer’s film of the ' + esc(p.variantGroupName || p.name) + ".</p></div>";
  }

  /* The manufacturer's drawings, which we were sending people elsewhere for.

     A dimensioned drawing is the first thing a mechanical engineer asks for
     and the last thing these pages carried: anyone sizing a bracket had to
     leave and find the manufacturer's own page. The wiring diagram answers what the
     specification table only hints at, and the cogging-torque plot is the one
     number a direct-drive buyer cannot infer from the others.

     Folded shut beside the specification table: the page is already long, and
     this is reference material rather than something to scroll past. Rendered
     here and in build-static.py both, because app.js overwrites [data-pdp]
     and a crawler never runs it. */
  function techFigures(p) {
    var figs = p.tech || [];
    if (!figs.length) return "";
    return '<details class="spec-all tech-figs"><summary>Drawings and curves</summary>' +
      '<div class="tech-grid">' +
      figs.map(function (d) {
        return '<figure><a href="assets/img/tech/' + esc(d.f) + '" target="_blank" rel="noopener">' +
          '<img src="assets/img/tech/' + esc(d.f) + '" alt="' + esc(p.name + ", " + d.t.toLowerCase()) +
          '" loading="lazy"></a><figcaption>' + esc(d.t) + "</figcaption></figure>";
      }).join("") +
      '</div><p class="note">Published by the manufacturer. Dimensions are in millimetres.</p></details>';
  }

  /* Every competitor puts the CAD model behind a sign-up form. The buyer
     already told us what they want by opening the page, so the files are
     just here, with their size, because a 3 MB zip on a phone is a
     different decision from a 100 KB drawing. */
  function downloadBlock(p) {
    var files = p.downloads || [];
    if (!files.length) return "";
    return '<details class="spec-all downloads"><summary>CAD and documentation</summary>' +
      '<ul class="dl-list">' +
      files.map(function (d) {
        var kind = d.f.split(".").pop().toUpperCase();
        return '<li><a href="assets/downloads/' + esc(d.f) + '" download>' + esc(d.t) +
          '</a><span class="dl-meta">' + esc(kind) + " \u00b7 " + esc(d.s) + "</span></li>";
      }).join("") +
      '</ul><p class="note">Published by the manufacturer. No sign-up and no form.</p></details>';
  }

  /* Pendulum tells the customer to consult a compatibility table. We already
     know which motor they are looking at, so answer the question instead. */
  function driverBoardLine(p) {
    if (!p.driverBoard) return "";
    var b = product(p.driverBoard);
    if (!b) return "";
    /* If this motor has a with-driver version, that version is the answer and
       it costs less than this one plus the loose board - AK80-9 is $112.00 to
       step up and $145.49 to add the board. Offering both, with the board sat
       directly under Add to cart, sent people down the dearer path for the
       same outcome and charged them for the privilege of assembling it. */
    /* Usually that version is a sibling in the same variant group. Where
       the maker has moved a model to V3.0 it is a separate product instead -
       they build only V3.0 now, it carries the driver board, and it sells for
       what the old with-driver configuration did. fittedAlternative names it,
       so the arithmetic below still finds the cheaper assembled answer rather
       than quietly selling the loose board at $27 more. */
    var fitted = variants(p).filter(function (v) {
      return v.id !== p.id && /with\s+driver/i.test(v.variantLabel || v.name || "");
    })[0] || (p.fittedAlternative ? product(p.fittedAlternative) : null);
    if (fitted && p.price != null && fitted.price != null && b.price != null &&
        fitted.price - p.price < b.price) {
      var step = fitted.price - p.price;
      /* A sibling variant is "with driver"; a V3.0 successor has a name of its
         own and is worth saying, because it is not the same actuator with a
         board bolted on - it is the revision still in production. */
      var sup = fitted.id === p.fittedAlternative;
      return '<div class="addon"><div>' +
        '<span class="addon-label">Need the driver?</span>' +
        esc((sup ? "The " + fitted.name : "With driver") + " is " + money(step) +
            " more than this one and comes assembled " + "—" + " " +
            money(b.price - step) + " less than fitting the board yourself" +
            (sup ? ", and it is the version still in production" : "") + ".") +
        "</div>" +
        '<a class="btn btn-ghost" href="' + productHref(fitted) + '">' +
          (sup ? "See the V3.0" : "See with driver") + "</a></div>";
    }
    return '<div class="addon"><div><span class="addon-label">Matching driver board</span>' +
      '<a href="' + productHref(b) + '">' + esc(b.name) + "</a> " +
      '<span class="addon-price">' + money(b.price) + "</span></div>" +
      /* Named, not just "Add". Beside the product's own "Add to cart" a bare
         "Add" reads as a second helping of the actuator, and the board is a
         separate part the motor does not run without. */
      '<button class="btn btn-ghost" type="button" data-add="' + esc(b.id) +
        '">Add driver board</button></div>';
  }

  function specTiles(p) {
    var t = torqueText(spec(p, CORE.torque));
    var tiles = [
      { v: t.value,              u: t.unit, l: "Rated torque" },
      { v: spec(p, CORE.od),     u: "mm",   l: "Outer diameter" },
      { v: spec(p, CORE.weight), u: "g",    l: "Weight" },
      (function () { var r = ratioOrKv(p); return { v: r.value, u: r.unit, l: r.label }; })()
    ].filter(function (x) { return x.v; });
    if (!tiles.length) return "";
    return '<div class="spec-tiles">' + tiles.map(function (t) {
      return '<div class="spec-tile"><b>' + esc(t.v) +
        (t.u ? " <em>" + esc(t.u) + "</em>" : "") + "</b>" +
        "<span>" + esc(t.l) + "</span></div>";
    }).join("") + "</div>";
  }

  function pageProduct() {
    var p = product(param("id"));
    if (!p) {
      $("[data-pdp]").innerHTML = '<div class="empty-state"><h2>Product not found</h2>' +
        '<p>That model is not in the catalogue.</p><a class="btn" href="index.html">Back to store</a></div>';
      return;
    }
    var c = collection(p.collection);
    if (!window.ROUTE) document.title = p.name + " — " + S.brand;
    canonical(p.id + ".html");

    /* At most three photos per model, so the thumb strip only appears when
       there is actually more than one view to switch between. */
    var views = photos(p);

    $("[data-pdp]").innerHTML =
      '<div class="pdp-media">' +
        /* Outside [data-main] on purpose — switching thumbnails replaces that
           element's contents, which would take the badge with it. */
        '<span class="badge-us">' + ICON.flag + "<span>US-based<br>team</span></span>" +
        '<div class="pdp-main" data-main>' + photo(p, 0, p.name, false, true) + "</div>" +
        (views.length > 1
          ? '<button class="shot-btn prev" type="button" data-shot="-1" ' +
              'aria-label="Previous photo">' + ICON.left + "</button>" +
            '<button class="shot-btn next" type="button" data-shot="1" ' +
              'aria-label="Next photo">' + ICON.right + "</button>"
          : "") +
        (views.length > 1
          ? '<div class="pdp-thumbs" data-thumbs>' +
            views.map(function (_v, i) {
              return '<button type="button" data-view="' + i + '" aria-pressed="' + (i === 0) +
                '" aria-label="View ' + (i + 1) + '">' + photo(p, i, "", true, true) + "</button>";
            }).join("") +
            "</div>"
          : "") +
        videoBlock(p) +
      "</div>" +
      "<div>" +
        '<div class="crumbs"><a href="index.html">Store</a><span>/</span>' +
          '<a href="' + collectionHref(c) + '">' + esc(c.name) + "</a><span>/</span>" + esc(p.name) + "</div>" +
        '<div class="pdp-brand"><span>' + esc(p.series) + "</span></div>" +
        "<h1>" + esc(p.name) + "</h1>" +
        /* The model's own figures ahead of the series paragraph, where there
           is one. Fifty-six products had no description but their series',
           so a reader comparing the GL80 KV60 with the KV30 was given the
           same four sentences on both pages and the difference only in a
           table. */
        (p.fit ? '<p class="muted">' + esc(p.fit) + "</p>" : "") +
        '<p class="muted">' + esc(p.blurb) + "</p>" +
        (quoteOnly(p)
          ? '<div class="price is-quote">Price on request</div>' +
            '<div class="stock quote"><i></i>Quoted per order — reply within 2 business days</div>' +
            '<div class="buy"><a class="btn btn-accent" href="' + quoteHref(p) + '">Request a quote</a></div>' +
            '<p class="muted" style="font-size:13px">' + esc(p.brand) +
              ' prices this line per order rather than publishing a list price. Send the model and quantity and we will come back with a firm number.</p>'
          : variantSwitch(p) + '<div class="price">' + money(p.price) + "</div>" +
            /* Above Add to cart, not under it. A $250 fee on a $48 motor
               found at checkout reads as a bait; read here it is a
               condition the buyer can price before adding. */
            (S.specialHandling &&
             S.specialHandling.series.indexOf(p.series) !== -1
              ? '<p class="notice"><strong>' + money(S.specialHandling.fee) +
                ' ' + esc(S.specialHandling.label.toLowerCase()) +
                ' per order.</strong> This applies once to an order ' +
                'containing any ' + esc(handlingSeries()) + ' motor, ' +
                'however many ' +
                'you buy.</p>'
              : "") +
            '<div class="buy">' +
              '<div class="qty">' +
                '<button type="button" data-step="-1" aria-label="Decrease quantity">&minus;</button>' +
                '<input type="number" value="1" min="1" max="999" data-qty aria-label="Quantity">' +
                '<button type="button" data-step="1" aria-label="Increase quantity">+</button>' +
              "</div>" +
              '<button class="btn btn-accent" type="button" data-add-pdp>Add to cart</button>' +
            "</div>" +
            '<p class="muted" style="font-size:13px">Check out from the cart by card, US bank ' +
              'transfer, Apple Pay or Google Pay. Import duty on US orders is on us. ' +
              'Freight is charged once per order, not per item, and ' +
              (freeFrom(chosenZone())
                ? '<strong>shipping is free on orders of ' +
                  money(freeFrom(chosenZone())) + ' or more</strong> — '
                : "") +
              '<a href="shipping-policy.html">see the rates</a>. ' +
              (S.selfServeMax
                ? "Volume pricing on orders over " + money(S.selfServeMax) +
                  ' — <a href="' + quoteHref(p) + '">request a quote</a>.'
                : "") + "</p>") +
        landedCostNote(p) +
        driverBoardLine(p) +
        leadTerminationNote(p) +
        specTiles(p) +
        (Object.keys(p.specs).length
          ? '<details class="spec-all"><summary>Full technical specifications</summary>' +
              '<table class="spec-table"><caption class="sr">Specifications</caption><tbody>' +
              Object.keys(p.specs).map(function (k) {
                return "<tr><th scope=\"row\">" + esc(k) + "</th><td>" + esc(p.specs[k]) + "</td></tr>";
              }).join("") +
              "</tbody></table></details>"
          : '<div class="notice" style="margin-top:22px">Full specifications for this model are supplied ' +
            'with the quote, or on request — we have not published them here rather than reproduce numbers we ' +
            'have not verified against the current datasheet.</div>') +
        techFigures(p) +
        downloadBlock(p) +
      "</div>";

    var main = $("[data-main]");
    var shot = 0;
    /* One path for both controls, so the pressed thumbnail follows the arrows
       as well as itself. The index wraps: at the last view, next returns to
       the first rather than doing nothing. */
    function show(i) {
      var n = views.length;
      shot = ((i % n) + n) % n;
      main.innerHTML = photo(p, shot, p.name, false, true);
      $$("[data-view]").forEach(function (b) {
        b.setAttribute("aria-pressed", Number(b.getAttribute("data-view")) === shot);
      });
    }
    $$("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        show(Number(btn.getAttribute("data-view")));
      });
    });
    $$("[data-shot]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        show(shot + Number(btn.getAttribute("data-shot")));
      });
    });

    var qty = $("[data-qty]");
    if (qty) {
      $$("[data-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var next = (Number(qty.value) || 1) + Number(btn.getAttribute("data-step"));
          qty.value = Math.min(999, Math.max(1, next));
        });
      });
      $("[data-add-pdp]").addEventListener("click", function () {
        var n = Math.min(999, Math.max(1, Math.floor(Number(qty.value) || 1)));
        Cart.add(p.id, n);
        toast(n + " × " + p.name + " added.", { href: "cart.html", label: "View cart" });
      });
      /* The driver-board add button renders inside the pdp, after the global
         pass over the document has already run. */
      wireAddButtons($("[data-pdp]"));
    }

    var related = inCollection(p.collection).filter(function (x) { return x.id !== p.id; });
    if (related.length < 4) {
      related = related.concat(collapseVariants(PRODUCTS).filter(function (x) {
        return x.collection !== p.collection && related.indexOf(x) < 0;
      }).slice(0, 8));
    }
    var mount = $("[data-related]");
    mount.appendChild(el('<div class="section-head"><div><h2>Others reach for these</h2>' +
      '<p>Parts commonly ordered alongside the ' + esc(p.name) + ".</p></div></div>"));
    mount.appendChild(rail(related.slice(0, 10)));
    wireAddButtons(mount);
  }

  /* ---------- page: cart ---------------------------------------------- */

  function pageCart() {
    function draw() {
      var lines = Cart.read();
      var host = $("[data-cart]");
      if (!lines.length) {
        host.innerHTML = '<div class="empty-state"><h2>Your cart is empty</h2>' +
          "<p>Nothing here yet. Browse the catalogue and add what your build needs.</p>" +
          '<a class="btn" href="index.html">Browse components</a></div>';
        return;
      }
      host.innerHTML =
        '<div class="cart-layout"><div>' +
          lines.map(function (l) {
            var p = product(l.id);
            return '<div class="line-item">' +
              '<div class="li-media">' + photo(p, 0) + "</div>" +
              "<div><div class=\"li-title\"><a href=\"" + productHref(p) + "\">" + esc(p.name) + "</a></div>" +
                '<div class="li-meta">' + esc(collection(p.collection).name) + " &middot; " + money(p.price) + " each</div></div>" +
              '<div class="li-right">' +
                '<div class="qty"><button type="button" data-dec="' + esc(p.id) + '" aria-label="Decrease">&minus;</button>' +
                  '<input type="number" value="' + l.qty + '" min="1" max="999" data-line="' + esc(p.id) + '" aria-label="Quantity for ' + esc(p.name) + '">' +
                  '<button type="button" data-inc="' + esc(p.id) + '" aria-label="Increase">+</button></div>' +
                '<div class="li-price">' + money(p.price * l.qty) + "</div>" +
                '<button class="link-btn" type="button" data-rm="' + esc(p.id) + '">Remove</button>' +
              "</div></div>";
          }).join("") +
          '<p style="padding-top:18px"><button class="link-btn" type="button" data-clear>Empty cart</button></p>' +
        "</div>" + summaryMarkup(true) + "</div>";

      $$("[data-inc]").forEach(function (b) { b.addEventListener("click", function () { bump(b.getAttribute("data-inc"), 1); }); });
      $$("[data-dec]").forEach(function (b) { b.addEventListener("click", function () { bump(b.getAttribute("data-dec"), -1); }); });
      $$("[data-rm]").forEach(function (b) { b.addEventListener("click", function () { Cart.remove(b.getAttribute("data-rm")); draw(); }); });
      $$("[data-line]").forEach(function (input) {
        input.addEventListener("change", function () {
          Cart.setQty(input.getAttribute("data-line"), Math.floor(Number(input.value) || 0));
          draw();
        });
      });
      $("[data-clear]").addEventListener("click", function () { Cart.clear(); draw(); });
      var picker = $("[data-ship-zone]");
      if (picker) picker.addEventListener("change", function () { setZone(picker.value); draw(); });
      wirePayNow();
    wirePayPal();
    }

    function bump(id, d) {
      var line = Cart.read().filter(function (l) { return l.id === id; })[0];
      if (line) Cart.setQty(id, line.qty + d);
      draw();
    }

    draw();
  }

  function summaryMarkup(withCheckout) {
    var sub = Cart.subtotal();
    var z = chosenZone();
    var f = freight(z, sub);
    var h = handlingFee();
    var nb = nextBand(z, sub);
    var list = zones();

    /* The picker only earns its place once there is more than one destination;
       with a single zone it would be a control that cannot be operated. */
    var picker = list.length < 2
      ? (z ? '<div class="row"><span>Ship to</span><span class="muted">' + esc(z.name) + "</span></div>" : "")
      : withCheckout
        ? '<div class="row"><span><label for="ship-zone">Ship to</label></span>' +
          '<span><select class="field field-inline" id="ship-zone" data-ship-zone>' +
            list.map(function (o) {
              return '<option value="' + esc(o.code) + '"' +
                (z && o.code === z.code ? " selected" : "") + ">" + esc(o.name) + "</option>";
            }).join("") +
          "</select></span></div>"
        : '<div class="row"><span>Ship to</span><span class="muted">' + esc(z.name) + "</span></div>";

    return '<aside class="summary"><h3>Order summary</h3>' + picker +
      '<div class="row"><span>Subtotal</span><span>' + money(sub) + "</span></div>" +
      '<div class="row"><span>Shipping</span><span class="muted">' + shippingLabel(z, sub) + "</span></div>" +
      /* Freight is per order, so the useful thing to say is how much more it
         takes to stop paying it — not to discount the freight itself. */
      (nb && sub > 0
        ? '<p class="ship-nudge">Add ' + money(nb.spend) + " more and shipping " +
          (nb.cost === 0 ? "is on us." : "drops to " + money(nb.cost) + ".") + "</p>"
        : "") +
      (h
        ? '<div class="row"><span>' + esc(S.specialHandling.label) +
          '</span><span>' + money(h) + "</span></div>"
        : "") +
      (z
        ? '<div class="row"><span>Import duty</span><span class="muted">' +
          (z.dutyPaid ? "Included" : "Payable on delivery") + "</span></div>"
        : "") +
      '<div class="row"><span>Sales tax</span><span class="muted">Where applicable</span></div>' +
      '<div class="row total"><span>Total</span><span>' + money(sub + (f || 0) + h) + "</span></div>" +
      (withCheckout
        ? (S.selfServeMax && sub > S.selfServeMax
            ? /* Above the button, not under it: this is the reason the Checkout
             button a customer expected is missing, so it has to be read first. */
          '<p class="notice notice-accent"><strong>Orders over ' +
                money(S.selfServeMax) + ' are quoted, not paid online.</strong> ' +
                'At this size the volume price and the freight are both worth working ' +
                'out properly, and you will do better on a quote than on this page.</p>' +
              '<a class="btn btn-accent btn-block" href="checkout.html">Request a quote for this order</a>' +
              tierLine(sub)
            : S.checkoutEndpoint
            ? '<button class="btn btn-accent btn-block" type="button" data-pay-now>Checkout</button>' +
              '<p class="note muted" style="font-size:12.5px;margin-top:10px" data-pay-note>' +
                'Pay by card or US bank transfer on our secure Stripe checkout.</p>' +
              /* Empty until SITE.paypalClientId is set; wirePayPal fills it. */
              (S.paypalClientId
                ? '<div class="pay-or"><span>or</span></div><div data-paypal></div>'
                : "")
            : '<a class="btn btn-accent btn-block" href="checkout.html">Send us this order</a>') +
          /* Over the ceiling the button already says "request a quote", so this
             would be the same offer twice. */
          (S.selfServeMax && sub > S.selfServeMax
            ? ''
            : '<p class="note muted" style="font-size:12.5px;margin-top:12px">Need a volume quote? ' +
              '<a href="contact.html">Contact us</a>.</p>')
        : "") +
      "</aside>";
  }

  /* ---------- page: track an order ------------------------------------ */

  function pageTrack() {
    var form = $("[data-track-form]");
    var out = $("[data-track-result]");
    if (!form || !out) return;

    /* Prefill from the thank-you page's link, so a customer who has just paid
       and clicked through does not retype what they were shown. */
    var pre = param("o");
    if (pre) $("#ref").value = pre;

    function line(label, value) {
      return '<div class="row"><span>' + esc(label) + "</span><span>" + value + "</span></div>";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!S.checkoutEndpoint) return;
      var btn = $("button", form), label = btn.textContent;
      btn.disabled = true; btn.textContent = "Looking…";
      out.innerHTML = "";

      fetch(S.checkoutEndpoint.replace(/\/+$/, "") + "/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: $("#ref").value, email: $("#email").value })
      }).then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error(d.error || "The lookup could not be completed.");
          return d;
        });
      }).then(function (d) {
        var when = new Date(d.placed * 1000).toLocaleDateString("en-US",
          { year: "numeric", month: "long", day: "numeric" });
        var status = d.refunded ? "Refunded"
          : d.tracking ? "Shipped"
          : d.paid ? "Paid — preparing your shipment"
          : d.clearing ? "Bank payment clearing, usually three to four business days"
          : "Payment not completed";
        var track = d.tracking
          ? (d.trackingUrl
              ? '<a href="' + esc(d.trackingUrl) + '" rel="noopener">' + esc(d.tracking) + "</a>"
              : esc(d.tracking))
          : '<span class="muted">Not shipped yet</span>';
        out.innerHTML = '<div class="notice track-card">' +
          line("Order", esc(d.reference)) +
          line("Placed", esc(when)) +
          line("Total", "$" + esc(d.amount)) +
          line("Status", esc(status)) +
          line("Carrier", d.carrier ? esc(d.carrier) : '<span class="muted">—</span>') +
          line("Tracking", track) +
          '</div><p class="note muted">Anything look wrong? Email ' +
          '<a href="mailto:' + esc(S.email) + '">' + esc(S.email) + "</a> " +
          "and quote the order reference.</p>";
      }).catch(function (err) {
        out.innerHTML = '<p class="note"><strong>' + esc(err.message) + "</strong> " +
          'If you cannot find the reference, email <a href="mailto:' + esc(S.email) +
          '">' + esc(S.email) + "</a> and we will look it up for you.</p>";
      }).then(function () {
        btn.disabled = false; btn.textContent = label;
      });
    });
  }

  /* ---------- PayPal (and Venmo, which rides on the same SDK) ---------- */

  var paypalSdk = null;
  function loadPayPal() {
    if (paypalSdk) return paypalSdk;
    paypalSdk = new Promise(function (resolve, reject) {
      var el = document.createElement("script");
      el.src = "https://www.paypal.com/sdk/js?client-id=" +
        encodeURIComponent(S.paypalClientId) +
        "&currency=USD&intent=capture&components=buttons&enable-funding=venmo";
      el.onload = function () { resolve(window.paypal); };
      el.onerror = function () { reject(new Error("PayPal could not be loaded.")); };
      document.head.appendChild(el);
    });
    return paypalSdk;
  }

  function wirePayPal(root) {
    var mount = $("[data-paypal]", root || document);
    if (!mount || !S.paypalClientId || !S.checkoutEndpoint) return;
    var note = $("[data-pay-note]", root || document);
    var base = S.checkoutEndpoint.replace(/\/+$/, "");

    function ask(path, body) {
      return fetch(base + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error(d.error || "PayPal could not be reached.");
          return d;
        });
      });
    }
    function cart() {
      var z = chosenZone();
      return { lines: Cart.read(), zone: z ? z.code : null };
    }
    function fail(err) {
      if (note) {
        note.innerHTML = "<strong>" + esc(err.message) + "</strong> " +
          'You can still <a href="checkout.html">send us the order</a> and we will ' +
          "reply with an invoice you can pay online.";
      }
    }

    loadPayPal().then(function (paypal) {
      paypal.Buttons({
        style: { layout: "vertical", height: 46 },
        createOrder: function () {
          return ask("/paypal/order", cart()).then(function (d) { return d.id; });
        },
        /* PayPal gives city, state and postcode when the buyer picks an
           address -- enough for Stripe Tax, and the same basis Stripe Checkout
           uses. The worker patches the order; nothing here can set a total. */
        onShippingAddressChange: function (data, actions) {
          var body = cart();
          body.orderId = data.orderID;
          body.address = data.shippingAddress;
          return ask("/paypal/tax", body).catch(function () {
            return actions.reject(actions.redirect ? undefined : undefined);
          });
        },
        onApprove: function (data) {
          return ask("/paypal/capture", { orderId: data.orderID }).then(function () {
            Cart.write([]);
            window.location.href = "thank-you.html";
          });
        },
        onError: fail
      }).render(mount).catch(fail);
    }).catch(fail);
  }

  /* ---------- page: checkout ------------------------------------------ */

  /* The three ways to pay. ACH is marked "recommended" only once the order is
     large enough for the saving to be real — below that the label is noise. */
  function payOptionsMarkup(subtotal) {
    var methods = window.PAYMENT_METHODS || [];
    return methods.map(function (m, i) {
      var push = m.recommended && subtotal >= (S.achThreshold || 1000);
      return '<label class="pay-option' + (push ? " push" : "") + '">' +
        '<input type="radio" name="paymethod" value="' + esc(m.id) + '"' + (i === 0 ? " checked" : "") + ">" +
        '<span class="pay-body">' +
          '<span class="pay-head"><b>' + esc(m.label) + "</b>" +
            '<span class="pay-eyebrow">' + esc(push ? "Recommended for this order" : m.eyebrow) + "</span></span>" +
          '<span class="pay-blurb">' + esc(m.blurb) + "</span>" +
          '<span class="pay-detail">' + esc(m.detail) + "</span>" +
        "</span></label>";
    }).join("");
  }

  function pageCheckout() {
    var lines = Cart.read();
    var host = $("[data-checkout]");
    if (!lines.length) {
      host.innerHTML = '<div class="empty-state"><h2>Nothing to check out</h2>' +
        "<p>Your cart is empty.</p><a class=\"btn\" href=\"index.html\">Browse components</a></div>";
      return;
    }

    host.innerHTML =
      '<div class="cart-layout"><div>' +
        '<form data-order novalidate>' +
          "<h2>Contact</h2>" +
          '<div class="form-grid" style="margin:16px 0 30px">' +
            '<div class="full"><label class="lbl" for="f-email">Work email</label>' +
              '<input class="field" id="f-email" name="email" type="email" required autocomplete="email"></div>' +
            '<div><label class="lbl" for="f-first">First name</label>' +
              '<input class="field" id="f-first" name="first" required autocomplete="given-name"></div>' +
            '<div><label class="lbl" for="f-last">Last name</label>' +
              '<input class="field" id="f-last" name="last" required autocomplete="family-name"></div>' +
          "</div>" +
          "<h2>Shipping address</h2>" +
          '<div class="form-grid" style="margin:16px 0 30px">' +
            '<div class="full"><label class="lbl" for="f-co">Company (optional)</label>' +
              '<input class="field" id="f-co" name="company" autocomplete="organization"></div>' +
            '<div class="full"><label class="lbl" for="f-addr">Street address</label>' +
              '<input class="field" id="f-addr" name="address" required autocomplete="street-address"></div>' +
            '<div><label class="lbl" for="f-city">City</label>' +
              '<input class="field" id="f-city" name="city" required autocomplete="address-level2"></div>' +
            '<div><label class="lbl" for="f-state">State</label>' +
              '<input class="field" id="f-state" name="state" required autocomplete="address-level1"></div>' +
            '<div><label class="lbl" for="f-zip">ZIP</label>' +
              '<input class="field" id="f-zip" name="zip" required autocomplete="postal-code" inputmode="numeric"></div>' +
            '<div><label class="lbl" for="f-phone">Phone</label>' +
              '<input class="field" id="f-phone" name="phone" type="tel" autocomplete="tel"></div>' +
          "</div>" +
          "<h2>Payment method</h2>" +
          '<p class="muted" style="margin:6px 0 16px">Pick whichever suits how you buy. ' +
            'Nothing about the order changes — only how it gets paid for.</p>' +
          '<div class="pay-options">' + payOptionsMarkup(Cart.subtotal()) + "</div>" +
          '<div class="notice" style="margin:20px 0 22px">' +
            "<strong>No card details are entered here.</strong> This page builds a summary you can " +
            "send us or print; we reply with a firm price and a Stripe invoice you can pay by card " +
            'or bank transfer. To pay straight away instead, use <a href="cart.html">Checkout</a> ' +
            "in the cart." +
          "</div>" +
          '<button class="btn btn-accent" type="submit">Continue</button>' +
          '<p class="muted" style="font-size:13px;margin-top:12px">Takes you to a summary you can send us or print. Nothing is charged at this step.</p>' +
        "</form>" +
      "</div>" + summaryMarkup(false) + "</div>";

    $("[data-order]").addEventListener("submit", function (e) {
      e.preventDefault();
      var form = e.target;
      var missing = $$("[required]", form).filter(function (i) { return !i.value.trim(); });
      if (missing.length) { missing[0].focus(); toast("Fill in the highlighted fields."); return; }

      var picked = $("[name=paymethod]:checked");
      var method = (window.PAYMENT_METHODS || []).filter(function (m) {
        return m.id === (picked && picked.value);
      })[0] || { label: "Card", id: "card" };

      /* sessionStorage, not query parameters: a name and a street address have
         no business sitting in the URL bar, the history, or a referer header.
         The cart is left alone — this is a summary, not a placed order. */
      var data = {
        contact: {
          name: [$("#f-first").value, $("#f-last").value].join(" ").trim(),
          email: $("#f-email").value.trim(),
          phone: $("#f-phone").value.trim()
        },
        ship: {
          company: $("#f-co").value.trim(),
          address: $("#f-addr").value.trim(),
          city: $("#f-city").value.trim(),
          state: $("#f-state").value.trim(),
          zip: $("#f-zip").value.trim()
        },
        method: method.label,
        lines: lines.map(function (l) {
          var p = product(l.id);
          return { name: p.name, series: p.series, qty: l.qty, price: p.price };
        })
      };
      try { sessionStorage.setItem(SUMMARY_KEY, JSON.stringify(data)); }
      catch (err) { toast("Your browser blocked local storage, so the summary cannot be shown."); return; }
      location.href = "summary.html";
    });
  }

  /* ---------- page: order summary ------------------------------------- */

  var SUMMARY_KEY = "picassoai.summary.v1";

  function pageSummary() {
    var host = $("[data-summary]");
    var raw;
    try { raw = sessionStorage.getItem(SUMMARY_KEY); } catch (e) { raw = null; }
    var d = raw && JSON.parse(raw);
    if (!d || !d.lines || !d.lines.length) {
      host.innerHTML = '<div class="empty-state"><h2>Nothing to summarise</h2>' +
        "<p>Start from the cart and fill in your details.</p>" +
        '<a class="btn" href="cart.html">Go to cart</a></div>';
      return;
    }

    var total = d.lines.reduce(function (t, l) { return t + (l.price || 0) * l.qty; }, 0);
    /* "Los Altos, CA 94022" — the ZIP follows the state on a space, not a comma. */
    var cityLine = [[d.ship.city, d.ship.state].filter(Boolean).join(", "), d.ship.zip]
                     .filter(Boolean).join(" ");
    var ship = [d.ship.company, d.ship.address, cityLine]
                 .filter(Boolean).map(esc).join("<br>");

    host.innerHTML =
      '<div class="doc-head">' +
        "<div><h1>" + esc(S.brand) + "</h1>" +
          (S.tagline ? '<p class="muted">' + esc(S.tagline) + "</p>" : "") + "</div>" +
        '<div class="doc-title">Order summary</div>' +
      "</div>" +
      '<div class="doc-parties">' +
        "<div><h4>Contact</h4><p>" +
          [d.contact.name, d.contact.email, d.contact.phone].filter(Boolean).map(esc).join("<br>") +
        "</p></div>" +
        "<div><h4>Ship to</h4><p>" + (ship || "&mdash;") + "</p></div>" +
      "</div>" +
      '<table class="doc-table"><thead><tr>' +
        "<th>Description</th><th class=\"num\">Qty</th>" +
        "<th class=\"num\">Unit price</th><th class=\"num\">Subtotal</th>" +
      "</tr></thead><tbody>" +
      d.lines.map(function (l) {
        return "<tr><td>" + esc(l.name) + '<br><span class="muted">' + esc(l.series) + "</span></td>" +
          '<td class="num">' + l.qty + "</td>" +
          '<td class="num">' + money(l.price) + "</td>" +
          '<td class="num">' + money((l.price || 0) * l.qty) + "</td></tr>";
      }).join("") +
      '<tr class="total"><td colspan="3">Total</td><td class="num">' + money(total) + "</td></tr>" +
      "</tbody></table>" +
      '<p class="note">Payment method selected: ' + esc(d.method) + ".</p>" +
      '<div class="doc-actions">' +
        '<button class="btn btn-accent" type="button" data-send-order>Email this to Picasso</button>' +
        '<button class="btn" type="button" data-print>Print</button>' +
        '<a class="btn" href="checkout.html">Back to checkout</a>' +
      "</div>" +
      '<div data-send-status></div>';

    $("[data-print]").addEventListener("click", function () { window.print(); });

    /* Nothing is charged here, so this button is how an order actually reaches
       us. Say "request" rather than "order placed" — the customer has not paid
       and we have not confirmed anything yet. */
    var sendBtn = $("[data-send-order]");
    var status = $("[data-send-status]");
    var sent = false;
    sendBtn.addEventListener("click", function () {
      if (sent) return;
      var mailto = '<a href="mailto:' + esc(S.email) + '">' + esc(S.email) + "</a>";

      var lines = d.lines.map(function (l) {
        return "  " + l.qty + " x " + l.name + (l.series ? " (" + l.series + ")" : "") +
          " @ " + money(l.price) + " = " + money((l.price || 0) * l.qty);
      }).join("\n");

      var body = [
        "ORDER REQUEST from picassointelligence.com",
        "",
        "Contact",
        "  " + [d.contact.name, d.contact.email, d.contact.phone].filter(Boolean).join(" | "),
        "",
        "Ship to",
        "  " + [d.ship.company, d.ship.address, cityLine].filter(Boolean).join(" | "),
        "",
        "Items",
        lines,
        "",
        "Total: " + money(total),
        "Payment method selected: " + d.method
      ].join("\n");

      var fd = new FormData();
      fd.append("_subject", "Order request — " + (d.contact.name || "no name") + " — " +
        d.lines.length + (d.lines.length === 1 ? " line — " : " lines — ") + money(total));
      /* Named "email" so Formspree sets Reply-To and you can answer directly. */
      fd.append("email", d.contact.email || "");
      fd.append("name", d.contact.name || "");
      fd.append("message", body);

      sendBtn.disabled = true;
      sendBtn.textContent = "Sending…";
      status.innerHTML = "";

      postForm(fd).then(function () {
        quoteConversion();
        sent = true;
        sendBtn.remove();
        status.innerHTML = '<div class="notice" style="margin-top:20px">' +
          "<strong>Sent. We have your request.</strong> An engineer will reply to " +
          esc(d.contact.email || "the address you gave") +
          " to confirm pricing and availability before anything is charged. " +
          "Print this page if you want a copy for your records.</div>";
      }).catch(function (err) {
        sendBtn.disabled = false;
        sendBtn.textContent = "Email this to Picasso";
        status.innerHTML = '<div class="notice" style="margin-top:20px">' +
          "<strong>That did not send.</strong> " + esc(err.message) +
          " Please email " + mailto + " instead — this page is still here, " +
          "and Print will give you something to attach.</div>";
      });
    });
  }

  /* ---------- page: find by spec --------------------------------------- */

  /* The third way in, for people who have a requirement rather than a part
     number or an application: every motor in one sortable table. Columns are
     the numbers people choose on, in that order. */
  var FINDER_COLS = [
    { key: "name",   label: "Model",        get: function (p) { return p.name; } },
    { key: "series", label: "Series",       get: function (p) { return p.series; } },
    { key: "torque", label: "Rated N·m",    num: true, get: function (p) { return coreNum(p, "torque"); } },
    { key: "peak",   label: "Peak N·m",     num: true, get: function (p) { return num(spec(p, "Peak Torque (N·m)")); } },
    { key: "od",     label: "OD mm",        num: true, get: function (p) { return coreNum(p, "od"); } },
    { key: "height", label: "Height mm",    num: true, get: function (p) { return num(spec(p, "Height (mm)")); } },
    { key: "weight", label: "Weight g",     num: true, get: function (p) { return coreNum(p, "weight"); } },
    { key: "ratio",  label: "Ratio",        get: function (p) { return spec(p, CORE.ratio); } },
    { key: "volts",  label: "V",            num: true, get: function (p) { return num(spec(p, "Rated Voltage (V)")); } },
    { key: "price",  label: "Price",        num: true, get: function (p) { return p.price; } }
  ];

  function pageSelect() {
    /* Every orderable model gets a row, variants included - this page does not
       collapse them the way the listings do.
       A listing collapses because two rows for the same motor read as the same
       product twice, and the product page is one click away to offer the
       choice. The finder is the opposite instrument: someone filters to 0.25
       N·m and Ф46.5 and reads what comes back as the answer. Collapsing to the
       cheapest variant hid 44 of 113 models here, and the hidden half is where
       the capability lives - every encoder, every hall sensor, every fitted
       driver board, and fourteen of the fifteen AK driver boards. A buyer
       looking for the board that fits an AK80-9 was shown the one for an
       AK40-10 and nothing else.
       Accessories carry no specs, so they would be an all-dashes row. */
    var items = PRODUCTS.filter(function (p) {
      return p.specs && Object.keys(p.specs).length > 0;
    });
    var mount = $("[data-filters]");
    var host = $("[data-finder]");
    var picked = { torque: "all", od: "all", weight: "all", ratio: "all" };
    var sortKey = "torque", sortDir = 1;

    var built = filterMarkup(items);
    if (mount) mount.innerHTML = built.html;

    /* A filter, not a search: it narrows the table so families like AK80 can be
       compared side by side. The header search takes you off to one product. */
    var modelBox = $("[data-model-filter]");
    var modelClear = $("[data-model-clear]");
    function modelMatch(p) {
      var term = (modelBox && modelBox.value || "").trim().toLowerCase();
      if (!term) return true;
      /* Every series is named "XX Series", and "series" contains "ri" — leaving
         it in made a search for the RI family return the whole catalogue. */
      var hay = (p.name + " " + (p.series || "")).toLowerCase().replace(/series/g, "");
      return term.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    }

    function draw() {
      var view = items.filter(function (p) {
        return matchesFilters(p, picked, built.scale) && modelMatch(p);
      });
      var col = FINDER_COLS.filter(function (c) { return c.key === sortKey; })[0];
      view.sort(function (a, b) {
        var x = col.get(a), y = col.get(b);
        if (x == null || x === "") return 1;
        if (y == null || y === "") return -1;
        if (col.num) return sortDir * (x - y);
        return sortDir * String(x).localeCompare(String(y));
      });

      $("[data-finder-count]").textContent =
        view.length + (view.length === 1 ? " model" : " models");

      /* Without this the page rendered bare column headers over an empty
         table — no explanation, and no way back to a full list. */
      if (!view.length) {
        host.innerHTML = '<div class="empty-state"><h2>Nothing matches those filters</h2>' +
          "<p>No model meets every condition at once. Try widening one of them.</p>" +
          '<button class="btn btn-accent" type="button" data-reset>Clear filters</button></div>';
        $("[data-reset]", host).addEventListener("click", function () {
          /* Mutate in place: wireFilters closed over this exact object. */
          Object.keys(picked).forEach(function (k) { picked[k] = "all"; });
          if (modelBox) { modelBox.value = ""; }
          if (modelClear) modelClear.hidden = true;
          if (mount) $$("[data-f]", mount).forEach(function (b) {
            b.setAttribute("aria-pressed", b.getAttribute("data-v") === "all");
          });
          draw();
        });
        return;
      }

      host.innerHTML = '<div class="compare-scroll"><table class="finder-table">' +
        "<thead><tr><th></th>" + FINDER_COLS.map(function (c) {
          var on = c.key === sortKey;
          return '<th' + (c.num ? ' class="num"' : "") + '>' +
            '<button type="button" data-sortkey="' + c.key + '" aria-pressed="' + on + '">' +
            esc(c.label) + (on ? (sortDir > 0 ? " ↑" : " ↓") : "") + "</button></th>";
        }).join("") + "</tr></thead><tbody>" +
        view.map(function (p) {
          var checked = Compare.read().indexOf(p.id) >= 0;
          return "<tr>" +
            '<td><input type="checkbox" data-cmp="' + esc(p.id) + '"' + (checked ? " checked" : "") +
              ' aria-label="Compare ' + esc(p.name) + '"></td>' +
            FINDER_COLS.map(function (c) {
              var v = c.get(p);
              if (c.key === "name") {
                return '<td><a href="' + productHref(p) + '">' + esc(p.name) + "</a></td>";
              }
              if (c.key === "price") {
                return '<td class="num">' + (p.price == null ? "Quote" : money(p.price)) + "</td>";
              }
              return "<td" + (c.num ? ' class="num"' : "") + ">" +
                esc(v == null || v === "" ? "—" : v) + "</td>";
            }).join("") + "</tr>";
        }).join("") + "</tbody></table></div>";

      $$("[data-sortkey]", host).forEach(function (b) {
        b.addEventListener("click", function () {
          var k = b.getAttribute("data-sortkey");
          if (k === sortKey) sortDir = -sortDir; else { sortKey = k; sortDir = 1; }
          draw();
        });
      });
      wireCompare(host);
    }

    wireFilters(mount, picked, draw, function () {
      if (modelBox) modelBox.value = "";
      if (modelClear) modelClear.hidden = true;
    });
    if (modelBox) {
      modelBox.addEventListener("input", function () {
        if (modelClear) modelClear.hidden = !modelBox.value;
        draw();
      });
    }
    if (modelClear) modelClear.addEventListener("click", function () {
      modelBox.value = "";
      modelClear.hidden = true;
      modelBox.focus();
      draw();
    });
    draw();
    paintCompareBar();
  }

  /* ---------- page: compare -------------------------------------------- */

  function pageCompare() {
    var host = $("[data-compare]");
    var items = Compare.read().map(product).filter(Boolean);
    if (items.length < 2) {
      host.innerHTML = '<div class="empty-state"><h2>Pick two or more models</h2>' +
        "<p>Tick <em>Compare</em> on any model in the catalogue, then come back.</p>" +
        '<a class="btn" href="integrated-actuators.html">Browse actuators</a></div>';
      return;
    }

    /* Union of every key any selected model has, kept in the first model's
       order so the four selection parameters stay at the top. */
    var keys = [];
    items.forEach(function (p) {
      Object.keys(p.specs).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    });

    host.innerHTML = '<div class="compare-scroll"><table class="compare-table">' +
      "<thead><tr><th></th>" + items.map(function (p) {
        return '<th class="compare-head">' +
          '<a href="' + productHref(p) + '"><span class="thumb">' +
            photo(p, 0) + "</span></a>" +
          "<b>" + esc(p.name) + "</b><span>" +
          (quoteOnly(p) ? "Request a quote" : money(p.price)) + "</span></th>";
      }).join("") + "</tr></thead><tbody>" +
      keys.map(function (k) {
        var vals = items.map(function (p) { return spec(p, k); });
        var differs = vals.some(function (v) { return v !== vals[0]; });
        return '<tr class="' + (differs ? "differs" : "") + '"><th scope="row">' + esc(k) + "</th>" +
          vals.map(function (v) { return "<td>" + esc(v || "—") + "</td>"; }).join("") + "</tr>";
      }).join("") +
      "</tbody></table></div>" +
      '<div class="doc-actions"><button class="btn" type="button" data-clear>Clear selection</button></div>';

    $("[data-clear]").addEventListener("click", function () {
      Compare.write([]);
      location.reload();
    });
  }

  /* ---------- page: search -------------------------------------------- */

  function pageSearch() {
    var q = param("q");
    var input = $("#q-page");
    input.value = q;

    function draw(term) {
      term = term.trim().toLowerCase();
      /* Every orderable model is searchable, variants included. Collapsing to
         the cheapest member answered "driver board AK80-9" with nothing - the
         board exists at $145, but only the AK40-10 board survived the collapse
         and its name does not contain AK80-9. Worse, "GL40 with encoder"
         returned the one without, because "without" contains "with". */
      var hits = !term ? [] : PRODUCTS.filter(function (p) {
        var c = collection(p.collection);
        var hay = [p.name, p.fit, p.blurb, c.name, c.tease, c.blurb,
          Object.keys(p.specs).map(function (k) { return k + " " + p.specs[k]; }).join(" ")].join(" ").toLowerCase();
        return term.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
      });

      $("[data-search-summary]").textContent = !term
        ? "Type a model number, a torque figure, or a category."
        : hits.length + (hits.length === 1 ? " result for “" : " results for “") + term + "”";

      $("[data-search-grid]").innerHTML =
        hits.map(function (p) { return card(p, { exact: true }); }).join("") ||
        (term ? '<p class="muted">Nothing matched. We can usually source parts we do not stock — <a href="contact.html">tell us what you need</a>.</p>' : "");
      wireAddButtons($("[data-search-grid]"));
    }

    $("[data-search-form]").addEventListener("submit", function (e) {
      e.preventDefault();
      history.replaceState(null, "", "search.html?q=" + encodeURIComponent(input.value));
      draw(input.value);
    });
    input.addEventListener("input", function () { draw(input.value); });
    draw(q);
  }

  /* ---------- page: contact ------------------------------------------- */

  function pageContact() {
    var form = $("[data-contact]");
    if (!form) return;

    /* Arrived from a "Request a quote" button — prefill so the customer does
       not have to retype the model they just clicked. */
    var model = param("model");
    if (model) {
      var topic = $("#c-topic"), msg = $("#c-msg");
      if (topic) {
        var quoteOpt = $$("option", topic).filter(function (o) {
          return /quote|pricing/i.test(o.textContent);
        })[0];
        if (quoteOpt) topic.value = quoteOpt.value;
      }
      if (msg) msg.value = "Model: " + model + "\nQuantity: \nNeeded by: \n\n";
      var head = $("[data-contact-head]");
      if (head) head.textContent = "Quote request — " + model;
    }
    /* Posted with fetch rather than a plain form action so the customer stays
       on the site, and without Formspree's SDK so the page keeps its no-build,
       no-dependency footing. */
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var missing = $$("[required]", form).filter(function (i) { return !i.value.trim(); });
      if (missing.length) { missing[0].focus(); toast("Fill in the highlighted fields."); return; }

      var mailto = '<a href="mailto:' + esc(S.email) + '">' + esc(S.email) + "</a>";
      if (!S.formEndpoint) {
        form.innerHTML = '<div class="notice"><strong>The form is not connected yet.</strong> ' +
          "Please email " + mailto + " and we will come straight back to you.</div>";
        return;
      }

      var subject = $("#c-subject-holder") || $('[name="_subject"]', form);
      if (subject) {
        var topic = $("#c-topic");
        subject.value = (topic && topic.value ? topic.value : "Enquiry") +
          (model ? " — " + model : "") + " — picassointelligence.com";
      }

      var btn = $('button[type="submit"]', form);
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      var old = $("[data-form-error]", form);
      if (old) old.remove();

      postForm(new FormData(form)).then(function () {
        quoteConversion();
        form.innerHTML = '<div class="notice"><strong>Thank you — your message has been sent.</strong> ' +
          "An engineer will reply to the address you gave. If it is urgent you can also reach us at " +
          mailto + ".</div>";
      }).catch(function (err) {
        /* Never claim a send that did not happen — say so and give the address. */
        if (btn) { btn.disabled = false; btn.textContent = label; }
        var box = document.createElement("div");
        box.className = "notice";
        box.setAttribute("data-form-error", "");
        box.style.marginTop = "16px";
        box.innerHTML = "<strong>That did not send.</strong> " + esc(err.message) +
          " Please email " + mailto + " instead — your text is still in the form above.";
        form.appendChild(box);
      });
    });
  }

  /* ---------- boot ----------------------------------------------------- */

  var PAGES = {
    home: pageHome,
    collection: pageCollection,
    product: pageProduct,
    cart: pageCart,
    checkout: pageCheckout,
    summary: pageSummary,
    select: pageSelect,
    compare: pageCompare,
    search: pageSearch,
    track: pageTrack,
    contact: pageContact
  };

  document.addEventListener("DOMContentLoaded", function () {
    /* The reference Checkout was told to hand back. Shown here because this is
       the only moment the customer has it before the email arrives. */
    var refEl = $("[data-order-ref]"), ref = param("o");
    if (refEl && ref) {
      refEl.innerHTML = "Order reference <strong>" + esc(ref) + "</strong> — " +
        'keep it to <a href="track.html?o=' + encodeURIComponent(ref) + '">track this order</a>.';
      refEl.hidden = false;

      /* Paid, so the cart is finished with. Checkout redirects through
         stripe.com and back here, which is why nothing on this side had
         cleared it. Remember which order was cleared: reopening an old
         confirmation link should not empty a cart filled since. */
      try {
        if (localStorage.getItem(PAID_KEY) !== ref) {
          Cart.clear();
          localStorage.setItem(PAID_KEY, ref);
        }
      } catch (e) { Cart.clear(); }
    }
    renderHeader();
    renderFooter();
    document.addEventListener("cart:change", paintCartCount);

    var page = document.body.getAttribute("data-page");
    if (PAGES[page]) PAGES[page]();

    // fill in brand-dependent text placeholders on static pages
    $$("[data-fill]").forEach(function (node) {
      var key = node.getAttribute("data-fill");
      if (S[key] == null) return;
      node.textContent = S[key];
      if (key === "email" && node.tagName === "A") node.setAttribute("href", "mailto:" + S.email);
    });
  });
})();
