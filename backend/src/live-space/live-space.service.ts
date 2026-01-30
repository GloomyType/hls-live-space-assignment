import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LiveSpace } from './entities/live-space.entity';
import { CreateLiveSpaceDto } from './dto/request/create-live-space.dto';
import { MapBboxQueryDto, MapSortOption } from './dto/request/map-bbox-query.dto';
import { MapNearbyQueryDto } from './dto/request/map-nearby-query.dto';
import { LiveSpaceSummaryDto } from './dto/response/live-space-summary.dto';
import { LiveSpaceDetailDto } from './dto/response/live-space-detail.dto';
import { PaginatedDto } from './dto/common/paginated.dto';

@Injectable()
export class LiveSpaceService {
  constructor(
    @InjectRepository(LiveSpace)
    private readonly liveSpaceRepository: Repository<LiveSpace>,
  ) {}

  /**
   * [도우미] "현재 활성 상태"를 판별하는 공통 쿼리문입니다.
   * - status가 'active'여야 함
   * - 현재 시간이 시작 시간과 종료 시간 사이에 있어야 함
   */
  private isActiveExpr(alias = 'live_space'): string {
    return `${alias}.status = 'active' AND ${alias}.startTime <= :now AND ${alias}.endTime > :now`;
  }

  /**
   * 새로운 라이브 공간을 생성합니다.
   * 시간 유효성 검사 및 데이터 정규화(trim)를 수행합니다.
   */
  async create(dto: CreateLiveSpaceDto): Promise<LiveSpace> {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date format');
    }

    if (end <= start) {
      throw new BadRequestException('종료 시간은 시작 시간보다 빨라야 합니다.');
    }

    const entity = this.liveSpaceRepository.create({
      ...dto,
      title: dto.title.trim(),
      description: dto.description?.trim() || null,
      startTime: start,
      endTime: end,
      status: 'active',
      // hostId는 DTO에서 넘어온다고 가정하거나 임시값 할당
      hostId: dto.hostId || 'anonymous-user', 
    });

    return await this.liveSpaceRepository.save(entity);
  }

  /**
   * [지도 조회: Bounding Box]
   * 지정된 사각형 영역 내의 활성 라이브 공간을 필터링합니다.
   */
  async findActiveInBbox(
    query: MapBboxQueryDto,
  ): Promise<PaginatedDto<LiveSpaceSummaryDto>> {
    // 1. 유효성 검사 (좌표 범위 및 영역 크기)
    if (query.minLat > query.maxLat || query.minLng > query.maxLng) {
      throw new BadRequestException('잘못된 좌표 범위입니다.');
    }

    const qb = this.liveSpaceRepository
      .createQueryBuilder('live_space')
      .where(this.isActiveExpr('live_space'))
      .andWhere('live_space.latitude BETWEEN :minLat AND :maxLat', {
        minLat: query.minLat,
        maxLat: query.maxLat,
      })
      .andWhere('live_space.longitude BETWEEN :minLng AND :maxLng', {
        minLng: query.minLng,
        maxLng: query.maxLng,
      })
      .setParameter('now', new Date());

    // 2. 정렬 정책: 최신순 또는 곧 종료되는 순
    if (query.sort === MapSortOption.NEWEST) {
      qb.orderBy('live_space.start_time', 'DESC');
    } else {
      qb.orderBy('live_space.end_time', 'ASC');
    }

    // 3. 페이지네이션 및 조회
    const limit = Math.min(query.limit ?? 100, 200);
    const page = Math.max(query.page ?? 1, 1);
    const [entities, total] = await qb.take(limit).skip((page - 1) * limit).getManyAndCount();

    return new PaginatedDto(entities.map(LiveSpaceSummaryDto.fromEntity), total);
  }

  /**
   * [지도 조회: Nearby]
   * 하버사인 공식을 사용하여 중심 좌표 기준 반경 내 공간을 검색합니다.
   */
  async findActiveNearby(
    query: MapNearbyQueryDto,
  ): Promise<PaginatedDto<LiveSpaceSummaryDto>> {
    const earthRadiusKm = 6371;
    // 1. 위경도를 기반으로 구면 거리(km)를 계산하는 수식입니다.
    const distanceExpr = `${earthRadiusKm} * acos(` +
      `cos(radians(:lat)) * cos(radians(live_space.latitude)) * ` +
      `cos(radians(live_space.longitude) - radians(:lng)) + ` +
      `sin(radians(:lat)) * sin(radians(live_space.latitude))` +
      `)`;

    const qb = this.liveSpaceRepository
      .createQueryBuilder('live_space')
      .addSelect(distanceExpr, 'distance')
      .where(this.isActiveExpr('live_space'))
      .andWhere(`${distanceExpr} <= :radiusKm`)
      .setParameters({
        now: new Date(),
        lat: query.lat,
        lng: query.lng,
        radiusKm: query.radiusKm,
      });

    // 2. 정렬 정책: 거리순 또는 최신순 정렬
    if (query.sort === MapSortOption.NEWEST) {
      qb.orderBy('live_space.start_time', 'DESC');
    } else {
      qb.orderBy('distance', 'ASC');
    }

    // 3. 페이지네이션 및 조회
    const limit = Math.min(query.limit ?? 100, 200);
    const page = Math.max(query.page ?? 1, 1);
    const [entities, total] = await qb.take(limit).skip((page - 1) * limit).getManyAndCount();

    return new PaginatedDto(entities.map(LiveSpaceSummaryDto.fromEntity), total);
  }

  /**
   * 특정 공간의 상세 정보를 조회합니다.
   * TypeORM의 Soft Delete 필터링 외에도 비즈니스 status를 이중 검증하여 정합성을 보장합니다.
   */
  async findOne(id: string): Promise<LiveSpace> {
    const entity = await this.liveSpaceRepository.findOne({ where: { id } });

    if (!entity || entity.status === 'deleted') {
      throw new NotFoundException('존재하지 않거나 이미 삭제된 공간입니다.');
    }
    return entity;
  }

  async findOneDetail(id: string): Promise<LiveSpaceDetailDto> {
    const entity = await this.findOne(id);
    return LiveSpaceDetailDto.fromEntity(entity);
  }

  /**
   * 진행 중인 공간을 강제로 종료합니다.
   * 종료 시간(endTime)을 현재 시각으로 조정하여 정합성을 맞춥니다.
   */
  async end(id: string): Promise<void> {
    const entity = await this.findOne(id);
    if (entity.status === 'ended') return;

    const now = new Date();
    entity.status = 'ended';
    if (entity.endTime > now) entity.endTime = now;

    await this.liveSpaceRepository.save(entity);
  }

  /**
   * 라이브 공간을 삭제(Soft Delete) 처리합니다.
   */
  async softDelete(id: string): Promise<void> {
    const entity = await this.findOne(id);
    // 1. 비즈니스 상태 변경
    entity.status = 'deleted';
    await this.liveSpaceRepository.save(entity);
    // 2. TypeORM 내장 소프트 딜리트 실행 (deletedAt 필드 채움)
    await this.liveSpaceRepository.softRemove(entity);
  }
}