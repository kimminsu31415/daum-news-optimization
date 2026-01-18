import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Article } from './article.entity';
import { Category } from './category.entity';

@Entity('article_category_map')
export class ArticleCategoryMap {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ name: 'article_id', type: 'varchar', length: 50, nullable: true })
  articleIdColumn: string;

  @Column({ name: 'category_id', type: 'varchar', length: 50, nullable: true })
  categoryIdColumn: string;

  // 기사와의 관계
  @ManyToOne(() => Article)
  @JoinColumn({ name: 'article_id' })
  article: Article;

  // 카테고리와의 관계
  @ManyToOne(() => Category)
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column({ type: 'varchar', length: 50, nullable: true })
  pool_code: string;

  @Column({ type: 'int', nullable: true })
  display_order: number;
}
