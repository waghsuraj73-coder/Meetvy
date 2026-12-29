import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Sync canonical and OpenGraph URL dynamically to current runtime origin (without #p= hash)
if (typeof window !== 'undefined') {
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  const canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (canonical) {
    canonical.href = cleanUrl;
  }
  const ogUrl = document.querySelector<HTMLMetaElement>(
    'meta[property="og:url"]'
  );
  if (ogUrl) {
    ogUrl.content = cleanUrl;
  }
  const ogImg = document.querySelector<HTMLMetaElement>(
    'meta[property="og:image"]'
  );
  if (ogImg) {
    ogImg.content = `${window.location.origin}/og-image.png`;
  }
  const twImg = document.querySelector<HTMLMetaElement>(
    'meta[name="twitter:image"]'
  );
  if (twImg) {
    twImg.content = `${window.location.origin}/og-image.png`;
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(<App />);
