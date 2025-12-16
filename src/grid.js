import './style.css';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';

// Constants
const DPI = 300;
const MM_TO_INCH = 0.0393701;
const PX_PER_MM = DPI * MM_TO_INCH; // ~11.81 px/mm

const PAPER_SIZES = {
    a3: { width: 297, height: 420 }, // mm
    a4: { width: 210, height: 297 },
    a5: { width: 148, height: 210 },
    a6: { width: 105, height: 148 },
};

// DOM Elements
const paperSizeSelect = document.getElementById('paper-size');
const colsCountInput = document.getElementById('cols-count');
const colWidthInput = document.getElementById('col-width');
const rowsCountInput = document.getElementById('rows-count');
const rowHeightInput = document.getElementById('row-height');
const gapInput = document.getElementById('gap');
const exportBtn = document.getElementById('export-btn');
const canvas = document.getElementById('grid-canvas');
const statusInfo = document.getElementById('status-info');
const ctx = canvas.getContext('2d');

const imageUpload = document.getElementById('image-upload');
const imageCountInfo = document.getElementById('image-count-info');
const paginationControls = document.getElementById('pagination-controls');
const prevPageBtn = document.getElementById('prev-page');
const nextPageBtn = document.getElementById('next-page');
const pageInfo = document.getElementById('page-info');

const showBordersInput = document.getElementById('show-borders');
const showNumbersInput = document.getElementById('show-numbers');
const startNumberInput = document.getElementById('start-number');

// State Management
let loadedImages = []; // Array of { img: HTMLImageElement, file: File }
let currentPage = 0;
let totalPages = 1;

function render(pageIndex = currentPage) {
    const paperKey = paperSizeSelect.value;
    const paper = PAPER_SIZES[paperKey];

    const cols = parseInt(colsCountInput.value) || 1;
    const colWidthMm = parseFloat(colWidthInput.value) || 10;

    const rows = parseInt(rowsCountInput.value) || 1;
    const rowHeightMm = parseFloat(rowHeightInput.value) || 10;

    const gapMm = parseFloat(gapInput.value) || 0;

    const showBorders = showBordersInput.checked;
    const showNumbers = showNumbersInput.checked;

    // Convert to Pixels
    const paperWidthPx = Math.round(paper.width * PX_PER_MM);
    const paperHeightPx = Math.round(paper.height * PX_PER_MM);

    const colWidthPx = colWidthMm * PX_PER_MM;
    const rowHeightPx = rowHeightMm * PX_PER_MM;
    const gapPx = gapMm * PX_PER_MM;

    // Set Canvas Size
    // If we are rendering for viewing (not export loop), update the main canvas size
    // For export, we might strictly stick to these dims, but since we draw on main canvas for preview, this is fine
    canvas.width = paperWidthPx;
    canvas.height = paperHeightPx;

    // Fill Paper Background (White)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Calculate Grid Total Size
    const totalGridWidth = (cols * colWidthPx) + ((cols - 1) * gapPx);
    const totalGridHeight = (rows * rowHeightPx) + ((rows - 1) * gapPx);

    // Calculate Centering Offsets
    const startX = (paperWidthPx - totalGridWidth) / 2;
    const startY = (paperHeightPx - totalGridHeight) / 2;

    // Check if grid fits
    const fits = totalGridWidth <= paperWidthPx && totalGridHeight <= paperHeightPx;

    // Render Images & Grid
    ctx.lineWidth = Math.max(1, 2 * (DPI / 96));
    ctx.strokeStyle = fits ? '#000000' : '#ff0000';

    // Font settings for numbering
    const fontSize = Math.max(24, 24 * (DPI / 96)); // Scale font size (2x bigger)
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';

    const cellsPerPage = rows * cols;
    totalPages = Math.max(1, Math.ceil(loadedImages.length / cellsPerPage));

    // Ensure current page is valid
    if (pageIndex >= totalPages) pageIndex = totalPages - 1;
    if (pageIndex < 0) pageIndex = 0;
    currentPage = pageIndex;

    // Draw Grid Cells & Images
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x = startX + (c * (colWidthPx + gapPx));
            const y = startY + (r * (rowHeightPx + gapPx));

            const cellIndexOnPage = (r * cols) + c;
            const imageIndex = (currentPage * cellsPerPage) + cellIndexOnPage;

            const startNum = parseInt(startNumberInput.value) || 1;
            const cellNumber = imageIndex + startNum;

            // Draw Grid Stroke if enabled
            if (showBorders) {
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = Math.max(1, 2 * (DPI / 96));
                ctx.strokeRect(x, y, colWidthPx, rowHeightPx);
            }

            // Draw Image if exists
            if (imageIndex < loadedImages.length) {
                const imgObj = loadedImages[imageIndex];
                const img = imgObj.img;

                // Calculate Aspect Fit (Contain)
                const scale = Math.min(colWidthPx / img.naturalWidth, rowHeightPx / img.naturalHeight);
                const drawWidth = img.naturalWidth * scale;
                const drawHeight = img.naturalHeight * scale;

                // Center image in cell
                const drawX = x + (colWidthPx - drawWidth) / 2;
                const drawY = y + (rowHeightPx - drawHeight) / 2;

                ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
            }

            // Draw Numbering if enabled
            if (showNumbers) {
                const padding = fontSize * 0.2;
                const textX = x + colWidthPx - padding;
                const textY = y + padding;

                // White Outline
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = fontSize * 0.15; // Proportional stroke width
                ctx.lineJoin = 'round'; // Smooth corners
                ctx.strokeText(`${cellNumber}`, textX, textY);

                // Red Fill
                ctx.fillStyle = '#ff0000';
                ctx.fillText(`${cellNumber}`, textX, textY);
            }
        }
    }

    // Update DOM Info
    statusInfo.innerText = `${paperKey.toUpperCase()} (${paper.width}x${paper.height}mm) @ 300 DPI. ${fits ? 'Fits OK' : 'OVERFLOW'}`;
    statusInfo.style.color = fits ? 'var(--text-muted)' : 'var(--error-color)';

    // Update Pagination UI
    updatePaginationUI();
}

