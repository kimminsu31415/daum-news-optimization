// src/news/news.module.ts

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NewsController } from './news.controller';
import { NewsService } from './news.service';

import { Article } from '../entities/article.entity';
import { Category } from '../entities/category.entity';
import { Provider } from '../entities/provider.entity';
import { ArticleCategoryMap } from '../entities/article_category_map.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Article, Category, Provider, ArticleCategoryMap]),
  ],
  controllers: [NewsController],
  providers: [NewsService],
})
export class NewsModule {}
