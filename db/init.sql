DROP TABLE IF EXISTS live_spaces;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE live_spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id VARCHAR(255) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ -- 소프트 딜리트 필수 컬럼
);

-- 1. 유저별 조회 최적화
CREATE INDEX idx_live_spaces_host_id ON live_spaces (host_id);

-- 2. 위경도 복합 인덱스 (지도 검색 속도)
CREATE INDEX idx_live_spaces_location ON live_spaces (latitude, longitude);

-- 3. 상태 및 시간 윈도우 인덱스 (살아있는 장소 필터링)
CREATE INDEX idx_live_spaces_status_time ON live_spaces (status, start_time, end_time);

-- 4. 소프트 딜리트 필터링 최적화
-- (조회 시 WHERE deleted_at IS NULL 조건을 타기 때문)
CREATE INDEX idx_live_spaces_deleted_at ON live_spaces (deleted_at);