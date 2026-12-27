const tree = document.querySelector('.tree');
const originalTreeHTML = tree.innerHTML;

const searchInput = document.getElementById('searchInput');
const searchStatus = document.getElementById('searchStatus');

const treeViewer = document.getElementById('treeViewer');
const fullscreenToggle = document.getElementById('fullscreenToggle');

const zoomInButton = document.getElementById('zoomIn');
const zoomOutButton = document.getElementById('zoomOut');
const fitScreenButton = document.getElementById('fitScreen');
const zoomLevelDisplay = document.getElementById('zoomLevel');

const treeScroll = document.querySelector('.tree-scroll');

let currentZoom = 1;
let isFitMode = false;

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 1.50;
const ZOOM_STEP = 0.05;


// TREE EXPAND AND COLLAPSE

tree.addEventListener('click', (event) => {
    const button = event.target.closest('.node-toggle');

    if (!button) return;

    const item = button.closest('li');
    const isCollapsed = item.classList.toggle('collapsed');

    button.textContent = isCollapsed ? '+' : '−';
    button.setAttribute('aria-expanded', String(!isCollapsed));
});

function setAllBranches(expand) {
    tree.querySelectorAll('li').forEach((item) => {
        if (item.querySelector(':scope > ul')) {
            item.classList.toggle('collapsed', !expand);

            const button = item.querySelector(
                ':scope > .person-card .node-toggle'
            );

            if (button) {
                button.textContent = expand ? '−' : '+';
                button.setAttribute('aria-expanded', String(expand));
            }
        }
    });
}

document.getElementById('expandAll').addEventListener('click', () => {
    setAllBranches(true);
});

document.getElementById('collapseAll').addEventListener('click', () => {
    setAllBranches(false);
});


// SEARCH

function normalizeText(text) {
    return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function expandBranch(branch) {
    branch.querySelectorAll('li').forEach(item => {
        item.classList.remove('collapsed');

        const button = item.querySelector(
            ':scope > .person-card .node-toggle'
        );

        if (button) {
            button.textContent = '−';
            button.setAttribute('aria-expanded', 'true');
        }
    });

    branch.classList.remove('collapsed');
}

searchInput.addEventListener('input', () => {
    const query = normalizeText(searchInput.value);

    if (!query) {
        tree.innerHTML = originalTreeHTML;
        searchStatus.textContent = '';
        tree.style.zoom = currentZoom;
        return;
    }

    const source = document.createElement('div');
    source.innerHTML = originalTreeHTML;

    const allItems = [...source.querySelectorAll('li')];

    let matches = allItems.filter(item => {
        const card = item.querySelector(':scope > .person-card');

        if (!card) return false;

        const name = card.querySelector('.person-name')?.textContent || '';

        return normalizeText(name) === query;
    });

    if (matches.length === 0) {
        matches = allItems.filter(item => {
            const card = item.querySelector(':scope > .person-card');

            if (!card) return false;

            const note = card.querySelector('.person-note')?.textContent || '';

            return note.split(/[·|]/).map(normalizeText).includes(query);
        });
    }

    if (matches.length === 0) {
        matches = allItems.filter(item => {
            const card = item.querySelector(':scope > .person-card');

            if (!card) return false;

            const name = card.querySelector('.person-name')?.textContent || '';

            return normalizeText(name).includes(query);
        });
    }

    tree.innerHTML = '';

    if (matches.length === 0) {
        searchStatus.textContent = 'No matching person found';
        tree.style.zoom = currentZoom;
        return;
    }

    const newRoot = document.createElement('ul');

    matches.forEach(match => {
        const selectedBranch = match.cloneNode(true);

        selectedBranch.classList.remove(
            'search-match',
            'search-hidden'
        );

        expandBranch(selectedBranch);
        newRoot.appendChild(selectedBranch);
    });

    tree.appendChild(newRoot);
    tree.style.zoom = currentZoom;

    if (matches.length === 1) {
        const personName = matches[0].querySelector(
            ':scope > .person-card .person-name'
        ).textContent;

        searchStatus.textContent = 'Showing the lineage of ' + personName;
    } else {
        searchStatus.textContent = `${matches.length} matching people found`;
    }
});


// FOOTER YEAR

document.getElementById('year').textContent =
    new Date().getFullYear();


// MOBILE MENU

const menuToggle = document.getElementById('menuToggle');

menuToggle.addEventListener('click', () => {
    document.querySelector('.main-nav').classList.toggle('open');
});


// FULLSCREEN

if (treeViewer && fullscreenToggle) {
    fullscreenToggle.addEventListener('click', async () => {
        try {
            if (!document.fullscreenElement) {
                await treeViewer.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            console.error('Fullscreen error:', error);
        }
    });

    document.addEventListener('fullscreenchange', () => {
        fullscreenToggle.textContent =
            document.fullscreenElement === treeViewer
                ? '✕ Exit Full Screen'
                : '⛶ Full Screen';

        treeScroll.classList.remove('fit-mode');
    });
}


// ZOOM SYSTEM

function applyZoom(zoom) {
    currentZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, zoom)
    );

    tree.style.zoom = currentZoom;

    zoomLevelDisplay.textContent =
        Math.round(currentZoom * 100) + '%';
    
    isFitMode = false;

    fitScreenButton.textContent = 'Fit to Screen';
}

