// LOSTOROS — interactions
// スクロール連動の出現アニメーションとモバイルナビゲーション

(function () {
  'use strict';

  // ---- scroll reveal ----
  var revealTargets = document.querySelectorAll('[data-reveal]');

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealTargets.forEach(function (el) { observer.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // ---- hero lanes: subtle parallax ----
  var lanes = document.querySelector('.hero-lanes');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (lanes && !reduceMotion) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        lanes.style.transform = 'translateY(' + window.scrollY * 0.18 + 'px)';
        ticking = false;
      });
    }, { passive: true });
  }

  // ---- hero video: 画面幅に合わせて動画を選び、必要なときだけ読み込む ----
  // スマホに重いPC版を配信すると表示が遅くなるため、幅860px以下では軽いスマホ版を使う。
  // 「動きを減らす」設定のユーザーには動画を読み込まず、poster の静止画のままにする。
  var heroVideo = document.querySelector('.hero-video video');

  if (heroVideo) {
    if (reduceMotion) {
      heroVideo.removeAttribute('autoplay');
    } else {
      var isNarrow = window.matchMedia('(max-width: 860px)').matches;
      var heroSrc = heroVideo.getAttribute(isNarrow ? 'data-src-mobile' : 'data-src');

      if (heroSrc) {
        heroVideo.src = heroSrc;
        var playing = heroVideo.play();
        // ブラウザが自動再生を拒否した場合もエラーを出さずに静止画のままにする
        if (playing && playing.catch) { playing.catch(function () {}); }
      }
    }
  }

  // ---- header: hide on scroll down, show on scroll up ----
  var header = document.querySelector('.site-header');
  var lastY = window.scrollY;

  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (header) {
      if (y > lastY && y > 160) {
        header.classList.add('is-hidden');
      } else {
        header.classList.remove('is-hidden');
      }
    }
    lastY = y;
  }, { passive: true });

  // ---- お問い合わせフォーム ----
  //
  // 送信先は Render の Web Service（server/index.js）。
  // Renderでサービス名を変えた場合はこのURLも合わせて変更する。
  // 空にするとメールソフト起動方式のフォールバックで動く。
  var FORM_ENDPOINT = 'https://lostoros-api.onrender.com/api/contact';
  var CONTACT_EMAIL = 'chida@lostoros.net';

  // お問い合わせフォームと Business Supporter 申込フォームの2つを同じ処理で扱う
  function setupForm(opts) {
    var form = document.getElementById(opts.formId);
    var status = document.getElementById(opts.statusId);
    if (!form) return;

    function setStatus(message, state) {
      if (!status) return;
      status.textContent = message;
      status.setAttribute('data-state', state || '');
    }

    function firstInvalid() {
      var fields = form.querySelectorAll('[required]');
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i];
        var bad;
        if (f.type === 'checkbox') {
          bad = !f.checked;
        } else {
          bad = !f.value.trim() ||
            (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
        }
        f.setAttribute('aria-invalid', String(bad));
        if (bad) return f;
      }
      return null;
    }

    function val(name) {
      var f = form.elements[name];
      return f && typeof f.value === 'string' ? f.value.trim() : '';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var invalid = firstInvalid();
      if (invalid) {
        setStatus(opts.invalidMessage, 'error');
        invalid.focus();
        return;
      }

      var data = {
        name: val('name'),
        company: val('company'),
        email: val('email'),
        type: opts.fixedType || val('type'),
        message: opts.buildMessage ? opts.buildMessage(val) : val('message'),
        website: val('website')
      };

      if (!FORM_ENDPOINT) {
        // メールソフト起動方式（送信サービス未設定時のフォールバック）
        var body = [
          'お名前: ' + data.name,
          '会社・団体名: ' + (data.company || '—'),
          'メールアドレス: ' + data.email,
          '種別: ' + data.type,
          '',
          data.message
        ].join('\n');
        window.location.href = 'mailto:' + CONTACT_EMAIL +
          '?subject=' + encodeURIComponent('【' + data.type + '】' + data.name) +
          '&body=' + encodeURIComponent(body);
        setStatus('メールソフトを起動しました。送信を完了してください。', 'ok');
        return;
      }

      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      setStatus('送信中…', '');

      // サーバーが休止から復帰する場合に備えて案内を出す
      var slowNotice = setTimeout(function () {
        setStatus('送信中です。接続に少し時間がかかっています…', '');
      }, 4000);

      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        form.reset();
        setStatus(opts.successMessage, 'ok');
        if (window.lostorosTrack) window.lostorosTrack('generate_lead', { inquiry_type: data.type });
      }).catch(function () {
        setStatus('送信に失敗しました。お手数ですが ' + CONTACT_EMAIL + ' まで直接ご連絡ください。', 'error');
      }).then(function () {
        clearTimeout(slowNotice);
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') {
        e.target.setAttribute('aria-invalid', 'false');
      }
    });
    form.addEventListener('change', function (e) {
      if (e.target.type === 'checkbox' && e.target.checked) {
        e.target.setAttribute('aria-invalid', 'false');
      }
    });
  }

  setupForm({
    formId: 'contactForm',
    statusId: 'formStatus',
    invalidMessage: '未入力の項目があります。ご確認ください。',
    successMessage: '送信しました。折り返しご連絡いたします。'
  });

  // Business Supporter の申込フォームは廃止した（2026-09-21）。
  // 会社名・担当者名・連絡先はSquareの決済ページが収集するため、
  // サイト側で先に入力させると同じ項目を2回打たせることになっていた。
  // 申込は #supporter セクションのボタンからSquareへ直接遷移する。

  // 事業ごとの「この事業について相談する」から、問い合わせ種別を引き継ぐ
  //
  // 相談ボタンは /contact/?type=種別#contact-form へ移動する（2026-10-23に複数ページ化）。
  // お問い合わせページでは URL の type を読んで、種別の選択肢を合わせる。
  // 選択肢の文言と data-inquiry の値は完全に一致させること。
  var typeSelect = document.getElementById('cf-type');

  function selectType(want) {
    if (!typeSelect || !want) return;
    for (var i = 0; i < typeSelect.options.length; i++) {
      if (typeSelect.options[i].value === want) {
        typeSelect.selectedIndex = i;
        break;
      }
    }
  }

  if (typeSelect && window.URLSearchParams) {
    selectType(new URLSearchParams(window.location.search).get('type'));
  }

  // 同じページ内にフォームがある場合の引き継ぎ（現在はお問い合わせページのみ）
  document.querySelectorAll('[data-inquiry]').forEach(function (link) {
    link.addEventListener('click', function () {
      selectType(link.getAttribute('data-inquiry'));
    });
  });

  // ---- BUSINESSの提供内容：PCでは常に開き、スマホでは折りたたむ ----
  // JSが動かない環境では閉じた状態＋開閉ボタンが残るので、内容は必ず読める
  var bizMore = document.querySelectorAll('.biz-more');
  var wideBiz = window.matchMedia('(min-width: 861px)');

  function syncBizMore() {
    bizMore.forEach(function (d) {
      d.classList.toggle('is-static', wideBiz.matches);
      d.open = wideBiz.matches;
    });
  }

  if (bizMore.length) {
    syncBizMore();
    wideBiz.addEventListener('change', syncBizMore);
  }

  // ---- mobile nav ----
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('siteNav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      if (header) header.classList.toggle('is-menu-open', open);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        if (header) header.classList.remove('is-menu-open');
      }
    });
  }
})();

