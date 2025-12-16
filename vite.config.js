import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
    base: './', // Use relative paths
    build: {
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                grid: resolve(__dirname, 'grid.html'),
            },
        },
    },
});
