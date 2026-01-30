import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LiveSpaceModule } from './live-space.module';
import { LiveSpace } from './entities/live-space.entity';

describe('LiveSpace Controller (E2E Integration Test)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432', 10),
          username: process.env.DB_USER || 'hls',
          password: process.env.DB_PASSWORD || 'hls',
          database: process.env.DB_NAME || 'hls_test',
          dropSchema: true,
          entities: [LiveSpace],
          synchronize: true,
        }),
        LiveSpaceModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  /** [Scenario 1] 대량 데이터(11개) 생성 및 페이징 검증 */
  it('✅ [Scenario 1] 11개의 공간을 생성하고 3개씩 페이징 조회를 검증한다.', async () => {
    console.log('\n🚀 [Scenario 1] 실행: 11개 데이터 생성 및 페이징 테스트');
    
    // 1. 11개 생성 루프
    for (let i = 1; i <= 11; i++) {
      await request(app.getHttpServer()).post('/api/live-spaces').send({
        title: `버스킹 공연 ${i}`, hostId: `host-${i}`, latitude: 37.5 + (i * 0.001), longitude: 127.0 + (i * 0.001),
        startTime: new Date().toISOString(), endTime: new Date(Date.now() + 3600000).toISOString(),
      }).expect(201);
    }

    // 2. 1페이지 조회 (limit=3)
    const page1 = await request(app.getHttpServer()).get('/api/live-spaces/map/bbox?minLat=37.0&maxLat=38.0&minLng=126.0&maxLng=128.0&page=1&limit=3').expect(200);
    console.log('📋 [Scenario 1] 1페이지 결과 개수:', page1.body.data.items.length); // 3개 예상
    expect(page1.body.data.items.length).toBe(3);
    expect(page1.body.data.total).toBe(11);

    // 3. 4페이지 조회 (마지막 페이지)
    const page4 = await request(app.getHttpServer()).get('/api/live-spaces/map/bbox?minLat=37.0&maxLat=38.0&minLng=126.0&maxLng=128.0&page=4&limit=3').expect(200);
    console.log('📋 [Scenario 1] 4페이지(마지막) 결과 개수:', page4.body.data.items.length); // 2개 예상 (3*3=9, 11-9=2)
    expect(page4.body.data.items.length).toBe(2);
  });

  /** [Scenario 2] BBox/Nearby 잘못된 파라미터 예외 테스트 */
  it('❌ [Scenario 2] 잘못된 파라미터(범위 초과 등) 입력 시 400 에러를 반환한다.', async () => {
    console.log('\n🚀 [Scenario 2] 실행: 잘못된 파라미터 테스트');
    
    // BBox 위도 역전 (min > max)
    const resBbox = await request(app.getHttpServer()).get('/api/live-spaces/map/bbox?minLat=38.0&maxLat=37.0&minLng=126.0&maxLng=128.0').expect(400);
    console.log('📋 [Scenario 2] BBox 역전 에러 확인:', resBbox.body.message);

    // Nearby 반경 음수
    const resNearby = await request(app.getHttpServer()).get('/api/live-spaces/map/nearby?lat=37.5&lng=127.0&radius=-100').expect(400);
    console.log('📋 [Scenario 2] Nearby 음수 반경 에러 확인:', resNearby.body.message);
  });

  /** [Scenario 3] 상세 조회 및 데이터 무결성 검증 */
  it('✅ [Scenario 3] 생성된 공간의 상세 정보와 상태값이 일치하는지 확인한다.', async () => {
    const createRes = await request(app.getHttpServer()).post('/api/live-spaces').send({
      title: '상세 검증용', hostId: 'tester', latitude: 37.5, longitude: 127.0,
      startTime: new Date().toISOString(), endTime: new Date(Date.now() + 3600000).toISOString(),
    });
    const id = createRes.body.data.id;
    console.log('\n🚀 [Scenario 3] 실행: 상세 데이터 검증 ID:', id);

    const res = await request(app.getHttpServer()).get(`/api/live-spaces/${id}`).expect(200);
    console.log('📋 [Scenario 3] 초기 상태 확인:', res.body.data.status); // 'active' 예상
    expect(res.body.data.status).toBe('active');
  });

  /** [Scenario 4] 종료(End) 처리 후 정책 검증 */
  it('🏁 [Scenario 4] 공간 종료 후 상태가 ended로 변경되고 상세 조회가 가능한지 확인한다.', async () => {
    const createRes = await request(app.getHttpServer()).post('/api/live-spaces').send({
      title: '종료 정책 테스트', hostId: 'host-end', latitude: 37.5, longitude: 127.0,
      startTime: new Date().toISOString(), endTime: new Date(Date.now() + 3600000).toISOString(),
    });
    const id = createRes.body.data.id;
    console.log('\n🚀 [Scenario 4] 실행: 공간 종료 시도...', id);

    await request(app.getHttpServer()).patch(`/api/live-spaces/${id}/end`).expect(200);

    // 정책: 종료(ended) 상태여도 상세 조회는 가능해야 함
    const detail = await request(app.getHttpServer()).get(`/api/live-spaces/${id}`).expect(200);
    console.log('📋 [Scenario 4] 종료 후 상태 결과:', detail.body.data.status);
    expect(detail.body.data.status).toBe('ended');
  });

  /** [Scenario 5] 삭제(Delete) 처리 후 정책 검증 (Soft Delete) */
  it('🗑️ [Scenario 5] 공간 삭제 시 소프트 딜리트 처리되어 상세 조회에서 제외(404)된다.', async () => {
    const createRes = await request(app.getHttpServer()).post('/api/live-spaces').send({
      title: '삭제 정책 테스트', hostId: 'host-del', latitude: 37.5, longitude: 127.0,
      startTime: new Date().toISOString(), endTime: new Date(Date.now() + 3600000).toISOString(),
    });
    const id = createRes.body.data.id;
    console.log('\n🚀 [Scenario 5] 실행: 공간 삭제 시도...', id);

    await request(app.getHttpServer()).delete(`/api/live-spaces/${id}`).expect(200);

    // 정책: 삭제된 데이터는 상세 조회 시 404가 떠야 함
    await request(app.getHttpServer()).get(`/api/live-spaces/${id}`).expect(404);
    console.log('📋 [Scenario 5] 결과: 삭제 데이터 접근 차단 확인');
  });

  /** [Scenario 6] 종료/삭제된 데이터가 지도(BBox) 조회에서 제외되는지 확인 */
  it('📍 [Scenario 6] 종료(ended) 또는 삭제된 공간은 지도 검색 결과에서 제외된다.', async () => {
    console.log('\n🚀 [Scenario 6] 실행: 필터링 정책 검증');
    
    // 1. 현재 검색 결과 개수 확인
    const beforeRes = await request(app.getHttpServer()).get('/api/live-spaces/map/bbox?minLat=37.0&maxLat=38.0&minLng=126.0&maxLng=128.0').expect(200);
    const initialTotal = beforeRes.body.data.total;

    // 2. 맨 앞의 데이터 하나 종료 처리
    const targetId = beforeRes.body.data.items[0].id;
    await request(app.getHttpServer()).patch(`/api/live-spaces/${targetId}/end`).expect(200);

    // 3. 다시 검색했을 때 개수가 줄었는지 확인
    const afterRes = await request(app.getHttpServer()).get('/api/live-spaces/map/bbox?minLat=37.0&maxLat=38.0&minLng=126.0&maxLng=128.0').expect(200);
    console.log(`📋 [Scenario 6] 종료 전: ${initialTotal}개 -> 종료 후: ${afterRes.body.data.total}개`);
    expect(afterRes.body.data.total).toBe(initialTotal - 1);
  });
});