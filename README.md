# 뉴스 데이터 파이프라이(ETL) 구축 및 추천 API 성능 최적화


### 기술 스택
- **Backend**: NestJS (TypeScript)
- **Database**: MySQL 8.0, Redis
- **ORM**: TypeORM
- **Infrastructure**: Docker, Docker Compose
- **Tool**: Artillery (Load Testing)


### 실행

```bash
docker-compose up -d
cd backend
npm install
npm run start:dev
```


### 프로젝트 구조

- `backend/src/entities/`: DB 스키마 및 관계 정의
- `backend/src/news/`: 핵심 비즈니스 로직 (Controller, Service, Module)
- `backend/src/seeds/`: 초기 뉴스 데이터 및 시딩 로직
- `load-test.yaml`: Artillery 부하 테스트 시나리오
