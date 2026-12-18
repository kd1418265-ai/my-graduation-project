document.addEventListener('DOMContentLoaded', () => {
    const slides = document.querySelectorAll('#mvSlides .mv-slide');
    if (slides.length < 2) return;

    let currentIndex = Array.from(slides).findIndex((slide) =>
        slide.classList.contains('is-active')
    );
    if (currentIndex < 0) {
        currentIndex = 0;
        slides[currentIndex].classList.add('is-active');
    }

    window.setInterval(() => {
        slides[currentIndex].classList.remove('is-active');
        currentIndex = (currentIndex + 1) % slides.length;
        slides[currentIndex].classList.add('is-active');
    }, 4500);
});

document.addEventListener('DOMContentLoaded', () => {
    const products = [
        {
            name: 'Daily Blend',
            packageName: '365日',
            subtitle: 'DAILY BLEND',
            price: '100g 750円〜',
            badge: '',
            theme: '',
            image: 'img/top/coffee-1.png'
        },
        {
            name: 'Bitter Blend',
            packageName: 'KOCHI',
            subtitle: 'BITTER BLEND',
            price: '100g 750円〜',
            badge: '',
            theme: '',
            image: 'img/top/coffee-2.png'
        },
        {
            name: 'Strong Blend',
            packageName: 'KOCHI Strong',
            subtitle: 'Strong Blend',
            price: '100g 750円〜',
            badge: '',
            theme: '',
            image: 'img/top/coffee-3.png'
        },
        {
            name: 'Sweet Blend',
            packageName: 'いろどり',
            subtitle: 'Sweet Blend',
            price: '100g 750円〜',
            badge: '',
            theme: '',
            image: 'img/top/coffee-4.png'
        },
        {
            name: 'Charity Blend',
            packageName: 'GIFT',
            subtitle: 'Charity Blend',
            price: '100g 750円〜',
            badge: '',
            theme: '',
            image: 'img/top/coffee-5.png'
        }
    ];

    const carousel = document.querySelector('[data-product-carousel]');
    const viewport = carousel?.querySelector('.product-carousel__viewport');
    const track = document.querySelector('[data-product-track]');
    const modal = document.getElementById('productModal');

    if (!carousel || !viewport || !track || !modal) return;

    const modalTitle = modal.querySelector('[data-product-modal-title]');
    const closeButton = modal.querySelector('.product-modal__close');
    const moveDuration = 650;    // SP：1回の移動にかかる時間
    const pauseDuration = 3000;  // SP：止まっている時間
    const pcQuery = window.matchMedia('(min-width: 768px)');   // PC：常に流れる／ホバーで止まる
    let currentIndex = 0;
    let autoplayTimer;
    let normalizeTimer;
    let lastTrigger;
    let isDragging = false;
    let activePointerId = null;
    let dragStartX = 0;
    let dragStartTranslate = 0;

    function createCard(product) {
        const card = document.createElement('article');
        card.className = 'product-card';
        card.dataset.productName = product.name;

        const panel = document.createElement('div');
        panel.className = 'product-card__panel';

        const visual = document.createElement('div');
        visual.className = `product-card__visual product-card__visual--${product.theme}`;

        if (product.image) {
            const image = document.createElement('img');
            image.src = product.image;
            image.alt = product.name;
            visual.append(image);
        } else {
            const packageName = document.createElement('strong');
            packageName.textContent = product.packageName;
            visual.append(packageName);

            if (product.subtitle) {
                const subtitle = document.createElement('span');
                subtitle.textContent = product.subtitle;
                visual.append(subtitle);
            }
        }

        if (product.badge) {
            const badge = document.createElement('span');
            badge.className = 'product-card__badge';
            badge.textContent = product.badge;
            visual.append(badge);
        }

        const details = document.createElement('div');
        details.className = 'product-card__details';

        const name = document.createElement('p');
        name.className = 'product-card__name';
        name.textContent = product.name;

        const label = document.createElement('p');
        label.className = 'product-card__label';
        label.textContent = product.packageName;

        const price = document.createElement('p');
        price.className = 'product-card__price';
        price.textContent = product.price;

        details.append(name, label, price);

        const button = document.createElement('button');
        button.className = 'product-card__plus';
        button.type = 'button';
        button.textContent = '+';
        button.setAttribute('aria-label', `${product.name}の詳細を開く`);

        panel.append(visual, details, button);
        card.append(panel);
        return card;
    }

    products.forEach((product) => track.append(createCard(product)));

    // 同じ商品を3セット並べる（前・中・後）。
    // 右にも左にも必ず商品があるので、ループの継ぎ目や、ドラッグ中に空白が出ない。
    const originalCards = Array.from(track.children);
    const total = originalCards.length;
    for (let set = 0; set < 2; set += 1) {
        originalCards.forEach((card) => {
            const clone = card.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            clone.querySelector('button').tabIndex = -1;   // キーボードでは本物だけを触れる
            track.append(clone);
        });
    }

    track.querySelectorAll('img').forEach((image) => {
        image.draggable = false;
        image.style.pointerEvents = 'none';
    });

    const isMarquee = () => pcQuery.matches;

    // ---------- SP：動く → 止まる → 動く ----------
    // 位置は「真ん中のセット」の中で管理する（currentIndex は total 〜 total*2）
    function setPosition(index, animate) {
        track.style.transition = animate ? `transform ${moveDuration}ms ease` : 'none';
        track.style.transform = `translateX(-${track.children[index].offsetLeft}px)`;
    }

    function jumpTo(index) {
        currentIndex = index;
        setPosition(index, false);
    }

    // 真ん中のセットから出ていたら、見た目が同じ位置に戻す
    function normalize() {
        if (isDragging) return;
        if (currentIndex >= total * 2) jumpTo(currentIndex - total);
        else if (currentIndex < total) jumpTo(currentIndex + total);
    }

    function moveTo(index) {
        currentIndex = index;
        setPosition(index, true);
        window.clearTimeout(normalizeTimer);
        normalizeTimer = window.setTimeout(normalize, moveDuration + 30);
    }

    function moveNext() {
        moveTo(currentIndex + 1);
    }

    function stopAutoplay() {
        window.clearInterval(autoplayTimer);
    }

    function startAutoplay() {
        stopAutoplay();
        if (isMarquee()) return;   // PCはCSSで流し続ける
        autoplayTimer = window.setInterval(moveNext, moveDuration + pauseDuration);
    }

    function getTranslateX() {
        const transform = window.getComputedStyle(track).transform;
        return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m41;
    }

    function finishDragging(event) {
        if (!isDragging || event.pointerId !== activePointerId) return;

        isDragging = false;
        activePointerId = null;
        viewport.style.cursor = 'grab';

        const targetOffset = -getTranslateX();
        const cards = Array.from(track.children);
        const nearestIndex = cards.reduce((bestIndex, card, index) => {
            const distance = Math.abs(card.offsetLeft - targetOffset);
            const bestDistance = Math.abs(cards[bestIndex].offsetLeft - targetOffset);
            return distance < bestDistance ? index : bestIndex;
        }, 0);

        moveTo(nearestIndex);
        startAutoplay();
    }

    viewport.addEventListener('pointerdown', (event) => {
        if (isMarquee()) return;   // PCはドラッグしない
        if (!event.isPrimary) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if (event.target instanceof Element && event.target.closest('button')) return;

        window.clearTimeout(normalizeTimer);
        normalize();   // 中のセットに戻してから掴む（左右どちらにも十分な商品がある）

        isDragging = true;
        activePointerId = event.pointerId;
        dragStartX = event.clientX;
        dragStartTranslate = getTranslateX();

        stopAutoplay();

        track.style.transition = 'none';
        track.style.transform = `translateX(${dragStartTranslate}px)`;
        viewport.style.cursor = 'grabbing';
        viewport.setPointerCapture(activePointerId);
    });

    viewport.addEventListener('pointermove', (event) => {
        if (!isDragging || event.pointerId !== activePointerId) return;

        const distance = event.clientX - dragStartX;
        track.style.transform =
            `translateX(${dragStartTranslate + distance}px)`;
    });

    viewport.addEventListener('pointerup', finishDragging);
    viewport.addEventListener('pointercancel', finishDragging);

    // ---------- PC／SPの切り替え ----------
    function applyMode() {
        const marquee = isMarquee();
        carousel.classList.toggle('is-marquee', marquee);
        viewport.style.touchAction = marquee ? '' : 'pan-y';
        viewport.style.cursor = marquee ? '' : 'grab';

        window.clearTimeout(normalizeTimer);
        stopAutoplay();

        if (marquee) {
            // 位置はCSSのアニメーションに任せる
            track.style.transition = '';
            track.style.transform = '';
        } else {
            jumpTo(total);
            startAutoplay();
        }
    }

    pcQuery.addEventListener('change', applyMode);

    // 画面の幅が変わると、カードの位置（px）も変わるので合わせ直す
    window.addEventListener('resize', () => {
        if (!isMarquee() && !isDragging) jumpTo(currentIndex);
    });

    // ---------- モーダル ----------
    function closeModal() {
        if (modal.hidden) return;

        modal.hidden = true;
        document.body.classList.remove('product-modal-open');
        startAutoplay();

        if (lastTrigger?.isConnected) lastTrigger.focus();
    }

    carousel.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;

        const button = event.target.closest('.product-card__plus');
        if (!button) return;

        const card = button.closest('.product-card');
        if (!card) return;

        lastTrigger = button;
        modalTitle.textContent = card.dataset.productName;
        modal.hidden = false;
        document.body.classList.add('product-modal-open');
        stopAutoplay();
        closeButton.focus();
    });

    modal.addEventListener('click', (event) => {
        if (event.target instanceof Element &&
            event.target.closest('[data-modal-close]')) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeModal();
    });

    applyMode();
});

