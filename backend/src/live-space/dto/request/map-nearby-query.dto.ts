import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { MapSortOption } from './map-bbox-query.dto';

/**
 * [MapNearbyQueryDto]
 * 특정 중심 좌표를 기준으로 반경 내의 라이브 공간을 검색하기 위한 쿼리 객체입니다.
 */
export class MapNearbyQueryDto {
  /** @example 37.4979 (검색 중심점의 위도) */
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  /** @example 127.0276 (검색 중심점의 경도) */
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;

  /** * [검색 범위] 중심점으로부터의 검색 반경(km)입니다.
   * 서비스 품질과 쿼리 성능을 고려하여 최소 100m에서 최대 50km로 제한합니다.
   */
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(50)
  radiusKm!: number;

  /** * [조회 제한] 한 번의 요청으로 반환할 최대 결과 수입니다. 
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

  /** * [정렬 정책] 
   * Nearby 쿼리에서는 서비스 로직에 따라 '거리순' 또는 '최신순' 등으로 활용됩니다.
   */
  @IsOptional()
  @IsEnum(MapSortOption)
  sort?: MapSortOption = MapSortOption.DISTANCE;
}