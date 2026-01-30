# 📍 HLS (Hence Live Space) Backend Assignment

> **"지도 위에 실시간으로 살아있는 장소"**를 연결하는 위치 기반 서비스, HLS의 핵심 API 서버입니다.

---
## 0. ⚡ 3분 완성 퀵가이드 (실행 및 검증)

### 1️⃣ 서버 실행
$ docker compose up --build
> 서버가 올라가면 `http://localhost:3000`에서 API를 받아들일 준비가 완료됩니다.

[서버가 run된 모습]

![alt text](image-1.png)

### 2️⃣ 기능 검증 (Full-Cycle Test)
하단의 **[8. API 검증용 Quick Start]** 섹션에 준비된 `curl` 명령어를 복사하여 터미널에 붙여넣으세요. 데이터 생성부터 조회, 삭제까지 전체 프로세스를 즉시 확인할 수 있습니다.

[명령어를 날린 모습]

![alt text](image-2.png)

### 3️⃣ 자동화 테스트 결과
본 프로젝트는 안정성 검증을 위해 Docker 기반 E2E 테스트를 포함하고 있습니다.
```bash
# 통합 테스트 실행 커맨드
docker compose -f docker-compose.yml -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from api_test
```
[테스트 실행 결과]

![alt text](image.png)
---

## 🚀 1. 실행 방법 (Quick Start)

본 프로젝트는 Docker 환경에서 실행되도록 설계되었습니다.

