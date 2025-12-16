import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export class ImageSlicer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
  }

  /**
   * Slices the image into a grid and returns a ZIP blob.
   * @param {HTMLImageElement} img - The source image
   * @param {number} rows - Number of rows
   * @param {number} cols - Number of columns
   * @param {object} margins - Margins {top, right, bottom, left}
   * @param {string} filenamePrefix - Prefix for the filenames
   * @returns {Promise<Blob>} - The ZIP file as a Blob
   */
  async sliceAndZip(img, rows, cols, margins, filenamePrefix = 'slice') {
    const zip = new JSZip();

    // Effective dimensions after removing margins
    const effectiveWidth = img.naturalWidth - margins.left - margins.right;
    const effectiveHeight = img.naturalHeight - margins.top - margins.bottom;

    if (effectiveWidth <= 0 || effectiveHeight <= 0) {
      throw new Error('Margins are too large for the image size.');
    }

    const sliceWidth = effectiveWidth / cols;
    const sliceHeight = effectiveHeight / rows;

    this.canvas.width = sliceWidth;
    this.canvas.height = sliceHeight;

    let count = 0;
    const promises = [];

    // Loop through rows and cols
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Source coordinates (respecting margins)
        const sx = margins.left + (c * sliceWidth);
        const sy = margins.top + (r * sliceHeight);

        this.ctx.clearRect(0, 0, sliceWidth, sliceHeight);
        this.ctx.drawImage(
          img,
          sx,
          sy,
          sliceWidth,
          sliceHeight,
          0,
          0,
          sliceWidth,
          sliceHeight
        );

        // Convert to blob
        const promise = new Promise((resolve) => {
          this.canvas.toBlob((blob) => {
            const index = count++;
            // Zero-pad index if needed, e.g., slice_01.png
            const paddedIndex = String(index).padStart(2, '0');
            zip.file(`${filenamePrefix}_${r}_${c}.png`, blob);
            resolve();
          }, 'image/png');
        });

        promises.push(promise);
      }
    }

    await Promise.all(promises);
    return zip.generateAsync({ type: 'blob' });
  }
}
