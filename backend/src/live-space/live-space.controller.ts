import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { LiveSpaceService } from './live-space.service';
import { CreateLiveSpaceDto } from './dto/request/create-live-space.dto';
import { MapBboxQueryDto } from './dto/request/map-bbox-query.dto';
import { MapNearbyQueryDto } from './dto/request/map-nearby-query.dto';
import { BaseResponseDto } from './dto/common/base-response.dto';
import { PaginatedDto } from './dto/common/paginated.dto';
import { LiveSpaceSummaryDto } from './dto/response/live-space-summary.dto';
import { LiveSpaceDetailDto } from './dto/response/live-space-detail.dto';
import { LiveSpace } from './entities/live-space.entity';

/**
 * [LiveSpaceController]
 * 지도 상의 라이브 공간을 생성, 조회, 관리하는 API 엔드포인트입니다.
 */
@Controller('api/live-spaces')
export class LiveSpaceController {
  constructor(private readonly liveSpaceService: LiveSpaceService) {}

  /**
   * 새로운 라이브 공간을 생성합니다.
   * @status 201 Created
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateLiveSpaceDto): Promise<BaseResponseDto<LiveSpace>> {
    const data = await this.liveSpaceService.create(dto);
    return new BaseResponseDto(true, '라이브 공간이 성공적으로 생성되었습니다.', data);
  }

  /**
   * [지도 조회 - Bounding Box]
   * 화면 사각형 영역 내에 존재하는 '활성' 라이브 공간들을 조회합니다.
   */
  @Get('map/bbox')
  async findInBbox(
    @Query() query: MapBboxQueryDto,
  ): Promise<BaseResponseDto<PaginatedDto<LiveSpaceSummaryDto>>> {
    const data = await this.liveSpaceService.findActiveInBbox(query);
    return new BaseResponseDto(true, '영역 내 라이브 공간 조회 성공', data);
  }

  /**
   * [지도 조회 - Nearby]
   * 특정 중심 좌표 기준 반경(radius) 내의 '활성' 라이브 공간들을 조회합니다.
   */
  @Get('map/nearby')
  async findNearby(
    @Query() query: MapNearbyQueryDto,
  ): Promise<BaseResponseDto<PaginatedDto<LiveSpaceSummaryDto>>> {
    const data = await this.liveSpaceService.findActiveNearby(query);
    return new BaseResponseDto(true, '반경 내 라이브 공간 조회 성공', data);
  }

  /**
   * 특정 라이브 공간의 상세 정보를 조회합니다.
   * 존재하지 않거나 삭제된 경우에 대한 예외 처리가 포함됩니다.
   */
  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BaseResponseDto<LiveSpaceDetailDto>> {
    const data = await this.liveSpaceService.findOneDetail(id);
    return new BaseResponseDto(true, '상세 정보 조회 성공', data);
  }

  /**
   * [비즈니스 종료]
   * 진행 중인 라이브 공간을 'ended' 상태로 변경합니다.
   */
  @Patch(':id/end')
  async end(@Param('id', ParseUUIDPipe) id: string): Promise<BaseResponseDto> {
    await this.liveSpaceService.end(id);
    return new BaseResponseDto(true, '라이브가 성공적으로 종료되었습니다.');
  }

  /**
   * [소프트 삭제] 
   * 라이브 공간을 논리적으로 삭제 처리합니다.
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<BaseResponseDto> {
    await this.liveSpaceService.softDelete(id);
    return new BaseResponseDto(true, '라이브가 성공적으로 삭제되었습니다.');
  }
}