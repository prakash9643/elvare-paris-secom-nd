const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const VERIFY_ONLY = process.argv.includes('--verify-only');

const HTML_PAGES = [
  'index.html',
  'shop.html',
  'about.html',
  'contact.html',
  'cart.html',
  'product-details.html',
  'privacy-policy.html',
  'terms.html',
  'become-a-distributor.html',
  '404.html'
];

const STATIC_FILES = ['favicon.ico', 'robots.txt', 'sitemap.xml'];
const ASSET_DIRS = ['fonts'];
const SOURCE_IMAGE_DIR = 'assets';

function localAssetExists(baseDir, relativePath) {
  if (fs.existsSync(path.join(baseDir, relativePath))) return true;
  if (baseDir === ROOT && relativePath.startsWith('images/')) {
    return fs.existsSync(path.join(ROOT, SOURCE_IMAGE_DIR, relativePath.slice('images/'.length)));
  }
  return false;
}

function formatKB(bytes) {
  return (bytes / 1024).toFixed(1) + ' KB';
}

function checkCssBraces(css) {
  let depth = 0;
  let line = 1;
  let inComment = false;
  let quote = null;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    const next = css[i + 1];
    if (ch === '\n') line++;
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (!inComment && ch === '/' && next === '*') { inComment = true; i++; continue; }
    if (inComment && ch === '*' && next === '/') { inComment = false; i++; continue; }
    if (inComment) continue;
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}') {
      depth--;
      if (depth < 0) {
        throw new Error(`CSS syntax error: unmatched closing brace at line ${line}`);
      }
    }
  }
  if (depth !== 0) {
    throw new Error(`CSS syntax error: ${depth} unclosed brace(s) at end of styles.css`);
  }
}