zoomInButton.addEventListener('click', () => {
    applyZoom(currentZoom + ZOOM_STEP);
});

zoomOutButton.addEventListener('click', () => {
    applyZoom(currentZoom - ZOOM_STEP);
});


// FIT TO SCREEN / RETURN TO 100%

function fitTreeToScreen() {

    // If already fitted, return to 100%

    if (isFitMode) {
        treeScroll.classList.remove('fit-mode');

        applyZoom(1);

        treeScroll.scrollTop = 0;
        treeScroll.scrollLeft = 0;

        return;
    }

    // Activate fit mode

    if (!document.fullscreenElement) {
        treeScroll.classList.add('fit-mode');
    }

    tree.style.zoom = 1;

    requestAnimationFrame(() => {

        const availableWidth = treeScroll.clientWidth - 40;
        const availableHeight = treeScroll.clientHeight - 40;

        const treeWidth = tree.scrollWidth;
        const treeHeight = tree.scrollHeight;

        if (
            availableWidth <= 0 ||
            availableHeight <= 0 ||
            treeWidth <= 0 ||
            treeHeight <= 0
        ) {
            applyZoom(1);
            return;
        }

        const widthScale = availableWidth / treeWidth;
        const heightScale = availableHeight / treeHeight;

        const bestScale = Math.min(
            widthScale,
            heightScale,
            1
        );

        currentZoom = Math.max(MIN_ZOOM, bestScale);

        tree.style.zoom = currentZoom;

        zoomLevelDisplay.textContent =
            Math.round(currentZoom * 100) + '%';

        isFitMode = true;

        fitScreenButton.textContent = 'Return to 100%';

        treeScroll.scrollTop = 0;
        treeScroll.scrollLeft = 0;
    });
}

fitScreenButton.addEventListener('click', fitTreeToScreen);


// TOUCHSCREEN PINCH ZOOM AND PAN

const activeTouches = new Map();

let touchStartDistance = 0;
let touchStartZoom = 1;
let touchAnchorX = 0;
let touchAnchorY = 0;

let touchPanStartX = 0;
let touchPanStartY = 0;
let touchScrollLeft = 0;
let touchScrollTop = 0;

function getTouchDistance(p1, p2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    return Math.sqrt(dx * dx + dy * dy);
}

function startPinch() {
    const points = [...activeTouches.values()];

    if (points.length !== 2) return;

    touchStartDistance = getTouchDistance(points[0], points[1]);
    touchStartZoom = currentZoom;

    const rect = treeScroll.getBoundingClientRect();

    const centerX =
        (points[0].x + points[1].x) / 2 - rect.left;

    const centerY =
        (points[0].y + points[1].y) / 2 - rect.top;

    touchAnchorX =
        (treeScroll.scrollLeft + centerX) / currentZoom;

    touchAnchorY =
        (treeScroll.scrollTop + centerY) / currentZoom;
}

