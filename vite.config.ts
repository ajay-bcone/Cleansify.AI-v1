
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { cwd } from 'process';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env variables from .env file based on the mode (development, production)
  const env = loadEnv(mode, cwd(), '');
  return {
    plugins: [react()],
    define: {
      // This replaces all occurrences of process.env.API_KEY in the code
      // with the value of VITE_API_KEY from your .env file.
      'process.env.API_KEY': JSON.stringify(env.VITE_API_KEY)
    }
  };
})