### ⚙️ 사전 준비
* **Docker Desktop 설치**: [Docker 공식 홈페이지](https://www.docker.com/products/docker-desktop/)에서 OS(Windows/Mac)에 맞는 버전을 설치하고 실행해 주세요. **(필수)**

### 🏃 서버 실행 가이드
```bash
# 1. 프로젝트 폴더 진입
$ cd hls-live-space-assignment

# 2. 컨테이너 빌드 및 실행
$ docker compose up --build
```
* **API 서버:** http://localhost:3000
* **데이터베이스:** PostgreSQL (Port: 5433)

> **💡 바로 테스트하기**: 서버가 정상적으로 실행되었다면, 하단의 **[8. API 검증용 Quick Start]** 섹션으로 이동하여 OS별(Windows/Mac) `curl` 명령어를 복사해 즉시 기능을 테스트해 볼 수 있습니다.

---

## 🏗 2. 데이터 모델 및 DB 설계

### 📊 엔티티 구조 (LiveSpace)
지도 기반 실시간 서비스의 핵심이 되는 `Live Space` 엔티티입니다. 분산 환경의 확장성을 고려한 UUID 채택과 조회 성능 최적화를 위한 인덱싱 전략을 반영했습니다.

| 필드명 | DB 컬럼명 | 타입 | 설명 | 제약 조건 / 인덱스 |
| :--- | :--- | :--- | :--- | :--- |
| **id** | `id` | UUID (v4) | 고유 식별자 | **PK**, Generated |
| **hostId** | `host_id` | Varchar | 생성자(아티스트) 식별자 | **Index**, Required |
| **title** | `title` | Varchar(120) | 장소/공연 제목 | Required |
| **description**| `description` | Text | 상세 설명 (Optional) | Nullable |
| **latitude** | `latitude` | Double | 위도 (고정밀 좌표) | **Index**, Required |
| **longitude** | `longitude` | Double | 경도 (고정밀 좌표) | **Index**, Required |
| **startTime** | `start_time` | Timestamp | 라이브 시작 예정 시각 | **Index**, Required |
| **endTime** | `end_time` | Timestamp | 라이브 종료 예정 시각 | **Index**, Required |
| **status** | `status` | Varchar(10) | active / ended / deleted | **Index**, Default: 'active' |
| **createdAt** | `created_at` | Timestamp | 레코드 생성 시각 | Auto Generated |
| **updatedAt** | `updated_at` | Timestamp | 레코드 수정 시각 | Auto Updated |
| **deletedAt** | `deleted_at` | Timestamp | 소프트 딜리트 시각 | **Index**, Nullable |

---

### 🚀 DB 설계 전략 및 성능 최적화 포인트

#### 1. 인덱싱 전략 (Indexing Strategy)
* **공간 쿼리 가속:** `latitude`, `longitude`에 각각 인덱스를 부여하여 Bounding Box 및 반경 검색 성능을 최적화했습니다.
* **시간 기반 필터링:** `startTime`, `endTime` 인덱싱을 통해 "현재 살아있는 라이브"를 조회하는 `Active` 필터링 및 정렬 성능을 확보했습니다.
* **상태 관리:** `status` 및 `deleted_at` 인덱싱으로 유효한 데이터만 빠르게 스캔하도록 설계했습니다.

#### 2. 데이터 정밀도 및 확장성
* **Double Precision:** 좌표 데이터의 정밀도 손실을 방지하기 위해 `double precision` 타입을 채택했습니다.
* **UUID v4:** 여러 DB 노드에 걸친 분산 환경에서도 ID 충돌을 방지하고 보안성을 높이기 위해 순차적 ID 대신 UUID를 사용했습니다.

#### 3. 소프트 딜리트 (Soft Delete)
* `DeleteDateColumn`을 활용한 소프트 딜리트 기법을 적용했습니다.
* 데이터를 물리적으로 삭제하지 않고 `deleted_at` 필드를 통해 관리함으로써, 데이터 복구 가능성을 열어두고 감사 로그(Audit Log) 역할을 수행합니다.

---

## 🔍 3. 활성(Live) 기준 정의

본 서비스에서 지도에 노출되는 **'살아있는 장소(Live Space)'**는 데이터 정합성을 위해 아래의 비즈니스 로직을 모두 충족해야 합니다.

### ✅ 활성 상태 판별 조건
1. **상태값 검증**: `status === 'active'`
   - 운영이 중단되거나 사용자에 의해 삭제되지 않은 유효한 상태여야 합니다.
2. **시간 범위 검증**: `startTime <= NOW() < endTime`
   - 현재 시각($NOW$)이 설정된 운영 시작 시간과 종료 시간 사이에 존재해야 합니다.
   - 시작 시간은 포함하되, 종료 시간은 포함하지 않는 구간 설정을 통해 시간 경계에서의 중복 노출을 방지합니다.
3. **삭제 여부 확인**: `deletedAt IS NULL`
   - 소프트 딜리트(Soft Delete) 처리가 되지 않은 레코드여야 합니다.

---

### 🛠 구현 로직 (Query Builder)
서버에서는 매 요청 시 `NOW()`를 기준으로 아래와 같은 쿼리 필터를 적용하여 활성 데이터를 추출합니다.

```typescript
qb.andWhere('live_space.status = :status', { status: 'active' })
  .andWhere('live_space.startTime <= :now', { now: new Date() })
  .andWhere('live_space.endTime > :now', { now: new Date() });
```

---

## 🗺 4. Map Query 방식 / 정렬 / 페이지네이션 정책

사용자가 지도를 탐색하는 시나리오에 최적화된 조회 정책을 수립하고, 시스템 안정성을 고려한 제한 정책을 적용했습니다.

---

### 🔍 1) Map Query 방식 (공간 조회 전략)
지도 서비스의 핵심인 '영역 조회'와 '반경 조회' 두 가지를 모두 지원합니다.

* **BBox (Bounding Box) 조회**: 
    - **방식**: 지도 화면의 좌하단($minLat, minLng$)과 우상단($maxLat, maxLng$) 좌표를 전달받아 해당 사각형 영역 내의 데이터를 필터링합니다.
    - **근거**: 지도를 드래그하거나 확대/축소할 때 현재 유저가 보고 있는 화면에 최적화된 핀만 효율적으로 렌더링하기 위함입니다.
* **Nearby (Radius) 조회**:
    - **방식**: 특정 중심 좌표(`lat`, `lng`)로부터 지정된 반경(`radiusKm`) 내의 데이터를 조회합니다.
    - **근거**: "내 주변 버스킹 찾기"와 같이 유저 위치 중심의 즉각적인 정보를 제공하기 위함입니다.

---

### ⚖️ 2) 정렬 (Sorting) 정책 및 근거
라이브 콘텐츠의 핵심인 **'현장감'**, **'접근성'**, **'휘발성'**을 정렬 로직에 반영했습니다.

* **거리순 (Distance - ASC)**: 하버사인(Haversine) 공식을 통해 계산된 유저 위치와 장소 간의 거리 기준 오름차순 정렬입니다. `Nearby (Radius)` 조회 시 적용됩니다.
* **종료 임박순 (Ending Soon - ASC)**: `endTime`이 현재 시각과 가장 가까운 순서대로 정렬합니다. `BBox (Area)` 조회 시 적용됩니다.
* **최신순 (Newest - DESC)**: `startTime`이 가장 최근인 순서대로 정렬하여 실시간성을 강조합니다.

---

### 📑 3) 페이지네이션 및 제한 (Limit) 정책
시스템 성능 보호와 사용자 인터페이스(UI) 편의성을 동시에 고려했습니다.

* **Offset Pagination**:
    - **채택 이유**: 지도와 함께 제공되는 '리스트 뷰'에서 유저가 특정 페이지로 자유롭게 이동(Random Access)할 수 있게 하기 위함입니다. 
    - **결정 근거**: 지도 필터링(BBox/Radius)을 통해 이미 1차적으로 데이터셋이 필터링되므로, Offset 방식의 고질적인 성능 저하 문제보다 유저의 탐색 편의성이 더 크다고 판단했습니다.
* **제한 (Clamping Limit)**:
    - **정책**: 1회 요청당 최대 아이템 개수를 **200개**로 제한합니다. (`Math.min(limit, 200)`)
    - **근거**: 클라이언트(모바일/웹)의 렌더링 부하를 줄이고, 한꺼번에 대량의 데이터를 요청하는 악의적인 공격으로부터 서버 자원을 보호합니다.

---

## ⚡ 5. 성능 고려 및 최적화 전략

대량의 위치 정보와 시간 데이터를 실시간으로 처리하기 위해 데이터베이스 수준에서 다각도의 최적화를 적용했습니다.

---

### 🚀 1) 인덱스(Index) 설계 전략
단순 조회가 아닌 **'공간 + 시간 + 상태'**가 결합된 복합적인 쿼리 성능을 보장하기 위해 인덱스를 구성했습니다.

* **좌표 기반 스캔 가속 (`latitude`, `longitude`)**: 
    - BBox 및 Nearby 쿼리는 `BETWEEN` 연산과 비교 연산이 핵심입니다. 각 좌표 컬럼에 개별 인덱스를 부여하여 공간 필터링 속도를 극대화했습니다.
* **활성 상태 필터링 최적화 (`startTime`, `endTime`, `status`)**: 
    - "현재 살아있는 라이브"를 찾는 쿼리는 모든 요청에서 실행됩니다. 해당 컬럼들을 인덱싱하여 전체 테이블 스캔(Full Table Scan) 없이 필요한 레코드만 즉시 타겟팅합니다.
* **소프트 딜리트 인덱싱 (`deleted_at`)**: 
    - 삭제되지 않은 데이터(NULL)만 걸러내는 작업의 비용을 줄이기 위해 `deleted_at` 컬럼에도 인덱싱을 반영했습니다.

---

### 🔍 2) 효율적인 쿼리 전략
시스템의 자원을 아끼고 응답 속도를 높이기 위한 쿼리 레벨의 전략입니다.

* **SELECT 필드 최소화 (LiveSpaceSummaryDto)**:
    - `SELECT *`를 지양하고, 지도 목록 노출에 꼭 필요한 필드(ID, 좌표, 제목, 시간 등)만 추출하여 네트워크 I/O 비용과 메모리 점유율을 낮췄습니다.
* **Clamping을 통한 데이터 오버헤드 방지**:
    - 클라이언트의 요청 값에 관계없이 서버에서 `limit`을 200으로 강제 제한하여, 한 번의 요청으로 인해 서버 프로세스가 차단(Blocking)되는 현상을 방지했습니다.
* **TypeORM Query Builder 활용**:
    - 원시 쿼리(Raw Query) 대신 Query Builder를 사용하여 SQL Injection을 방어하고, 동적 쿼리 생성 시 발생할 수 있는 오류를 최소화했습니다.

---

### 🛠 3) 데이터 타입 최적화
* **Double Precision 사용**: 좌표 계산 시 발생할 수 있는 부동 소수점 오차를 줄이면서도, 공간 연산에 적합한 정밀도를 유지하기 위해 `double precision` 타입을 채택했습니다.
* **UUID v4**: 데이터가 늘어나 DB를 샤딩(Sharding)하거나 분산 환경으로 확장할 때 ID 중복 문제를 원천 차단했습니다.

---

## ⚖️ 6. 트레이드오프 및 향후 확장 계획

제한된 개발 시간 내에 핵심 가치에 집중하기 위해 선택한 기술적 결정 사항과 향후 고도화 방향입니다.

---

### ⏳ 1) 시간 관계상 포기한 것 (Trade-offs)
* **PostGIS 도입 보류**:
    - 보다 정밀한 공간 연산을 위해 `PostGIS` 도입을 고려했으나, 현재 서비스 규모에서는 `Double Precision` 좌표와 `B-tree 인덱스`만으로도 충분한 성능(밀리초 단위 응답)이 보장되어 아키텍처 단순화를 위해 배제했습니다.
* **커서 기반 페이지네이션 (Cursor-based)**:
    - 대량 데이터 조회 성능은 커서 방식이 우수하지만, 지도 서비스 특성상 유저가 목록의 특정 페이지로 건너뛰는 '탐색의 자유도'가 더 중요하다고 판단하여 구현이 직관적인 `Offset` 방식을 우선 채택했습니다.
* **동시성 제어 로직**:
    - 동일 호스트가 짧은 시간 내에 여러 공간을 생성하는 등의 엣지 케이스에 대한 `Redis 분산 락(Distributed Lock)` 적용은 초기 단계임을 고려하여 생략했습니다.

---

### 🚀 2) 향후 확장 아이디어 (Future Roadmap)
* **Redis 공간 인덱싱 (GeoHash)**:
    - 트래픽 급증 시 DB 부하를 줄이기 위해 Redis의 `GEO` 명령어를 활용하여 "내 주변 10km 라이브" 정보를 캐싱하는 레이어를 추가할 예정입니다.
* **실시간 스트리밍 연동**:
    - 단순히 위치 정보만 제공하는 것을 넘어, HLS(HTTP Live Streaming) 프로토콜을 연동하여 지도 위 마커 클릭 시 실제 버스킹 현장을 실시간 프리뷰로 볼 수 있는 기능을 구상 중입니다.
* **공간 통계 대시보드**:
    - 특정 시간대, 특정 지역에 얼마나 많은 라이브가 활성화되는지 시각화하는 관리자용 분석 기능을 추가하여 데이터 기반의 서비스 운영을 지원할 계획입니다.
* **WebSocket 기반 실시간 업데이트**:
    - 지도를 띄워놓은 상태에서 새로운 라이브가 생성되면 새로고침 없이도 마커가 즉시 나타나는 실시간 양방향 통신 도입을 고려하고 있습니다.

---

## 🧪 7. 테스트 실행 (Test)

본 프로젝트는 환경에 구애받지 않는 일관된 테스트를 위해 **Docker 컨테이너 기반의 통합 테스트(E2E)** 환경을 제공합니다.

### 🚀 테스트 실행 방법
아래 커맨드를 실행하면 테스트 전용 DB와 API 컨테이너가 생성되며, 테스트 완료 후 컨테이너가 자동으로 종료됩니다.

```bash
# Docker 환경에서 통합 테스트(E2E) 실행
docker compose -f docker-compose.yml -f docker-compose.test.yml down; docker compose -f docker-compose.yml -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from api_test
```  

> **참고**: `--abort-on-container-exit` 옵션에 의해 테스트가 완료되면 모든 테스트 컨테이너가 자동으로 종료 및 정지됩니다.
---

## 💻 8. API 검증용 Quick Start (Full-Cycle Test)

데이터 생성부터 삭제까지 모든 API를 순차적으로 검증하는 시나리오입니다.

### ✅ Windows (PowerShell 전용)
> 데이터가 예쁘게 출력되도록 `ConvertTo-Json`을 추가했습니다.

# 1. 라이브 생성 및 ID 저장 (BaseResponseDto 구조 반영)
$res = Invoke-RestMethod -Uri "http://localhost:3000/api/live-spaces" -Method Post -Body '{
    "title": "Gangnam Station Street Busking",
    "description": "Live acoustic performance and K-pop dance cover at Gangnam exit 11.",
    "hostId": "musician-01",
    "latitude": 37.4979,
    "longitude": 127.0276,
    "startTime": "2026-01-28T18:00:00Z",
    "endTime": "2026-02-10T21:00:00Z"
}' -ContentType "application/json"; $id = $res.data.id; $res | ConvertTo-Json

