import React, { useEffect, useState } from 'react'
import { api } from '../../lib/api'

interface SchemaColumn {
  column_name: string
  data_type: string
  is_nullable: string
  column_default: string | null
}

interface SchemaTable {
  table: string
  columns: SchemaColumn[]
}

export default function AdminSchema() {
  const [tables, setTables] = useState<SchemaTable[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    api.get<{ tables: SchemaTable[] }>('/api/admin/schema')
      .then((response) => {
        if (!ignore) setTables(Array.isArray(response?.tables) ? response.tables : [])
      })
      .catch((caught: any) => {
        if (!ignore) setError(caught?.message || 'Schema could not be loaded.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => { ignore = true }
  }, [])

  return (
    <div className="px-4 lg:px-0 py-8">
      <header className="mb-8">
        <p className="eyebrow">Administration</p>
        <h1 className="type-display text-text mb-3">Schema</h1>
        <p className="type-card text-text-secondary">Database tables and columns visible to your role.</p>
      </header>

      {loading ? <div className="surface-secondary type-card text-text-secondary">Loading schema…</div> : error ? <div role="alert" className="form-error">{error}</div> : tables.length === 0 ? <div className="surface-secondary type-card text-text-secondary">No schema information available.</div> : (
        <div className="space-y-4">
          {tables.map((table) => (
            <details key={table.table} className="surface-quiet" open={table.table === 'votes' || table.table === 'participation'}>
              <summary className="type-h3 text-text cursor-pointer">{table.table} <span className="type-meta text-text-muted">({table.columns.length} columns)</span></summary>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-text-muted">
                      <th className="py-2 pr-4 font-semibold">Column</th>
                      <th className="py-2 pr-4 font-semibold">Type</th>
                      <th className="py-2 pr-4 font-semibold">Nullable</th>
                      <th className="py-2 font-semibold">Default</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.columns.map((column) => (
                      <tr key={column.column_name} className="border-b border-[var(--line)] last:border-0">
                        <td className="py-2 pr-4 font-mono text-text">{column.column_name}</td>
                        <td className="py-2 pr-4 text-text-secondary">{column.data_type}</td>
                        <td className="py-2 pr-4 text-text-secondary">{column.is_nullable}</td>
                        <td className="py-2 font-mono text-text-muted">{column.column_default ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  )
}
