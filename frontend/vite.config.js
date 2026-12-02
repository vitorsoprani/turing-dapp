import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    fs: {
      // Permite importar o arquivo Turing.json da pasta ../out do Foundry
      allow: ['..'],
    },
  },
});
