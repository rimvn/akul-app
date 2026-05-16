import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'

import schema from './schema'
import Dump from './models/Dump'

const adapter = new SQLiteAdapter({
  schema,
  jsi: true, // Requires JSI for high performance in React Native
  onSetUpError: error => {
    console.error("Database setup failed", error)
  }
})

export const database = new Database({
  adapter,
  modelClasses: [
    Dump,
  ],
})
