import { Entity, Column, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Provider } from './provider.entity';

@Entity('articles')
export class Article {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  article_id: string;

  @Column({ name: 'provider_id', type: 'varchar', length: 20, nullable: true })
  providerIdColumn: string; // 단순 컬럼값 저장용

  // 관계 설정 - DB의 Foreign Key
  @ManyToOne(() => Provider)
  @JoinColumn({ name: 'provider_id' }) // 실제 DB 컬럼명인 provider_id와 연결
  provider: Provider;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string;

  @Column({ type: 'varchar', length: 500 })
  content_url: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  thumbnail_url: string;

  @Column({ type: 'varchar', length: 20, default: 'TEXT' })
  display_type: string;

  @Column({ type: 'datetime', nullable: true })
  published_at: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  author: string;

  @Column({ type: 'int', default: 0 })
  views: number;
}
