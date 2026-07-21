'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { VisualCloneSectionData } from '@/lib/blocks/types';

interface Props {
  data: VisualCloneSectionData;
  isPreview?: boolean;
}

export function VisualCloneSectionBlock({ data, isPreview: _isPreview }: Props) {
  const { html, css, editableFields, assets, styleTokens } = data;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isNavBlock = data.hasImportedNav || (data.label?.toLowerCase().includes('nav') ?? false);
  const isFooterBlock = data.hasImportedFooter || (data.label?.toLowerCase().includes('footer') ?? false);

  const defaultHeight = data.estimatedHeight ?? (isNavBlock ? 80 : isFooterBlock ? 200 : 600);
  const [iframeHeight, setIframeHeight] = useState(defaultHeight);

  const blockId = data.blockId ?? '';

  const buildSrcdoc = useCallback((): string => {
    const fixedHtml = html
      .replace(/\s+src\s*=\s*"data:image\/svg\+xml;base64,[^"]*"/gi, '')
      .replace(/\s+src\s*=\s*"data:image\/gif;base64,[^"]*"/gi, '');

    const scopedCss = css ? `<style>${css}</style>` : '';

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; overflow-x: hidden; width: 100%; }
    img, video, svg { max-width: 100%; height: auto; }
    img[src=""], img:not([src]) { display: none; }
  </style>
  ${scopedCss}
  <script>
    // Intercept all link clicks — open in parent window instead of navigating iframe
    document.addEventListener('click', function(e) {
      var el = e.target;
      while (el && el.tagName !== 'A') el = el.parentElement;
      if (el && el.tagName === 'A') {
        e.preventDefault();
        var href = el.getAttribute('href');
        if (href && !href.startsWith('#')) {
          try { window.top.location.href = href; } catch(err) { window.open(href, '_blank'); }
        }
      }
    }, true);

    // Height reporting
    function reportHeight() {
      var h = Math.max(
        document.body ? document.body.scrollHeight : 0,
        document.documentElement ? document.documentElement.scrollHeight : 0
      );
      if (h > 10) {
        try { parent.postMessage({ type: 'iframe-height', height: h, blockId: '${blockId}' }, '*'); } catch(e) {}
      }
    }
    window.addEventListener('load', function() {
      reportHeight();
      setTimeout(reportHeight, 300);
      setTimeout(reportHeight, 800);
      setTimeout(reportHeight, 2000);
      setTimeout(reportHeight, 4000);
    });
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(reportHeight);
      ro.observe(document.body);
    }
  <\/script>
</head>
<body>${fixedHtml}</body>
</html>`;
  }, [html, css, blockId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'iframe-height' && e.data.blockId === blockId) {
        const h = Number(e.data.height);
        if (h > 20) setIframeHeight(h + 8);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [blockId]);

  const hasHtml = !!(html && html.trim().length > 30);

  if (!hasHtml) {
    const wrapperStyle: React.CSSProperties = {};
    if (styleTokens?.backgroundColor && styleTokens.backgroundColor !== 'transparent') {
      wrapperStyle.backgroundColor = styleTokens.backgroundColor;
    }
    if (styleTokens?.textColor) wrapperStyle.color = styleTokens.textColor;

    return (
      <section className="py-16 px-6" style={wrapperStyle}>
        <div className="max-w-4xl mx-auto">
          {editableFields?.title && (
            <h2 className="text-3xl font-bold text-gray-900 mb-4">{editableFields.title}</h2>
          )}
          {editableFields?.subtitle && (
            <p className="text-lg text-gray-600 mb-6">{editableFields.subtitle}</p>
          )}
          {editableFields?.bodyText && (
            <p className="text-gray-600 mb-6">{editableFields.bodyText}</p>
          )}
          {editableFields?.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={editableFields.imageUrl} alt={editableFields.imageAlt ?? ''} className="max-w-full h-auto rounded-xl" />
          )}
          {editableFields?.buttonText && editableFields.buttonUrl && (
            <a href={editableFields.buttonUrl} className="inline-block mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
              {editableFields.buttonText}
            </a>
          )}
          {editableFields?.listItems && editableFields.listItems.length > 0 && (
            <ul className="mt-4 space-y-2">
              {editableFields.listItems.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-gray-700">
                  <span className="text-blue-500 mt-1">•</span>
                  {item}
                </li>
              ))}
            </ul>
          )}
          {assets && assets.length > 0 && !editableFields?.imageUrl && (
            <div className="mt-6 grid grid-cols-2 gap-4">
              {assets.slice(0, 4).map((asset, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={asset.url} alt={asset.alt ?? ''} className="w-full h-auto rounded-lg object-cover" />
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="w-full" style={{ height: `${iframeHeight}px` }}>
      <iframe
        ref={iframeRef}
        srcDoc={buildSrcdoc()}
        sandbox="allow-same-origin allow-scripts allow-forms allow-top-navigation"
        title={data.label || 'Bloque clonado'}
        className="w-full h-full border-0 block"
        scrolling="no"
      />
    </div>
  );
}
