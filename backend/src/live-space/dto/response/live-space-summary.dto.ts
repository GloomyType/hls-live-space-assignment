import { LiveSpace } from '../../entities/live-space.entity';

/**
 * [LiveSpaceSummaryDto]
 * 지도 화면에서 여러 개의 마커를 한꺼번에 렌더링하기 위한 경량화된 데이터 객체입니다.
 * 불필요한 상세 필드를 제외하여 응답 속도를 최적화합니다.
 */
export class LiveSpaceSummaryDto {
  /** @example "4f3a...-8b2c" */
  id!: string;

  /** @example "강남역 사거리 실시간 버스킹" */
  title!: string;

  /** @example 37.4979 (마커 위치 렌더링을 위한 좌표) */
  latitude!: number;

  /** @example 127.0276 (마커 위치 렌더링을 위한 좌표) */
  longitude!: number;

  /** @example "2026-01-29T19:00:00Z" (시작 시간 필터링용) */
  startTime!: Date;

  /** @example "2026-01-29T21:00:00Z" (종료 임박 표시용) */
  endTime!: Date;

  /** @example "active" */
  status!: string;

  /**
   * [Static Factory Method]
   * 리스트 조회 시 수많은 엔티티를 효율적으로 Summary 객체로 변환합니다.
   */
  static fromEntity(entity: LiveSpace): LiveSpaceSummaryDto {
    const dto = new LiveSpaceSummaryDto();
    dto.id = entity.id;
    dto.title = entity.title;
    dto.latitude = entity.latitude;
    dto.longitude = entity.longitude;
    dto.startTime = entity.startTime;
    dto.endTime = entity.endTime;
    dto.status = entity.status;
    return dto;
  }
}