import { LiveSpace } from "src/live-space/entities/live-space.entity";

/**
 * [LiveSpaceDetailDto]
 * 지도 마커를 클릭했을 때 나타나는 상세 페이지용 데이터 객체입니다.
 * 엔티티의 모든 세부 정보를 포함하며, 클라이언트가 바로 사용하기 좋은 형태로 변환합니다.
 */
export class LiveSpaceDetailDto {
  /** @example "4f3a...-8b2c" */
  id!: string;

  /** @example "anonymous-user-123" (방장의 고유 ID) */
  hostId!: string;

  /** @example "강남역 사거리 실시간 버스킹" */
  title!: string;

  /** @example "오늘 저녁 7시부터 진행되는 공연입니다." (nullable) */
  description!: string | null;

  /** @example 37.4979 */
  latitude!: number;

  /** @example 127.0276 */
  longitude!: number;

  /** @example "2026-01-29T19:00:00Z" */
  startTime!: Date;

  /** @example "2026-01-29T21:00:00Z" */
  endTime!: Date;

  /** @example "active" | "ended" | "deleted" */
  status!: string;

  /** @example "2026-01-29T18:00:00Z" */
  createdAt!: Date;

  /** @example "2026-01-29T18:30:00Z" */
  updatedAt!: Date;

  /**
   * [Static Factory Method]
   * 엔티티 객체를 DTO 객체로 안전하게 변환합니다.
   * 비즈니스 로직(Entity)과 프레젠테이션 계층(Dto)을 명확히 분리합니다.
   */
  static fromEntity(entity: LiveSpace): LiveSpaceDetailDto {
    const dto = new LiveSpaceDetailDto();
    dto.id = entity.id;
    dto.hostId = entity.hostId; // 잊지 말고 추가!
    dto.title = entity.title;
    dto.description = entity.description ?? null;
    dto.latitude = entity.latitude;
    dto.longitude = entity.longitude;
    dto.startTime = entity.startTime;
    dto.endTime = entity.endTime;
    dto.status = entity.status;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}