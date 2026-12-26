import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Problem, Worksheet, WorksheetTypography } from '@/types';

import { chunkArray } from '@/utils/oralcalc';
import { QUESTIONS_PER_PAGE, worksheetPage } from '@/utils/worksheetLayout';

interface PreviewCardProps {
  min: number;
  max: number;
  operatorSummary: string;
  worksheets: Worksheet[];
  activeWorksheetIndex: number;
  previewTypography: WorksheetTypography;
  columns: number;
  formatProblem: (problem: Problem) => ReactNode;
  onActiveWorksheetChange: (index: number) => void;
}

export function PreviewCard({
  min,
  max,
  operatorSummary,
  worksheets,
  activeWorksheetIndex,
  previewTypography,
  columns,
  formatProblem,
  onActiveWorksheetChange,
}: PreviewCardProps) {
  const activeWorksheet = worksheets[activeWorksheetIndex];
  const [pageIndex, setPageIndex] = useState(0);
  const pageCount = activeWorksheet ? Math.ceil(activeWorksheet.questions.length / QUESTIONS_PER_PAGE) : 0;
  const previewRows = chunkArray(worksheetPage(activeWorksheet?.questions ?? [], pageIndex), columns);

  return (
    <section className="min-w-0">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="text-primary size-4" />
            <h2 className="text-base font-semibold">练习预览</h2>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {activeWorksheet
              ? `范围 ${min} ~ ${max} · ${operatorSummary || '未选择运算'} · 每份 ${activeWorksheet.questions.length} 题`
              : '生成后在这里检查题目'}
          </p>
        </div>

        {worksheets.length > 0 ? (
          <div className="border-border bg-card flex h-9 items-center rounded-lg border p-1 shadow-sm">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="上一份"
              title="上一份"
              disabled={activeWorksheetIndex === 0}
              onClick={() => onActiveWorksheetChange(activeWorksheetIndex - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="min-w-20 px-2 text-center text-xs font-medium tabular-nums">
              {activeWorksheetIndex + 1} / {worksheets.length} 份
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="下一份"
              title="下一份"
              disabled={activeWorksheetIndex >= worksheets.length - 1}
              onClick={() => onActiveWorksheetChange(activeWorksheetIndex + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}
      </div>

      {!activeWorksheet ? (
        <div className="border-border bg-muted/30 flex min-h-96 items-center justify-center rounded-lg border border-dashed">
          <p className="text-muted-foreground text-sm">选择练习类型后生成题目</p>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-3xl">
          <div className="border-border bg-white text-slate-950 shadow-[0_18px_50px_rgba(15,23,42,0.12)]">
            <div className="border-b border-slate-200 px-6 py-5 text-center sm:px-8">
              <h3 className="text-xl font-semibold">小学口算练习</h3>
              <p className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                <span>班级: __________</span>
                <span>姓名: __________</span>
                <span>日期: __________</span>
                <span>用时: ________</span>
              </p>
            </div>
            <div className="overflow-x-auto p-4 sm:p-6">
              <table className="w-full table-auto border-collapse">
                <tbody>
                  {previewRows.map((row, rowIndex) => (
                    <tr key={`row-${rowIndex}`}>
                      {row.map((problem) => (
                        <td
                          key={problem.index}
                          className="worksheet-preview-cell border border-slate-200 align-middle whitespace-nowrap"
                          style={{
                            fontSize: `${previewTypography.fontSize}px`,
                            lineHeight: previewTypography.lineHeight,
                            padding: `${previewTypography.paddingY}px ${previewTypography.paddingX}px`,
                          }}
                        >
                          {formatProblem(problem)}
                        </td>
                      ))}
                      {Array.from({ length: Math.max(columns - row.length, 0) }).map((_, cellIndex) => (
                        <td key={`empty-${rowIndex}-${cellIndex}`} className="border border-slate-200" />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3 text-[10px] text-slate-400">
              <span>第 {activeWorksheetIndex + 1} 份</span>
              {pageCount > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="上一页"
                    disabled={pageIndex === 0}
                    onClick={() => setPageIndex(pageIndex - 1)}
                  >
                    <ChevronLeft />
                  </Button>
                  <span aria-live="polite">
                    第 {pageIndex + 1} / {pageCount} 页
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="下一页"
                    disabled={pageIndex >= pageCount - 1}
                    onClick={() => setPageIndex(pageIndex + 1)}
                  >
                    <ChevronRight />
                  </Button>
                </div>
              ) : (
                <span>PDF 共 1 页</span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
