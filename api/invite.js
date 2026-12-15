// api/invite.js
const DEPT_FALLBACKS = {
  'christmas': {
    siteName: '해성교회 유치부',
    title: '해성교회 유치부 성탄절 초청장',
    description: '12/25(금) 오전 10:50 · 해성교회 본당',
    imagePath: '/jubo/christmas_cover.png'
  },
  'elem-invite': {
    siteName: '해성교회 초등부',
    title: '해성교회 초등부 특별 초청장',
    description: '해성교회 초등부 예배에 초대합니다.',
    imagePath: '/jubo/christmas_cover.png'
  },
  'youth-invite': {
    siteName: '해성교회 학생부',
    title: '해성교회 학생부 스페셜 나잇 초청장',
    description: '해성교회 학생부 스페셜 나잇 초대장',
    imagePath: '/jubo/christmas_cover.png'
  },
  'young-invite': {
    siteName: '해성교회 청년부',
    title: '해성교회 청년부 초청장',
    description: '해성교회 청년부 예배에 초대합니다.',
    imagePath: '/jubo/christmas_cover.png'
  },
  'adult-invite': {
    siteName: '해성교회 장년부',
    title: '해성교회 온세대 감사 예배 초청장',
    description: '해성교회 온세대 감사 예배에 초대합니다.',
    imagePath: '/jubo/christmas_cover.png'
  }
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveAbsoluteUrl(url, origin) {
  const raw = String(url || '').trim();
  if (!raw) return `${origin}/jubo/christmas_cover.png`;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('data:')) return `${origin}/jubo/christmas_cover.png`;
  return `${origin}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

async function fetchPublishedInvite(slug) {
  const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.REACT_APP_SUPABASE_URL ||
    '';
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.REACT_APP_SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey || !slug) return null;

  try {
    const endpoint = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/haesung_mobile_invites?slug=eq.${encodeURIComponent(
      slug
    )}&select=title,config_json,published&limit=1`;
    const resp = await fetch(endpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: 'application/json'
      }
    });
    if (!resp.ok) return null;
    const rows = await resp.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const row = rows[0];
    if (row.published === false) return null;
    return row;
  } catch (_) {
    return null;
  }
}

export default async function handler(req, res) {
  const slug = String(req.query.slug || 'christmas').replace(/[^a-zA-Z0-9_-]/g, '') || 'christmas';
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;

  const fallback = DEPT_FALLBACKS[slug] || {
    siteName: '해성교회',
    title: '해성교회 모바일 초청장',
    description: '해성교회 예배와 모임에 소중한 분들을 초대합니다.',
    imagePath: '/jubo/christmas_cover.png'
  };

  const publishedRow = await fetchPublishedInvite(slug);
  const cfg = publishedRow?.config_json && typeof publishedRow.config_json === 'object' ? publishedRow.config_json : {};

  const deptLabel = String(cfg.departmentLabel || '').trim();
  const rawMainTitle = String(publishedRow?.title || cfg.mainTitle || '').replace(/\n+/g, ' ').trim();
  let title = String(cfg.shareTitle || '').trim() || rawMainTitle || fallback.title;
  if (deptLabel && title && !title.includes(deptLabel)) {
    title = `해성교회 ${deptLabel} 초청장`;
  }

  const siteName = deptLabel ? `해성교회 ${deptLabel}` : fallback.siteName;
  const rawDesc =
    String(cfg.shareDesc || '').trim() ||
    [cfg.dateLabel, cfg.timeLabel, cfg.placeName].filter(Boolean).join(' · ') ||
    String(cfg.subTitle || '').trim() ||
    fallback.description;
  const description = rawDesc.length > 42 ? `${rawDesc.slice(0, 40).trim()}…` : rawDesc;

  const rawImg = cfg.heroPosterUrl || (Array.isArray(cfg.photos) && cfg.photos[0]?.url) || fallback.imagePath;
  const ogImage = resolveAbsoluteUrl(rawImg, origin);

  const targetUrl = `${origin}/?invite=${encodeURIComponent(slug)}`;
  const vParam = String(req.query.v || '').replace(/[^0-9]/g, '');
  const shareUrl = vParam
    ? `${origin}/api/invite?slug=${encodeURIComponent(slug)}&v=${vParam}`
    : `${origin}/invite/${encodeURIComponent(slug)}`;

  const safeTitle = escapeHtml(title);
  const safeSiteName = escapeHtml(siteName);
  const safeDesc = escapeHtml(description);
  const safeOgImage = escapeHtml(ogImage);
  const safeTargetUrl = escapeHtml(targetUrl);
  const safeShareUrl = escapeHtml(shareUrl);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');

  res.status(200).send(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>

  <!-- 카카오톡 / SNS 공유 미리보기 (OG 태그) -->
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${safeSiteName}" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${safeOgImage}" />
  <meta property="og:image:width" content="800" />
  <meta property="og:image:height" content="1066" />
  <meta property="og:url" content="${safeShareUrl}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeOgImage}" />

  <!-- 실제 방문자는 즉시 단독 초청장 화면으로 이동 -->
  <meta http-equiv="refresh" content="0;url=${safeTargetUrl}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</head>
<body style="margin:0;background:#15100D;color:#FDE68A;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
  <p>${safeTitle}을 여는 중입니다...</p>
</body>
</html>`);
}