// Show the mobile entry point only when it does not compete with visible actions.
(function () {
  'use strict';
  var sticky = document.getElementById('supporterSticky');
  var nav = document.getElementById('siteNav');
  if (!sticky || !('IntersectionObserver' in window)) return;
  // これらが画面に見えている間は、固定ボタンを出さない（同じ案内が重なるため）。
  // .page-end は下層ページの末尾にある「お問い合わせ・ほかのページ」の帯
  var blockers = document.querySelectorAll('.hero, #supporter, #contact-form, .page-end, .site-footer');
  var visible = new Set();
  var narrow = window.matchMedia('(max-width: 860px)');
  function update() {
    var show = narrow.matches && visible.size === 0 && !nav.classList.contains('open');
    sticky.hidden = !show;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    update();
  });
  blockers.forEach(function (el) { observer.observe(el); });
  document.body.classList.add('has-supporter-sticky');
  new MutationObserver(update).observe(nav, { attributes: true, attributeFilter: ['class'] });
  narrow.addEventListener('change', update);
})();

// NEWS一覧（/news/）：カテゴリで絞り込む（2026-11-27）。
// ボタンは /news/?category=press のような普通のリンクなので、JSが動かない環境では全件が表示される。
// 該当する記事がない年の見出しは隠す
(function () {
  'use strict';
  var filter = document.querySelector('.news-filter');
  if (!filter) return;
  var links = filter.querySelectorAll('a[data-category]');

  function apply(cat) {
    if (!filter.querySelector('a[data-category="' + cat + '"]')) cat = 'all';
    links.forEach(function (a) {
      var on = a.getAttribute('data-category') === cat;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.news-year').forEach(function (year) {
      var shown = 0;
      year.querySelectorAll('.news-item').forEach(function (li) {
        var match = cat === 'all' || li.getAttribute('data-category') === cat;
        li.hidden = !match;
        if (match) shown++;
      });
      year.hidden = shown === 0;
    });
  }

  var m = /[?&]category=([a-z]+)/.exec(location.search);
  apply(m ? m[1] : 'all');

  filter.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-category]');
    if (!a) return;
    e.preventDefault();
    var cat = a.getAttribute('data-category');
    if (window.history && history.replaceState) {
      history.replaceState(null, '', cat === 'all' ? '/news/' : '/news/?category=' + cat);
    }
    apply(cat);
  });
})();
