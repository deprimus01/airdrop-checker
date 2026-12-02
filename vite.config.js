import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Keep the big libraries in their own files so they download in
        // parallel and stay cached between deploys
        codeSplitting: {
          groups: [
            { name: 'ethers', test: /node_modules[\\/]ethers/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