function minifyCssSafe(css) {
  // Preserve strings and calc() spacing while removing comments and redundant whitespace
  let out = '';
  let inComment = false;
  let quote = null;

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    const next = css[i + 1];

    if (quote) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }

    if (!inComment && ch === '/' && next === '*') {
      inComment = true;
      i++;
      continue;
    }
    if (inComment && ch === '*' && next === '/') {
      inComment = false;
      i++;
      continue;
    }
    if (inComment) continue;

    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      continue;
    }

    out += ch;
  }

  return out
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*/g, '\n')
    .replace(/\s*\{\s*/g, '{')
    .replace(/\s*\}\s*/g, '}\n')
    .replace(/;\s+/g, ';')
    .replace(/:\s+/g, ':')
    .replace(/,\s+/g, ',')
    .replace(/;\}/g, '}')
    .replace(/\n+/g, '\n')
    .trim() + '\n';
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name === 'Thumbs.db') continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function verifyDirectory(baseDir) {
  const errors = [];

  // 1. Validate JS syntax
  const jsPath = path.join(baseDir, 'script.js');
  if (!fs.existsSync(jsPath)) {
    errors.push('Missing script.js');
  } else {
    execFileSync(process.execPath, ['--check', jsPath], { stdio: 'pipe' });
  }

  // 2. Validate CSS braces & url(...) references
  const cssPath = path.join(baseDir, 'styles.css');
  if (!fs.existsSync(cssPath)) {
    errors.push('Missing styles.css');
  } else {
    const css = fs.readFileSync(cssPath, 'utf8');
    checkCssBraces(css);
    for (const m of css.matchAll(/url\(['"]?([^)'"]+)['"]?\)/g)) {
      const raw = m[1];
      if (/^(https?:|data:)/.test(raw)) continue;
      const clean = decodeURIComponent(raw.split(/[?#]/)[0]);
      if (clean && !localAssetExists(baseDir, clean)) {
        errors.push(`Broken CSS url() in styles.css: ${raw}`);
      }
    }
  }

  // 3. Validate all HTML pages
  for (const page of HTML_PAGES) {
    const filePath = path.join(baseDir, page);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing HTML page: ${page}`);
      continue;
    }
    const html = fs.readFileSync(filePath, 'utf8');

    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const raw = m[1];
      if (/^(https?:|mailto:|tel:|#|data:|javascript:)/.test(raw)) continue;
      const clean = decodeURIComponent(raw.split(/[?#]/)[0]);
      if (clean && !localAssetExists(baseDir, clean)) {
        errors.push(`Broken link/src in ${page}: ${raw}`);
      }
    }

    for (const m of html.matchAll(/srcset="([^"]+)"/g)) {
      for (const part of m[1].split(',')) {
        const url = part.trim().split(/\s+/)[0];
        if (!url) continue;
        const clean = decodeURIComponent(url.split(/[?#]/)[0]);
        if (!localAssetExists(baseDir, clean)) {
          errors.push(`Broken srcset in ${page}: ${url}`);
        }
      }
    }
  }

  // 4. Validate JS asset references
  if (fs.existsSync(jsPath)) {
    const js = fs.readFileSync(jsPath, 'utf8');
    for (const m of js.matchAll(/['"](images\/[^'"]+)['"]/g)) {
      const rel = m[1];
      if (!localAssetExists(baseDir, rel)) {
        errors.push(`Broken image path in script.js: ${rel}`);
      }
      if (/\s/.test(rel) || /[^\x00-\x7F]/.test(rel)) {
        errors.push(`Risky non-ASCII/spaced path in script.js: ${rel}`);
      }
    }
  }

  // 5. Check for risky filenames in images/
  const imgDir = path.join(baseDir, baseDir === ROOT ? SOURCE_IMAGE_DIR : 'images');
  if (fs.existsSync(imgDir)) {
    for (const name of fs.readdirSync(imgDir)) {
      if (/\s/.test(name) || /[^\x00-\x7F]/.test(name) || name === '.DS_Store') {
        errors.push(`Risky filename in images/: ${name}`);
      }
    }
  }

  return errors;
}

function build() {
  console.log('Elvare Paris — Production Build');
  console.log('--------------------------------');

  // Step 1: Verify source
  const sourceErrors = verifyDirectory(ROOT);
  if (sourceErrors.length > 0) {
    console.error('Source verification failed:');
    for (const err of sourceErrors) console.error('  ✗', err);
    process.exit(1);
  }
  console.log('✓ Source verification passed (0 broken links, valid CSS & JS)');

  if (VERIFY_ONLY) return;

  // Step 2: Clean & create dist/
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // Step 3: Build minified CSS
  const rawCss = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const minCss = minifyCssSafe(rawCss);
  checkCssBraces(minCss);
  fs.writeFileSync(path.join(DIST, 'styles.css'), minCss, 'utf8');
  console.log(`✓ styles.css minified: ${formatKB(Buffer.byteLength(rawCss))} -> ${formatKB(Buffer.byteLength(minCss))}`);

  // Step 4: Copy verified script.js
  fs.copyFileSync(path.join(ROOT, 'script.js'), path.join(DIST, 'script.js'));
  console.log(`✓ script.js verified & copied (${formatKB(fs.statSync(path.join(DIST, 'script.js')).size)})`);

  // Step 5: Copy HTML pages & static root files
  for (const page of HTML_PAGES) {
    fs.copyFileSync(path.join(ROOT, page), path.join(DIST, page));
  }
  for (const file of STATIC_FILES) {
    if (fs.existsSync(path.join(ROOT, file))) {
      fs.copyFileSync(path.join(ROOT, file), path.join(DIST, file));
    }
  }
  console.log(`✓ Copied ${HTML_PAGES.length} HTML pages + static root files`);

  // Step 6: Copy fonts/ and source media to the legacy images/ URL prefix.
  for (const dir of ASSET_DIRS) {
    copyDir(path.join(ROOT, dir), path.join(DIST, dir));
  }
  copyDir(path.join(ROOT, SOURCE_IMAGE_DIR), path.join(DIST, 'images'));
  console.log(`✓ Copied assets (${ASSET_DIRS.join(', ')}, ${SOURCE_IMAGE_DIR}/ -> images/)`);

  // Step 7: Post-build verification on dist/
  const distErrors = verifyDirectory(DIST);
  if (distErrors.length > 0) {
    console.error('dist/ verification failed:');
    for (const err of distErrors) console.error('  ✗', err);
    process.exit(1);
  }

  console.log('✓ dist/ production verification passed');
  console.log('\nProduction build ready in ./dist — ready to deploy live!');
}

build();
