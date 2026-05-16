import { Model } from '@nozbe/watermelondb'
import { field, date, readonly } from '@nozbe/watermelondb/decorators'

export default class Dump extends Model {
  static table = 'dumps'

  @field('content') content!: string
  @field('type') type!: 'checklist' | 'note'
  @readonly @date('created_at') createdAt!: number
}
