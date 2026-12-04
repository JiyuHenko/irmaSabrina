(() => {
    const region = document.getElementById('planta-interativa');
    if (!region) return;
    const svg = region.querySelector('.pr-svg');
    const orientation = svg.querySelector('[data-orientacao]');
    const markers = [...svg.querySelectorAll('.pr-pin')];
    const chips = [...region.querySelectorAll('.pr-chip')];
    const areas = [...svg.querySelectorAll('.pr-area')];
    const cards = [...region.querySelectorAll('[data-ficha]')];
    const zoomOut = region.querySelector('[data-zoom="menos"]');
    const zoomIn = region.querySelector('[data-zoom="mais"]');
    const scales = [1, 1.5, 2, 3];
    let selected = markers[0];
    let vertical;
    let bounds;
    let center;
    let scaleIndex = 0;
    let drag = null;
    let suppressClick = false;

    function selectedPoint() {
        const matrix = selected.transform.baseVal.getItem(0).matrix;
        return vertical ? {x: matrix.e, y: matrix.f} : {x: 600 - matrix.f, y: matrix.e};
    }

    function updateView() {
        const scale = scales[scaleIndex];
        const width = bounds.width / scale;
        const height = bounds.height / scale;
        const x = Math.max(bounds.x, Math.min(center.x - width / 2, bounds.x + bounds.width - width));
        const y = Math.max(bounds.y, Math.min(center.y - height / 2, bounds.y + bounds.height - height));
        center = {x: x + width / 2, y: y + height / 2};
        svg.setAttribute('viewBox', [x, y, width, height].join(' '));
        svg.classList.toggle('pr-ampliada', scale > 1);
        zoomOut.disabled = scaleIndex === 0;
        zoomIn.disabled = scaleIndex === scales.length - 1;
        region.querySelector('[data-escala]').textContent = Math.round(scale * 100) + '%';
    }

    function layout() {
        const portrait = region.getBoundingClientRect().width < 465;
        if (portrait === vertical) return;
        vertical = portrait;
        orientation.setAttribute('transform', portrait ? 'matrix(1 0 0 1 0 0)' : 'matrix(0 1 -1 0 600 0)');
        svg.toggleAttribute('data-portrait', portrait);
        bounds = portrait ? {x: -22, y: -22, width: 428, height: 644} : {x: -24, y: -24, width: 648, height: 432};
        center = selectedPoint();
        updateView();
    }

    function selectPlace(key) {
        const next = markers.find(marker => marker.dataset.lugar === key);
        if (!next) return;
        selected = next;
        markers.forEach(marker => {
            marker.toggleAttribute('data-ativa', marker === next);
            marker.setAttribute('aria-pressed', String(marker === next));
        });
        chips.forEach(chip => {
            if (chip.dataset.lugar === key) chip.setAttribute('aria-current', 'true');
            else chip.removeAttribute('aria-current');
        });
        areas.forEach(area => area.toggleAttribute('data-ativa', area.dataset.area === key));
        cards.forEach(card => { card.hidden = card.dataset.ficha !== key; });
        if (scaleIndex > 0) {
            center = selectedPoint();
            updateView();
        }
    }

    function setScale(index) {
        const next = Math.max(0, Math.min(index, scales.length - 1));
        // Focus the first magnification on the chosen room, keeping manual framing after that.
        if (scaleIndex === 0 && next > 0) center = selectedPoint();
        scaleIndex = next;
        updateView();
    }

    region.addEventListener('click', event => {
        if (suppressClick && svg.contains(event.target)) {
            event.preventDefault();
            return;
        }
        const place = event.target.closest('[data-lugar], [data-area]');
        if (place) {
            event.preventDefault();
            selectPlace(place.dataset.lugar || place.dataset.area);
        }
        const zoom = event.target.closest('[data-zoom]')?.dataset.zoom;
        if (zoom === 'inicio') setScale(0);
        if (zoom === 'menos') setScale(scaleIndex - 1);
        if (zoom === 'mais') setScale(scaleIndex + 1);
    });
    svg.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const marker = event.target.closest('.pr-pin');
        if (marker && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            selectPlace(marker.dataset.lugar);
            return;
        }
        if (!scaleIndex) return;
        const vectors = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
        const direction = vectors[event.key];
        if (!direction) return;
        event.preventDefault();
        const step = Math.min(svg.viewBox.baseVal.width, svg.viewBox.baseVal.height) / 7;
        center.x += direction[0] * step;
        center.y += direction[1] * step;
        updateView();
    });
    svg.addEventListener('pointerdown', event => {
        suppressClick = false;
        if (!scaleIndex || event.button !== 0 || !event.isPrimary) return;
        const matrix = svg.getScreenCTM();
        if (!matrix?.a) return;
        drag = {
            id: event.pointerId, x: event.clientX, y: event.clientY, center: {...center},
            unitsPerPixel: 1 / matrix.a, moved: false
        };
    });
    svg.addEventListener('pointermove', event => {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved) {
            if (Math.hypot(dx, dy) < 5) return;
            drag.moved = true;
            svg.classList.add('pr-drag');
            svg.setPointerCapture(event.pointerId);
        }
        center = {x: drag.center.x - dx * drag.unitsPerPixel, y: drag.center.y - dy * drag.unitsPerPixel};
        updateView();
    });
    function endDrag(event) {
        if (!drag || drag.id !== event.pointerId) return;
        suppressClick = drag.moved;
        drag = null;
        svg.classList.remove('pr-drag');
        if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
        // The browser dispatches the synthetic click after pointerup in the same task.
        if (suppressClick) setTimeout(() => { suppressClick = false; }, 0);
    }
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);
    svg.addEventListener('pointerleave', event => {
        if (drag && !drag.moved) endDrag(event);
    });
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(region);
    else window.addEventListener('resize', layout);
    const landingPlace = markers.find(marker => '#ficha-' + marker.dataset.lugar === location.hash);
    selectPlace((landingPlace || selected).dataset.lugar);
    svg.setAttribute('data-enhanced', '');
    region.querySelector('.pr-tools').hidden = false;
    region.querySelector('.pr-ajuda').hidden = false;
})();
