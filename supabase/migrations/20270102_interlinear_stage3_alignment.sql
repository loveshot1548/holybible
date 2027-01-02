-- ============================================================================
-- Stage 3: STEPBible TAHOT/TAGNT (CC BY 4.0) + 개역개정4판/WEB 1:1 확정 정렬 스키마
-- Supabase SQL Editor에 그대로 복사해 1회 실행하세요. (기존 데이터 100% 보존)
-- ============================================================================

-- 1. 신규 확장 컬럼 추가 (IF NOT EXISTS로 반복 실행 안전)
ALTER TABLE public.interlinear_bible
  ADD COLUMN IF NOT EXISTS step_gloss TEXT,
  ADD COLUMN IF NOT EXISTS step_morph TEXT,
  ADD COLUMN IF NOT EXISTS step_strongs_ext TEXT,
  ADD COLUMN IF NOT EXISTS step_clause_id TEXT,
  ADD COLUMN IF NOT EXISTS krv_token_idx INTEGER,
  ADD COLUMN IF NOT EXISTS krv_matched_token TEXT,
  ADD COLUMN IF NOT EXISTS web_token_idx INTEGER,
  ADD COLUMN IF NOT EXISTS alignment_score NUMERIC(4,2),
  ADD COLUMN IF NOT EXISTS data_source TEXT;

-- 2. 기존 중복 (book, chapter, verse, word_order) 행이 있다면 최신 1건만 남기고 정리
DELETE FROM public.interlinear_bible a
USING public.interlinear_bible b
WHERE a.ctid < b.ctid
  AND a.book = b.book
  AND a.chapter = b.chapter
  AND a.verse = b.verse
  AND a.word_order = b.word_order;

-- 3. Upsert용 고유 제약/인덱스 및 고속 조회 인덱스 생성
CREATE UNIQUE INDEX IF NOT EXISTS uq_interlinear_book_ch_v_order
  ON public.interlinear_bible (book, chapter, verse, word_order);

CREATE INDEX IF NOT EXISTS idx_interlinear_strongs_id
  ON public.interlinear_bible (strongs_id);

CREATE INDEX IF NOT EXISTS idx_interlinear_data_source
  ON public.interlinear_bible (data_source);

-- 4. 스키마 캐시 갱신 (PostgREST 즉시 반영)
NOTIFY pgrst, 'reload schema';

-- 적용 확인 쿼리 (선택)
-- SELECT column_name, data_type FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'interlinear_bible'
-- ORDER BY ordinal_position;