treeScroll.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;

    event.preventDefault();

    activeTouches.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY
    });

    treeScroll.setPointerCapture(event.pointerId);

    if (activeTouches.size === 1) {
        touchPanStartX = event.clientX;
        touchPanStartY = event.clientY;

        touchScrollLeft = treeScroll.scrollLeft;
        touchScrollTop = treeScroll.scrollTop;
    }

    if (activeTouches.size === 2) {
        startPinch();
    }
});

treeScroll.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch') return;
    if (!activeTouches.has(event.pointerId)) return;

    event.preventDefault();

    activeTouches.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY
    });

    if (activeTouches.size === 2) {
        const points = [...activeTouches.values()];

        const distance = getTouchDistance(points[0], points[1]);

        if (touchStartDistance === 0) return;

        const scale = distance / touchStartDistance;

        const newZoom = Math.max(
            MIN_ZOOM,
            Math.min(MAX_ZOOM, touchStartZoom * scale)
        );

        const rect = treeScroll.getBoundingClientRect();

        const centerX =
            (points[0].x + points[1].x) / 2 - rect.left;

        const centerY =
            (points[0].y + points[1].y) / 2 - rect.top;

        applyZoom(newZoom);

        treeScroll.scrollLeft =
            touchAnchorX * newZoom - centerX;

        treeScroll.scrollTop =
            touchAnchorY * newZoom - centerY;
    }

    else if (activeTouches.size === 1) {
        const dx = event.clientX - touchPanStartX;
        const dy = event.clientY - touchPanStartY;

        treeScroll.scrollLeft = touchScrollLeft - dx;
        treeScroll.scrollTop = touchScrollTop - dy;
    }
});

function endTouch(event) {
    if (event.pointerType !== 'touch') return;

    activeTouches.delete(event.pointerId);

    if (activeTouches.size === 1) {
        const remaining = [...activeTouches.values()][0];

        touchPanStartX = remaining.x;
        touchPanStartY = remaining.y;

        touchScrollLeft = treeScroll.scrollLeft;
        touchScrollTop = treeScroll.scrollTop;
    }

    if (activeTouches.size < 2) {
        touchStartDistance = 0;
    }
}

treeScroll.addEventListener('pointerup', endTouch);
treeScroll.addEventListener('pointercancel', endTouch);
treeScroll.addEventListener('lostpointercapture', endTouch);


// MOUSE DRAG PAN

let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let panScrollLeft = 0;
let panScrollTop = 0;
let hasDragged = false;

treeScroll.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;

    if (event.target.closest('button, a, input')) return;

    isPanning = true;
    hasDragged = false;

    panStartX = event.clientX;
    panStartY = event.clientY;

    panScrollLeft = treeScroll.scrollLeft;
    panScrollTop = treeScroll.scrollTop;

    treeScroll.classList.add('is-panning');

    treeScroll.setPointerCapture(event.pointerId);
});

treeScroll.addEventListener('pointermove', (event) => {
    if (!isPanning) return;

    const dx = event.clientX - panStartX;
    const dy = event.clientY - panStartY;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        hasDragged = true;
    }

    if (hasDragged) {
        event.preventDefault();

        treeScroll.scrollLeft = panScrollLeft - dx;
        treeScroll.scrollTop = panScrollTop - dy;
    }
});

function stopPanning() {
    isPanning = false;
    treeScroll.classList.remove('is-panning');
}

treeScroll.addEventListener('pointerup', stopPanning);
treeScroll.addEventListener('pointercancel', stopPanning);
treeScroll.addEventListener('lostpointercapture', stopPanning);


// PREVENT ACCIDENTAL CLICKS AFTER DRAGGING

treeScroll.addEventListener('click', (event) => {
    if (hasDragged) {
        event.preventDefault();
        event.stopPropagation();
        hasDragged = false;
    }
}, true);


// INITIAL ZOOM DISPLAY

applyZoom(1);