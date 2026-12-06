/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Download, ExternalLink, FolderArchive } from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { testConnection } from './firebase';
import { downloadNetlifyPwaZip } from './netlifyZip';

const UPDATED_HTML_PATH = '/assets/aistudio/TestiCare-Pro-Admin-Session-Fix_20_281_29_2__2__3dceca03.html';

export default function App() {
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    void testConnection();
  }, []);

  const handleDownloadZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    try {
      await downloadNetlifyPwaZip(UPDATED_HTML_PATH);
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
        <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-sm">
              T
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">TestiCare Pro</h1>
              <p className="text-xs text-slate-500">Firebase & Supabase Cloud Edition</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <a
              href={UPDATED_HTML_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open in New Tab
            </a>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloadingZip}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              {downloadingZip ? 'Preparing ZIP...' : 'Download Netlify PWA (.zip)'}
            </button>
            <a
              href={UPDATED_HTML_PATH}
              download="TestiCare-Pro-Updated.html"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Download Updated HTML
            </a>
          </div>
        </header>
        <iframe
          title="TestiCare Pro"
          src={UPDATED_HTML_PATH}
          className="w-full flex-1 border-0 bg-white"
        />
        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
