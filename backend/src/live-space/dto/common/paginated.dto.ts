/**
 * [PaginatedDto]
 * 목록 조회 및 지도 마커 조회 시 사용하는 공통 페이징 구조입니다.
 */
export class PaginatedDto<T> {
    // 조회된 데이터 리스트 (SummaryDto 등)
    items: T[];
  
    // 조건에 맞는 전체 데이터 개수 (페이지네이션용)
    total: number;
  
    constructor(items: T[], total: number) {
      this.items = items;
      this.total = total;
    }
  }