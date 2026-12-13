import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  Download,
  Copy,
  Smartphone,
  Film,
  Sparkles,
  Upload,
  Music,
  MapPin,
  Clock,
  Calendar,
  ExternalLink,
  Check,
  RotateCcw
} from 'lucide-react';

const VIDEO_W = 720;
const VIDEO_H = 1280;
const TOTAL_SEC = 15;

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapKoreanLines(ctx, text, maxWidth) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const words = raw.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function easeOutCubic(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function buildSnowParticles(count = 64) {
  return Array.from({ length: count }, (_, idx) => ({
    x: ((idx * 137.5) % 100) / 100,
    y: ((idx * 73.1) % 100) / 100,
    r: 1.6 + (idx % 5) * 0.9,
    speed: 0.035 + (idx % 7) * 0.012,
    drift: ((idx % 9) - 4) * 0.008,
    alpha: 0.35 + (idx % 5) * 0.12,
    warm: idx % 4 === 0
  }));
}

export default function ChristmasInviteVideoStudio({
  open,
  onClose,
  data = {},
  logoSrc = '',
  coverSrc = '',
  onToast
}) {
  const [mode, setMode] = useState('video'); // 'video' | 'invite'
  const [customCover, setCustomCover] = useState(coverSrc || '/jubo/christmas_cover.png');
  const [bgmFile, setBgmFile] = useState(null);
  const [bgmName, setBgmName] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  // 주보 데이터 자동 매핑 초청장 폼
  const [form, setForm] = useState({
    introHook: '올겨울, 가장 따뜻한 초대',
    eventTitle: '해성교회 유치부 성탄 감사 예배',
    eventSub: data.sermonTitle || '아기 예수님의 탄생을 함께 기뻐해요',
    verse: data.sermonVerse || '누가복음 2장 14절',
    dateText: `${String(data.dateStr || '2026. 12. 20.').replace(/\.$/, '')} (주일)`,
    timeText: '오전 10시 50분',
    placeText: '해성교회 2층 유치부실',
    addressText: '서울특별시 중랑구 공릉로 50-1',
    phoneText: '02-948-2017',
    highlights: '성탄 발표 · 축복 말씀 · 달란트 & 성탄 선물',
    closingText: '우리 아이와 함께 꼭 오세요!'
  });

  // 영상 재생 / 녹화 상태
  const canvasRef = useRef(null);
  const coverImgRef = useRef(null);
  const logoImgRef = useRef(null);
  const snowRef = useRef(buildSnowParticles(68));
  const rafRef = useRef(null);
  const playStartRef = useRef(0);
  const recorderRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const [copiedKey, setCopiedKey] = useState('');

  // 모바일 초청장 미리보기 RSVP 시뮬레이션 상태
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpCount, setRsvpCount] = useState('2명 (부모+아이)');
  const [rsvpDone, setRsvpDone] = useState(false);

  const notify = useCallback(
    (msg) => {
      if (typeof onToast === 'function') onToast(msg);
    },
    [onToast]
  );

  // 모달 열릴 때 최신 주보 정보 동기화
  useEffect(() => {
    if (!open) return;
    if (coverSrc) setCustomCover(coverSrc);
    setForm((prev) => ({
      ...prev,
      eventSub: data.sermonTitle || prev.eventSub,
      verse: data.sermonVerse || prev.verse,
      dateText: data.dateStr
        ? `${String(data.dateStr).replace(/\.$/, '')} (주일)`
        : prev.dateText
    }));
  }, [open, coverSrc, data.sermonTitle, data.sermonVerse, data.dateStr]);

  // 배경 이미지 프리로드
  useEffect(() => {
    if (!customCover) {
      coverImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      coverImgRef.current = img;
    };
    img.onerror = () => {
      coverImgRef.current = null;
    };
    img.src = customCover;
  }, [customCover]);

  // 교회 공식 투명 로고 프리로드
  useEffect(() => {
    if (!logoSrc) {
      logoImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      logoImgRef.current = img;
    };
    img.onerror = () => {
      logoImgRef.current = null;
    };
    img.src = logoSrc;
  }, [logoSrc]);

  // 15초 9:16 캔버스 프레임 렌더러
  const drawFrame = useCallback(
    (sec) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = Math.max(0, Math.min(TOTAL_SEC, sec));
      const progress = t / TOTAL_SEC;

      ctx.clearRect(0, 0, VIDEO_W, VIDEO_H);

      // 1. 배경 (실사 성탄 거실 표지 + 시네마틱 줌인 / 미로드 시 따뜻한 성탄 그라데이션)
      const img = coverImgRef.current;
      if (img && img.naturalWidth > 0) {
        const zoom = 1.0 + progress * 0.11;
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = VIDEO_W / VIDEO_H;
        let dw = VIDEO_W * zoom;
        let dh = VIDEO_H * zoom;
        if (imgRatio > canvasRatio) {
          dh = VIDEO_H * zoom;
          dw = dh * imgRatio;
        } else {
          dw = VIDEO_W * zoom;
          dh = dw / imgRatio;
        }
        const dx = (VIDEO_W - dw) / 2;
        const dy = (VIDEO_H - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, VIDEO_H);
        bg.addColorStop(0, '#1B2D24');
        bg.addColorStop(0.55, '#3E221A');
        bg.addColorStop(1, '#1A110E');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
      }

      // 2. 따뜻한 벽난로 빛 펄스 + 상하 가독성 비네팅
      const warmPulse = 0.16 + Math.sin(t * 4.2) * 0.04;
      const glow = ctx.createRadialGradient(
        VIDEO_W * 0.5,
        VIDEO_H * 0.72,
        30,
        VIDEO_W * 0.5,
        VIDEO_H * 0.72,
        540
      );
      glow.addColorStop(0, `rgba(255, 198, 118, ${warmPulse})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);

      const overlay = ctx.createLinearGradient(0, 0, 0, VIDEO_H);
      overlay.addColorStop(0, 'rgba(18, 12, 10, 0.52)');
      overlay.addColorStop(0.32, 'rgba(18, 12, 10, 0.18)');
      overlay.addColorStop(0.68, 'rgba(18, 12, 10, 0.25)');
      overlay.addColorStop(1, 'rgba(14, 9, 7, 0.78)');
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);

      // 3. 눈발 & 금빛 보케 반짝이 파티클
      snowRef.current.forEach((p, idx) => {
        const py = ((p.y + t * p.speed) % 1.08) * VIDEO_H - 30;
        const px = ((p.x + Math.sin(t * 1.4 + idx) * 0.02 + t * p.drift + 1) % 1) * VIDEO_W;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 5 + idx * 1.7);
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.warm
          ? `rgba(255, 224, 150, ${p.alpha * twinkle})`
          : `rgba(255, 252, 244, ${p.alpha * twinkle})`;
        ctx.fill();
      });

      // 4. 샴페인 골드 외곽 프레임 + 상단 고정 배지
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 204, 150, 0.55)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 26, 26, VIDEO_W - 52, VIDEO_H - 52, 28);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
      drawRoundedRect(ctx, VIDEO_W / 2 - 145, 58, 290, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#8C1D24';
      ctx.font = '800 20px "MaruBuri", "Pretendard", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MERRY CHRISTMAS · 해성유치부', VIDEO_W / 2, 81);
      ctx.restore();

      // 5. Scene 1 (0 ~ 3.6초): 감성 오프닝 훅
      if (t < 3.9) {
        const fadeIn = easeOutCubic(t / 0.9);
        const fadeOut = t > 3.1 ? 1 - easeOutCubic((t - 3.1) / 0.8) : 1;
        const alpha = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 28;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F7DFB0';
        ctx.font = '700 26px "MaruBuri", serif';
        ctx.fillText('CHRISTMAS SPECIAL INVITATION', VIDEO_W / 2, 220 + rise);

        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 18;
        ctx.font = '900 50px "MaruBuri", "Pretendard", sans-serif';
        ctx.fillText(form.introHook, VIDEO_W / 2, 290 + rise);
        ctx.restore();
      }

      // 6. Scene 2 (3.4 ~ 8.3초): 성탄 예배 메인 타이틀 + 말씀
      if (t >= 3.4 && t < 8.4) {
        const fadeIn = easeOutCubic((t - 3.4) / 0.85);
        const fadeOut = t > 7.5 ? 1 - easeOutCubic((t - 7.5) / 0.85) : 1;
        const alpha = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 32;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(22, 16, 13, 0.58)';
        drawRoundedRect(ctx, 56, 390 + rise, VIDEO_W - 112, 320, 30);
        ctx.fill();
        ctx.strokeStyle = 'rgba(235, 206, 152, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#F6D79A';
        ctx.font = '800 24px "MaruBuri", sans-serif';
        ctx.fillText(`✦  ${form.verse}  ✦`, VIDEO_W / 2, 448 + rise);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 42px "MaruBuri", "Pretendard", sans-serif';
        const titleLines = wrapKoreanLines(ctx, form.eventTitle, VIDEO_W - 170);
        titleLines.slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, VIDEO_W / 2, 520 + idx * 54 + rise);
        });

        ctx.fillStyle = '#FDEBD0';
        ctx.font = '600 26px "MaruBuri", sans-serif';
        const subLines = wrapKoreanLines(ctx, form.eventSub, VIDEO_W - 170);
        subLines.slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, VIDEO_W / 2, 632 + idx * 36 + rise);
        });
        ctx.restore();
      }

      // 7. Scene 3 (8.0 ~ 12.6초): 일시 · 장소 · 특별순서 팝업 카드
      if (t >= 8.0 && t < 12.6) {
        const fadeIn = easeOutCubic((t - 8.0) / 0.75);
        const fadeOut = t > 11.8 ? 1 - easeOutCubic((t - 11.8) / 0.8) : 1;
        const alpha = fadeIn * fadeOut;
        const rise = (1 - fadeIn) * 38;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(255, 251, 244, 0.94)';
        drawRoundedRect(ctx, 54, 620 + rise, VIDEO_W - 108, 430, 30);
        ctx.fill();
        ctx.strokeStyle = '#C9A25B';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#9E1B24';
        drawRoundedRect(ctx, VIDEO_W / 2 - 125, 594 + rise, 250, 50, 25);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 23px "MaruBuri", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('예배 & 잔치 안내', VIDEO_W / 2, 620 + rise);

        const rows = [
          { label: '언 제', val: `${form.dateText} ${form.timeText}` },
          { label: '어 디 서', val: form.placeText },
          { label: '주 소', val: form.addressText },
          { label: '함 께 해 요', val: form.highlights }
        ];

        ctx.textAlign = 'left';
        rows.forEach((r, idx) => {
          const y = 695 + idx * 80 + rise;
          ctx.fillStyle = '#1E4D32';
          ctx.font = '900 22px "MaruBuri", sans-serif';
          ctx.fillText(r.label, 96, y);

          ctx.fillStyle = '#241B16';
          ctx.font = '700 24px "MaruBuri", "Pretendard", sans-serif';
          ctx.fillText(r.val, 224, y);

          if (idx < rows.length - 1) {
            ctx.strokeStyle = 'rgba(180, 155, 120, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(96, y + 36);
            ctx.lineTo(VIDEO_W - 96, y + 36);
            ctx.stroke();
          }
        });
        ctx.restore();
      }

      // 8. Scene 4 (12.2 ~ 15.0초): 공식 로고 + 엔딩 초대 인사
      if (t >= 12.2) {
        const fadeIn = easeOutCubic((t - 12.2) / 0.85);
        const rise = (1 - fadeIn) * 24;
        ctx.save();
        ctx.globalAlpha = fadeIn;

        ctx.fillStyle = 'rgba(255, 251, 244, 0.94)';
        drawRoundedRect(ctx, 64, 440 + rise, VIDEO_W - 128, 370, 32);
        ctx.fill();
        ctx.strokeStyle = '#C9A25B';
        ctx.lineWidth = 3;
        ctx.stroke();

        const logo = logoImgRef.current;
        if (logo && logo.naturalWidth > 0) {
          const lw = 340;
          const lh = (logo.naturalHeight / logo.naturalWidth) * lw;
          ctx.drawImage(logo, VIDEO_W / 2 - lw / 2, 488 + rise, lw, Math.min(lh, 130));
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = '#1E4D32';
          ctx.font = '900 36px "MaruBuri", serif';
          ctx.fillText('대한예수교장로회 해성교회', VIDEO_W / 2, 550 + rise);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#9E1B24';
        ctx.font = '900 34px "MaruBuri", sans-serif';
        ctx.fillText(form.closingText, VIDEO_W / 2, 680 + rise);

        ctx.fillStyle = '#4B3C33';
        ctx.font = '700 22px "MaruBuri", sans-serif';
        ctx.fillText(`${form.placeText} · 문의 ${form.phoneText}`, VIDEO_W / 2, 742 + rise);
        ctx.restore();
      }

      // 하단 프로그레스 바 (미세 골드 라인)
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(56, VIDEO_H - 54, VIDEO_W - 112, 4);
      ctx.fillStyle = '#F2C97D';
      ctx.fillRect(56, VIDEO_H - 54, (VIDEO_W - 112) * progress, 4);
    },
    [form]
  );

  // 실시간 미리보기 루프
  useEffect(() => {
    if (!open || mode !== 'video' || isRecording) return undefined;
    if (!isPlaying) {
      drawFrame(currentSec);
      return undefined;
    }

    playStartRef.current = performance.now() - currentSec * 1000;
    const tick = (now) => {
      const elapsed = ((now - playStartRef.current) / 1000) % TOTAL_SEC;
      setCurrentSec(elapsed);
      drawFrame(elapsed);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [open, mode, isPlaying, isRecording, drawFrame]);

  // 15초 유튜브 쇼츠(9:16) 자동 녹화 & 다운로드 (선택 BGM 합본 지원)
  const handleRecordVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording) return;

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find((m) => window.MediaRecorder?.isTypeSupported(m)) || 'video/webm';

    setIsRecording(true);
    setIsPlaying(false);
    setRecordPct(0);

    let audioCtx = null;
    let audioEl = null;

    try {
      const videoStream = canvas.captureStream(30);
      let combinedStream = videoStream;

      // 사용자가 캐롤 BGM 파일을 넣었으면 오디오 트랙 합치기
      if (bgmFile) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        audioEl = new Audio(URL.createObjectURL(bgmFile));
        audioEl.crossOrigin = 'anonymous';
        const srcNode = audioCtx.createMediaElementSource(audioEl);
        const dest = audioCtx.createMediaStreamDestination();
        srcNode.connect(dest);
        srcNode.connect(audioCtx.destination);
        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...dest.stream.getAudioTracks()
        ]);
        await audioEl.play().catch(() => {});
      }

      const chunks = [];
      const rec = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 4_500_000
      });
      recorderRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise((resolve) => {
        rec.onstop = () => resolve();
      });

      rec.start();
      const startMs = performance.now();

      await new Promise((resolve) => {
        const step = (now) => {
          const sec = (now - startMs) / 1000;
          if (sec >= TOTAL_SEC) {
            drawFrame(TOTAL_SEC);
            setCurrentSec(TOTAL_SEC);
            setRecordPct(100);
            resolve();
            return;
          }
          drawFrame(sec);
          setCurrentSec(sec);
          setRecordPct(Math.round((sec / TOTAL_SEC) * 100));
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      rec.stop();
      await donePromise;

      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `해성유치부_성탄초청영상_${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify(`15초 유튜브 쇼츠 성탄 영상(.${ext}) 다운로드 완료!`);
    } catch (err) {
      notify('영상 녹화 중 오류가 발생했습니다. Chrome 최신 버전에서 다시 시도해 주세요.');
    } finally {
      if (audioEl) {
        audioEl.pause();
        URL.revokeObjectURL(audioEl.src);
      }
      if (audioCtx) audioCtx.close().catch(() => {});
      setIsRecording(false);
      setIsPlaying(true);
    }
  };

  // 카톡 발송용 성탄 모바일 초대 문구 복사
  const buildKakaoInviteText = () =>
    [
      `🎄 [해성교회 유치부 성탄 감사 예배 초대]`,
      ``,
      `✨ ${form.introHook}`,
      `"${form.eventSub}" (${form.verse})`,
      ``,
      `📅 일시: ${form.dateText} ${form.timeText}`,
      `📍 장소: ${form.placeText}`,
      `   (${form.addressText})`,
      `🎁 함께해요: ${form.highlights}`,
      youtubeUrl ? `🎬 성탄 초대 영상 보기: ${youtubeUrl}` : '',
      data.songQrUrl ? `🎵 주제 찬양 미리 듣기: ${data.songQrUrl}` : '',
      `🗺️ 오시는 길: https://map.naver.com/p/search/${encodeURIComponent(form.addressText)}`,
      ``,
      `💝 ${form.closingText} (문의: ${form.phoneText})`
    ]
      .filter(Boolean)
      .join('\n');

  const handleCopyKakao = async () => {
    try {
      await navigator.clipboard.writeText(buildKakaoInviteText());
      setCopiedKey('kakao');
      notify('카카오톡 발송용 성탄 초대장이 복사되었습니다!');
      setTimeout(() => setCopiedKey(''), 2000);
    } catch (_) {
      notify('복사에 실패했습니다.');
    }
  };

  // 웹/카톡 공유용 독립 모바일 초청장 HTML 1파일 내보내기
  const handleDownloadInviteHtml = () => {
    const ytMatch = youtubeUrl.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
    const ytEmbed = ytMatch
      ? `<div class="video-wrap"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" frameborder="0" allowfullscreen></iframe></div>`
      : '';
    const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(form.addressText)}`;
    const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${form.eventTitle} 초대장</title>
<style>
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;background:#1d1511;color:#2a201b;display:flex;justify-content:center;padding:16px}
  .card{width:100%;max-width:420px;background:#fffbf4;border-radius:26px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.45);border:2px solid #dfc9a6}
  .hero{position:relative;background:linear-gradient(160deg,#1e4d32,#6e1b22);color:#fff;padding:28px 22px 24px;text-align:center}
  .badge{display:inline-block;padding:5px 14px;border-radius:999px;background:rgba(255,250,240,.92);color:#9e1b24;font-weight:800;font-size:12px}
  .hero h1{margin:14px 0 6px;font-size:24px;line-height:1.3}
  .hero p{margin:0;font-size:14px;opacity:.92}
  .body{padding:20px}
  .video-wrap{position:relative;padding-bottom:56.25%;height:0;border-radius:16px;overflow:hidden;margin-bottom:16px;background:#000}
  .video-wrap iframe{position:absolute;top:0;left:0;width:100%;height:100%}
  .info{background:#fff;border:1px solid #e7dac6;border-radius:18px;padding:16px;font-size:14px;line-height:1.8}
  .info b{color:#1e4d32;display:inline-block;width:68px}
  .btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
  .btn{display:block;text-align:center;text-decoration:none;padding:12px;border-radius:14px;font-weight:800;font-size:14px}
  .btn-main{background:#9e1b24;color:#fff}
  .btn-sub{background:#1e4d32;color:#fff}
  .foot{text-align:center;padding:14px 18px 22px;font-size:12px;color:#6c5c52}
</style>
</head>
<body>
  <main class="card">
    <section class="hero">
      <span class="badge">MERRY CHRISTMAS · 해성교회 유치부</span>
      <h1>${form.eventTitle}</h1>
      <p>${form.eventSub} (${form.verse})</p>
    </section>
    <section class="body">
      ${ytEmbed}
      <div class="info">
        <div><b>일시</b> ${form.dateText} ${form.timeText}</div>
        <div><b>장소</b> ${form.placeText}</div>
        <div><b>주소</b> ${form.addressText}</div>
        <div><b>순서</b> ${form.highlights}</div>
      </div>
      <div class="btns">
        <a class="btn btn-main" href="${mapUrl}" target="_blank" rel="noreferrer">지도 길찾기</a>
        <a class="btn btn-sub" href="tel:${form.phoneText.replace(/[^0-9]/g, '')}">전화 문의</a>
      </div>
    </section>
    <footer class="foot">${form.closingText} · 해성교회 유치부 (${form.phoneText})</footer>
  </main>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `해성유치부_성탄모바일초청장.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    notify('모바일 초청장 HTML 파일이 다운로드되었습니다!');
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-[1040px] max-h-[92vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-amber-200/60 dark:border-slate-700 flex flex-col overflow-hidden">
        {/* 상단 헤더 */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#8E1B22] via-[#7A1820] to-[#1E4D32] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-[17px] font-black truncate">
                성탄 모바일 초청장 · 유튜브 팝업 영상 스튜디오
              </h2>
              <p className="text-[11px] text-amber-100/90 truncate">
                주보 데이터 자동 연동 · 9:16 쇼츠 15초 영상 녹화 · 카톡 초청장 1클릭 제작
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 모드 스위처 */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-amber-50/50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 gap-1">
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'video'
                  ? 'bg-[#9E1B24] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> 유튜브 9:16 팝업 영상
            </button>
            <button
              type="button"
              onClick={() => setMode('invite')}
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'invite'
                  ? 'bg-[#1E4D32] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> 모바일 초청장 · 카톡 공유
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyKakao}
              className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-950 text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'kakao' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              카톡 초청문 복사
            </button>
            <button
              type="button"
              onClick={handleDownloadInviteHtml}
              className="h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> 초청장 HTML 저장
            </button>
          </div>
        </div>

        {/* 본문 2단: 좌측 입력 편집 / 우측 실시간 프리뷰 */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-5">
          {/* 좌측 설정 폼 */}
          <div className="lg:col-span-6 space-y-3">
            <div className="p-3.5 rounded-2xl border border-amber-200/80 dark:border-slate-700 bg-amber-50/40 dark:bg-slate-800/60 space-y-2.5">
              <div className="text-[12px] font-black text-[#9E1B24] dark:text-amber-300">
                1. 배경 이미지 · 캐롤 BGM · 유튜브 링크
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="h-9 px-3 rounded-xl border border-dashed border-amber-400 bg-white dark:bg-slate-900 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-amber-50">
                  <Upload className="w-3.5 h-3.5 text-[#9E1B24]" />
                  <span>성탄 표지 이미지 변경</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setCustomCover(URL.createObjectURL(f));
                      notify('성탄 배경 이미지가 반영되었습니다.');
                    }}
                  />
                </label>

                <label className="h-9 px-3 rounded-xl border border-dashed border-emerald-400 bg-white dark:bg-slate-900 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-emerald-50">
                  <Music className="w-3.5 h-3.5 text-[#1E4D32]" />
                  <span className="truncate">{bgmName || '캐롤 BGM 추가 (선택)'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setBgmFile(f);
                      setBgmName(f.name);
                      notify('캐롤 BGM이 연결되었습니다. 녹화 시 함께 합쳐집니다.');
                    }}
                  />
                </label>
              </div>

              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="유튜브 업로드 후 URL 붙여넣기 (모바일 초청장에 자동 임베드)"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px] outline-none"
              />
            </div>

            <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="text-[12px] font-black text-slate-800 dark:text-slate-100">
                2. 초대 문구 · 예배 정보 (영상 자막 &amp; 모바일 초청장 동시 반영)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">오프닝 감성 문구 (0~3초)</label>
                  <input
                    type="text"
                    value={form.introHook}
                    onChange={(e) => setForm((p) => ({ ...p, introHook: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">말씀 본문</label>
                  <input
                    type="text"
                    value={form.verse}
                    onChange={(e) => setForm((p) => ({ ...p, verse: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">행사 메인 타이틀 (3~8초)</label>
                <input
                  type="text"
                  value={form.eventTitle}
                  onChange={(e) => setForm((p) => ({ ...p, eventTitle: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px] font-bold"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">부제 / 설교 제목</label>
                <input
                  type="text"
                  value={form.eventSub}
                  onChange={(e) => setForm((p) => ({ ...p, eventSub: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">날짜</label>
                  <input
                    type="text"
                    value={form.dateText}
                    onChange={(e) => setForm((p) => ({ ...p, dateText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">시간</label>
                  <input
                    type="text"
                    value={form.timeText}
                    onChange={(e) => setForm((p) => ({ ...p, timeText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">장소</label>
                  <input
                    type="text"
                    value={form.placeText}
                    onChange={(e) => setForm((p) => ({ ...p, placeText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-500 mb-1">문의 전화</label>
                  <input
                    type="text"
                    value={form.phoneText}
                    onChange={(e) => setForm((p) => ({ ...p, phoneText: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">특별 순서 (8~12초 팝업 카드)</label>
                <input
                  type="text"
                  value={form.highlights}
                  onChange={(e) => setForm((p) => ({ ...p, highlights: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                />
              </div>

              <div>
                <label className="block text-[10.5px] font-bold text-slate-500 mb-1">엔딩 초대 인사 (12~15초)</label>
                <input
                  type="text"
                  value={form.closingText}
                  onChange={(e) => setForm((p) => ({ ...p, closingText: e.target.value }))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
                />
              </div>
            </div>
          </div>

          {/* 우측 프리뷰 패널 */}
          <div className="lg:col-span-6 flex flex-col items-center justify-start gap-3">
            {mode === 'video' ? (
              <>
                <div className="relative rounded-[28px] p-2 bg-slate-950 shadow-2xl border-4 border-slate-800">
                  <canvas
                    ref={canvasRef}
                    width={VIDEO_W}
                    height={VIDEO_H}
                    className="w-[270px] sm:w-[300px] aspect-[9/16] rounded-[20px] block bg-black"
                  />
                  {isRecording && (
                    <div className="absolute inset-2 rounded-[20px] bg-black/50 flex flex-col items-center justify-center text-white gap-2">
                      <span className="px-3 py-1 rounded-full bg-rose-600 text-[12px] font-black animate-pulse">
                        REC 녹화 중 · {recordPct}%
                      </span>
                      <span className="text-[11px] opacity-85">15초 후 자동 다운로드됩니다</span>
                    </div>
                  )}
                </div>

                {/* 재생 컨트롤 & 녹화 다운로드 버튼 */}
                <div className="w-full max-w-[340px] space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isRecording}
                      onClick={() => setIsPlaying((p) => !p)}
                      className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={TOTAL_SEC}
                      step={0.1}
                      value={currentSec}
                      disabled={isRecording}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setIsPlaying(false);
                        setCurrentSec(val);
                        drawFrame(val);
                      }}
                      className="flex-1 accent-[#9E1B24]"
                    />
                    <span className="text-[11px] font-mono font-bold w-14 text-right">
                      {currentSec.toFixed(1)}s / 15s
                    </span>
                    <button
                      type="button"
                      disabled={isRecording}
                      onClick={() => {
                        setCurrentSec(0);
                        setIsPlaying(true);
                      }}
                      className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                      title="처음부터 재생"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={handleRecordVideo}
                    className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#9E1B24] to-[#B82934] hover:opacity-95 text-white text-[13px] font-black shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    {isRecording
                      ? `유튜브 쇼츠 영상 렌더링 중 (${recordPct}%)...`
                      : '15초 유튜브 쇼츠 팝업 영상 다운로드'}
                  </button>
                </div>
              </>
            ) : (
              /* 모바일 초청장 실시간 스마트폰 프리뷰 */
              <div className="w-[330px] rounded-[34px] p-2.5 bg-slate-900 shadow-2xl border-4 border-slate-800">
                <div className="rounded-[26px] overflow-hidden bg-[#FFFBF4] text-[#2A201B] max-h-[560px] overflow-y-auto">
                  <div className="relative h-[220px] bg-slate-800 overflow-hidden">
                    {customCover ? (
                      <img src={customCover} alt="성탄 초청장 표지" className="w-full h-full object-cover" />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35 flex flex-col justify-between p-4 text-white">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/92 text-[#9E1B24] text-[10px] font-black">
                          MERRY CHRISTMAS
                        </span>
                        {logoSrc && (
                          <img src={logoSrc} alt="해성교회" className="h-5 bg-white/90 px-1.5 py-0.5 rounded-full object-contain" />
                        )}
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-amber-200">{form.introHook}</div>
                        <div className="text-[18px] font-black leading-snug mt-0.5">{form.eventTitle}</div>
                        <div className="text-[11px] opacity-90 mt-0.5">{form.eventSub}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="p-3.5 rounded-2xl bg-white border border-amber-200/80 space-y-2 text-[12px]">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                        <span className="font-bold">{form.dateText}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#1E4D32] shrink-0" />
                        <span className="font-bold">{form.timeText}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#9E1B24] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">{form.placeText}</div>
                          <div className="text-[11px] text-slate-500">{form.addressText}</div>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-dashed border-amber-200 text-[11.5px] font-semibold text-[#1E4D32]">
                        🎁 {form.highlights}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`https://map.naver.com/p/search/${encodeURIComponent(form.addressText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 rounded-xl bg-[#1E4D32] text-white text-[11.5px] font-black flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> 지도 길찾기
                      </a>
                      <a
                        href={data.songQrUrl || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 rounded-xl bg-[#9E1B24] text-white text-[11.5px] font-black flex items-center justify-center gap-1"
                      >
                        <Music className="w-3 h-3" /> 찬양 미리듣기
                      </a>
                    </div>

                    {/* 간단 참석 회신 테스트 카드 */}
                    <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
                      <div className="text-[11.5px] font-black text-[#9E1B24]">참석 알림 남기기 (미리보기)</div>
                      {rsvpDone ? (
                        <div className="text-[11.5px] font-bold text-[#1E4D32] py-1">
                          ✓ {rsvpName || '어린이'} 가정 ({rsvpCount}) 반갑게 기다릴게요!
                        </div>
                      ) : (
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={rsvpName}
                            onChange={(e) => setRsvpName(e.target.value)}
                            placeholder="어린이 이름"
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-amber-200 bg-white text-[11px]"
                          />
                          <select
                            value={rsvpCount}
                            onChange={(e) => setRsvpCount(e.target.value)}
                            className="h-8 px-1.5 rounded-lg border border-amber-200 bg-white text-[11px]"
                          >
                            <option>2명 (부모+아이)</option>
                            <option>3명 가족</option>
                            <option>4명 이상</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setRsvpDone(true)}
                            className="h-8 px-2.5 rounded-lg bg-[#9E1B24] text-white text-[11px] font-black cursor-pointer"
                          >
                            확인
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}