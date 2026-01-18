import { Entity, Column, PrimaryColumn } from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  category_id: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  category_name: string;

  @Column({ type: 'enum', enum: ['SECTION', 'TAB'], nullable: true })
  display_type: 'SECTION' | 'TAB';
}