document.addEventListener('DOMContentLoaded', () => {
    const targets = document.querySelectorAll('.para');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
        targets.forEach((el) => el.classList.add('done'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('done');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.6 });

    targets.forEach((el) => observer.observe(el));
});

document.addEventListener('DOMContentLoaded', () => {
    const backgrounds = document.querySelectorAll('.commitment-1, .commitment-2');
    if (!backgrounds.length) return;

    if (!('IntersectionObserver' in window)) {
        backgrounds.forEach((el) => el.classList.add('is-bg-visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-bg-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.05, rootMargin: '0px 0px -10% 0px' });

    backgrounds.forEach((el) => observer.observe(el));
});

document.addEventListener('DOMContentLoaded', () => {
    const slider = document.querySelector('[data-business-slider]');
    if (!slider) return;

    const track = slider.querySelector('.business-slider__track');
    // PCのループ用コピー（.is-copy）は数えない
    const slides = Array.from(track.querySelectorAll('.business-slider__item:not(.is-copy)'));
    if (slides.length < 2) return;

    const pcQuery = window.matchMedia('(min-width: 768px)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const total = slides.length;
    const interval = 4000;   // SP：切り替わる間隔（4秒）
    let index = 0;
    let timer = null;

    // SP用：最後の次に1枚目を見せるためのコピー
    const loopClone = slides[0].cloneNode(true);
    loopClone.setAttribute('aria-hidden', 'true');

    const move = (i) => {
        track.style.transform = `translateX(-${i * 100}%)`;
    };

    const next = () => {
        index += 1;
        move(index);

        // コピーまで来たら、アニメーションなしで1枚目に戻す
        if (index === total) {
            track.addEventListener('transitionend', () => {
                if (pcQuery.matches) return;
                track.style.transition = 'none';
                index = 0;
                move(0);
                void track.offsetWidth;   // 再描画を挟む
                track.style.transition = '';
            }, { once: true });
        }
    };

    const applyMode = () => {
        window.clearInterval(timer);
        timer = null;

        if (pcQuery.matches) {
            // PC：動きはCSSのアニメーションに任せる
            loopClone.remove();
            track.style.transition = '';
            track.style.transform = '';
            index = 0;
            return;
        }

        // SP：1枚ずつ切り替える
        track.append(loopClone);
        track.style.transition = 'none';
        index = 0;
        move(0);
        void track.offsetWidth;
        track.style.transition = '';

        if (!reduceMotion.matches) {
            timer = window.setInterval(next, interval);
        }
    };

    pcQuery.addEventListener('change', applyMode);
    applyMode();
});

document.addEventListener('DOMContentLoaded', () => {
    const buttons = document.querySelectorAll('.business-stores__btn, [data-more-btn]');
    buttons.forEach((button) => {
        const targetId = button.getAttribute('aria-controls');
        const more = targetId ? document.getElementById(targetId) : null;
        if (!more) return;

        const label = button.querySelector('.business-stores__btn-text');
        const closedText = label ? label.textContent.trim() : '続きを見る';

        button.addEventListener('click', () => {
            const isOpen = more.classList.toggle('is-open');
            button.setAttribute('aria-expanded', String(isOpen));
            if (label) {
                label.textContent = isOpen ? '閉じる' : closedText;
            }
        });
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
        items.forEach((el) => el.classList.add('is-inview'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    items.forEach((el) => observer.observe(el));
});

// beans：背景の帯と、カタカタアニメーションをスクロールで発火
document.addEventListener('DOMContentLoaded', () => {
    const items = document.querySelectorAll('.bean-item');
    const standaloneKatakata = Array.from(document.querySelectorAll('.katakata'))
        .filter((el) => !el.closest('.bean-item'));

    if (!('IntersectionObserver' in window)) {
        items.forEach((el) => {
            el.classList.add('is-bg-visible');
            el.querySelectorAll('.katakata').forEach((k) => k.classList.add('is-katakata'));
        });
        standaloneKatakata.forEach((el) => el.classList.add('is-katakata'));
        return;
    }

    // 1. 商品ブロック（背景スライドインと同時に中の .katakata を動かす）
    if (items.length) {
        const itemObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-bg-visible');
                entry.target.querySelectorAll('.katakata').forEach((k) => {
                    k.classList.add('is-katakata');
                });
                itemObserver.unobserve(entry.target);
            });
        }, { threshold: 0.2, rootMargin: '0px 0px -10% 0px' });

        items.forEach((el) => itemObserver.observe(el));
    }

    // 2. .bean-item 以外の場所に単体で置かれた .katakata 用
    if (standaloneKatakata.length) {
        const katakataObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-katakata');
                katakataObserver.unobserve(entry.target);
            });
        }, { threshold: 0.2, rootMargin: '0px 0px -10% 0px' });

        standaloneKatakata.forEach((el) => katakataObserver.observe(el));
    }
});

