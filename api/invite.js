// api/invite.js
export default function handler(req, res) {
  const slug = String(req.query.slug || 'christmas').replace(/[^a-zA-Z0-9_-]/g, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;

  const title = '해성교회 유치부 성탄절 초청장';
  const description = '기쁘다 구주 오셨네! 사랑하는 친구들과 가족을 해성교회 유치부 성탄 감사 예배에 초대합니다.';
  const ogImage = `${origin}/jubo/christmas_cover.png`;
  const targetUrl = `${origin}/?invite=${encodeURIComponent(slug)}`;
  const shareUrl = `${origin}/invite/${encodeURIComponent(slug)}`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

  res.status(200).send(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>

  <!-- 카카오톡 / SNS 공유 미리보기 (OG 태그) -->
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="해성교회 유치부" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:image:width" content="800" />
  <meta property="og:image:height" content="1066" />
  <meta property="og:url" content="${shareUrl}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${ogImage}" />

  <!-- 실제 방문자는 즉시 단독 초청장 화면으로 이동 -->
  <meta http-equiv="refresh" content="0;url=${targetUrl}" />
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</head>
<body style="margin:0;background:#15100D;color:#FDE68A;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
  <p>해성교회 유치부 성탄절 초청장을 여는 중입니다...</p>
</body>
</html>`);
}