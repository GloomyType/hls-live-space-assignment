import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

/**
 * [LiveSpaceStatus]
 * 비즈니스 로직 상의 공간 상태를 정의합니다.
 * - active: 현재 노출 가능한 상태 (방송 예정 포함)
 * - ended: 방송이 정상적으로 종료된 상태
 * - deleted: 사용자에 의해 명시적으로 삭제된 상태
 */
export type LiveSpaceStatus = 'active' | 'ended' | 'deleted';

/**
 * [LiveSpace Entity]
 * 지도 기반 실시간 서비스의 핵심이 되는 'Live Space' 테이블 정의서입니다.
 * 조회 성능 최적화를 위해 좌표 및 시간 데이터에 인덱싱 전략을 적용했습니다.
 */
@Entity('live_spaces')
export class LiveSpace {
  /** @property 식별자: 분산 환경의 확장성을 고려하여 UUID v4를 사용합니다. */
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** * @property 소유자 식별자: 생성자 식별을 위한 외부 키 필드입니다. 
   * 추후 유저 마이크로서비스와의 연동을 고려하여 인덱싱을 처리했습니다.
   */
  @Column({ name: 'host_id' })
  @Index()
  hostId!: string;

  /** @property 제목: 지도 마커 및 상세 페이지에 노출될 타이틀 (최대 120자) */
  @Column({ length: 120 })
  title!: string;

  /** @property 상세 설명: 해당 라이브 공간에 대한 부연 설명 (Optional) */
  @Column({ type: 'text', nullable: true })
  description?: string | null;

  /** * @property 위치 정보(위도/경도): 
   * Bounding Box 및 반경(Radius) 검색의 핵심이 되는 좌표 데이터입니다.
   * 고정밀 연산을 위해 double precision 타입을 채택했습니다.
   */
  @Column({ type: 'double precision' })
  @Index()
  latitude!: number;

  @Column({ type: 'double precision' })
  @Index()
  longitude!: number;

  /** * @property 활성 스케줄: 
   * "현재 살아있는지"를 판별하는 타임라인 기준입니다. 
   * 곧 끝나는 순/최신순 등 정렬 조건에 자주 쓰이므로 인덱싱되었습니다.
   */
  @Column({ name: 'start_time' })
  @Index()
  startTime!: Date;

  @Column({ name: 'end_time' })
  @Index()
  endTime!: Date;

  /** * @property 관리 상태: 
   * 비즈니스 로직 상의 상태를 구분하며, 필터링 성능을 위해 인덱싱되었습니다.
   */
  @Column({ type: 'varchar', length: 10, default: 'active' })
  @Index()
  status!: LiveSpaceStatus;

  /** @property 생성 시각: 레코드가 데이터베이스에 인서트된 시점 */
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  /** @property 수정 시각: 정보가 업데이트될 때마다 자동으로 갱신됩니다. */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  /** * @property 삭제 시각 (Soft Delete): 
   * TypeORM의 내장 소프트 딜리트 기능을 지원합니다. 
   * 이 필드에 값이 있을 경우 기본 조회에서 자동으로 제외됩니다.
   */
  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date | null;
}