(() => {
    'use strict';

    const gallery = document.getElementById('galeria');
    const dialog = document.getElementById('photo-viewer');
    if (!gallery || !dialog) return;

    const frame = gallery.querySelector('[data-gallery-frame]');
    const tiles = frame.querySelector('.plate-tiles');
    const image = gallery.querySelector('#plate-image');
    const caption = gallery.querySelector('#plate-caption');
    const count = gallery.querySelector('#plate-count');
    const enlarge = gallery.querySelector('[data-expand]');
    const viewerImage = dialog.querySelector('#viewer-image');
    const viewerCaption = dialog.querySelector('#viewer-caption');
    const closeButton = dialog.querySelector('[data-close]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const slides = [
        {
            src: 'theme/atlas/obradoiro.webp',
            caption: 'Fachada do Obradoiro',
            alt: 'Vista artística da fachada da catedral com as duas torres iluminadas pelo sol de fim de tarde.',
            credit: 'Vista artística criada com o ImageGen para a Expedição Compostela.',
            position: 'center top'
        },
        {
            src: 'content/resources/30.jfif',
            caption: 'Cristo em Majestade',
            alt: 'Detalhe das figuras esculpidas no Pórtico da Glória, com Cristo de mãos erguidas.',
            credit: 'Pórtico da Glória. Imagem creditada no acervo do curso ao Turismo da Galícia.',
            position: 'center 48%'
        },
        {
            src: 'content/resources/8.jfif',
            caption: 'Catedral e centro histórico',
            alt: 'As torres da catedral se erguem sobre os telhados do centro histórico de Santiago de Compostela.',
            credit: 'Santiago de Compostela. Imagem creditada no acervo do curso a Herodotus Travel.',
            position: 'center 45%'
        }
    ];
    const requests = new Map();
    const errorMessage = document.createElement('span');
    errorMessage.className = 'plate-feedback';
    errorMessage.setAttribute('role', 'status');
    gallery.append(errorMessage);

    let current = 0;
    let requested = 0;
    let revision = 0;
    let tileTimer = 0;

    function load(slide) {
        if (!requests.has(slide.src)) {
            const loading = new Promise((resolve, reject) => {
                const next = new Image();
                next.onload = async () => {
                    if (next.decode) {
                        try { await next.decode(); } catch { /* A loaded image can still be displayed. */ }
                    }
                    resolve(next);
                };
                next.onerror = () => reject(new Error('Imagem indisponível'));
                next.src = slide.src;
            });
            requests.set(slide.src, loading);
            loading.catch(() => requests.delete(slide.src));
        }
        return requests.get(slide.src);
    }

    function resetTiles() {
        window.clearTimeout(tileTimer);
        tiles.replaceChildren();
    }

    function showInDialog() {
        const slide = slides[current];
        viewerImage.src = slide.src;
        viewerImage.alt = slide.alt;
        viewerCaption.textContent = slide.caption + '. ' + slide.credit;
    }

    function commit(index) {
        const slide = slides[index];
        current = index;
        image.src = slide.src;
        image.alt = slide.alt;
        image.style.objectPosition = slide.position;
        caption.textContent = slide.caption;
        count.textContent = String(index + 1).padStart(2, '0') + ' / 03';
        if (dialog.open) showInDialog();
        resetTiles();
    }

    function collage(next, index) {
        const columns = 4;
        const rows = 3;
        const group = document.createDocumentFragment();
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const tile = document.createElement('span');
                tile.className = 'plate-tile';
                tile.style.setProperty('--tile-delay', (column + row) * 42 + 'ms');
                const fragment = next.cloneNode();
                fragment.alt = '';
                fragment.style.left = (-column * 100) + '%';
                fragment.style.top = (-row * 100) + '%';
                fragment.style.objectPosition = slides[index].position;
                tile.append(fragment);
                group.append(tile);
            }
        }
        tiles.replaceChildren(group);
        tileTimer = window.setTimeout(() => commit(index), 650);
    }

    async function change(delta) {
        const ticket = ++revision;
        requested = (requested + delta + slides.length) % slides.length;
        const index = requested;
        resetTiles();
        frame.classList.remove('is-dotted');
        errorMessage.textContent = '';
        if (index === current) return;
        try {
            const next = await load(slides[index]);
            if (revision !== ticket) return;
            if (dialog.open || reduceMotion.matches) commit(index);
            else collage(next, index);
        } catch {
            if (revision !== ticket) return;
            requested = current;
            errorMessage.textContent = 'Não foi possível carregar a imagem. Tente novamente.';
            if (dialog.open) viewerCaption.textContent = errorMessage.textContent;
        }
    }

    function openViewer() {
        if (typeof dialog.showModal !== 'function') {
            window.location.assign(slides[current].src);
            return;
        }
        showInDialog();
        dialog.showModal();
        closeButton.focus({ preventScroll: true });
        if (reduceMotion.matches || typeof viewerImage.animate !== 'function') return;
        const from = image.getBoundingClientRect();
        const to = viewerImage.getBoundingClientRect();
        if (!from.width || !to.width || !to.height) return;
        const x = from.left + from.width / 2 - (to.left + to.width / 2);
        const y = from.top + from.height / 2 - (to.top + to.height / 2);
        const scale = Math.min(1, from.width / to.width, from.height / to.height);
        viewerImage.animate([
            { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0.65 },
            { transform: 'none', opacity: 1 }
        ], { duration: 390, easing: 'cubic-bezier(.19,.75,.26,1)' });
    }

    function arrowKeys(event) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        change(event.key === 'ArrowLeft' ? -1 : 1);
    }

    gallery.querySelector('[data-prev]').addEventListener('click', () => change(-1));
    gallery.querySelector('[data-next]').addEventListener('click', () => change(1));
    for (const [step, label, symbol] of [[-1, 'Imagem anterior', '←'], [1, 'Próxima imagem', '→']]) {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = step < 0 ? 'viewer-prev' : 'viewer-next';
        control.setAttribute('aria-label', label);
        control.textContent = symbol;
        control.addEventListener('click', () => change(step));
        dialog.append(control);
    }
    gallery.addEventListener('keydown', arrowKeys);
    enlarge.addEventListener('click', openViewer);
    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', arrowKeys);
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => enlarge.focus({ preventScroll: true }));
    frame.addEventListener('animationend', event => {
        if (event.animationName === 'plate-dot-open') frame.classList.remove('is-dotted');
    });
    image.style.objectPosition = slides[0].position;
    function initialReveal() {
        if (image.naturalWidth && !reduceMotion.matches && revision === 0) frame.classList.add('is-dotted');
    }
    if (image.complete) initialReveal();
    else image.addEventListener('load', initialReveal, { once: true });
    gallery.classList.add('is-interactive');
})();
