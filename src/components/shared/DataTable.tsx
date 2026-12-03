import { cn } from "@/lib/utils";

export type DataTableColumn<T extends Record<string, unknown> = Record<string, unknown>> = {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
  primary?: boolean;
};

export type DataTableProps<T extends Record<string, unknown> = Record<string, unknown>> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  emptyMessage?: string;
  className?: string;
};

function cellValue<T extends Record<string, unknown>>(
  row: T,
  column: DataTableColumn<T>,
): React.ReactNode {
  if (column.render) return column.render(row);
  const raw = row[column.key];
  if (raw == null) return "—";
  if (typeof raw === "string" || typeof raw === "number" || typeof raw === "boolean") {
    return String(raw);
  }
  return String(raw);
}

export function DataTable<T extends Record<string, unknown> = Record<string, unknown>>({
  columns,
  rows,
  emptyMessage = "No records yet",
  className,
}: DataTableProps<T>) {
  if (!rows.length) {
    return (
      <div
        className={cn(
          "flex min-h-[120px] items-center justify-center rounded-[0.625rem] border border-[rgba(17,24,39,0.08)] bg-white px-4 py-8 text-center text-sm text-[#6B7280]",
          className,
        )}
      >
        {emptyMessage}
      </div>
    );
  }

  const primaryCol = columns.find((c) => c.primary) ?? columns[0];
  const secondaryCols = columns.filter((c) => c.key !== primaryCol?.key);

  return (
    <div className={cn("overflow-hidden rounded-[0.625rem] border border-[rgba(17,24,39,0.08)] bg-white", className)}>
      {/* Desktop table */}
      <div className="table-scroll hidden md:block">
        <table className="data-table w-full min-w-0 border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[rgba(17,24,39,0.08)] bg-[#FFF7ED]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-3 py-2.5 text-[11px] font-bold uppercase tracking-wide text-[#6B7280]",
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={idx}
                className="border-b border-[rgba(17,24,39,0.06)] last:border-b-0 hover:bg-[#FFF7ED]"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-3 py-2.5 text-[#111827]",
                      col.primary && "font-semibold",
                      col.className,
                    )}
                  >
                    {cellValue(row, col)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards — not horizontal scroll */}
      <ul className="divide-y divide-[rgba(17,24,39,0.06)] md:hidden">
        {rows.map((row, idx) => (
          <li key={idx} className="bg-white p-3.5 hover:bg-[#FFF7ED]">
            {primaryCol && (
              <div className="mb-2.5 text-sm font-semibold tracking-tight text-[#111827]">
                {cellValue(row, primaryCol)}
              </div>
            )}
            {secondaryCols.length > 0 && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                {secondaryCols.map((col) => (
                  <div key={col.key} className={cn("min-w-0", col.className)}>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#6B7280]">
                      {col.header}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-[#111827]">
                      {cellValue(row, col)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DataTable;
