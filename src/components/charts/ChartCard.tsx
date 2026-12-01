import { useId, useState, type ReactNode } from 'react';

export interface TableSpec {
  columns: readonly string[];
  rows: ReadonlyArray<ReadonlyArray<string | number>>;
  /** Columns (by index) that hold numbers and should be right-aligned. */
  numeric?: readonly number[];
}

export function DataTable({ spec, caption }: { spec: TableSpec; caption: string }) {
  const numeric = new Set(spec.numeric ?? []);
  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {spec.columns.map((column, i) => (
              <th key={column} scope="col" className={numeric.has(i) ? 'num' : undefined}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {spec.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className={numeric.has(i) ? 'num' : undefined}>
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface ChartCardProps {
  title: string;
  description?: ReactNode;
  table?: TableSpec;
  footnote?: ReactNode;
  children: ReactNode;
}

/** A titled chart with a "Show table" twin, so no value is only reachable by hovering. */
export function ChartCard({ title, description, table, footnote, children }: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  return (
    <section className="chart-card" aria-labelledby={`${id}-title`}>
      <div className="chart-card-head">
        <div>
          <h3 id={`${id}-title`}>{title}</h3>
          {description && <p className="chart-description">{description}</p>}
        </div>
        {table && (
          <button type="button" className="text-button" onClick={() => setShowTable((v) => !v)}>
            {showTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      {showTable && table ? <DataTable spec={table} caption={title} /> : children}
      {footnote && <p className="chart-footnote">{footnote}</p>}
    </section>
  );
}