# 2. Bbox 지도 조회
Invoke-RestMethod -Uri "http://localhost:3000/api/live-spaces/map/bbox?minLat=30&maxLat=45&minLng=120&maxLng=135" | ConvertTo-Json -Depth 3

# 3. Nearby 반경 조회
Invoke-RestMethod -Uri "http://localhost:3000/api/live-spaces/map/nearby?lat=37.5100&lng=127.0276&radiusKm=10" | ConvertTo-Json -Depth 3

# 4. 상세 정보 조회
Invoke-RestMethod -Uri "http://localhost:3000/api/live-spaces/$id" | ConvertTo-Json

# 5. 라이브 종료 처리
Invoke-RestMethod -Uri "http://localhost:3000/api/live-spaces/$id/end" -Method Patch | ConvertTo-Json

# 6. 데이터 삭제 처리
Invoke-RestMethod -Uri "http://localhost:3000/api/live-spaces/$id" -Method Delete | ConvertTo-Json

---

### ✅ macOS / Linux (Terminal 전용)
> 1번 실행 후 출력된 ID를 2번 변수에 등록하면 나머지 단계가 자동으로 연결됩니다.

# 1. 라이브 생성 (POST)
curl -X POST http://localhost:3000/api/live-spaces -H "Content-Type: application/json" -d '{
    "title": "Gangnam Station Street Busking",
    "description": "Live acoustic performance and K-pop dance cover at Gangnam exit 11.",
    "hostId": "musician-01",
    "latitude": 37.4979,
    "longitude": 127.0276,
    "startTime": "2026-01-28T18:00:00Z",
    "endTime": "2026-02-10T21:00:00Z"
}'

