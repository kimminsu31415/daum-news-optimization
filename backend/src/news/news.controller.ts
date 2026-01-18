import { Controller, Get, Param } from '@nestjs/common';
import { NewsService } from './news.service';

@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.newsService.getArticleById(id);
  }

  @Get(':id/recommend')
  async getRecommend(@Param('id') id: string) {
    return this.newsService.getRecommendNews(id);
  }
}
