const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const CTA_KEYWORDS = [
  'đăng ký',
  'tư vấn',
  'học ngay',
  'liên hệ',
  'sign up',
  'start',
  'contact',
  'get started',
];

const CTA_CLASS_HINTS = ['btn', 'button', 'cta', 'wp-block-button'];
const MAX_PARAGRAPH_CHARS = 5500;
const MAX_NAV_LINKS = 30;
const MAX_IMAGES = 15;
const MAX_CTAS = 25;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function cleanText(text) {
  return (text || '').replace(/\s+/g, ' ').trim();
}

function isPrivateOrBlockedHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // IPv4 checks
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 169 && b === 254)
    ) {
      return true;
    }
  }

  // IPv6 link-local / unique-local
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
    return true;
  }

  return false;
}

function resolveUrl(raw, base) {
  if (!raw) return '';
  try {
    return new URL(raw, base).href;
  } catch {
    return raw;
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function onRequestPost(context) {
  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse(
      { error: 'Dữ liệu gửi lên không phải JSON hợp lệ.' },
      400
    );
  }

  const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
  if (!rawUrl) {
    return jsonResponse(
      { error: 'Vui lòng nhập đường dẫn URL cần phân tích.' },
      400
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return jsonResponse(
      { error: 'URL không đúng định dạng. Vui lòng nhập đầy đủ http:// hoặc https://' },
      400
    );
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return jsonResponse(
      { error: 'Chỉ hỗ trợ giao thức http:// hoặc https://' },
      400
    );
  }

  if (isPrivateOrBlockedHost(parsedUrl.hostname)) {
    return jsonResponse(
      { error: 'Không cho phép truy cập localhost hoặc địa chỉ IP mạng nội bộ.' },
      400
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  let targetRes;
  try {
    targetRes = await fetch(parsedUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });
  } catch (err) {
    clearTimeout(timeoutId);
    const isAbort = err && err.name === 'AbortError';
    return jsonResponse(
      {
        error: isAbort
          ? 'Trang web phản hồi quá chậm (hết thời gian chờ 12 giây). Bạn hãy chuyển sang tab "Dán nội dung thủ công" nhé.'
          : 'Không thể kết nối tới trang web đích. Trang có thể đang chặn bot hoặc gặp sự cố mạng — vui lòng chuyển sang tab "Dán nội dung thủ công".',
      },
      502
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!targetRes.ok) {
    return jsonResponse(
      {
        error: `Trang web trả về mã lỗi HTTP ${targetRes.status} (có thể đang bật tường lửa chống bot). Vui lòng chuyển sang tab "Dán nội dung thủ công" để dán nội dung trang.`,
      },
      502
    );
  }

  const contentType = targetRes.headers.get('content-type') || '';
  if (
    contentType &&
    !contentType.includes('text/html') &&
    !contentType.includes('application/xhtml+xml')
  ) {
    return jsonResponse(
      {
        error:
          'Đường dẫn này không trả về trang HTML. Vui lòng kiểm tra lại URL hoặc chuyển sang tab "Dán nội dung thủ công".',
      },
      400
    );
  }

  let title = '';
  let description = '';
  const navLinks = [];
  const headings = [];
  const paragraphs = [];
  let paragraphCharCount = 0;
  const images = [];
  const seenImages = new Set();
  const ctas = [];
  const seenCtas = new Set();

  let titleBuf = '';
  let inTitle = false;

  let activeNav = null;
  let activeHeading = null;
  let activeParagraph = null;
  let activeCta = null;

  const rewriter = new HTMLRewriter()
    .on('title', {
      element(el) {
        inTitle = true;
        titleBuf = '';
        el.onEndTag(() => {
          inTitle = false;
          if (!title) {
            title = cleanText(titleBuf);
          }
        });
      },
      text(chunk) {
        if (inTitle) {
          titleBuf += chunk.text;
        }
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        const content = cleanText(el.getAttribute('content'));
        if (content && !description) {
          description = content;
        }
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        const content = cleanText(el.getAttribute('content'));
        if (content && !description) {
          description = content;
        }
      },
    })
    .on('nav a, header a', {
      element(el) {
        if (navLinks.length >= MAX_NAV_LINKS) return;
        const href = resolveUrl(el.getAttribute('href') || '', parsedUrl.toString());
        const item = { text: '', href };
        activeNav = item;
        el.onEndTag(() => {
          const text = cleanText(item.text);
          if (text && navLinks.length < MAX_NAV_LINKS) {
            navLinks.push({ text, href: item.href });
          }
          if (activeNav === item) activeNav = null;
        });
      },
      text(chunk) {
        if (activeNav) {
          activeNav.text += chunk.text;
        }
      },
    })
    .on('h1, h2, h3', {
      element(el) {
        const item = { tag: el.tagName.toLowerCase(), text: '' };
        activeHeading = item;
        el.onEndTag(() => {
          const text = cleanText(item.text);
          if (text) {
            headings.push({ tag: item.tag, text });
          }
          if (activeHeading === item) activeHeading = null;
        });
      },
      text(chunk) {
        if (activeHeading) {
          activeHeading.text += chunk.text;
        }
      },
    })
    .on('p, li', {
      element(el) {
        if (paragraphCharCount >= MAX_PARAGRAPH_CHARS) return;
        const item = { text: '' };
        activeParagraph = item;
        el.onEndTag(() => {
          const text = cleanText(item.text);
          if (text.length >= 12 && paragraphCharCount < MAX_PARAGRAPH_CHARS) {
            const remaining = MAX_PARAGRAPH_CHARS - paragraphCharCount;
            const clipped = text.length > remaining ? text.slice(0, remaining) : text;
            paragraphs.push(clipped);
            paragraphCharCount += clipped.length;
          }
          if (activeParagraph === item) activeParagraph = null;
        });
      },
      text(chunk) {
        if (activeParagraph) {
          activeParagraph.text += chunk.text;
        }
      },
    })
    .on('img[src]', {
      element(el) {
        if (images.length >= MAX_IMAGES) return;
        const rawSrc = el.getAttribute('src');
        if (!rawSrc || rawSrc.startsWith('data:')) return;
        const fullSrc = resolveUrl(rawSrc, parsedUrl.toString());
        if (!seenImages.has(fullSrc)) {
          seenImages.add(fullSrc);
          images.push(fullSrc);
        }
      },
    })
    .on('button, a', {
      element(el) {
        if (ctas.length >= MAX_CTAS) return;
        const tag = el.tagName.toLowerCase();
        const className = (el.getAttribute('class') || '').toLowerCase();
        const href =
          tag === 'a'
            ? resolveUrl(el.getAttribute('href') || '', parsedUrl.toString())
            : '';
        const hasBtnClass = CTA_CLASS_HINTS.some((hint) =>
          className.includes(hint)
        );
        const item = { tag, text: '', href, hasBtnClass };
        activeCta = item;
        el.onEndTag(() => {
          const text = cleanText(item.text);
          if (text && ctas.length < MAX_CTAS) {
            const lower = text.toLowerCase();
            const hasKeyword = CTA_KEYWORDS.some((kw) => lower.includes(kw));
            if (item.hasBtnClass || hasKeyword || item.tag === 'button') {
              const dedupeKey = `${text.toLowerCase()}|${item.href}`;
              if (!seenCtas.has(dedupeKey)) {
                seenCtas.add(dedupeKey);
                ctas.push({
                  tag: item.tag,
                  text,
                  href: item.href,
                });
              }
            }
          }
          if (activeCta === item) activeCta = null;
        });
      },
      text(chunk) {
        if (activeCta) {
          activeCta.text += chunk.text;
        }
      },
    });

  try {
    await rewriter.transform(targetRes).text();
  } catch {
    return jsonResponse(
      {
        error:
          'Không thể đọc cấu trúc HTML của trang này. Vui lòng chuyển sang tab "Dán nội dung thủ công".',
      },
      500
    );
  }

  return jsonResponse({
    url: parsedUrl.toString(),
    title,
    description,
    navLinks,
    headings,
    paragraphs,
    images,
    ctas,
  });
}

export async function onRequest(context) {
  const method = context.request.method.toUpperCase();
  if (method === 'OPTIONS') return onRequestOptions();
  if (method === 'POST') return onRequestPost(context);
  return jsonResponse({ error: 'Phương thức không được hỗ trợ.' }, 405);
}