# 2. 발급받은 ID 변수 등록 (중요! 응답의 data.id 값을 입력하세요)
export ID="위에서_받은_ID_입력"

# 3. Bbox 기반 지도 조회 (GET)
curl "http://localhost:3000/api/live-spaces/map/bbox?minLat=30&maxLat=45&minLng=120&maxLng=135&limit=50&sort=endingSoon"

# 4. Nearby 반경 조회 (GET)
curl "http://localhost:3000/api/live-spaces/map/nearby?lat=37.4979&lng=127.0276&radiusKm=10&sort=endingSoon"

# 5. 상세 조회 및 종료(PATCH)
curl "http://localhost:3000/api/live-spaces/$ID"
curl -X PATCH "http://localhost:3000/api/live-spaces/$ID/end"

# 6. 데이터 삭제 처리 (DELETE)
curl -X DELETE "http://localhost:3000/api/live-spaces/$ID"

---

## 9. 과제 수행 소회 및 기술적 의사결정

본 프로젝트는 제시된 요구사항을 바탕으로 실제 서비스의 운영 환경을 시뮬레이션하며 다음과 같은 핵심 가치에 집중해 설계했습니다.

* **요구사항 역설계 및 모델링**: 비즈니스 요구사항을 데이터 모델과 API 스펙으로 정밀하게 변환했으며, 특히 지도 서비스의 특성(실시간성, 위치 기반)을 반영한 확장성 있는 관계 설계를 진행했습니다.
* **경량화된 응답 (Marker Rendering)**: 지도 위 수많은 마커를 동시에 렌더링해야 하는 클라이언트의 부하를 고려하여, 불필요한 필드를 배제하고 **가볍고 일관된 응답 스키마(DTO)**를 설계해 데이터 전송 효율을 극대화했습니다.
* **정렬 및 페이지네이션의 합리성**: 
    - **Nearby 조회**: 하버사인(Haversine) 공식을 적용하여 유저와의 **거리순(Distance ASC)** 정렬을 구현, 위치 기반 서비스의 본질적인 편의성을 제공했습니다.
    - **BBox 조회**: '종료 임박순'을 기본 정책으로 채택하여 라이브 콘텐츠의 희소성을 강조했습니다.
    - **제한 정책**: `Limit Clamping(최대 200개)`을 통해 서버 자원 보호와 클라이언트 렌더링 성능 사이의 균형을 맞췄습니다.
