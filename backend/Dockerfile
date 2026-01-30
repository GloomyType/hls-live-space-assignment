# 1. Base Image: 경량화된 Alpine Linux 기반의 Node.js 20 런타임을 환경으로 정의
FROM node:20-alpine

# 2. Working Directory: 컨테이너 내 애플리케이션 루트 경로를 설정 (이후 모든 명령의 기준점)
WORKDIR /usr/src/app

# 3. Dependency Optimization: 의존성 정의 파일을 우선 복사하여 레이어 캐싱 효율 극대화
COPY package*.json ./

# 4. Installation: package-lock.json을 기준으로 재현 가능한(Reproducible) 패키지 설치 수행
# 빌드 단계에 필요한 devDependencies를 포함하기 위해 --include=dev 옵션 사용
RUN npm ci --include=dev

# 5. Build Context: 컴파일 설정 및 소스 코드를 레이어에 추가
COPY tsconfig.json jest.config.cjs ./
COPY src ./src

# 6. Compilation: TypeScript 소스를 실행 가능한 JavaScript(dist)로 빌드
RUN npm run build

# 7. Port Exposure: 컨테이너 외부와의 통신을 위한 포트 3000번 명시
EXPOSE 3000

# 8. Execution: 빌드 완료된 아티팩트를 Node.js 엔진으로 실행하여 서비스 시작
CMD ["node", "dist/main.js"]