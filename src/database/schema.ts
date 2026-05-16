import { appSchema, tableSchema } from '@nozbe/watermelondb'

export default appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'dumps',
      columns: [
        { name: 'content', type: 'string' },
        { name: 'type', type: 'string' }, // 'checklist' or 'note'
        { name: 'created_at', type: 'number' },
      ]
    }),
  ]
})
