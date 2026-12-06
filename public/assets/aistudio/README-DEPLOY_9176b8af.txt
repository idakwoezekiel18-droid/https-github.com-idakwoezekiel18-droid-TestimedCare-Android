TESTICARE PRO — PWA DEPLOYMENT PACKAGE

This package uses the latest uploaded source file: TestiCare-Pro-Updated (3).html.

DEPLOY
1. Keep a backup of the currently deployed Netlify site.
2. Extract this ZIP on your computer.
3. Open the existing Netlify site poetic-platypus-80bb99.
4. Go to Deploys and upload the extracted folder contents:
   index.html, manifest.webmanifest, service-worker.js, and the icons folder.
5. Wait for deployment to finish.
6. Open https://poetic-platypus-80bb99.netlify.app/ in Chrome on Android.
7. Use Chrome's menu and choose Install app (or Add to Home screen).

IMPORTANT
- The application HTML was copied from the latest upload. PWA metadata and service-worker registration were added.
- The service worker caches only the app's navigation shell. It does not cache patient records, Supabase requests, Google sign-in, or Google Drive files.
- Those connected services still require internet access.
- After deployment, test password login, Google sign-in, staff approval, Supabase operations, and Google Drive.
- Keep your original HTML backup unchanged.