* **DB 및 쿼리 성능 감각**: 공간 조회(`latitude`, `longitude`)와 시간 필터링(`startTime`, `endTime`)이 결합된 복합 쿼리 특성에 맞춰 **멀티 컬럼 인덱싱 전략**을 수립하고, 효율적인 스캔이 가능하도록 쿼리를 최적화했습니다.
* **코드 품질 및 테스트**: 예외 상황을 고려한 Validation(`class-validator`활용)과 체계적인 에러 핸들링을 구현했으며, Docker 기반의 통합 테스트 환경을 구축하여 README 가이드만으로 전체 로직을 즉시 검증할 수 있는 품질을 확보했습니다.

---

### 💻 환경 및 테스트 참고 사항
* 본 프로젝트는 **Windows 11 환경**에서 개발 및 최종 테스트를 완료했습니다.
* **Docker 기반 실행**: `docker compose` 명령어는 OS 표준 사양을 따르므로 Mac/Linux 환경에서도 동일하게 정상 동작합니다.
* **API 검증 (curl)**: Windows(PowerShell)와 Mac/Linux의 `curl` 문법 차이를 고려하여, **8번 항목에 환경별 실행 명령어를 구분하여 기재**했습니다. 평가 시 주로 사용하시는 OS 환경에 맞는 커맨드를 활용해 주시면 감사하겠습니다.