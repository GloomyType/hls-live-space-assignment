import {
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * [CreateLiveSpaceDto]
 * 새로운 라이브 공간 생성을 위한 입력값 검증 객체입니다.
 * 클라이언트로부터 들어오는 데이터의 무결성을 보장합니다.
 */
export class CreateLiveSpaceDto {
  /**
   * @example "강남역 사거리 실시간 버스킹"
   */
  @IsString()
  @IsNotEmpty({ message: '제목은 필수 입력 사항입니다.' })
  @Length(1, 120, { message: '제목은 1자 이상 120자 이하로 입력해주세요.' })
  title!: string;

  /**
   * @example "오늘 저녁 7시부터 진행되는 힙합 버스킹입니다. 편하게 구경오세요!"
   */
  @IsString()
  @IsOptional()
  @Length(0, 1000, { message: '설명은 최대 1000자까지 가능합니다.' })
  description?: string;

  /**
   * 위도 (Latitude): -90 ~ 90 범위를 검증합니다.
   */
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  /**
   * 경도 (Longitude): -180 ~ 180 범위를 검증합니다.
   */
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  /**
   * 시작 시간: ISO8601 형식을 준수해야 합니다.
   * @example "2026-01-29T19:00:00Z"
   */
  @IsISO8601({ strict: true })
  @IsNotEmpty({ message: '시작 시간은 필수입니다.' })
  startTime!: string;

  /**
   * 종료 시간: ISO8601 형식을 준수해야 합니다.
   * @example "2026-01-29T21:00:00Z"
   */
  @IsISO8601({ strict: true })
  @IsNotEmpty({ message: '종료 시간은 필수입니다.' })
  endTime!: string;

  /**
   * [중요] 소유자 식별자: 
   * 현재 별도의 인증 시스템이 없으므로, 클라이언트로부터 hostId를 직접 전달받습니다.
   * 추후 인증 도입 시 @Req() user.id 등으로 대체될 수 있습니다.
   */
  @IsString()
  @IsNotEmpty({ message: '생성자 ID(hostId)는 필수입니다.' })
  hostId!: string;
}