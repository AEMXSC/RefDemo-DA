/*
 * Dynamic Media Image
 *
 * Renders an image from Dynamic Media with OpenAPI. One value per row, in the order
 * of the dynamic-media-image model (ue/models/blocks/dynamic-media-image.json):
 *
 *   1. image link (href = delivery URL, title = alt text)
 *   2. enableSmartCrop    3. preset    4. extend    5. borderbgcolor
 *   6. rotate             7. flip      8. crop      9. advance_parameters
 *  10. showInfoIcon (DM Playground)
 */

const DM_URL = /\/adobe\/assets\/urn:aaid:aem:[^/?#]+/i;
const VIDEO_EXT = ['.mp4', '.mov', '.webm', '.ogg', '.m4v', '.mkv'];

const rowText = (rows, index) => rows[index]?.textContent?.trim() || '';

/**
 * Reads the block rows into a config object.
 * @param {Element} block
 */
export function readConfig(block) {
  const rows = [...block.children];
  const link = rows[0]?.querySelector('a[href]');
  return {
    href: link?.href || '',
    alt: link?.title || '',
    enableSmartCrop: rowText(rows, 1) === 'true',
    preset: rowText(rows, 2),
    extend: rowText(rows, 3),
    backgroundColor: rowText(rows, 4),
    rotate: rowText(rows, 5),
    flip: rowText(rows, 6),
    crop: rowText(rows, 7),
    advanceParameters: rowText(rows, 8),
    showInfoIcon: rowText(rows, 9) === 'true',
  };
}

/**
 * Dynamic Media modifiers for the block options, as "&a=b&c=d" (or '').
 * @param {object} config
 */
export function buildModifierParams(config) {
  const params = [];
  if (config.rotate) params.push(`rotate=${encodeURIComponent(config.rotate)}`);
  if (config.flip) params.push(`flip=${encodeURIComponent(config.flip.toLowerCase())}`);
  if (config.crop) params.push(`crop=${encodeURIComponent(config.crop.toLowerCase())}`);

  const preset = config.preset.toLowerCase();
  if (preset === 'border') {
    if (config.extend) params.push(`extend=${encodeURIComponent(config.extend)}`);
    if (config.extend && config.backgroundColor) {
      params.push(`background-color=rgb,${encodeURIComponent(config.backgroundColor.replace('#', ''))}`);
    }
  } else if (preset === 'grayscale') {
    params.push('saturation=-100');
  } else if (preset && preset !== 'na') {
    params.push(`preset=${encodeURIComponent(config.preset)}`);
  }

  const advanced = config.advanceParameters.replace(/^&+/, '');
  if (advanced) params.push(advanced);

  return params.length ? `&${params.join('&')}` : '';
}

/** URL of the asset's metadata (lists its smart crops). */
export function metadataUrl(href) {
  const url = new URL(href);
  const match = url.pathname.match(DM_URL);
  return match ? `${url.origin}${match[0]}/metadata` : null;
}

/** Link that opens the image in the Dynamic Media Snapshot tool. */
export function snapshotUrl(href) {
  const url = new URL(href);
  const match = url.pathname.match(DM_URL);
  if (!match) return null;
  const state = JSON.stringify({
    imageUrl: `${url.origin}${match[0]}`,
    serviceMode: 'openapi',
    params: {},
    thumbWidth: 600,
    thumbHeight: 600,
  });
  return `https://snapshot.scene7.com/?state=${encodeURIComponent(state)}`;
}

async function smartCropSources(href, separator, modifiers) {
  const url = metadataUrl(href);
  if (!url) return [];
  try {
    const resp = await fetch(url);
    if (!resp.ok) return [];
    const metadata = await resp.json();
    const smartcrops = metadata?.repositoryMetadata?.smartcrops;
    const mimeType = metadata?.repositoryMetadata?.['dc:format'];
    if (!smartcrops || !Object.keys(smartcrops).length) return [];

    const width = (name) => parseInt(smartcrops[name].width, 10) || 0;
    const names = Object.keys(smartcrops).sort((a, b) => width(b) - width(a));
    const largest = Math.max(...names.map(width));

    const extraLarge = document.createElement('source');
    extraLarge.type = 'image/webp';
    extraLarge.srcset = `${href}${separator}quality=85&preferwebp=true${modifiers}`;
    extraLarge.media = `(min-width: ${Math.max(largest + 1, 1300)}px)`;

    return [extraLarge, ...names.map((name) => {
      const source = document.createElement('source');
      source.type = mimeType || 'image/webp';
      source.srcset = `${href}${separator}smartcrop=${encodeURIComponent(name)}&quality=85&preferwebp=true${modifiers}`;
      if (width(name) > 0) source.media = `(min-width: ${width(name)}px)`;
      return source;
    })];
  } catch {
    return [];
  }
}

function infoIcon(href) {
  const url = snapshotUrl(href);
  if (!url) return null;
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'dm-info-icon';
  link.setAttribute('aria-label', 'Open this image in the Snapshot tool');
  link.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="none" aria-hidden="true"><polygon points="8,5 19,12 8,19"/></svg>';
  const tooltip = document.createElement('span');
  tooltip.className = 'dm-info-tooltip';
  tooltip.textContent = 'Explore more image transformations in Snapshot tool';
  link.append(tooltip);
  return link;
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const config = readConfig(block);
  const href = config.href.split('?')[0];
  const lower = href.toLowerCase();
  const isDm = DM_URL.test(href);
  const isVideo = VIDEO_EXT.some((ext) => lower.includes(ext));
  const isOriginal = href.includes('/original/') && !lower.endsWith('.gif');

  if (!isDm || isVideo || isOriginal) {
    // no usable image: hide the raw option values
    [...block.children].forEach((row) => { row.style.display = 'none'; });
    return;
  }

  const separator = config.href.includes('?') ? '&' : '?';
  const modifiers = buildModifierParams(config);
  const pic = document.createElement('picture');
  if (config.enableSmartCrop) {
    pic.append(...await smartCropSources(config.href, separator, modifiers));
  }
  const img = document.createElement('img');
  img.loading = 'lazy';
  img.alt = config.alt;
  img.src = `${config.href}${separator}quality=85&preferwebp=true${modifiers}`;
  pic.append(img);

  block.replaceChildren(pic);

  if (config.showInfoIcon) {
    const icon = infoIcon(config.href);
    if (icon) {
      block.style.position = 'relative';
      block.style.display = 'inline-block';
      block.append(icon);
    }
  }
}
