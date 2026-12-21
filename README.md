# HACCP Cloud

식품 안전(HACCP) 문서 관리를 위한 멀티테넌트 SaaS 플랫폼입니다.

- **중앙 DB** `haccp_cloud_central`: 플랫폼 메타데이터, 테넌트, 권한, 메뉴, 플랜/구독
- **테넌트 DB** `tenant_<사업자번호>`: 업무 데이터, 전자결재, 문서 (테넌트마다 물리적으로 분리)
- 요청마다 JWT의 테넌트 정보로 `TenantRoutingDataSource`가 대상 테넌트 DB를 선택합니다.
- 역할은 `PLATFORM_ADMIN`(전체 테넌트 관리) → 테넌트 관리자 → 테넌트 사용자 3단계입니다.

## 기술 스택

| 구분 | 내용 |
|------|------|
| Frontend | React 19, Vite, TypeScript, MUI, Zustand, React Query, MSW, Tiptap |
| Backend | Spring Boot, eGovFramework 4.3, JPA, JWT, Java 1.8, Maven (WAR 패키징) |
| Infra | PostgreSQL, MinIO, Tomcat |

## 저장소 구조

| 경로 | 설명 |
|------|------|
| `frontend/` | React 앱 (상세 구조: [frontend/README_FOLDER_STRUCTURE.md](frontend/README_FOLDER_STRUCTURE.md)) |
| `backend/` | Spring Boot API |
| `backend/DATABASE/` | PostgreSQL 스키마, 시드, 마이그레이션 SQL |
| `backend/config/` | 운영 설정 예시 파일 |
| `온보딩/` | DB 스키마, 테넌트 생성, 운영 설정, MinIO 온보딩 문서 |
| `문서/` | 설계 문서 |
| `docs/` | 에이전트 설정, 설계 스펙, 구현 플랜 |

## 빠른 시작

### 사전 준비

- JDK 8 이상
- Maven 3.8.x
- Node.js, npm

### A. 프론트엔드만 실행 (백엔드 없이)

```bash
cd frontend
npm install
npm run dev
```

- `VITE_API_BASE_URL`이 없으면 MSW 모의 API로 동작하며 `http://localhost:5173`에서 열립니다.
- 모의 API 핸들러는 `frontend/src/mocks/`에 있습니다.

### B. 백엔드 연동 실행 (공용 개발 서버)

개발자는 팀 공용 개발 서버의 PostgreSQL(중앙 DB)과 MinIO에 붙어서 작업합니다.

**1. 접속 정보 요청**

팀에 공용 개발 DB, MinIO 접속 정보와 JWT/암호화 키를 요청합니다.

**2. `application-dev.properties` 작성**

`backend/src/main/resources/application-dev.properties` 파일을 만들고 받은 값을 채웁니다. 이 파일은 `.gitignore` 대상이라 커밋되지 않습니다.

```properties
# DB (공용 개발 서버의 중앙 DB)
Globals.DbType=postgresql
Globals.postgresql.DriverClassName=net.sf.log4jdbc.DriverSpy
Globals.postgresql.Url=jdbc:log4jdbc:postgresql://YOUR_DEV_DB_HOST:YOUR_DEV_DB_PORT/haccp_cloud_central
Globals.postgresql.UserName=YOUR_DB_USERNAME
Globals.postgresql.Password=YOUR_DB_PASSWORD

# 보안 키
Globals.jwt.secret=YOUR_JWT_SECRET_KEY
Globals.crypto.algoritm=YOUR_CRYPTO_KEY

# 첨부파일 저장소 (MinIO)
storage.provider=minio
storage.bucket=document-attachments
storage.endpoint=http://YOUR_MINIO_HOST:9000
storage.accessKey=YOUR_MINIO_ACCESS_KEY
storage.secretKey=YOUR_MINIO_SECRET_KEY
storage.region=us-east-1
```

메일 발송, SNS 로그인, 외부 로그 API 키는 해당 기능을 작업할 때만 필요합니다. 전체 설정 키 목록은 [온보딩/03-operational-config.md](온보딩/03-operational-config.md)를 참고하세요.

**3. 백엔드 실행**

Maven 기본 profile이 `dev`라서 위 파일을 읽습니다.

```bash
cd backend
mvn spring-boot:run
```

Swagger UI: `http://localhost:8080/swagger-ui/index.html`

**4. 프론트엔드를 백엔드에 연결**

`frontend/.env.example`을 `frontend/.env.local`로 복사하고 API 주소를 지정한 뒤 실행합니다.

```properties
VITE_API_BASE_URL=http://localhost:8080
```

```bash
cd frontend
npm run dev
```

**5. 로그인**

초기 플랫폼 관리자 계정으로 로그인합니다.

- ID: `platform_admin`
- PW: `Passw0rd!`

> 테넌트 DB는 직접 만들지 않습니다. 플랫폼 관리자 화면에서 테넌트를 등록하면 앱이 DB 생성과 스키마 적용을 자동으로 수행합니다. 자세한 흐름은 [온보딩/02-new-tenant-procedure.md](온보딩/02-new-tenant-procedure.md)를 참고하세요.

## 문서 지도

| 문서 | 내용 |
|------|------|
| [온보딩/README.md](온보딩/README.md) | 전체 시스템 요약, 테넌트 생성/로그인 시퀀스 다이어그램 |
| [온보딩/01-db-schema.md](온보딩/01-db-schema.md) | DB 스키마 상세 |
| [온보딩/02-new-tenant-procedure.md](온보딩/02-new-tenant-procedure.md) | 신규 테넌트 생성 절차 |
| [온보딩/03-operational-config.md](온보딩/03-operational-config.md) | 운영 설정 키 전체 목록 |
| [온보딩/04-project-structure.md](온보딩/04-project-structure.md) | 프론트/백엔드 모듈 구조 |
| [온보딩/05-attachment-minio.md](온보딩/05-attachment-minio.md) | 첨부파일, MinIO 저장 구조 |
| [backend/README.md](backend/README.md) | 테넌트 DB 일괄 마이그레이션, 운영 설정 분리 |
| [frontend/README.md](frontend/README.md) | MSW 동작 우선순위, Vercel 배포 |
| [frontend/README_FOLDER_STRUCTURE.md](frontend/README_FOLDER_STRUCTURE.md) | 프론트 폴더 구조와 import 규칙 |

## 기여

- 이슈와 MR은 사내 GitLab `cloud/haccp-cloud`에서 관리합니다.
- GitHub `f1soft611/haccp-cloud`는 Vercel 배포용 읽기 전용 미러입니다. 직접 push, PR, 이슈 생성을 하지 마세요.
- 중앙 스키마(`backend/DATABASE/create_postgresql_schema_active_tables.sql`)를 바꾸면 기존 테넌트 DB용 마이그레이션 SQL도 함께 작성합니다. 방법은 [backend/README.md](backend/README.md)를 참고하세요.
