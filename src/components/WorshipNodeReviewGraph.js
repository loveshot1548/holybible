// src/components/WorshipNodeReviewGraph.js
// 해성교회 예배 자막·송출 스튜디오 Pro v8 — 다빈치 리졸브 Fusion · ComfyUI 스타일 노드 기반 예배 리뷰 & 미디어 라우팅 에디터
// - 무한 캔버스 팬/줌 · 컬러 타입 소켓(FLOW/VIDEO/AUDIO/FX) · 베지어 케이블 드래그 연결/절단
// - 1:N 공유 미디어 패치베이 (동일한 배경 영상·모션·BGM 음악 노드를 여러 예배 순서에 동시 매핑 및 일괄 튜닝)
// - 순서(FLOW) 케이블 재연결로 예배 순서 실시간 재배치 & 비연결(스탠바이) 분리
// - 실시간 리뷰 시뮬레이션 (연결된 트리 순서대로 케이블 점등 + 송출 화면 실시간 프리뷰)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Check,
  GitBranch,
  Layers,
  Maximize2,
  Monitor,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

export const NODE_GRAPH_STORAGE_KEY = 'haesung_worship_node_graph_v8';

// 타입별 소켓/케이블 컬러 스펙 (ComfyUI / DaVinci Fusion 컬러 코드)
export const PORT_TYPES = {
  flow: { color: '#F59E0B', glow: 'rgba(245, 158, 11, 0.55)', label: '순서(FLOW)' },
  video: { color: '#38BDF8', glow: 'rgba(56, 189, 248, 0.55)', label: '영상·배경(BG)' },
  audio: { color: '#34D399', glow: 'rgba(52, 211, 153, 0.55)', label: '음악(BGM)' },
  fx: { color: '#A78BFA', glow: 'rgba(167, 139, 250, 0.55)', label: '룩·효과(FX)' }
};

const NODE_WIDTH = {
  start: 184,
  output: 248,
  cue: 224,
  video: 218,
  audio: 218,
  fx: 214
};

// 포트별 노드 내부 상대 좌표 (SVG 케이블 정확 정렬용)
function getPortLocalOffset(nodeType, portId, isOutput) {
  const w = NODE_WIDTH[nodeType] || 220;
  const x = isOutput ? w : 0;
  if (nodeType === 'start') return { x, y: 58 };
  if (nodeType === 'output') return { x, y: 74 };
  if (nodeType === 'video' || nodeType === 'audio' || nodeType === 'fx') {
    return { x, y: 54 };
  }
  // cue node
  if (!isOutput) {
    if (portId === 'flow_in') return { x: 0, y: 52 };
    if (portId === 'video_in') return { x: 0, y: 80 };
    if (portId === 'audio_in') return { x: 0, y: 108 };
    if (portId === 'fx_in') return { x: 0, y: 136 };
  } else {
    if (portId === 'flow_out') return { x: w, y: 52 };
  }
  return { x, y: 54 };
}

function getPortTypeFromId(portId) {
  if (portId.startsWith('flow')) return 'flow';
  if (portId.startsWith('video')) return 'video';
  if (portId.startsWith('audio')) return 'audio';
  if (portId.startsWith('fx')) return 'fx';
  return 'flow';
}

