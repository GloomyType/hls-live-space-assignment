import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, Max, Min } from 'class-validator';

/**
 * [MapSortOption]
 * 지도 조회 시 적용 가능한 정렬 옵션입니다.
 */
export enum MapSortOption {
  /** 곧 종료되는 라이브 우선 (휘발성 콘텐츠 참여 유도) */
  ENDING_SOON = 'endingSoon',
  /** 최근에 생성된 라이브 우선 (신규 콘텐츠 강조) */
  NEWEST = 'newest',
  /** 유저 위치에서 가까운 순 (접근성 중심 - Nearby 기본값) */
  DISTANCE = 'distance',
}

/**
 * [MapBboxQueryDto]
 * 현재 지도 화면 영역(Bounding Box) 내의 데이터를 필터링하기 위한 쿼리 객체입니다.
 */
export class MapBboxQueryDto {
  /** @example 37.4 // 화면 하단 위도 */
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  minLat!: number;

  /** @example 37.5 // 화면 상단 위도 */
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  maxLat!: number;

  /** @example 127.0 // 화면 좌측 경도 */
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  minLng!: number;

  /** @example 127.1 // 화면 우측 경도 */
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  maxLng!: number;

  /** * [성능 최적화] 한 번에 불러올 최대 마커 개수를 제한합니다. (기본 100개, 최대 200개)
   */
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(200)
  limit?: number = 100;

  /**
   * [페이징] 페이지 번호 (1부터 시작)
   */
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number = 1;

  /**
   * [정렬] 기본값은 서비스 활성화를 위해 '종료 임박순'으로 설정합니다.
   */
  @IsOptional()
  @IsEnum(MapSortOption)
  sort?: MapSortOption = MapSortOption.ENDING_SOON;
}