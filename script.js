(() => {
    'use strict';

    function setLanguage(lang, save = false) {
        const htmlTag = document.documentElement;
        const langBtn = document.getElementById('langToggleBtn');

        if (lang === 'en') {
            htmlTag.classList.add('lang-en-active');
            htmlTag.setAttribute('lang', 'en');
            if (htmlTag.dataset.titleEn) document.title = htmlTag.dataset.titleEn;
            if (langBtn) langBtn.textContent = 'CZ';
        } else {
            htmlTag.classList.remove('lang-en-active');
            htmlTag.setAttribute('lang', 'cs');
            if (htmlTag.dataset.titleCs) document.title = htmlTag.dataset.titleCs;
            if (langBtn) langBtn.textContent = 'EN';
        }

        if (save) {
            try {
                localStorage.setItem('preferredLang', lang);
            } catch {}
        }
    }

    function getSavedLanguage() {
        try {
            return localStorage.getItem('preferredLang');
        } catch {
            return null;
        }
    }

    const navLang = (navigator.language || '').toLowerCase();
    const browserLang = navLang && !navLang.startsWith('cs') && !navLang.startsWith('sk') ? 'en' : 'cs';
    const savedLang = getSavedLanguage() || browserLang;
    setLanguage(savedLang, false);

    const langToggleBtn = document.getElementById('langToggleBtn');
    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', () => {
            const currentLang = document.documentElement.getAttribute('lang');
            setLanguage(currentLang === 'cs' ? 'en' : 'cs', true);
        });
    }

    const menuToggleBtn = document.getElementById('menuToggleBtn');
    const menu = document.getElementById('mobileMenu');

    if (menuToggleBtn && menu) {
        function toggleMenu(forceClose = false) {
            const isOpen = forceClose ? false : !menu.classList.contains('open');
            menu.classList.toggle('open', isOpen);
            menuToggleBtn.setAttribute('aria-expanded', String(isOpen));
        }

        menuToggleBtn.addEventListener('click', () => toggleMenu());

        document.addEventListener('click', (event) => {
            if (menu.classList.contains('open') && !menu.contains(event.target) && !menuToggleBtn.contains(event.target)) {
                toggleMenu(true);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && menu.classList.contains('open')) {
                toggleMenu(true);
                menuToggleBtn.focus();
            }
        });
    }

    const copyIcon = '<svg class="contact-copy-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
    const checkIcon = '<svg class="contact-copy-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    const mobileQuery = window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)');

    function fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch {}
        document.body.removeChild(textarea);
        return copied;
    }

    function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text)
                .then(() => true)
                .catch(() => fallbackCopy(text));
        }
        return Promise.resolve(fallbackCopy(text));
    }

    function setupContactReveal({ btnId, revealId, textId, copyBtnId, encoded, linkPrefix = '' }) {
        const btn = document.getElementById(btnId);
        const reveal = document.getElementById(revealId);
        const textEl = document.getElementById(textId);
        const copyBtn = document.getElementById(copyBtnId);

        if (!btn || !reveal || !textEl || !copyBtn) return;

        let copyTimeout;
        const decode = () => encoded.map(code => String.fromCharCode(code - 5)).join('');

        function syncMobileLink() {
            if (!linkPrefix || reveal.hidden) return;
            if (mobileQuery.matches) {
                textEl.href = linkPrefix + decode().replace(/\s+/g, '');
            } else {
                textEl.removeAttribute('href');
            }
        }

        btn.addEventListener('click', () => {
            textEl.textContent = decode();
            btn.hidden = true;
            btn.setAttribute('aria-expanded', 'true');
            reveal.hidden = false;
            syncMobileLink();
            copyBtn.focus();
        });

        if (linkPrefix) {
            mobileQuery.addEventListener('change', syncMobileLink);
        }

        copyBtn.addEventListener('click', () => {
            copyToClipboard(decode()).then((copied) => {
                if (!copied) return;
                copyBtn.innerHTML = checkIcon;
                copyBtn.classList.add('copied');
                clearTimeout(copyTimeout);
                copyTimeout = setTimeout(() => {
                    copyBtn.innerHTML = copyIcon;
                    copyBtn.classList.remove('copied');
                }, 1500);
            });
        });
    }

    setupContactReveal({
        btnId: 'emailBtn',
        revealId: 'emailReveal',
        textId: 'emailText',
        copyBtnId: 'emailCopyBtn',
        encoded: [114, 102, 110, 113, 69, 119, 110, 104, 109, 102, 119, 105, 113, 122, 112, 116, 120, 127, 51, 104, 127]
    });

    setupContactReveal({
        btnId: 'phoneBtn',
        revealId: 'phoneReveal',
        textId: 'phoneText',
        copyBtnId: 'phoneCopyBtn',
        encoded: [48, 57, 55, 53, 37, 60, 56, 53, 37, 55, 60, 57, 37, 57, 57, 53],
        linkPrefix: 'tel:'
    });

    function setupPdfModal() {
        const modal = document.getElementById('pdfModal');
        const initialFrame = document.getElementById('pdfModalFrame');
        const modalBody = initialFrame ? initialFrame.parentElement : null;
        const openLink = document.getElementById('pdfModalOpenLink');
        const closeBtn = document.getElementById('pdfModalCloseBtn');
        const titleCs = document.getElementById('pdfModalTitleCs');
        const titleEn = document.getElementById('pdfModalTitleEn');
        const triggers = document.querySelectorAll('[data-pdf-src]');

        if (!modal || !modalBody || !openLink || !closeBtn || !triggers.length) return;

        const frameTitle = initialFrame.title;
        initialFrame.remove();

        let lastFocusedEl = null;

        function cleanupModal() {
            document.body.classList.remove('modal-open');
            modalBody.replaceChildren();
            if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
                lastFocusedEl.focus();
            }
            lastFocusedEl = null;
        }

        function openModal(trigger) {
            const src = trigger.dataset.pdfSrc;
            if (!src || modal.open) return;

            lastFocusedEl = document.activeElement;
            const frame = document.createElement('iframe');
            frame.id = 'pdfModalFrame';
            frame.className = 'pdf-modal-frame';
            frame.title = frameTitle;
            frame.src = src;
            modalBody.replaceChildren(frame);

            openLink.href = src;
            if (titleCs) titleCs.textContent = trigger.dataset.pdfTitleCs || 'Poster';
            if (titleEn) titleEn.textContent = trigger.dataset.pdfTitleEn || 'Poster';

            document.body.classList.add('modal-open');
            modal.showModal();
            closeBtn.focus();
        }

        function closeModal() {
            if (!modal.open) return;
            modal.close();
        }

        triggers.forEach((trigger) => {
            trigger.addEventListener('click', (event) => {
                if (mobileQuery.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                openModal(trigger);
            });
        });

        closeBtn.addEventListener('click', closeModal);

        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                closeModal();
            }
        });

        modal.addEventListener('close', cleanupModal);
    }

    setupPdfModal();
})();