// beans：商品詳細モーダル
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('beanModal');
    if (!modal) return;

    const dialog = modal.querySelector('.bean-modal__dialog');
    const title = modal.querySelector('.bean-modal__title');
    const body = modal.querySelector('.bean-modal__body');
    const closeButton = modal.querySelector('.bean-modal__close');
    let lastTrigger = null;

    const openModal = (button) => {
        const item = button.closest('.bean-item');
        const detail = item && item.querySelector('.bean-item__detail');
        if (!item || !detail) return;

        lastTrigger = button;
        title.textContent = Array.from(item.querySelectorAll('.bean-item__name > span'))
            .map((span) => span.textContent.trim())
            .join(' ');
        body.innerHTML = detail.innerHTML;   // 非表示ブロックの中身を差し込む
        modal.hidden = false;
        document.body.classList.add('bean-modal-open');
        closeButton.focus();
    };

    const closeModal = () => {
        if (modal.hidden) return;
        modal.hidden = true;
        body.innerHTML = '';
        document.body.classList.remove('bean-modal-open');
        if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus();
    };

    document.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;

        const plus = event.target.closest('.bean-item__plus');
        if (plus) {
            openModal(plus);
            return;
        }
        if (event.target.closest('[data-bean-modal-close]')) closeModal();
    });

    document.addEventListener('keydown', (event) => {
        if (modal.hidden) return;

        if (event.key === 'Escape') {
            closeModal();
            return;
        }

        // Tab キーでモーダルの外に出ないようにする
        if (event.key === 'Tab') {
            const focusable = dialog.querySelectorAll(
                'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
            );
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const siteMenu = document.getElementById('siteMenu');

    if (!hamburgerBtn || !siteMenu) return;

    // PC幅では、ナビをヘッダーに常に表示する（ハンバーガーは使わない）
    const pcQuery = window.matchMedia('(min-width: 768px)');

    // PCでは aria-hidden を外す（付いたままだと、読み上げで飛ばされるため）
    const syncMenuAria = () => {
        if (pcQuery.matches) {
            siteMenu.removeAttribute('aria-hidden');
        } else {
            siteMenu.setAttribute('aria-hidden', String(!siteMenu.classList.contains('is-open')));
        }
    };

    const toggleMenu = (forceClose = false) => {
        const isOpen = forceClose ? false : !hamburgerBtn.classList.contains('is-open');

        hamburgerBtn.classList.toggle('is-open', isOpen);
        siteMenu.classList.toggle('is-open', isOpen);
        document.body.classList.toggle('menu-open', isOpen);

        hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
        hamburgerBtn.setAttribute('aria-label', isOpen ? 'メニューを閉じる' : 'メニューを開く');
        syncMenuAria();
    };

    hamburgerBtn.addEventListener('click', () => {
        toggleMenu();
    });

    // メニュー内リンクをクリックしたら閉じる
    siteMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => toggleMenu(true));
    });

    // 画面幅がPCに切り替わったら、SPで開いていたメニューを閉じる
    pcQuery.addEventListener('change', () => {
        if (pcQuery.matches) toggleMenu(true);
        syncMenuAria();
    });

    syncMenuAria();
});

// about：PC用「経歴」「資格・実績等」タブ切り替え
document.addEventListener('DOMContentLoaded', () => {
    const tabRoot = document.querySelector('[data-profile-tabs]');
    if (!tabRoot) return;

    const tabs = Array.from(tabRoot.querySelectorAll('[role="tab"]'));
    const panels = Array.from(tabRoot.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length || !panels.length) return;

    const activateTab = (targetTab) => {
        const targetId = targetTab.dataset.tabTarget;

        tabs.forEach((tab) => {
            const isSelected = tab === targetTab;
            tab.classList.toggle('is-active', isSelected);
            tab.setAttribute('aria-selected', String(isSelected));
        });

        panels.forEach((panel) => {
            panel.classList.toggle('is-active', panel.id === targetId);
        });
    };

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => activateTab(tab));

        tab.addEventListener('keydown', (event) => {
            const currentIndex = tabs.indexOf(tab);
            if (event.key === 'ArrowRight') {
                event.preventDefault();
                const next = tabs[(currentIndex + 1) % tabs.length];
                activateTab(next);
                next.focus();
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                const prev = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
                activateTab(prev);
                prev.focus();
            }
        });
    });
});