function makeBezierPath(x1, y1, x2, y2) {
  const dx = Math.max(54, Math.abs(x2 - x1) * 0.52);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

function getBezierMidpoint(x1, y1, x2, y2) {
  const dx = Math.max(54, Math.abs(x2 - x1) * 0.52);
  const cx1 = x1 + dx;
  const cx2 = x2 - dx;
  const t = 0.5;
  const mt = 1 - t;
  const mx = mt * mt * mt * x1 + 3 * mt * mt * t * cx1 + 3 * mt * t * t * cx2 + t * t * t * x2;
  const my = mt * mt * mt * y1 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y2;
  return { x: mx, y: my };
}

// =====================================================================
// 현재 예배 큐시트(cues) -> 초기 노드 그래프 자동 생성기
// =====================================================================
export function buildInitialGraphFromCues(cues = [], baseStyle = {}, bgmUrl = '', bgmName = '', motionList = []) {
  const nodes = [];
  const edges = [];

  // 1. START 노드
  nodes.push({
    id: 'node_start',
    type: 'start',
    x: 44,
    y: 256,
    data: { label: 'WORSHIP START' }
  });

  // 2. 공유 VIDEO / BG 노드 자동 추출 (중복 배경 통합 -> 1:N 공유 트리 자동 구성!)
  const bgSignatureMap = new Map();
  const videoNodes = [];

  const getBgSig = (st) => {
    if (!st) return '';
    if (st.bgType === 'motion' && st.bgMotionId) return `motion:${st.bgMotionId}`;
    if (st.bgType === 'video' && (st.bgLocalPath || st.bgVideo)) return `video:${st.bgLocalPath || st.bgVideo}`;
    if (st.bgType === 'image' && (st.bgLocalPath || st.bgImage)) return `image:${st.bgLocalPath || st.bgImage}`;
    if (st.bgType === 'youtube' && st.bgYoutube) return `youtube:${st.bgYoutube}`;
    if (st.presetId && st.presetId !== 'custom') return `preset:${st.presetId}`;
    return '';
  };

  // 기본 공유 영상/모션 노드 1개 보장
  const defaultMotion = motionList[0] || { id: 'grace_wave', label: '은혜의 파도' };
  const defaultVidNodeId = 'node_vid_shared_0';
  videoNodes.push({
    id: defaultVidNodeId,
    type: 'video',
    x: 290,
    y: 36,
    data: {
      label: baseStyle?.bgMotionId
        ? (motionList.find((m) => m.id === baseStyle.bgMotionId)?.label || '기본 모션 배경')
        : baseStyle?.bgType === 'video'
        ? '기본 배경 영상'
        : `공유 모션 · ${defaultMotion.label}`,
      bgType: baseStyle?.bgType || 'motion',
      bgMotionId: baseStyle?.bgMotionId || defaultMotion.id,
      bgMotionSpeed: baseStyle?.bgMotionSpeed ?? 1,
      bgVideo: baseStyle?.bgVideo || '',
      bgImage: baseStyle?.bgImage || '',
      bgYoutube: baseStyle?.bgYoutube || '',
      bgLocalPath: baseStyle?.bgLocalPath || '',
      bgGradStops: baseStyle?.bgGradStops || ['#0B101D', '#162544', '#090D16'],
      bgDim: baseStyle?.bgDim ?? 15,
      focusMode: baseStyle?.focusMode || 'normal',
      focusBlur: baseStyle?.focusBlur || 0,
      isLight: Boolean(baseStyle?.isLight),
      textColor: baseStyle?.textColor || '#FFFFFF',
      accentColor: baseStyle?.accentColor || '#FBBF24'
    }
  });
  const baseSig = getBgSig(baseStyle);
  if (baseSig) bgSignatureMap.set(baseSig, defaultVidNodeId);

  // 각 큐에서 고유 배경 스타일이 있으면 공유 VIDEO 노드로 승격
  cues.forEach((c) => {
    const sig = getBgSig(c.style);
    if (sig && !bgSignatureMap.has(sig)) {
      const vidId = `node_vid_${videoNodes.length}`;
      const mObj = c.style?.bgMotionId ? motionList.find((m) => m.id === c.style.bgMotionId) : null;
      videoNodes.push({
        id: vidId,
        type: 'video',
        x: 290 + videoNodes.length * 252,
        y: 36,
        data: {
          label: mObj
            ? `모션 · ${mObj.label}`
            : c.style?.bgLocalPath
            ? `PC미디어 · ${c.style.bgLocalPath.split('/').pop()}`
            : c.style?.bgType === 'video'
            ? '커스텀 배경 영상'
            : `테마 · ${c.style?.presetId || '커스텀'}`,
          bgType: c.style?.bgType || 'gradient',
          bgMotionId: c.style?.bgMotionId || '',
          bgMotionSpeed: c.style?.bgMotionSpeed ?? 1,
          bgVideo: c.style?.bgVideo || '',
          bgImage: c.style?.bgImage || '',
          bgYoutube: c.style?.bgYoutube || '',
          bgLocalPath: c.style?.bgLocalPath || '',
          bgGradStops: c.style?.bgGradStops || ['#1A1205', '#3B2608'],
          bgDim: c.style?.bgDim ?? 12,
          focusMode: c.style?.focusMode || 'normal',
          focusBlur: c.style?.focusBlur || 0,
          isLight: Boolean(c.style?.isLight),
          textColor: c.style?.textColor || '#FFFFFF',
          accentColor: c.style?.accentColor || '#FBBF24'
        }
      });
      bgSignatureMap.set(sig, vidId);
    }
  });

  nodes.push(...videoNodes);

  // 3. 공유 AUDIO / BGM 노드 생성
  const audioNodeId = 'node_aud_shared_0';
  nodes.push({
    id: audioNodeId,
    type: 'audio',
    x: 290,
    y: 486,
    data: {
      label: bgmName ? `BGM · ${bgmName.replace(/\.[^.]+$/, '')}` : '기도 · 헌금 공유 BGM',
      audioUrl: bgmUrl || '',
      audioName: bgmName || '',
      audioLocalPath: '',
      volume: 85,
      ducking: true,
      fadeInSec: 2,
      eqPreset: 'speech_bg',
      behavior: 'play' // 'play' | 'pause' | 'duck'
    }
  });

  // 4. 공유 FX / LOOK 노드 생성
  const fxNodeId = 'node_fx_shared_0';
  nodes.push({
    id: fxNodeId,
    type: 'fx',
    x: 560,
    y: 486,
    data: {
      label: '말씀 집중 LOOK · 전환',
      transition: baseStyle?.transition || 'fade',
      transitionMs: baseStyle?.transitionMs || 350,
      posPreset: baseStyle?.posPreset || 'center',
      subtitleBar: Boolean(baseStyle?.subtitleBar),
      fontSize: baseStyle?.fontSize || 52,
      splitMode: 'single'
    }
  });

  // 5. 큐(예배 순서) 노드 체인 생성 (280px 간격)
  const CUE_START_X = 290;
  const CUE_GAP_X = 278;
  const CUE_Y = 232;

  let prevFlowId = 'node_start';
  cues.forEach((cue, idx) => {
    const nodeId = `node_cue_${cue.id}`;
    nodes.push({
      id: nodeId,
      type: 'cue',
      x: CUE_START_X + idx * CUE_GAP_X,
      y: CUE_Y,
      data: {
        cueId: cue.id,
        title: cue.title,
        cueType: cue.type || 'title',
        slideCount: cue.slides?.length || 0,
        previewText: (cue.slides?.[0]?.text || cue.slides?.[0]?.header || '슬라이드').split('\n')[0]
      }
    });

    // 순차 FLOW 케이블 연결
    edges.push({
      id: `e_flow_${prevFlowId}_${nodeId}`,
      type: 'flow',
      fromNode: prevFlowId,
      fromPort: 'flow_out',
      toNode: nodeId,
      toPort: 'flow_in'
    });
    prevFlowId = nodeId;

    // BG 케이블 자동 매핑
    const sig = getBgSig(cue.style);
    const matchedVidId = (sig && bgSignatureMap.get(sig)) || (idx === 0 ? defaultVidNodeId : null);
    if (matchedVidId) {
      edges.push({
        id: `e_vid_${matchedVidId}_${nodeId}`,
        type: 'video',
        fromNode: matchedVidId,
        fromPort: 'video_out',
        toNode: nodeId,
        toPort: 'video_in'
      });
    }

    // 기도·헌금 순서 또는 audioBinding이 있는 순서에 공유 AUDIO 노드 자동 연결
    const hasAudioAction =
      Boolean(cue.audioBinding?.audioUrl) ||
      (cue.slides || []).some((s) => s.action === 'bgm_play' || s.action === 'duck_on') ||
      /기도|헌금|봉헌/.test(String(cue.title || ''));
    if (hasAudioAction) {
      edges.push({
        id: `e_aud_${audioNodeId}_${nodeId}`,
        type: 'audio',
        fromNode: audioNodeId,
        fromPort: 'audio_out',
        toNode: nodeId,
        toPort: 'audio_in'
      });
    }

    // 말씀·설교 순서에 공유 FX 노드 예시 연결
    if (cue.type === 'bible' || /말씀|설교/.test(String(cue.title || ''))) {
      edges.push({
        id: `e_fx_${fxNodeId}_${nodeId}`,
        type: 'fx',
        fromNode: fxNodeId,
        fromPort: 'fx_out',
        toNode: nodeId,
        toPort: 'fx_in'
      });
    }
  });

  // 6. PROGRAM OUTPUT 노드 연결
  const outX = CUE_START_X + Math.max(1, cues.length) * CUE_GAP_X + 20;
  nodes.push({
    id: 'node_output',
    type: 'output',
    x: outX,
    y: 232,
    data: { label: 'LIVE PROGRAM OUT' }
  });
  edges.push({
    id: `e_flow_${prevFlowId}_node_output`,
    type: 'flow',
    fromNode: prevFlowId,
    fromPort: 'flow_out',
    toNode: 'node_output',
    toPort: 'flow_in'
  });

  return { nodes, edges };
}

// =====================================================================
// 그래프 토폴로지 해석: START에서 이어진 FLOW 순서 추출 + 연결된 BG/AUDIO/FX 매핑 컴파일
// =====================================================================
export function traceFlowOrder(nodes, edges) {
  const visited = new Set();
  const orderedCueNodeIds = [];
  let cur = 'node_start';
  let guard = 0;

  while (cur && guard < 200) {
    guard++;
    const nextEdge = edges.find((e) => e.type === 'flow' && e.fromNode === cur);
    if (!nextEdge) break;
    const nxt = nextEdge.toNode;
    if (visited.has(nxt) || nxt === 'node_output') break;
    visited.add(nxt);
    const nObj = nodes.find((n) => n.id === nxt);
    if (nObj?.type === 'cue') orderedCueNodeIds.push(nxt);
    cur = nxt;
  }
  return orderedCueNodeIds;
}

export function compileNodeGraphToCues(graph, originalCues = []) {
  const { nodes = [], edges = [] } = graph || {};
  const cueById = new Map(originalCues.map((c) => [c.id, c]));
  const flowCueNodeIds = traceFlowOrder(nodes, edges);

  // FLOW에 연결된 순서 먼저 배치, 미연결(스탠바이) 큐는 뒤에 표시하거나 제외 옵션 지원
  const allCueNodes = nodes.filter((n) => n.type === 'cue');
  const flowSet = new Set(flowCueNodeIds);
  const finalCueNodes = [
    ...flowCueNodeIds.map((nid) => nodes.find((n) => n.id === nid)).filter(Boolean),
    ...allCueNodes.filter((n) => !flowSet.has(n.id))
  ];

  const compiledCues = finalCueNodes.map((cNode) => {
    const orig = cueById.get(cNode.data?.cueId) || {
      id: cNode.data?.cueId || `cue_ng_${Date.now()}`,
      type: cNode.data?.cueType || 'title',
      title: cNode.data?.title || '새 순서',
      slides: [
        {
          id: `sl_ng_${Date.now()}`,
          header: cNode.data?.title || '새 순서',
          text: cNode.data?.previewText || '내용을 입력하세요',
          sub: ''
        }
      ]
    };

    // 연결된 VIDEO/BG 노드 해석
    const vidEdge = edges.find((e) => e.type === 'video' && e.toNode === cNode.id);
    const vidNode = vidEdge ? nodes.find((n) => n.id === vidEdge.fromNode) : null;

    // 연결된 FX/LOOK 노드 해석
    const fxEdge = edges.find((e) => e.type === 'fx' && e.toNode === cNode.id);
    const fxNode = fxEdge ? nodes.find((n) => n.id === fxEdge.fromNode) : null;

    // 연결된 AUDIO/BGM 노드 해석
    const audEdge = edges.find((e) => e.type === 'audio' && e.toNode === cNode.id);
    const audNode = audEdge ? nodes.find((n) => n.id === audEdge.fromNode) : null;

    let mergedStyle = orig.style ? { ...orig.style } : undefined;
    if (vidNode?.data) {
      const vd = vidNode.data;
      mergedStyle = {
        ...(mergedStyle || {}),
        bgType: vd.bgType || 'motion',
        bgMotionId: vd.bgMotionId || '',
        bgMotionSpeed: vd.bgMotionSpeed ?? 1,
        bgVideo: vd.bgVideo || '',
        bgImage: vd.bgImage || '',
        bgYoutube: vd.bgYoutube || '',
        bgLocalPath: vd.bgLocalPath || '',
        bgGradStops: vd.bgGradStops || mergedStyle?.bgGradStops,
        bgDim: vd.bgDim ?? 15,
        focusMode: vd.focusMode || 'normal',
        focusBlur: vd.focusBlur ?? 0,
        isLight: Boolean(vd.isLight),
        textColor: vd.textColor || '#FFFFFF',
        accentColor: vd.accentColor || '#FBBF24'
      };
    }
    if (fxNode?.data) {
      const fd = fxNode.data;
      mergedStyle = {
        ...(mergedStyle || {}),
        transition: fd.transition || 'fade',
        transitionMs: fd.transitionMs || 350,
        posPreset: fd.posPreset || 'center',
        subtitleBar: Boolean(fd.subtitleBar),
        fontSize: fd.fontSize || 52
      };
    }

    const mergedLayout =
      fxNode?.data?.splitMode && fxNode.data.splitMode !== 'single'
        ? { ...(orig.layout || {}), splitMode: fxNode.data.splitMode }
        : orig.layout;

    const audioBinding = audNode?.data
      ? {
          nodeId: audNode.id,
          label: audNode.data.label,
          audioUrl: audNode.data.audioUrl || '',
          audioName: audNode.data.audioName || '',
          audioLocalPath: audNode.data.audioLocalPath || '',
          volume: audNode.data.volume ?? 85,
          ducking: Boolean(audNode.data.ducking),
          fadeInSec: audNode.data.fadeInSec ?? 2,
          eqPreset: audNode.data.eqPreset || 'flat',
          behavior: audNode.data.behavior || 'play'
        }
      : undefined;

    return {
      ...orig,
      title: cNode.data?.title || orig.title,
      style: mergedStyle,
      layout: mergedLayout,
      audioBinding,
      standbyInGraph: !flowSet.has(cNode.id)
    };
  });

  return {
    compiledCues,
    flowCount: flowCueNodeIds.length,
    standbyCount: allCueNodes.length - flowCueNodeIds.length
  };
}

// =====================================================================
// 메인 컴포넌트: WorshipNodeReviewGraph (풀스크린 다빈치/ComfyUI 노드 스튜디오)
// =====================================================================
export default function WorshipNodeReviewGraph({
  isOpen,
  onClose,
  cues = [],
  baseStyle = {},
  bgmUrl = '',
  bgmName = '',
  motionList = [],
  localCatalog = null,
  activeService = '주일예배',
  savedGraph = null,
  onSaveAndApplyGraph,
  onPreviewCueLive,
  MotionBgComponent,
  notify
}) {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [selectedEdgeId, setSelectedEdgeId] = useState('');
  const [zoom, setZoom] = useState(0.86);
  const [pan, setPan] = useState({ x: 36, y: 42 });

  // 드래그 상태: 노드 이동 / 캔버스 팬 / 실시간 케이블 드래그 연결
  const [draggingNode, setDraggingNode] = useState(null); // { id, startClientX, startClientY, initX, initY }
  const [panning, setPanning] = useState(null); // { startClientX, startClientY, initPanX, initPanY }
  const [wiring, setWiring] = useState(null); // { fromNode, fromPort, portType, x1, y1, curX, curY }

  // 리뷰 시뮬레이션 재생 상태
  const [simPlaying, setSimPlaying] = useState(false);
  const [simCueIndex, setSimCueIndex] = useState(-1);
  const [audPreviewPlayingId, setAudPreviewPlayingId] = useState('');

  const canvasWrapRef = useRef(null);
  const previewAudioRef = useRef(null);
  const vidUploadRef = useRef(null);
  const audUploadRef = useRef(null);

  const initDepsRef = useRef({ cues, baseStyle, bgmUrl, bgmName, motionList, savedGraph });
  useEffect(() => {
    initDepsRef.current = { cues, baseStyle, bgmUrl, bgmName, motionList, savedGraph };
  }, [cues, baseStyle, bgmUrl, bgmName, motionList, savedGraph]);

  // 열릴 때 그래프 초기화 (저장된 그래프가 현재 큐와 일치하면 복원, 아니면 자동 빌드)
  useEffect(() => {
    if (!isOpen) return;
    const {
      cues: curCues,
      baseStyle: curBaseStyle,
      bgmUrl: curBgmUrl,
      bgmName: curBgmName,
      motionList: curMotionList,
      savedGraph: curSavedGraph
    } = initDepsRef.current;

    if (curSavedGraph?.nodes?.length > 0 && curSavedGraph?.edges?.length > 0) {
      // 새로 추가된 cues가 있으면 자동 동기화 보강
      const existingCueIds = new Set(
        curSavedGraph.nodes.filter((n) => n.type === 'cue').map((n) => n.data?.cueId)
      );
      const missingCues = curCues.filter((c) => !existingCueIds.has(c.id));
      if (missingCues.length === 0) {
        // 제목·슬라이드 수 최신화
        const cueMap = new Map(curCues.map((c) => [c.id, c]));
        const refreshedNodes = curSavedGraph.nodes
          .filter((n) => n.type !== 'cue' || cueMap.has(n.data?.cueId))
          .map((n) => {
            if (n.type !== 'cue') return n;
            const c = cueMap.get(n.data?.cueId);
            return {
              ...n,
              data: {
                ...n.data,
                title: c.title,
                cueType: c.type,
                slideCount: c.slides?.length || 0,
                previewText: (c.slides?.[0]?.text || c.slides?.[0]?.header || '슬라이드').split('\n')[0]
              }
            };
          });
        const validIds = new Set(refreshedNodes.map((n) => n.id));
        const refreshedEdges = curSavedGraph.edges.filter((e) => validIds.has(e.fromNode) && validIds.has(e.toNode));
        setGraph({ nodes: refreshedNodes, edges: refreshedEdges });
        return;
      }
    }
    const fresh = buildInitialGraphFromCues(curCues, curBaseStyle, curBgmUrl, curBgmName, curMotionList);
    setGraph(fresh);
    setSelectedNodeId(fresh.nodes.find((n) => n.type === 'cue')?.id || '');
  }, [isOpen]);

  // 리뷰 시뮬레이션 자동 스텝
  const flowOrderIds = useMemo(() => traceFlowOrder(graph.nodes, graph.edges), [graph.nodes, graph.edges]);
  const activeSimNodeId = simCueIndex >= 0 && simCueIndex < flowOrderIds.length ? flowOrderIds[simCueIndex] : '';

  useEffect(() => {
    if (!simPlaying || !isOpen) return undefined;
    if (flowOrderIds.length === 0) {
      setSimPlaying(false);
      return undefined;
    }
    const curNodeId = flowOrderIds[Math.max(0, simCueIndex % flowOrderIds.length)];
    const cNode = graph.nodes.find((n) => n.id === curNodeId);
    if (cNode?.data?.cueId && typeof onPreviewCueLive === 'function') {
      onPreviewCueLive(cNode.data.cueId);
    }
    const t = setInterval(() => {
      setSimCueIndex((idx) => (idx + 1) % flowOrderIds.length);
    }, 2800);
    return () => clearInterval(t);
  }, [simPlaying, simCueIndex, flowOrderIds, isOpen, graph.nodes, onPreviewCueLive]);

  // 키보드 Delete / Backspace로 선택 노드/케이블 삭제
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (wiring) setWiring(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedEdgeId) {
          setGraph((prev) => ({ ...prev, edges: prev.edges.filter((ed) => ed.id !== selectedEdgeId) }));
          setSelectedEdgeId('');
        } else if (selectedNodeId && selectedNodeId !== 'node_start' && selectedNodeId !== 'node_output') {
          const target = graph.nodes.find((n) => n.id === selectedNodeId);
          if (target && target.type !== 'cue') {
            setGraph((prev) => ({
              nodes: prev.nodes.filter((n) => n.id !== selectedNodeId),
              edges: prev.edges.filter((ed) => ed.fromNode !== selectedNodeId && ed.toNode !== selectedNodeId)
            }));
            setSelectedNodeId('');
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, wiring, selectedEdgeId, selectedNodeId, graph.nodes]);

  const clientToWorld = useCallback(
    (clientX, clientY) => {
      const rect = canvasWrapRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom
      };
    },
    [pan, zoom]
  );

  const handleAutoLayout = useCallback(() => {
    setGraph((prev) => {
      const orderIds = traceFlowOrder(prev.nodes, prev.edges);
      const orderSet = new Set(orderIds);
      const vidNodes = prev.nodes.filter((n) => n.type === 'video');
      const audNodes = prev.nodes.filter((n) => n.type === 'audio');
      const fxNodes = prev.nodes.filter((n) => n.type === 'fx');
      const standbyCues = prev.nodes.filter((n) => n.type === 'cue' && !orderSet.has(n.id));

      const nextNodes = prev.nodes.map((n) => {
        if (n.id === 'node_start') return { ...n, x: 44, y: 256 };
        if (n.id === 'node_output') return { ...n, x: 290 + Math.max(1, orderIds.length) * 278 + 20, y: 232 };
        if (n.type === 'cue') {
          const oIdx = orderIds.indexOf(n.id);
          if (oIdx >= 0) return { ...n, x: 290 + oIdx * 278, y: 232 };
          const sIdx = standbyCues.findIndex((x) => x.id === n.id);
          return { ...n, x: 290 + sIdx * 255, y: 690 };
        }
        if (n.type === 'video') {
          const vi = vidNodes.findIndex((x) => x.id === n.id);
          return { ...n, x: 290 + vi * 255, y: 36 };
        }
        if (n.type === 'audio') {
          const ai = audNodes.findIndex((x) => x.id === n.id);
          return { ...n, x: 290 + ai * 255, y: 486 };
        }
        if (n.type === 'fx') {
          const fi = fxNodes.findIndex((x) => x.id === n.id);
          return { ...n, x: 290 + (audNodes.length + fi) * 255, y: 486 };
        }
        return n;
      });
      return { ...prev, nodes: nextNodes };
    });
    setZoom(0.82);
    setPan({ x: 32, y: 36 });
    notify?.('노드 트리 자동 정렬 완료');
  }, [notify]);

  const handleFitView = useCallback(() => {
    const rect = canvasWrapRef.current?.getBoundingClientRect();
    if (!rect || graph.nodes.length === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    graph.nodes.forEach((n) => {
      const w = NODE_WIDTH[n.type] || 220;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, n.y + 185);
    });
    const contentW = Math.max(400, maxX - minX + 90);
    const contentH = Math.max(300, maxY - minY + 90);
    const nextZoom = Math.max(0.38, Math.min(1.05, Math.min(rect.width / contentW, rect.height / contentH)));
    setZoom(nextZoom);
    setPan({
      x: Math.round((rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom),
      y: Math.round((rect.height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom)
    });
  }, [graph.nodes]);

  if (!isOpen) return null;

  // 포트 연결 완성 처리 (타입 일치 검사 + 단일 입력 포트 교체 + 1:N 공유 팬아웃 허용)
  const completeWireConnection = (toNodeId, toPortId) => {
    if (!wiring) return;
    const targetType = getPortTypeFromId(toPortId);
    if (wiring.portType !== targetType || wiring.fromNode === toNodeId) {
      setWiring(null);
      return;
    }

    setGraph((prev) => {
      // 동일 연결 중복 방지
      let filtered = prev.edges.filter(
        (e) => !(e.fromNode === wiring.fromNode && e.toNode === toNodeId && e.toPort === toPortId)
      );
      // 입력 포트(video_in / audio_in / fx_in / flow_in)는 1개의 소스만 받도록 기존선 자동 교체
      filtered = filtered.filter((e) => !(e.toNode === toNodeId && e.toPort === toPortId));
      // FLOW 출력 포트(flow_out)도 1개의 다음 순서로만 이어지도록 기존선 자동 교체
      if (targetType === 'flow') {
        filtered = filtered.filter((e) => !(e.fromNode === wiring.fromNode && e.fromPort === wiring.fromPort));
      }

      const newEdge = {
        id: `e_${targetType}_${wiring.fromNode}_${toNodeId}_${Date.now()}`,
        type: targetType,
        fromNode: wiring.fromNode,
        fromPort: wiring.fromPort,
        toNode: toNodeId,
        toPort: toPortId
      };
      return { ...prev, edges: [...filtered, newEdge] };
    });
    setWiring(null);
    notify?.(`${PORT_TYPES[targetType]?.label || ''} 케이블 연결 완료`);
  };

  const disconnectEdge = (edgeId) => {
    setGraph((prev) => ({ ...prev, edges: prev.edges.filter((e) => e.id !== edgeId) }));
    if (selectedEdgeId === edgeId) setSelectedEdgeId('');
    notify?.('연결 케이블을 분리했습니다.');
  };

  const disconnectInputPort = (nodeId, portId) => {
    setGraph((prev) => ({
      ...prev,
      edges: prev.edges.filter((e) => !(e.toNode === nodeId && e.toPort === portId))
    }));
  };

  // 새 공유 노드 스폰 (영상/모션 · 음악/BGM · 스타일/FX · 새 순서)
  const spawnNode = (nodeType) => {
    const id = `node_${nodeType}_${Date.now()}`;
    const existingCount = graph.nodes.filter((n) => n.type === nodeType).length;
    let newNode = null;

    if (nodeType === 'video') {
      const m = motionList[existingCount % Math.max(1, motionList.length)] || { id: 'purple_rays', label: '보라 빛줄기' };
      newNode = {
        id,
        type: 'video',
        x: 290 + existingCount * 250,
        y: 36,
        data: {
          label: `공유 영상·모션 #${existingCount + 1}`,
          bgType: 'motion',
          bgMotionId: m.id,
          bgMotionSpeed: 1,
          bgVideo: '',
          bgImage: '',
          bgYoutube: '',
          bgLocalPath: '',
          bgGradStops: ['#1A1205', '#3B2608'],
          bgDim: 15,
          focusMode: 'normal',
          focusBlur: 0,
          isLight: Boolean(m.isLight),
          textColor: m.textColor || '#FFFFFF',
          accentColor: m.accentColor || '#FBBF24'
        }
      };
    } else if (nodeType === 'audio') {
      newNode = {
        id,
        type: 'audio',
        x: 290 + existingCount * 250,
        y: 486,
        data: {
          label: `공유 BGM 음악 #${existingCount + 1}`,
          audioUrl: '',
          audioName: '',
          audioLocalPath: '',
          volume: 85,
          ducking: true,
          fadeInSec: 2,
          eqPreset: 'speech_bg',
          behavior: 'play'
        }
      };
    } else if (nodeType === 'fx') {
      newNode = {
        id,
        type: 'fx',
        x: 560 + existingCount * 240,
        y: 486,
        data: {
          label: `공유 룩·전환 FX #${existingCount + 1}`,
          transition: 'fade',
          transitionMs: 350,
          posPreset: 'bottom',
          subtitleBar: true,
          fontSize: 52,
          splitMode: 'single'
        }
      };
    } else if (nodeType === 'cue') {
      const cueId = `cue_node_${Date.now()}`;
      newNode = {
        id,
        type: 'cue',
        x: 290 + existingCount * 60,
        y: 660,
        data: {
          cueId,
          title: `새 예배 순서 #${existingCount + 1}`,
          cueType: 'title',
          slideCount: 1,
          previewText: '새 순서 자막 내용을 입력하세요'
        }
      };
    }

    if (newNode) {
      setGraph((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
      setSelectedNodeId(newNode.id);
      notify?.(`[${newNode.data.label}] 노드를 생성했습니다. 포트를 드래그해 연결하세요!`);
    }
  };

  // 특정 노드 데이터 수정 헬퍼
  const updateNodeData = (nodeId, patch) => {
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n))
    }));
  };

  // FLOW 케이블 중간에 선택된 스탠바이 순서 또는 새 순서 빠르게 끼워넣기(Splice)
  const spliceNewCueIntoFlowEdge = (edge) => {
    const cueId = `cue_splice_${Date.now()}`;
    const nodeId = `node_cue_${cueId}`;
    const fromN = graph.nodes.find((n) => n.id === edge.fromNode);
    const toN = graph.nodes.find((n) => n.id === edge.toNode);
    const midX = fromN && toN ? Math.round((fromN.x + toN.x) / 2) : 420;
    const midY = fromN && toN ? Math.round((fromN.y + toN.y) / 2) + 40 : 260;

    const newCueNode = {
      id: nodeId,
      type: 'cue',
      x: midX,
      y: midY,
      data: {
        cueId,
        title: '삽입된 예배 순서',
        cueType: 'title',
        slideCount: 1,
        previewText: '중간에 삽입된 순서입니다'
      }
    };

    setGraph((prev) => ({
      nodes: [...prev.nodes, newCueNode],
      edges: [
        ...prev.edges.filter((e) => e.id !== edge.id),
        { id: `e_f1_${Date.now()}`, type: 'flow', fromNode: edge.fromNode, fromPort: 'flow_out', toNode: nodeId, toPort: 'flow_in' },
        { id: `e_f2_${Date.now()}`, type: 'flow', fromNode: nodeId, fromPort: 'flow_out', toNode: edge.toNode, toPort: 'flow_in' }
      ]
    }));
    setSelectedNodeId(nodeId);
    notify?.('흐름 중간에 새 순서 노드를 삽입했습니다.');
  };

  // 1:N 빠른 연결 (선택된 Video/Audio/FX 노드를 FLOW 전체 순서에 일괄 매핑)
  const fanOutSelectedAssetToAllFlow = (assetNode) => {
    if (!assetNode || !['video', 'audio', 'fx'].includes(assetNode.type)) return;
    const pType = assetNode.type;
    const fromPort = `${pType}_out`;
    const toPort = `${pType}_in`;
    setGraph((prev) => {
      const targetIds = traceFlowOrder(prev.nodes, prev.edges);
      let nextEdges = prev.edges.filter((e) => !(e.type === pType && targetIds.includes(e.toNode)));
      targetIds.forEach((tid, idx) => {
        nextEdges.push({
          id: `e_fan_${pType}_${assetNode.id}_${tid}_${idx}`,
          type: pType,
          fromNode: assetNode.id,
          fromPort,
          toNode: tid,
          toPort
        });
      });
      return { ...prev, edges: nextEdges };
    });
    notify?.(`[${assetNode.data?.label}] 노드를 전체 예배 순서(${flowOrderIds.length}개)에 일괄 매핑했습니다!`);
  };

  // 캔버스 포인터 이벤트 처리
  const handleCanvasPointerMove = (e) => {
    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startClientX) / zoom;
      const dy = (e.clientY - draggingNode.startClientY) / zoom;
      setGraph((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) =>
          n.id === draggingNode.id ? { ...n, x: Math.round(draggingNode.initX + dx), y: Math.round(draggingNode.initY + dy) } : n
        )
      }));
    } else if (panning) {
      setPan({
        x: panning.initPanX + (e.clientX - panning.startClientX),
        y: panning.initPanY + (e.clientY - panning.startClientY)
      });
    } else if (wiring) {
      const pt = clientToWorld(e.clientX, e.clientY);
      setWiring((prev) => (prev ? { ...prev, curX: pt.x, curY: pt.y } : null));
    }
  };

  const handleCanvasPointerUp = () => {
    setDraggingNode(null);
    setPanning(null);
    if (wiring) setWiring(null);
  };

  const handleCanvasWheel = (e) => {
    if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.max(0.35, Math.min(1.55, +(z * factor).toFixed(3))));
  };

  // 컴파일 & 본당 콘솔 적용
  const handleApplyToConsole = () => {
    const { compiledCues, flowCount, standbyCount } = compileNodeGraphToCues(graph, cues);
    if (compiledCues.length === 0) return notify?.('적용할 예배 순서가 없습니다.');
    onSaveAndApplyGraph?.(compiledCues, graph, { flowCount, standbyCount });
    onClose();
  };

  // 선택된 노드 객체 & 연결 통계
  const selectedNode = graph.nodes.find((n) => n.id === selectedNodeId) || null;
  const activeReviewNodeId = activeSimNodeId || (selectedNode?.type === 'cue' ? selectedNode.id : flowOrderIds[0] || '');
  const activeReviewNode = graph.nodes.find((n) => n.id === activeReviewNodeId) || null;
  const activeReviewVidEdge = activeReviewNode ? graph.edges.find((e) => e.type === 'video' && e.toNode === activeReviewNode.id) : null;
  const activeReviewVidNode = activeReviewVidEdge ? graph.nodes.find((n) => n.id === activeReviewVidEdge.fromNode) : null;
  const activeReviewAudEdge = activeReviewNode ? graph.edges.find((e) => e.type === 'audio' && e.toNode === activeReviewNode.id) : null;
  const activeReviewAudNode = activeReviewAudEdge ? graph.nodes.find((n) => n.id === activeReviewAudEdge.fromNode) : null;

  const toggleAudioPreview = (node) => {
    const url = node?.data?.audioUrl;
    if (!url || !previewAudioRef.current) return notify?.('먼저 오디오 파일(MP3/WAV)을 선택해 주세요.');
    if (audPreviewPlayingId === node.id) {
      previewAudioRef.current.pause();
      setAudPreviewPlayingId('');
    } else {
      previewAudioRef.current.src = url;
      previewAudioRef.current.volume = Math.max(0, Math.min(1, (Number(node.data.volume) || 85) / 100));
      previewAudioRef.current.play().catch(() => {});
      setAudPreviewPlayingId(node.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[960] bg-[#07090F] text-slate-100 flex flex-col overflow-hidden select-none"
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
    >
      <style>{`
        @keyframes hwlNodeCableFlow {
          to { stroke-dashoffset: -28; }
        }
        .hwl-cable-active {
          stroke-dasharray: 8 6;
          animation: hwlNodeCableFlow 0.75s linear infinite;
        }
      `}</style>
      <audio ref={previewAudioRef} onEnded={() => setAudPreviewPlayingId('')} />

      {/* 상단 다빈치/ComfyUI 마스터 툴바 */}
      <header className="shrink-0 h-12 px-3.5 border-b border-[#1F2636] bg-[#0D111A] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-400/45 text-sky-300 flex items-center justify-center shrink-0">
            <GitBranch className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] font-black text-white truncate">예배 순서 · 미디어 노드 리뷰 그래프</span>
              <span className="hidden md:inline-block px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] font-mono font-black">
                {activeService} · FLOW {flowOrderIds.length}개 연결
              </span>
            </div>
          </div>
        </div>

        {/* 노드 스폰 팔레트 */}
        <div className="hidden lg:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => spawnNode('video')}
            className="h-7 px-2.5 rounded-lg bg-[#0E2030] hover:bg-sky-400 hover:text-black border border-sky-400/45 text-sky-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Video className="w-3.5 h-3.5" /> + 영상·배경 노드
          </button>
          <button
            type="button"
            onClick={() => spawnNode('audio')}
            className="h-7 px-2.5 rounded-lg bg-[#0E261E] hover:bg-emerald-400 hover:text-black border border-emerald-400/45 text-emerald-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Music className="w-3.5 h-3.5" /> + 음악(BGM) 노드
          </button>
          <button
            type="button"
            onClick={() => spawnNode('fx')}
            className="h-7 px-2.5 rounded-lg bg-[#1C1630] hover:bg-violet-400 hover:text-black border border-violet-400/45 text-violet-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> + 룩·전환 FX
          </button>
          <button
            type="button"
            onClick={() => spawnNode('cue')}
            className="h-7 px-2.5 rounded-lg bg-[#241D0F] hover:bg-amber-400 hover:text-black border border-amber-400/45 text-amber-300 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> + 순서 노드
          </button>
        </div>

        {/* 우측 리뷰 제어 & 적용 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (simPlaying) {
                setSimPlaying(false);
                setSimCueIndex(-1);
              } else {
                setSimCueIndex(0);
                setSimPlaying(true);
              }
            }}
            className={`h-8 px-3 rounded-lg text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer border ${
              simPlaying
                ? 'bg-red-600 border-red-400 text-white'
                : 'bg-[#182133] hover:bg-[#23314B] border-sky-400/45 text-sky-300'
            }`}
          >
            {simPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{simPlaying ? '리뷰 중지' : '리뷰 시뮬레이션'}</span>
          </button>
          <button
            type="button"
            onClick={handleAutoLayout}
            className="hidden sm:inline-flex h-8 px-2.5 rounded-lg bg-[#161C29] hover:bg-[#222B3F] border border-[#2B344A] text-[11px] font-bold text-slate-300 items-center gap-1 cursor-pointer"
            title="노드 트리 깔끔하게 자동 정렬"
          >
            <Layers className="w-3.5 h-3.5" /> 자동정렬
          </button>
          <button
            type="button"
            onClick={handleApplyToConsole}
            className="h-8 px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer shadow-lg"
          >
            <Check className="w-3.5 h-3.5" /> 콘솔 적용 · 저장
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 cursor-pointer"
            title="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 본문: 좌측 무한 노드 캔버스 + 우측 DaVinci 스타일 노드 튜닝 인스펙터 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* 무한 블루프린트 노드 캔버스 */}
        <div
          ref={canvasWrapRef}
          onWheel={handleCanvasWheel}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget || e.target.dataset?.canvasBg === 'true') {
              setSelectedNodeId('');
              setSelectedEdgeId('');
              setPanning({
                startClientX: e.clientX,
                startClientY: e.clientY,
                initPanX: pan.x,
                initPanY: pan.y
              });
            }
          }}
          style={{
            backgroundColor: '#080B12',
            backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
            backgroundSize: `${Math.round(24 * zoom)}px ${Math.round(24 * zoom)}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`
          }}
          className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing"
        >
          {/* 상단 범례 & 조작 가이드 칩 */}
          <div className="absolute top-3 left-3 z-30 flex flex-wrap items-center gap-1.5 pointer-events-none">
            {Object.entries(PORT_TYPES).map(([k, info]) => (
              <span
                key={k}
                className="px-2 py-0.5 rounded-full bg-[#0D111B]/90 border border-white/10 text-[10px] font-bold text-slate-300 inline-flex items-center gap-1.5 backdrop-blur-sm"
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: info.color }} />
                {info.label}
              </span>
            ))}
            <span className="hidden xl:inline-block px-2.5 py-0.5 rounded-full bg-[#0D111B]/90 border border-white/10 text-[10px] text-slate-400">
              포트 드래그=연결 · 선 클릭=절단/삽입 · 빈 공간 드래그=이동 · 휠=확대/축소
            </span>
          </div>

          {/* 줌 / 뷰 컨트롤러 (좌하단) */}
          <div className="absolute bottom-3 left-3 z-30 flex items-center gap-1 bg-[#0E131E]/95 border border-[#252E42] p-1 rounded-xl shadow-xl">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.35, +(z - 0.12).toFixed(2)))} className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer" title="축소"><ZoomOut className="w-3.5 h-3.5" /></button>
            <span className="px-1.5 font-mono text-[10.5px] font-bold text-slate-300 w-11 text-center">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.55, +(z + 0.12).toFixed(2)))} className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer" title="확대"><ZoomIn className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={handleFitView} className="h-7 px-2 rounded-lg hover:bg-white/10 text-[10px] font-bold text-sky-300 inline-flex items-center gap-1 cursor-pointer" title="전체 맞춤"><Maximize2 className="w-3 h-3" /> 맞춤</button>
            <button
              type="button"
              onClick={() => {
                const fresh = buildInitialGraphFromCues(cues, baseStyle, bgmUrl, bgmName, motionList);
                setGraph(fresh);
                notify?.('현재 콘솔 기준으로 노드 그래프를 초기화했습니다.');
              }}
              className="h-7 px-2 rounded-lg hover:bg-white/10 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer"
              title="콘솔 기준 재구축"
            >
              <RotateCcw className="w-3 h-3" /> 재구축
            </button>
          </div>

          {/* 월드 트랜스폼 레이어 */}
          <div
            data-canvas-bg="true"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0'
            }}
            className="absolute top-0 left-0 w-0 h-0"
          >
            {/* 1) SVG 베지어 연결 케이블 레이어 */}
            <svg className="overflow-visible absolute top-0 left-0 pointer-events-none" width="1" height="1">
              {graph.edges.map((edge) => {
                const fn = graph.nodes.find((n) => n.id === edge.fromNode);
                const tn = graph.nodes.find((n) => n.id === edge.toNode);
                if (!fn || !tn) return null;
                const p1 = getPortLocalOffset(fn.type, edge.fromPort, true);
                const p2 = getPortLocalOffset(tn.type, edge.toPort, false);
                const x1 = fn.x + p1.x;
                const y1 = fn.y + p1.y;
                const x2 = tn.x + p2.x;
                const y2 = tn.y + p2.y;
                const pathD = makeBezierPath(x1, y1, x2, y2);
                const mid = getBezierMidpoint(x1, y1, x2, y2);
                const pInfo = PORT_TYPES[edge.type] || PORT_TYPES.flow;
                const isSelected = selectedEdgeId === edge.id;
                const isSimHighlighted =
                  Boolean(activeSimNodeId) &&
                  (edge.toNode === activeSimNodeId || edge.fromNode === activeSimNodeId);

                return (
                  <g key={edge.id} className="pointer-events-auto">
                    {/* 넓은 히트영역 */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEdgeId(edge.id);
                      }}
                    />
                    {/* 외곽 글로우 */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={pInfo.glow}
                      strokeWidth={isSelected || isSimHighlighted ? 8 : 5}
                      strokeLinecap="round"
                      opacity={isSelected || isSimHighlighted ? 0.9 : 0.25}
                      className="pointer-events-none"
                    />
                    {/* 메인 케이블 */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={isSelected ? '#FFFFFF' : pInfo.color}
                      strokeWidth={isSelected || isSimHighlighted ? 3.2 : 2.3}
                      strokeLinecap="round"
                      className={`pointer-events-none ${isSimHighlighted ? 'hwl-cable-active' : ''}`}
                    />
                    {/* 선택된 케이블 중간에 [떼어내기 X] 및 FLOW [+ 삽입] 액션 배지 표시 */}
                    {isSelected && (
                      <foreignObject x={mid.x - 46} y={mid.y - 14} width={92} height={28}>
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              disconnectEdge(edge.id);
                            }}
                            className="h-6 px-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black shadow-lg cursor-pointer inline-flex items-center gap-0.5"
                            title="이 케이블 떼어내기"
                          >
                            <Scissors className="w-2.5 h-2.5" /> 끊기
                          </button>
                          {edge.type === 'flow' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                spliceNewCueIntoFlowEdge(edge);
                              }}
                              className="h-6 px-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-[10px] font-black shadow-lg cursor-pointer"
                              title="이 사이에 새 순서 끼워넣기"
                            >
                              +삽입
                            </button>
                          )}
                        </div>
                      </foreignObject>
                    )}
                  </g>
                );
              })}

              {/* 드래그 중인 임시 탄성 케이블 */}
              {wiring && (
                <path
                  d={makeBezierPath(wiring.x1, wiring.y1, wiring.curX, wiring.curY)}
                  fill="none"
                  stroke={PORT_TYPES[wiring.portType]?.color || '#38BDF8'}
                  strokeWidth={3}
                  strokeDasharray="6 4"
                  className="pointer-events-none"
                />
              )}
            </svg>

            {/* 2) 인터랙티브 노드 카드 레이어 */}
            {graph.nodes.map((node) => {
              const w = NODE_WIDTH[node.type] || 220;
              const isSel = selectedNodeId === node.id;
              const isSimActive = activeSimNodeId === node.id;
              const isInFlow = node.type !== 'cue' || flowOrderIds.includes(node.id);
              const flowIndex = node.type === 'cue' ? flowOrderIds.indexOf(node.id) : -1;

              const headerStyle =
                node.type === 'start'
                  ? 'bg-gradient-to-r from-amber-500/30 to-amber-600/10 border-b border-amber-400/35 text-amber-300'
                  : node.type === 'output'
                  ? 'bg-gradient-to-r from-rose-600/35 to-rose-500/10 border-b border-rose-400/40 text-rose-300'
                  : node.type === 'video'
                  ? 'bg-gradient-to-r from-sky-500/30 to-sky-600/10 border-b border-sky-400/35 text-sky-300'
                  : node.type === 'audio'
                  ? 'bg-gradient-to-r from-emerald-500/30 to-emerald-600/10 border-b border-emerald-400/35 text-emerald-300'
                  : node.type === 'fx'
                  ? 'bg-gradient-to-r from-violet-500/30 to-violet-600/10 border-b border-violet-400/35 text-violet-300'
                  : isInFlow
                  ? 'bg-gradient-to-r from-[#232A3C] to-[#161C2B] border-b border-white/10 text-white'
                  : 'bg-[#141720] border-b border-white/5 text-slate-400';

              const renderPort = (portId, label, isOutput) => {
                const pType = getPortTypeFromId(portId);
                const pInfo = PORT_TYPES[pType];
                const isCompatibleTarget = wiring && !isOutput && wiring.portType === pType && wiring.fromNode !== node.id;
                const isConnected = graph.edges.some((e) =>
                  isOutput ? e.fromNode === node.id && e.fromPort === portId : e.toNode === node.id && e.toPort === portId
                );

                return (
                  <div
                    key={portId}
                    className={`h-7 px-2.5 flex items-center justify-between gap-2 relative text-[10.5px] font-bold ${
                      isOutput ? 'flex-row-reverse text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (isOutput) {
                          const off = getPortLocalOffset(node.type, portId, true);
                          setWiring({
                            fromNode: node.id,
                            fromPort: portId,
                            portType: pType,
                            x1: node.x + off.x,
                            y1: node.y + off.y,
                            curX: node.x + off.x,
                            curY: node.y + off.y
                          });
                        } else if (isConnected) {
                          disconnectInputPort(node.id, portId);
                        }
                      }}
                      onPointerUp={(e) => {
                        if (!isOutput && wiring) {
                          e.stopPropagation();
                          completeWireConnection(node.id, portId);
                        }
                      }}
                      style={{
                        borderColor: pInfo.color,
                        backgroundColor: isConnected || isCompatibleTarget ? pInfo.color : '#0A0D15',
                        boxShadow: isCompatibleTarget ? `0 0 12px ${pInfo.color}` : 'none'
                      }}
                      className={`w-3.5 h-3.5 rounded-full border-2 absolute top-1/2 -translate-y-1/2 cursor-crosshair transition-transform hover:scale-125 z-20 ${
                        isOutput ? '-right-[7px]' : '-left-[7px]'
                      } ${isCompatibleTarget ? 'scale-125 animate-pulse' : ''}`}
                      title={
                        isOutput
                          ? `${pInfo.label} 출력 — 드래그해서 대상 입력 포트에 연결`
                          : isConnected
                          ? `${pInfo.label} 입력 — 클릭 시 케이블 분리`
                          : `${pInfo.label} 입력 포트`
                      }
                    />
                    <span className={isConnected ? 'text-slate-200' : 'text-slate-500'}>{label}</span>
                  </div>
                );
              };

              // 연결된 공유 노드 개수 계산 (배지 표시)
              const fanOutCount =
                node.type === 'video' || node.type === 'audio' || node.type === 'fx'
                  ? graph.edges.filter((e) => e.fromNode === node.id).length
                  : 0;

              return (
                <div
                  key={node.id}
                  style={{ width: `${w}px`, left: `${node.x}px`, top: `${node.y}px` }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedNodeId(node.id);
                    setSelectedEdgeId('');
                    setDraggingNode({
                      id: node.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      initX: node.x,
                      initY: node.y
                    });
                  }}
                  className={`absolute rounded-xl bg-[#101521]/95 backdrop-blur-md border-2 shadow-2xl transition-shadow cursor-move ${
                    isSimActive
                      ? 'border-amber-400 ring-4 ring-amber-400/25 z-20'
                      : isSel
                      ? 'border-sky-400 ring-2 ring-sky-400/30 z-20'
                      : isInFlow
                      ? 'border-[#273046] hover:border-[#3C4A6B] z-10'
                      : 'border-dashed border-slate-600 opacity-70 z-10'
                  }`}
                >
                  {/* 노드 헤더 */}
                  <div className={`px-2.5 py-2 rounded-t-[10px] flex items-center justify-between gap-1.5 text-[11px] font-black ${headerStyle}`}>
                    <span className="truncate">
                      {node.type === 'cue'
                        ? flowIndex >= 0
                          ? `#${flowIndex + 1} ${node.data?.title || '순서'}`
                          : `[대기] ${node.data?.title || '미연결'}`
                        : node.data?.label || node.type.toUpperCase()}
                    </span>
                    {fanOutCount > 0 && (
                      <span className="px-1.5 py-[1px] rounded bg-black/45 text-[9px] font-mono shrink-0">
                        {fanOutCount}곳 연결
                      </span>
                    )}
                    {node.type === 'cue' && (
                      <span className="px-1.5 py-[1px] rounded bg-black/40 text-[9px] font-mono text-slate-300 shrink-0">
                        {node.data?.slideCount || 1}장
                      </span>
                    )}
                  </div>

                  {/* 노드 바디 + 포트 */}
                  <div className="py-1">
                    {node.type === 'start' && renderPort('flow_out', '예배 시작 →', true)}

                    {node.type === 'output' && (
                      <>
                        {renderPort('flow_in', '← 최종 송출', false)}
                        <div className="px-2.5 pb-2 pt-1">
                          <div className="aspect-video w-full rounded-lg overflow-hidden border border-white/15 bg-black relative flex flex-col items-center justify-center p-2 text-center">
                            {activeReviewVidNode?.data?.bgType === 'motion' && activeReviewVidNode.data.bgMotionId && MotionBgComponent && (
                              <MotionBgComponent motionId={activeReviewVidNode.data.bgMotionId} isMini />
                            )}
                            <div className="relative z-10 space-y-0.5">
                              <div className="text-[8.5px] font-mono font-black text-amber-300 truncate max-w-[190px]">
                                {activeReviewNode?.data?.title || '리뷰 대기'}
                              </div>
                              <div className="text-[10px] font-black text-white line-clamp-2 break-keep">
                                {activeReviewNode?.data?.previewText || '순서를 연결하세요'}
                              </div>
                              {activeReviewAudNode && (
                                <span className="inline-block px-1.5 py-[1px] rounded bg-emerald-500/80 text-black text-[8px] font-black mt-0.5">
                                  BGM: {activeReviewAudNode.data?.label?.slice(0, 12)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {node.type === 'video' && (
                      <>
                        {renderPort('video_out', '배경·영상 출력 →', true)}
                        <div className="px-2.5 pb-2 pt-0.5">
                          <div className="h-14 rounded-lg overflow-hidden border border-white/10 bg-black relative flex items-end p-1.5">
                            {node.data?.bgType === 'motion' && node.data.bgMotionId && MotionBgComponent && (
                              <MotionBgComponent motionId={node.data.bgMotionId} isMini />
                            )}
                            {node.data?.bgType === 'image' && node.data.bgImage && (
                              <img src={node.data.bgImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
                            )}
                            <span className="relative z-10 text-[9.5px] font-mono font-bold text-sky-200 bg-black/65 px-1.5 py-0.5 rounded truncate max-w-full">
                              어둡기 {node.data?.bgDim ?? 0}% · {node.data?.focusMode || 'normal'}
                            </span>
                          </div>
                        </div>
                      </>
                    )}

                    {node.type === 'audio' && (
                      <>
                        {renderPort('audio_out', 'BGM 음악 출력 →', true)}
                        <div className="px-2.5 pb-2 pt-0.5 flex items-center justify-between gap-1.5">
                          <span className="text-[9.5px] font-mono text-emerald-300 truncate">
                            Vol {node.data?.volume ?? 85}% · {node.data?.ducking ? '덕킹ON' : '일반'}
                          </span>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleAudioPreview(node);
                            }}
                            className="h-6 px-2 rounded bg-emerald-500/20 hover:bg-emerald-400 hover:text-black text-emerald-300 text-[9.5px] font-black cursor-pointer shrink-0"
                          >
                            {audPreviewPlayingId === node.id ? '정지' : '듣기'}
                          </button>
                        </div>
                      </>
                    )}

                    {node.type === 'fx' && (
                      <>
                        {renderPort('fx_out', '스타일·전환 출력 →', true)}
                        <div className="px-2.5 pb-2 pt-0.5 text-[9.5px] font-mono text-violet-300 truncate">
                          {node.data?.transition || 'fade'} · {node.data?.posPreset || 'center'} · {node.data?.fontSize || 52}px
                        </div>
                      </>
                    )}

                    {node.type === 'cue' && (
                      <>
                        <div className="relative">
                          {renderPort('flow_in', '이전 순서', false)}
                          <div className="absolute right-0 top-0">
                            {renderPort('flow_out', '다음', true)}
                          </div>
                        </div>
                        {renderPort('video_in', '영상·배경 IN', false)}
                        {renderPort('audio_in', '음악·BGM IN', false)}
                        {renderPort('fx_in', '룩·효과 IN', false)}
                        <div className="px-2.5 pb-2 pt-1 border-t border-white/5 mt-1 text-[10px] text-slate-400 truncate">
                          {node.data?.previewText || '슬라이드 미리보기'}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 우측 DaVinci Fusion 스타일 선택 노드 튜닝 인스펙터 */}
        <aside className="w-[310px] xl:w-[340px] shrink-0 border-l border-[#1F2636] bg-[#0D111A] overflow-y-auto p-3.5 space-y-3.5 text-[12px]">
          <div className="flex items-center justify-between border-b border-[#1E2536] pb-2">
            <span className="font-black text-sky-300 inline-flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" /> 노드 튜닝 인스펙터
            </span>
            {selectedNode && selectedNode.type !== 'start' && selectedNode.type !== 'output' && selectedNode.type !== 'cue' && (
              <button
                type="button"
                onClick={() => {
                  setGraph((prev) => ({
                    nodes: prev.nodes.filter((n) => n.id !== selectedNode.id),
                    edges: prev.edges.filter((e) => e.fromNode !== selectedNode.id && e.toNode !== selectedNode.id)
                  }));
                  setSelectedNodeId('');
                  notify?.('공유 노드를 삭제했습니다.');
                }}
                className="h-6 px-2 rounded bg-red-600/20 hover:bg-red-600/40 text-red-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> 삭제
              </button>
            )}
          </div>

          {!selectedNode ? (
            <div className="p-4 rounded-xl bg-[#121724] border border-[#222B3F] space-y-2.5 text-[11.5px] text-slate-300 leading-relaxed">
              <div className="font-black text-amber-300">다빈치/ComfyUI 노드 조작법</div>
              <ul className="space-y-1.5 text-slate-400 list-disc pl-4">
                <li><strong>같은 영상·음악 공유하기</strong>: 상단에서 영상/BGM 노드를 만들고 출력 포트(우측 동그라미)를 여러 예배 순서의 입력 포트(좌측 동그라미)로 드래그하세요.</li>
                <li><strong>순서 바꾸기</strong>: 노란색 <strong>FLOW</strong> 선을 클릭해 끊고 원하는 순서로 다시 연결하세요.</li>
                <li><strong>일괄 튜닝</strong>: 공유 영상·음악 노드를 클릭해 어둡기·볼륨·덕킹을 바꾸면 연결된 모든 순서에 한 번에 적용됩니다.</li>
              </ul>
            </div>
          ) : selectedNode.type === 'video' ? (
            /* VIDEO / BG 공유 노드 튜닝 */
            <div className="space-y-3">
              <label className="space-y-1 block">
                <span className="text-[10.5px] font-bold text-slate-400">공유 영상·배경 노드 이름</span>
                <input
                  type="text"
                  value={selectedNode.data?.label || ''}
                  onChange={(e) => updateNodeData(selectedNode.id, { label: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#080B12] border border-[#2A334A] text-white font-bold outline-none focus:border-sky-400"
                />
              </label>

              <button
                type="button"
                onClick={() => fanOutSelectedAssetToAllFlow(selectedNode)}
                className="w-full h-8 rounded-lg bg-sky-500/20 hover:bg-sky-400 hover:text-black border border-sky-400/50 text-sky-300 text-[11px] font-black cursor-pointer"
              >
                이 영상·배경을 전체 예배 순서에 일괄 연결 (1:N)
              </button>

              <div className="space-y-1.5 pt-2 border-t border-[#1E2536]">
                <span className="text-[10.5px] font-black text-sky-300 block">내장 모션 배경 선택</span>
                <div className="grid grid-cols-2 gap-1">
                  {motionList.slice(0, 12).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateNodeData(selectedNode.id, {
                          label: `모션 · ${m.label}`,
                          bgType: 'motion',
                          bgMotionId: m.id,
                          isLight: Boolean(m.isLight),
                          textColor: m.textColor,
                          accentColor: m.accentColor
                        })
                      }
                      className={`h-7 px-2 rounded text-[10px] font-bold truncate cursor-pointer border ${
                        selectedNode.data?.bgType === 'motion' && selectedNode.data?.bgMotionId === m.id
                          ? 'bg-sky-400 text-black border-sky-400 font-black'
                          : 'bg-[#121724] border-[#252E42] text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* PC 로컬 폴더 영상/사진 선택 */}
              {localCatalog && (localCatalog.videos.length > 0 || localCatalog.images.length > 0) && (
                <div className="space-y-1.5 pt-2 border-t border-[#1E2536]">
                  <span className="text-[10.5px] font-black text-emerald-300 block">PC 로컬 폴더 미디어 연결 (0B)</span>
                  <select
                    value={selectedNode.data?.bgLocalPath || ''}
                    onChange={(e) => {
                      const path = e.target.value;
                      const found = localCatalog.byPath?.[path];
                      if (!found) return;
                      updateNodeData(selectedNode.id, {
                        label: `PC · ${found.label}`,
                        bgType: found.kind === 'video' ? 'video' : 'image',
                        bgVideo: found.kind === 'video' ? found.url : '',
                        bgImage: found.kind === 'video' ? '' : found.url,
                        bgLocalPath: found.relPath,
                        isLight: false,
                        textColor: '#FFFFFF'
                      });
                    }}
                    className="w-full h-8 px-2 rounded-lg bg-[#080B12] border border-emerald-500/40 text-[11px] text-white outline-none"
                  >
                    <option value="">PC 폴더 영상/사진 고르기...</option>
                    {localCatalog.videos.map((v) => <option key={v.id} value={v.relPath}>[영상] {v.label}</option>)}
                    {localCatalog.images.map((im) => <option key={im.id} value={im.relPath}>[사진] {im.label}</option>)}
                  </select>
                </div>
              )}

              <div>
                <input
                  ref={vidUploadRef}
                  type="file"
                  accept="video/*,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const isVid = f.type.startsWith('video/');
                    if (isVid) {
                      updateNodeData(selectedNode.id, {
                        label: `영상 · ${f.name.replace(/\.[^.]+$/, '')}`,
                        bgType: 'video',
                        bgVideo: URL.createObjectURL(f),
                        isLight: false,
                        textColor: '#FFFFFF'
                      });
                    } else {
                      const r = new FileReader();
                      r.onload = () => updateNodeData(selectedNode.id, {
                        label: `사진 · ${f.name.replace(/\.[^.]+$/, '')}`,
                        bgType: 'image',
                        bgImage: String(r.result || ''),
                        isLight: false,
                        textColor: '#FFFFFF'
                      });
                      r.readAsDataURL(f);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => vidUploadRef.current?.click()}
                  className="w-full h-8 rounded-lg bg-[#182032] hover:bg-[#222D45] border border-[#2D3A54] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-300" /> 직접 영상(MP4)·사진 올리기
                </button>
              </div>

              {/* 공통 튜닝 슬라이더 */}
              <div className="space-y-2 pt-2 border-t border-[#1E2536] text-[11px]">
                <label className="space-y-0.5 block">
                  <span className="flex justify-between"><span>배경 어둡기(Dim)</span><span className="font-mono">{selectedNode.data?.bgDim ?? 15}%</span></span>
                  <input type="range" min={0} max={85} value={selectedNode.data?.bgDim ?? 15} onChange={(e) => updateNodeData(selectedNode.id, { bgDim: Number(e.target.value) })} className="w-full accent-sky-400" />
                </label>
                <label className="space-y-0.5 block">
                  <span className="flex justify-between"><span>배경 블러(Focus Blur)</span><span className="font-mono">{selectedNode.data?.focusBlur ?? 0}px</span></span>
                  <input type="range" min={0} max={24} value={selectedNode.data?.focusBlur ?? 0} onChange={(e) => updateNodeData(selectedNode.id, { focusBlur: Number(e.target.value) })} className="w-full accent-sky-400" />
                </label>
                <div className="grid grid-cols-2 gap-1 pt-1">
                  {[
                    { id: 'normal', l: '기본 균형' },
                    { id: 'focus_in', l: '포커스 IN' },
                    { id: 'focus_out', l: '포커스 OUT' },
                    { id: 'cinema', l: '시네마' }
                  ].map((fm) => (
                    <button
                      key={fm.id}
                      type="button"
                      onClick={() => updateNodeData(selectedNode.id, { focusMode: fm.id })}
                      className={`h-7 rounded text-[10.5px] font-black cursor-pointer ${
                        (selectedNode.data?.focusMode || 'normal') === fm.id ? 'bg-sky-400 text-black' : 'bg-[#121724] text-slate-400'
                      }`}
                    >
                      {fm.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : selectedNode.type === 'audio' ? (
            /* AUDIO / BGM 공유 노드 튜닝 */
            <div className="space-y-3">
              <label className="space-y-1 block">
                <span className="text-[10.5px] font-bold text-slate-400">공유 음악(BGM) 노드 이름</span>
                <input
                  type="text"
                  value={selectedNode.data?.label || ''}
                  onChange={(e) => updateNodeData(selectedNode.id, { label: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#080B12] border border-[#2A334A] text-white font-bold outline-none focus:border-emerald-400"
                />
              </label>

              <button
                type="button"
                onClick={() => fanOutSelectedAssetToAllFlow(selectedNode)}
                className="w-full h-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-400 hover:text-black border border-emerald-400/50 text-emerald-300 text-[11px] font-black cursor-pointer"
              >
                이 BGM을 전체 예배 순서에 일괄 연결 (1:N)
              </button>

              {localCatalog?.audio?.length > 0 && (
                <select
                  value={selectedNode.data?.audioLocalPath || ''}
                  onChange={(e) => {
                    const found = localCatalog.byPath?.[e.target.value];
                    if (!found) return;
                    updateNodeData(selectedNode.id, {
                      label: `BGM · ${found.label}`,
                      audioUrl: found.url,
                      audioName: found.name,
                      audioLocalPath: found.relPath
                    });
                  }}
                  className="w-full h-8 px-2 rounded-lg bg-[#080B12] border border-emerald-500/40 text-[11px] text-white outline-none"
                >
                  <option value="">PC 폴더 음악 선택...</option>
                  {localCatalog.audio.map((af) => <option key={af.id} value={af.relPath}>{af.label}</option>)}
                </select>
              )}

              <div className="flex gap-1.5">
                <input
                  ref={audUploadRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    updateNodeData(selectedNode.id, {
                      label: `BGM · ${f.name.replace(/\.[^.]+$/, '')}`,
                      audioUrl: URL.createObjectURL(f),
                      audioName: f.name
                    });
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => audUploadRef.current?.click()}
                  className="flex-1 h-8 rounded-lg bg-[#182032] hover:bg-[#222D45] border border-[#2D3A54] text-[11px] font-bold cursor-pointer"
                >
                  + MP3/WAV 파일 연결
                </button>
                <button
                  type="button"
                  onClick={() => toggleAudioPreview(selectedNode)}
                  className="h-8 px-3 rounded-lg bg-emerald-500 text-black text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  {audPreviewPlayingId === selectedNode.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {audPreviewPlayingId === selectedNode.id ? '정지' : '미리듣기'}
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#1E2536] text-[11px]">
                <label className="space-y-0.5 block">
                  <span className="flex justify-between"><span>채널 음량</span><span className="font-mono">{selectedNode.data?.volume ?? 85}%</span></span>
                  <input type="range" min={0} max={100} value={selectedNode.data?.volume ?? 85} onChange={(e) => updateNodeData(selectedNode.id, { volume: Number(e.target.value) })} className="w-full accent-emerald-400" />
                </label>
                <label className="space-y-0.5 block">
                  <span className="flex justify-between"><span>페이드 인 속도</span><span className="font-mono">{selectedNode.data?.fadeInSec ?? 2}초</span></span>
                  <input type="range" min={0} max={6} value={selectedNode.data?.fadeInSec ?? 2} onChange={(e) => updateNodeData(selectedNode.id, { fadeInSec: Number(e.target.value) })} className="w-full accent-emerald-400" />
                </label>
                <label className="flex items-center justify-between p-2 rounded-lg bg-[#121724] border border-white/10 font-bold cursor-pointer">
                  <span>인도자 멘트 자동 덕킹 (감쇄)</span>
                  <input type="checkbox" checked={Boolean(selectedNode.data?.ducking)} onChange={(e) => updateNodeData(selectedNode.id, { ducking: e.target.checked })} className="accent-emerald-400" />
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'play', l: '진입시 재생' },
                    { id: 'duck', l: '덕킹 유지' },
                    { id: 'pause', l: '진입시 정지' }
                  ].map((bh) => (
                    <button
                      key={bh.id}
                      type="button"
                      onClick={() => updateNodeData(selectedNode.id, { behavior: bh.id })}
                      className={`h-7 rounded text-[10px] font-black cursor-pointer ${
                        (selectedNode.data?.behavior || 'play') === bh.id ? 'bg-emerald-400 text-black' : 'bg-[#121724] text-slate-400'
                      }`}
                    >
                      {bh.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : selectedNode.type === 'fx' ? (
            /* FX / LOOK 공유 노드 튜닝 */
            <div className="space-y-3 text-[11px]">
              <label className="space-y-1 block">
                <span className="text-[10.5px] font-bold text-slate-400">공유 룩·전환 노드 이름</span>
                <input
                  type="text"
                  value={selectedNode.data?.label || ''}
                  onChange={(e) => updateNodeData(selectedNode.id, { label: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#080B12] border border-[#2A334A] text-white font-bold outline-none focus:border-violet-400"
                />
              </label>

              <button
                type="button"
                onClick={() => fanOutSelectedAssetToAllFlow(selectedNode)}
                className="w-full h-8 rounded-lg bg-violet-500/20 hover:bg-violet-400 hover:text-black border border-violet-400/50 text-violet-300 text-[11px] font-black cursor-pointer"
              >
                이 룩·전환 FX를 전체 순서에 일괄 연결 (1:N)
              </button>

              <label className="space-y-0.5 block">
                <span className="flex justify-between"><span>자막 글자 크기</span><span className="font-mono">{selectedNode.data?.fontSize || 52}px</span></span>
                <input type="range" min={30} max={84} value={selectedNode.data?.fontSize || 52} onChange={(e) => updateNodeData(selectedNode.id, { fontSize: Number(e.target.value) })} className="w-full accent-violet-400" />
              </label>

              <div className="space-y-1">
                <span className="font-bold text-slate-400 block">자막 위치</span>
                <div className="grid grid-cols-3 gap-1">
                  {[{ id: 'top', l: '상단' }, { id: 'center', l: '중앙' }, { id: 'bottom', l: '하단(영화)' }].map((ps) => (
                    <button key={ps.id} type="button" onClick={() => updateNodeData(selectedNode.id, { posPreset: ps.id })} className={`h-7 rounded font-black cursor-pointer ${(selectedNode.data?.posPreset || 'center') === ps.id ? 'bg-violet-400 text-black' : 'bg-[#121724] text-slate-400'}`}>
                      {ps.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400 block">화면 전환 효과</span>
                <div className="grid grid-cols-4 gap-1">
                  {[{ id: 'fade', l: '페이드' }, { id: 'slide-up', l: '슬라이드' }, { id: 'zoom', l: '줌인' }, { id: 'blur', l: '블러' }].map((tr) => (
                    <button key={tr.id} type="button" onClick={() => updateNodeData(selectedNode.id, { transition: tr.id })} className={`h-7 rounded text-[10px] font-black cursor-pointer ${(selectedNode.data?.transition || 'fade') === tr.id ? 'bg-violet-400 text-black' : 'bg-[#121724] text-slate-400'}`}>
                      {tr.l}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between p-2 rounded-lg bg-[#121724] border border-white/10 font-bold cursor-pointer">
                <span>반투명 자막 바 ON</span>
                <input type="checkbox" checked={Boolean(selectedNode.data?.subtitleBar)} onChange={(e) => updateNodeData(selectedNode.id, { subtitleBar: e.target.checked })} className="accent-violet-400" />
              </label>
            </div>
          ) : selectedNode.type === 'cue' ? (
            /* CUE 순서 노드 인스펙터 */
            <div className="space-y-3">
              <label className="space-y-1 block">
                <span className="text-[10.5px] font-bold text-slate-400">예배 순서 제목</span>
                <input
                  type="text"
                  value={selectedNode.data?.title || ''}
                  onChange={(e) => updateNodeData(selectedNode.id, { title: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#080B12] border border-[#2A334A] text-white font-bold outline-none focus:border-amber-400"
                />
              </label>

              <div className="p-2.5 rounded-xl bg-[#121724] border border-[#232C40] space-y-1.5 text-[11px]">
                <div className="font-black text-amber-300">현재 이 순서에 연결된 소스</div>
                {[
                  { type: 'video', label: '영상·배경' },
                  { type: 'audio', label: '음악(BGM)' },
                  { type: 'fx', label: '룩·효과(FX)' }
                ].map((ch) => {
                  const ed = graph.edges.find((e) => e.type === ch.type && e.toNode === selectedNode.id);
                  const srcN = ed ? graph.nodes.find((n) => n.id === ed.fromNode) : null;
                  return (
                    <div key={ch.type} className="flex items-center justify-between gap-2 py-1 border-b border-white/5 last:border-0">
                      <span className="text-slate-400">{ch.label}</span>
                      {srcN ? (
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="font-bold text-white truncate max-w-[130px]">{srcN.data?.label}</span>
                          <button type="button" onClick={() => disconnectEdge(ed.id)} className="text-rose-400 hover:text-rose-300 cursor-pointer" title="연결 끊기"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <span className="text-slate-500">기본값 (미연결)</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {typeof onPreviewCueLive === 'function' && (
                <button
                  type="button"
                  onClick={() => onPreviewCueLive(selectedNode.data?.cueId)}
                  className="w-full h-9 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Monitor className="w-3.5 h-3.5" /> 이 순서 회중 송출창으로 미리보기
                </button>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#121724] border border-[#222B3F] text-[11.5px] text-slate-300 space-y-2">
              <div className="font-black text-white">{selectedNode.data?.label}</div>
              <p className="text-slate-400">
                현재 <strong>{flowOrderIds.length}개</strong>의 예배 순서가 START에서 PROGRAM OUT까지 일렬로 연결되어 있습니다.
              </p>
            </div>
          )}

          {/* 연결된 순서 리스트 요약 (실시간 Flow 트리 확인) */}
          <div className="pt-3 border-t border-[#1E2536] space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-black text-amber-300">현재 연결된 예배 흐름 ({flowOrderIds.length})</span>
            </div>
            <div className="space-y-1 max-h-[210px] overflow-y-auto">
              {flowOrderIds.map((nid, idx) => {
                const n = graph.nodes.find((x) => x.id === nid);
                if (!n) return null;
                const hasVid = graph.edges.some((e) => e.type === 'video' && e.toNode === nid);
                const hasAud = graph.edges.some((e) => e.type === 'audio' && e.toNode === nid);
                return (
                  <button
                    key={nid}
                    type="button"
                    onClick={() => setSelectedNodeId(nid)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-1.5 cursor-pointer text-[11px] ${
                      selectedNodeId === nid
                        ? 'bg-sky-500/20 border-sky-400 text-white font-black'
                        : 'bg-[#121724] border-[#222B3F] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="truncate">{idx + 1}. {n.data?.title}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      {hasVid && <span className="w-2 h-2 rounded-full bg-sky-400" title="영상 연결됨" />}
                      {hasAud && <span className="w-2 h-2 rounded-full bg-emerald-400" title="음악 연결됨" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
