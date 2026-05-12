/// <reference types="vite/client" />

// This file is used to provide TypeScript types for environment variables.
// By declaring `process.env.API_KEY`, we prevent TypeScript errors when accessing
// this variable, which is injected at build time by Vite.

// FIX: Replaced the incorrect redeclaration of 'process' with an augmentation
// of the NodeJS.ProcessEnv interface. This resolves errors about redeclaring a
// global variable by correctly extending the existing type definitions for process.env.
declare namespace NodeJS {
  interface ProcessEnv {
    API_KEY: string;
  }
}
