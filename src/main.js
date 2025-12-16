import './style.css';
import { ImageSlicer } from './slicer.js';
import { saveAs } from 'file-saver';

// DOM Elements
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const workspace = document.getElementById('workspace');
const previewImg = document.getElementById('preview-img');
const gridOverlay = document.getElementById('grid-overlay');
const rowsInput = document.getElementById('rows');
const colsInput = document.getElementById('cols');
const marginTopInput = document.getElementById('margin-top');
const marginRightInput = document.getElementById('margin-right');
const marginBottomInput = document.getElementById('margin-bottom');
const marginLeftInput = document.getElementById('margin-left');
const sliceBtn = document.getElementById('slice-btn');
const resetBtn = document.getElementById('reset-btn');
const previewDims = document.getElementById('preview-dims');

// State
let currentFile = null;
const slicer = new ImageSlicer();

// Event Listeners
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  if (e.dataTransfer.files.length) {
    handleFile(e.dataTransfer.files[0]);
  }
});

fileInput.addEventListener('change', (e) => {
  if (e.target.files.length) {
    handleFile(e.target.files[0]);
  }
});

rowsInput.addEventListener('input', updateGrid);
colsInput.addEventListener('input', updateGrid);
marginTopInput.addEventListener('input', updateGrid);
marginRightInput.addEventListener('input', updateGrid);
marginBottomInput.addEventListener('input', updateGrid);
marginLeftInput.addEventListener('input', updateGrid);

resetBtn.addEventListener('click', () => {
  currentFile = null;
  fileInput.value = '';
  workspace.hidden = true;
  dropZone.hidden = false;
});

sliceBtn.addEventListener('click', async () => {
  if (!currentFile) return;

  const rows = parseInt(rowsInput.value) || 1;
  const cols = parseInt(colsInput.value) || 1;
  const margins = {
    top: parseInt(marginTopInput.value) || 0,
    right: parseInt(marginRightInput.value) || 0,
    bottom: parseInt(marginBottomInput.value) || 0,
    left: parseInt(marginLeftInput.value) || 0,
  };

  // Change button state
  const originalText = sliceBtn.innerText;
  sliceBtn.innerText = 'Slicing...';
  sliceBtn.disabled = true;

  try {
    const zipBlob = await slicer.sliceAndZip(previewImg, rows, cols, margins, currentFile.name.split('.')[0]);
    saveAs(zipBlob, `${currentFile.name.split('.')[0]}_slices.zip`);
  } catch (err) {
    console.error(err);
    alert('Failed to slice image.');
  } finally {
    sliceBtn.innerText = originalText;
    sliceBtn.disabled = false;
  }
});

function handleFile(file) {
  if (!file.type.startsWith('image/')) {
    alert('Please upload an image file.');
    return;
  }

  currentFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    previewImg.src = e.target.result;
    previewImg.onload = () => {
      dropZone.hidden = true;
      workspace.hidden = false;
      updateGrid();
    };
  };
  reader.readAsDataURL(file);
}

function updateGrid() {
  if (!previewImg.naturalWidth) return;

  const rows = parseInt(rowsInput.value) || 1;
  const cols = parseInt(colsInput.value) || 1;

  const mTop = parseInt(marginTopInput.value) || 0;
  const mRight = parseInt(marginRightInput.value) || 0;
  const mBottom = parseInt(marginBottomInput.value) || 0;
  const mLeft = parseInt(marginLeftInput.value) || 0;

  // Calculate scale factor because image is responsive
  const scale = previewImg.clientWidth / previewImg.naturalWidth;

  // Apply visual padding to grid overlay to represent margins
  // box-sizing is border-box, so padding pushes content in
  gridOverlay.style.padding = `${mTop * scale}px ${mRight * scale}px ${mBottom * scale}px ${mLeft * scale}px`;

  // Update Grid Overlay CSS
  gridOverlay.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
  gridOverlay.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  // Clear and Repopulate Cells
  gridOverlay.innerHTML = '';
  for (let i = 0; i < rows * cols; i++) {
    const cell = document.createElement('div');
    cell.classList.add('grid-cell');
    gridOverlay.appendChild(cell);
  }

  previewDims.innerText = `${rows} x ${cols} (Margins: T:${mTop} R:${mRight} B:${mBottom} L:${mLeft})`;
}

// Update grid on window resize to adjust margin visualizations
window.addEventListener('resize', updateGrid);
