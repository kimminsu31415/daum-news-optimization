import { Injectable, OnModuleInit, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as fs from 'fs';
import * as path from 'path';
import Redis from 'ioredis';

import { Article } from '../entities/article.entity';
import { Category } from '../entities/category.entity';
import { Provider } from '../entities/provider.entity';
import { ArticleCategoryMap } from '../entities/article_category_map.entity';

interface Tiara {
  event?: Record<string, any>;
  custom?: {
    poolCode?: string;
  };
}

interface ArticleItem {
  id: string;
  title: string;
  summary: string;
  url: string;
  imageUrl: string;
  displayType?: string;
  createdAt?: string;
  sourceName: string;
  sourceImageUrl: string;
  serviceCode: string;
  tiara?: Tiara;
}

interface Frame {
  contents?: {
    data?: ArticleItem[];
  };
  children?: Frame[];
}

@Injectable()
export class NewsService implements OnModuleInit {
  private readonly logger = new Logger(NewsService.name);

  constructor(
    @InjectRepository(Article)
    private articleRepo: Repository<Article>,
    @InjectRepository(Category)
    private categoryRepo: Repository<Category>,
    @InjectRepository(Provider)
    private providerRepo: Repository<Provider>,
    @InjectRepository(ArticleCategoryMap)
    private mapRepo: Repository<ArticleCategoryMap>,

    @Inject('REDIS_CLIENT')
    private readonly redis: Redis,
  ) {}

  async onModuleInit() {
    this.logger.log('Starting DB seeding...');
    await this.seedEconomyNews();
  }

  async seedEconomyNews() {
    this.logger.log('--- Seeding Start ---');

    const cwd = process.cwd();
    const jsonPath = path.join(cwd, 'src/seeds/data/economy.json');

    if (!fs.existsSync(jsonPath)) {
      this.logger.error(`File not found: ${jsonPath}`);
      return;
    }

    const fileContent = fs.readFileSync(jsonPath, 'utf-8');

    let rawData: { frames: Frame[] };
    try {
      rawData = JSON.parse(fileContent) as { frames: Frame[] };
    } catch (e) {
      this.logger.error(
        `JSON parsing failed: ${e instanceof Error ? e.message : String(e)}`,
      );
      return;
    }

    const categoryId = 'economic';
    await this.saveCategory(categoryId, '경제', 'SECTION');

    const articles = this.extractArticlesFromFrames(rawData.frames);

    if (articles.length === 0) {
      this.logger.warn(`No articles extracted.`);
      return;
    }

    this.logger.debug(`Saving articles... (Total: ${articles.length})`);
    // ...
  }

  // 기사 추출 재귀함수
  private extractArticlesFromFrames(nodes: Frame[]): ArticleItem[] {
    const results: ArticleItem[] = [];
    if (!nodes) return results;

    for (const node of nodes) {
      if (node.contents?.data && Array.isArray(node.contents.data)) {
        results.push(...node.contents.data);
      }
      if (node.children) {
        results.push(...this.extractArticlesFromFrames(node.children));
      }
    }
    return results;
  }

  private async saveCategory(
    id: string,
    name: string,
    type: 'SECTION' | 'TAB',
  ) {
    const existing = await this.categoryRepo.findOne({
      where: { category_id: id },
    });
    if (!existing) {
      await this.categoryRepo.save({
        category_id: id,
        category_name: name,
        display_type: type,
      });
    }
  }

  private async saveProvider(
    id: string,
    name: string,
    logo: string,
    code: string,
  ) {
    await this.providerRepo.save({
      provider_id: id,
      name: name,
      logo_url: logo,
      service_code: code,
    });
  }

  private async saveArticle(item: ArticleItem, providerId: string) {
    const publishedAt = item.createdAt
      ? new Date(item.createdAt.replace(/\//g, '-'))
      : new Date();

    const author: unknown = item.tiara?.event?.['data-tiara-author'];

    await this.articleRepo.save({
      article_id: item.id,
      provider: { provider_id: providerId },
      title: item.title,
      summary: item.summary,
      content_url: item.url,
      thumbnail_url: item.imageUrl,
      display_type: item.displayType || 'TEXT',
      published_at: publishedAt,
      author: typeof author === 'string' ? author : undefined,
    });
  }

  private async saveMapping(
    articleId: string,
    categoryId: string,
    poolCode: string,
    order: number,
  ) {
    const existing = await this.mapRepo.findOne({
      where: {
        article: { article_id: articleId },
        category: { category_id: categoryId },
      },
    });

    if (!existing) {
      await this.mapRepo.save({
        article: { article_id: articleId },
        category: { category_id: categoryId },
        pool_code: poolCode,
        display_order: order,
      });
    }
  }

  // 기사 상세 조회 및 조회수 증가
  async getArticleById(id: string) {
    await this.redis.incr(`view:${id}`);

    const article = await this.articleRepo.findOne({
      where: { article_id: id },
      relations: ['provider'],
    });

    if (!article) {
      throw new Error('Article not found');
    }

    const currentViews = await this.redis.get(`view:${id}`);

    return {
      ...article,
      views: currentViews,
    };
  }

  // 연관 기사 추천 cache hit, cache miss 처리
  async getRecommendNews(id: string): Promise<Article[]> {
    const cacheKey = `recommend:${id}`;

    const cachedData = await this.redis.get(cacheKey);
    if (cachedData) {
      this.logger.log('[Redis] Cache Hit');
      return JSON.parse(cachedData) as Article[];
    }

    this.logger.log('[DB] Cache Miss - Querying database');

    const map = await this.mapRepo.findOne({
      where: { article: { article_id: id } },
      relations: ['category'],
    });

    if (!map) return [];
    const categoryId = map.category.category_id;

    const result = await this.articleRepo
      .createQueryBuilder('article')
      .leftJoinAndSelect('article.provider', 'provider')
      .innerJoin(
        'article_category_map',
        'map',
        'map.article_id = article.article_id',
      )
      .where('map.category_id = :categoryId', { categoryId })
      .andWhere('article.article_id != :id', { id })
      .orderBy('article.published_at', 'DESC')
      .limit(5)
      .getMany();

    await this.redis.set(cacheKey, JSON.stringify(result), 'EX', 600);

    return result;
  }

  // Redis 조회수를 DB에 동기화
  @Cron(CronExpression.EVERY_MINUTE)
  async syncViewsToDb() {
    this.logger.log('Starting view count synchronization...');

    const keys = await this.redis.keys('view:*');
    if (keys.length === 0) return;

    for (const key of keys) {
      const articleId = key.split(':')[1];
      const views = await this.redis.get(key);

      if (views) {
        await this.articleRepo.update(
          { article_id: articleId },
          { views: Number(views) },
        );
        this.logger.log(`[Sync] Article ${articleId}: ${views} views`);
      }
    }
    this.logger.log('Synchronization completed.');
  }
}
