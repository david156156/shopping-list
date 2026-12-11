import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// באתר GitHub Pages האפליקציה יושבת בתת-תיקייה בשם המאגר; בפיתוח — בשורש.
const PAGES_BASE = '/shopping-list/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? PAGES_BASE : '/',
  plugins: [
    VitePWA({
      // גרסה חדשה מתעדכנת לבד בפתיחה הבאה של האפליקציה, בלי לשאול.
      registerType: 'autoUpdate',
      includeAssets: ['favicon-48.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'רשימת קניות',
        short_name: 'קניות',
        description: 'רשימת קניות קבועה לפי קטגוריות, עם תפריט שבועי והיסטוריה',
        lang: 'he',
        dir: 'rtl',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fff3f8',
        theme_color: '#fff3f8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // כל קבצי האפליקציה נשמרים בטלפון, כך שהיא נפתחת גם בלי אינטרנט (כולל הגופנים).
        globPatterns: ['**/*.{js,css,html,png,woff2}'],
      },
    }),
  ],
}));