function updatePaginationUI() {
    if (loadedImages.length === 0) {
        paginationControls.style.display = 'none';
    } else {
        paginationControls.style.display = 'flex';
        pageInfo.innerText = `Page ${currentPage + 1} / ${totalPages}`;
        prevPageBtn.disabled = currentPage === 0;
        nextPageBtn.disabled = currentPage >= totalPages - 1;
    }

    imageCountInfo.style.display = loadedImages.length ? 'block' : 'none';
    imageCountInfo.innerText = `${loadedImages.length} images loaded`;
}

// Handle Image Uploads
imageUpload.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    // Clear previous images? Or append? Let's replace for simplicity as per "new upload" usually implies replacement in this context,
    // but "add as much as possible" might mean appending. User said "upload image... auto fill".
    // Let's replace to keep state clean, user can select multiple at once.
    loadedImages = [];

    const promises = files.map(file => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const img = new Image();
                img.onload = () => resolve({ img, file });
                img.src = evt.target.result;
            };
            reader.readAsDataURL(file);
        });
    });

    loadedImages = await Promise.all(promises);
    currentPage = 0;
    render();
});

// Pagination Listeners
prevPageBtn.addEventListener('click', () => {
    if (currentPage > 0) render(currentPage - 1);
});

nextPageBtn.addEventListener('click', () => {
    if (currentPage < totalPages - 1) render(currentPage + 1);
});

// Settings Listeners
[paperSizeSelect, colsCountInput, colWidthInput, rowsCountInput, rowHeightInput, gapInput, showBordersInput, showNumbersInput, startNumberInput].forEach(el => {
    el.addEventListener('input', () => render(currentPage)); // Keep current page when adjusting grid
});

exportBtn.addEventListener('click', async () => {
    const exportLabel = exportBtn.innerText;
    exportBtn.innerText = 'Generating...';
    exportBtn.disabled = true;

    try {
        if (totalPages === 1) {
            // Single Page Export (PNG)
            canvas.toBlob((blob) => {
                saveAs(blob, `grid_${paperSizeSelect.value}_page1.png`);
            }, 'image/png');
        } else {
            // Multi-Page Export (ZIP)
            const zip = new JSZip();

            // Store current page state to restore later
            const originalPage = currentPage;

            for (let p = 0; p < totalPages; p++) {
                render(p); // Render page p to canvas

                await new Promise((resolve) => {
                    canvas.toBlob((blob) => {
                        zip.file(`grid_page_${p + 1}.png`, blob);
                        resolve();
                    }, 'image/png');
                });
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            saveAs(zipBlob, `grid_export_${loadedImages.length}_images.zip`);

            // Restore view
            render(originalPage);
        }
    } catch (err) {
        console.error(err);
        alert('Export failed');
    } finally {
        exportBtn.innerText = exportLabel;
        exportBtn.disabled = false;
    }
});

// Initial Render
render();
