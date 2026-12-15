import { createElement, useLayoutEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import '../shopify/cartBridge';
import {
  ShopifyCollectionGrid,
  ShopifyRelatedProducts,
  ShopifySearchResults,
} from '../components/ShopifyCollectionGrid';

const reactAttributeNames: Record<string, string> = {
  acceptcharset: 'acceptCharset',
  allowfullscreen: 'allowFullScreen',
  autocomplete: 'autoComplete',
  autofocus: 'autoFocus',
  charset: 'charSet',
  class: 'className',
  colspan: 'colSpan',
  crossorigin: 'crossOrigin',
  for: 'htmlFor',
  maxlength: 'maxLength',
  minlength: 'minLength',
  novalidate: 'noValidate',
  playsinline: 'playsInline',
  rowspan: 'rowSpan',
  srcset: 'srcSet',
  tabindex: 'tabIndex',
};

const svgAttributeNames: Record<string, string> = {
  'clip-path': 'clipPath',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'fill-rule': 'fillRule',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-width': 'strokeWidth',
  viewbox: 'viewBox',
  'xlink:href': 'xlinkHref',
};

function toStyle(element: Element): CSSProperties {
  const style = (element as HTMLElement).style;
  const result: Record<string, string> = {};
  for (let index = 0; index < style.length; index += 1) {
    const property = style.item(index);
    const reactProperty = property.startsWith('--')
      ? property
      : property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    result[reactProperty] = style.getPropertyValue(property).trim();
  }
  return result as CSSProperties;
}

function isSearchPage() {
  return window.location.pathname.replace(/\/+$/, '') === '/search.html';
}

function toReactNode(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();
  if (tagName === 'script') return null;
  if (tagName === 'div' && element.id === 'collectionGrid') {
    if (isSearchPage()) {
      return <ShopifySearchResults key={key} query={new URLSearchParams(window.location.search).get('q') || ''} />;
    }
    return <ShopifyCollectionGrid key={key} />;
  }
  if (tagName === 'div' && element.id === 'pdpRelatedGrid') {
    const handle = new URLSearchParams(window.location.search).get('id') || '';
    return <ShopifyRelatedProducts key={key} excludeHandle={handle} />;
  }

  const props: Record<string, unknown> = { key };
  for (const attribute of Array.from(element.attributes)) {
    const name = attribute.name.toLowerCase();
    if (name === 'style') {
      props.style = toStyle(element);
    } else if (tagName === 'input' && name === 'value') {
      props.defaultValue = attribute.value;
    } else if (name === 'onclick' && attribute.value.includes('openCartDrawer')) {
      props.onClick = () => window.openCartDrawer?.();
    } else if (!name.startsWith('on')) {
      props[svgAttributeNames[name] || reactAttributeNames[name] || name] = attribute.value;
    }
  }
  if (tagName === 'main' && element.id === 'elvarePdpRoot') {
    props.style = { ...(props.style as CSSProperties | undefined), visibility: 'hidden' };
  }

  const children = Array.from(element.childNodes).map((child, index) => toReactNode(child, index));
  return createElement(tagName, props, ...children);
}

function usePageDocument(source: string): Document {
  return useMemo(() => {
    const page = new DOMParser().parseFromString(source, 'text/html');
    if (!isSearchPage()) return page;

    page.title = 'Search Fragrances — Elvare Paris Haute Parfumerie';
    const description = page.head.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = 'Search Elvare Paris fragrances, notes, and discovery coffrets.';

    const heading = page.querySelector<HTMLElement>('.elvare-collection-hero__title');
    const heroDescription = page.querySelector<HTMLElement>('.elvare-collection-hero__desc');
    const eyebrow = page.querySelector<HTMLElement>('.elvare-collection-hero__eyebrow');
    const breadcrumb = page.querySelector<HTMLElement>('.elvare-breadcrumbs .current');
    const heroTop = page.querySelector<HTMLElement>('.elvare-collection-hero__top');
    const filters = page.querySelector<HTMLElement>('.elvare-collection-toolbar');
    const query = new URLSearchParams(window.location.search).get('q') || '';

    if (heading) heading.textContent = 'Search Fragrances';
    if (heroDescription) heroDescription.textContent = 'Discover your next signature scent by fragrance name, note, or collection.';
    if (eyebrow) eyebrow.textContent = 'FIND YOUR SIGNATURE SCENT';
    if (breadcrumb) breadcrumb.textContent = 'Search';
    filters?.remove();

    if (heroTop) {
      const form = page.createElement('form');
      const input = page.createElement('input');
      const button = page.createElement('button');
      form.className = 'elvare-search-form';
      form.action = '/search.html';
      form.method = 'get';
      input.className = 'elvare-search-form__input';
      input.type = 'search';
      input.name = 'q';
      input.value = query;
      input.setAttribute('value', query);
      input.placeholder = 'SEARCH FRAGRANCES OR NOTES';
      input.setAttribute('aria-label', 'Search fragrances or notes');
      button.className = 'elvare-search-form__button';
      button.type = 'submit';
      button.textContent = 'SEARCH';
      form.append(input, button);
      heroTop.append(form);
    }

    return page;
  }, [source]);
}

export function HtmlPage({ source }: { source: string }) {
  const page = usePageDocument(source);
  const bodyNodes = useMemo(
    () => Array.from(page.body.childNodes).map((node, index) => toReactNode(node, index)),
    [page],
  );

  useLayoutEffect(() => {
    const originalTitle = document.title;
    const originalBodyClass = document.body.className;
    const pageHeadNodes: Node[] = [];

    document.title = page.title || originalTitle;
    document.body.className = page.body.className;

    for (const node of Array.from(page.head.children)) {
      const tagName = node.tagName.toLowerCase();
      const rel = node.getAttribute('rel')?.toLowerCase();
      const isPageMetadata = tagName === 'meta' && node.hasAttribute('name')
        || tagName === 'meta' && node.hasAttribute('property');
      const isPageStyle = tagName === 'style';
      const isPageLink = tagName === 'link' && (
        rel === 'icon' || rel === 'preconnect'
        || rel === 'stylesheet' && (node.getAttribute('href') || '').includes('fonts.googleapis.com')
      );
      if (!isPageMetadata && !isPageStyle && !isPageLink) continue;

      const clone = document.importNode(node, true) as HTMLElement;
      clone.dataset.reactPageHead = 'true';
      document.head.appendChild(clone);
      pageHeadNodes.push(clone);
    }

    const legacyScript = document.createElement('script');
    legacyScript.src = '/script.js';
    legacyScript.dataset.reactLegacyPage = 'true';
    legacyScript.addEventListener('load', () => {
      void window.elvareShopifyCart.refresh().catch(() => undefined);
    }, { once: true });
    document.body.appendChild(legacyScript);

    return () => {
      pageHeadNodes.forEach((node) => node.parentNode?.removeChild(node));
      legacyScript.remove();
      document.title = originalTitle;
      document.body.className = originalBodyClass;
    };
  }, [page]);

  return <>{bodyNodes}</>;
}
