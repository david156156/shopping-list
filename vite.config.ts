import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// באתר GitHub Pages האפליקציה יושבת בתת-תיקייה בשם המאגר; בפיתוח — בשורש.
const PAGES_BASE = '/shopping-list/';

// הבנייה ו-vite preview (שמגיש את הבנייה) משתמשים באותה תת-תיקייה.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [
    VitePWA({
      // גרסה חדשה מתעדכנת לבד בפתיחה הבאה של האפליקציה, בלי לשאול.
      registerType: 'autoUpdate',
      // האייקונים כבר נכללים ב-globPatterns למטה — בלי כפילות ברשימת השמירה.
      includeManifestIcons: false,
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
