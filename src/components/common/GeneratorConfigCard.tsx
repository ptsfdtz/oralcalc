import { ChevronDown, FileDown, Layers3, Minus, Plus, RefreshCw, SlidersHorizontal, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { GeneratorConfig, OperandCount, OperatorKey, OperatorOption, PracticePreset, PracticePresetKey } from '@/types';

const QUESTION_COUNT_OPTIONS = [20, 40, 50, 60, 80, 100];

interface GeneratorConfigCardProps {
  config: GeneratorConfig;
  presets: PracticePreset[];
  activePresetKey: PracticePresetKey;
  operatorOptions: OperatorOption[];
  batchCount: number;
  error: string;
  hasWorksheets: boolean;
  isDirty: boolean;
  isExporting: boolean;
  onSelectPreset: (key: PracticePreset['key']) => void;
  onBatchCountChange: (value: number) => void;
  onOperandCountChange: (value: OperandCount) => void;
  onNumberConfigChange: (field: 'count' | 'min' | 'max', value: string) => void;
  onToggleOperator: (operator: OperatorKey) => void;
  onShowAnswerWithRandomBlankOperandChange: (checked: boolean) => void;
  onAllowNegativeSubtractionChange: (checked: boolean) => void;
  onDivisionIntegerOnlyChange: (checked: boolean) => void;
  onGenerate: () => void;
  onExport: () => void;
}

export function GeneratorConfigCard({
  config,
  presets,
  activePresetKey,
  operatorOptions,
  batchCount,
  error,
  hasWorksheets,
  isDirty,
  isExporting,
  onSelectPreset,
  onBatchCountChange,
  onOperandCountChange,
  onNumberConfigChange,
  onToggleOperator,
  onShowAnswerWithRandomBlankOperandChange,
  onAllowNegativeSubtractionChange,
  onDivisionIntegerOnlyChange,
  onGenerate,
  onExport,
}: GeneratorConfigCardProps) {
  const questionCountOptions = QUESTION_COUNT_OPTIONS.includes(config.count)
    ? QUESTION_COUNT_OPTIONS
    : [...QUESTION_COUNT_OPTIONS, config.count].sort((a, b) => a - b);

  return (
    <section className="border-border bg-card text-card-foreground overflow-hidden rounded-lg border shadow-sm">
      <div className="border-border border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <Sparkles className="text-primary size-4" />
          <h2 className="text-base font-semibold">选择练习</h2>
        </div>
        <p className="text-muted-foreground mt-1 text-sm">常用规则已经配好，选一种就能直接生成。</p>
      </div>

      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="练习类型">
          {presets.map((preset) => {
            const selected = activePresetKey === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectPreset(preset.key)}
                className="border-border bg-background hover:border-primary/50 hover:bg-primary/5 aria-pressed:border-primary aria-pressed:bg-primary/8 focus-visible:ring-ring/50 min-h-18 rounded-md border p-3 text-left transition-colors outline-none focus-visible:ring-3"
              >
                <span className="block text-sm font-semibold">{preset.label}</span>
                <span className="text-muted-foreground mt-1 block text-xs leading-4">{preset.description}</span>
              </button>
            );
          })}
        </div>

        {activePresetKey === 'custom' ? (
          <div className="bg-muted/70 flex items-center gap-2 rounded-md px-3 py-2 text-xs">
            <SlidersHorizontal className="text-muted-foreground size-3.5" />
            正在使用自定义规则
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="question-count">每份题数</Label>
            <Select value={String(config.count)} onValueChange={(value) => onNumberConfigChange('count', value)}>
              <SelectTrigger id="question-count" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {questionCountOptions.map((count) => (
                    <SelectItem key={count} value={String(count)}>
                      {count} 题
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>生成份数</Label>
            <div className="border-input bg-background flex h-10 items-center justify-between rounded-lg border px-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="减少一份"
                title="减少一份"
                disabled={batchCount <= 1}
                onClick={() => onBatchCountChange(batchCount - 1)}
              >
                <Minus />
              </Button>
              <span className="min-w-12 text-center text-sm font-semibold tabular-nums">{batchCount} 份</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="增加一份"
                title="增加一份"
                disabled={batchCount >= 20}
                onClick={() => onBatchCountChange(batchCount + 1)}
              >
                <Plus />
              </Button>
            </div>
          </div>
        </div>

        <details className="group border-border border-y py-1">
          <summary className="hover:text-foreground flex cursor-pointer list-none items-center justify-between py-2.5 text-sm font-medium">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="text-muted-foreground size-4" />
              高级设置
            </span>
            <ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
          </summary>

          <div className="space-y-4 pb-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="min-value">最小值</Label>
                <Input
                  id="min-value"
                  type="number"
                  min={0}
                  value={config.min}
                  onChange={(event) => onNumberConfigChange('min', event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="max-value">最大值</Label>
                <Input
                  id="max-value"
                  type="number"
                  min={0}
                  value={config.max}
                  onChange={(event) => onNumberConfigChange('max', event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="operand-count">计算项数</Label>
              <Select
                value={String(config.operandCount)}
                onValueChange={(value) => {
                  if (value === '2' || value === '3' || value === 'mixed') {
                    onOperandCountChange(value === '2' ? 2 : value === '3' ? 3 : 'mixed');
                  }
                }}
              >
                <SelectTrigger id="operand-count" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="2">两个数</SelectItem>
                    <SelectItem value="3">三个数</SelectItem>
                    <SelectItem value="mixed">两个数和三个数混合</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>运算类型</Label>
              <div className="grid grid-cols-4 gap-2">
                {operatorOptions.map((option) => (
                  <Button
                    key={option.key}
                    type="button"
                    variant={config.operators[option.key] ? 'default' : 'outline'}
                    aria-pressed={config.operators[option.key]}
                    onClick={() => onToggleOperator(option.key)}
                  >
                    <span className="text-base">{option.symbol}</span>
                    <span className="sr-only">{option.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="border-border flex min-h-14 items-center justify-between gap-3 rounded-md border px-3 py-2">
                <span className="text-sm">随机挖空，显示答案</span>
                <Switch checked={config.showAnswerWithRandomBlankOperand} onCheckedChange={onShowAnswerWithRandomBlankOperandChange} />
              </label>
              <label className="border-border flex min-h-14 items-center justify-between gap-3 rounded-md border px-3 py-2">
                <span className="text-sm">减法允许负数</span>
                <Switch checked={config.allowNegativeSubtraction} onCheckedChange={onAllowNegativeSubtractionChange} />
              </label>
              <label className="border-border flex min-h-14 items-center justify-between gap-3 rounded-md border px-3 py-2">
                <span className="text-sm">除法只生成整除题</span>
                <Switch checked={config.divisionIntegerOnly} onCheckedChange={onDivisionIntegerOnlyChange} />
              </label>
            </div>
          </div>
        </details>

        {error ? (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : null}

        <div className="space-y-2">
          <Button type="button" size="lg" className="w-full" onClick={onGenerate}>
            <RefreshCw />
            {isDirty ? `更新 ${batchCount} 份练习` : `重新生成 ${batchCount} 份`}
          </Button>
          <Button type="button" size="lg" variant="outline" className="w-full" disabled={!hasWorksheets || isDirty || isExporting} onClick={onExport}>
            <FileDown />
            {isExporting ? '正在生成 PDF…' : `保存 ${batchCount} 个 PDF`}
          </Button>
          <p className="text-muted-foreground flex items-center justify-center gap-1.5 text-center text-xs">
            <Layers3 className="size-3.5" />
            {isDirty ? '配置已更改，更新后即可保存' : '桌面版将直接保存到下载目录'}
          </p>
        </div>
      </div>
    </section>
  );
}
