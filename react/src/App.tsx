import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { HtmlPage } from './pages/HtmlPage';
import { notFoundLoader, pageLoaders } from './pages/pageSources';

function currentPath(): string {
  const path = window.location.pathname;
  return path.length > 1 ? path.replace(/\/+$/, '') : '/';
}

export function App() {
  const path = currentPath();
  const [page, setPage] = useState<{ path: string; source: string } | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;
    const loadPage = pageLoaders[path] || notFoundLoader;
    loadPage().then(({ default: source }) => {
      if (active) setPage({ path, source });
    }).catch((error: unknown) => {
      if (active) setLoadError(error instanceof Error ? error : new Error(String(error)));
    });

    return () => {
      active = false;
    };
  }, [path]);

  if (loadError) {
    return createPortal(
      <main role="alert">This page could not be loaded: {loadError.message}</main>,
      document.body,
    );
  }
  if (!page || page.path !== path) return null;

  const source = page.source;
  return createPortal(<HtmlPage source={source} />, document.body);
}
