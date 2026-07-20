import * as React from 'react';
import { Toaster, toast } from 'sonner';

import { AppHeader, GeneratorConfigCard, PreviewCard } from '@/components';
import type { ColorScheme, ColorTheme, GeneratorConfig, OperatorKey, PracticePresetKey, Problem, Worksheet, WorksheetPdfOptions } from '@/types';
import {
  chunkArray,
  cloneGeneratorConfig,
  COLOR_SCHEME_STORAGE_KEY,
  COLOR_THEME_OPTIONS,
  COLOR_THEME_STORAGE_KEY,
  formatProblem,
  generateWorksheets,
  GENERATOR_CONFIG_STORAGE_KEY,
  getEnabledOperators,
  getLocalStorageItem,
  getWorksheetTypography,
  isColorScheme,
  isColorTheme,
  loadConfigFromStorage,
  OPERATOR_OPTIONS,
  PRACTICE_PRESETS,
  setLocalStorageItem,
} from '@/utils';

const WORKSHEET_COLUMNS = 4;
const PREVIEW_QUESTIONS_PER_PAGE = 88;
const DEFAULT_BATCH_COUNT = 3;

function formatProblemContent(problem: Problem, withAnswer: boolean) {
  const display = formatProblem(problem, withAnswer);
  const indexPart = `${problem.index}.`;
  const content = display.startsWith(indexPart) ? display.slice(indexPart.length).trimStart() : display;
  return { indexPart, content };
}

function configsMatch(left: GeneratorConfig, right: GeneratorConfig): boolean {
  return (
    left.count === right.count &&
    left.min === right.min &&
    left.max === right.max &&
    left.operandCount === right.operandCount &&
    left.showAnswerWithRandomBlankOperand === right.showAnswerWithRandomBlankOperand &&
    left.allowNegativeSubtraction === right.allowNegativeSubtraction &&
    left.divisionIntegerOnly === right.divisionIntegerOnly &&
    OPERATOR_OPTIONS.every((operator) => left.operators[operator.key] === right.operators[operator.key])
  );
}

function findPresetKey(config: GeneratorConfig): PracticePresetKey {
  return PRACTICE_PRESETS.find((preset) => configsMatch(config, preset.config))?.key ?? 'custom';
}

function createInitialWorksheets(config: GeneratorConfig): Worksheet[] {
  return generateWorksheets(config, DEFAULT_BATCH_COUNT).worksheets;
}

export function App() {
  const [config, setConfig] = React.useState<GeneratorConfig>(() => loadConfigFromStorage());
  const [activePresetKey, setActivePresetKey] = React.useState<PracticePresetKey>(() => findPresetKey(loadConfigFromStorage()));
  const [batchCount, setBatchCount] = React.useState(DEFAULT_BATCH_COUNT);
  const [worksheets, setWorksheets] = React.useState<Worksheet[]>(() => createInitialWorksheets(loadConfigFromStorage()));
  const [activeWorksheetIndex, setActiveWorksheetIndex] = React.useState(0);
  const [error, setError] = React.useState('');
  const [isDirty, setIsDirty] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [colorScheme, setColorScheme] = React.useState<ColorScheme>('light');
  const [colorTheme, setColorTheme] = React.useState<ColorTheme>('neutral');

  React.useEffect(() => {
    const storedSchemeValue = getLocalStorageItem(COLOR_SCHEME_STORAGE_KEY);
    const storedTheme = getLocalStorageItem(COLOR_THEME_STORAGE_KEY);
    const storedScheme = storedSchemeValue && isColorScheme(storedSchemeValue) ? storedSchemeValue : null;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const initialScheme = storedScheme ?? (prefersDark ? 'dark' : 'light');
    const initialTheme = storedTheme && isColorTheme(storedTheme) ? storedTheme : 'neutral';

    setColorScheme(initialScheme);
    setColorTheme(initialTheme);
    document.documentElement.classList.toggle('dark', initialScheme === 'dark');
    document.documentElement.setAttribute('data-theme', initialTheme);
  }, []);

  React.useEffect(() => {
    setLocalStorageItem(GENERATOR_CONFIG_STORAGE_KEY, JSON.stringify(config));
  }, [config]);

  const reportError = React.useCallback((message: string) => {
    setError(message);
    toast.error(message);
  }, []);

  const markCustom = React.useCallback(() => {
    setActivePresetKey('custom');
    setIsDirty(true);
    setError('');
  }, []);

  const generateBatch = React.useCallback(
    (nextConfig: GeneratorConfig, nextBatchCount = batchCount) => {
      const result = generateWorksheets(nextConfig, nextBatchCount);
      if (result.error) {
        setWorksheets([]);
        reportError(result.error);
        return false;
      }

      setWorksheets(result.worksheets);
      setActiveWorksheetIndex(0);
      setError('');
      setIsDirty(false);
      return true;
    },
    [batchCount, reportError],
  );

  const handleSelectPreset = (key: (typeof PRACTICE_PRESETS)[number]['key']) => {
    const preset = PRACTICE_PRESETS.find((item) => item.key === key);
    if (!preset) {
      return;
    }

    const nextConfig = cloneGeneratorConfig(preset.config);
    setConfig(nextConfig);
    setActivePresetKey(key);
    if (generateBatch(nextConfig)) {
      toast.success(`已生成 ${batchCount} 份${preset.label}练习`);
    }
  };

  const handleNumberConfigChange = (field: 'count' | 'min' | 'max', value: string) => {
    const parsed = Number.parseInt(value, 10);
    setConfig((previous) => ({ ...previous, [field]: Number.isNaN(parsed) ? 0 : parsed }));
    markCustom();
  };

  const handleToggleOperator = (operator: OperatorKey) => {
    const enabledCount = getEnabledOperators(config.operators).length;
    if (config.operators[operator] && enabledCount === 1) {
      reportError('至少保留一种运算。');
      return;
    }

    setConfig((previous) => ({
      ...previous,
      operators: { ...previous.operators, [operator]: !previous.operators[operator] },
    }));
    markCustom();
  };

  const handleBatchCountChange = (value: number) => {
    setBatchCount(Math.min(20, Math.max(1, value)));
    setIsDirty(true);
  };

  const handleGenerate = () => {
    if (generateBatch(config)) {
      toast.success(`已生成 ${batchCount} 份练习`, { description: '每份题目都不同，可以逐份检查。' });
    }
  };

  const enabledOperatorKeys = React.useMemo(() => getEnabledOperators(config.operators), [config.operators]);
  const operatorSummary = React.useMemo(
    () =>
      enabledOperatorKeys
        .map((key) => {
          const option = OPERATOR_OPTIONS.find((item) => item.key === key);
          return option ? `${option.label}${option.symbol}` : key;
        })
        .join('、'),
    [enabledOperatorKeys],
  );

  const activeWorksheet = worksheets[activeWorksheetIndex];
  const previewRows = React.useMemo(
    () => chunkArray(activeWorksheet?.questions.slice(0, PREVIEW_QUESTIONS_PER_PAGE) ?? [], WORKSHEET_COLUMNS),
    [activeWorksheet],
  );
  const previewTypography = React.useMemo(() => getWorksheetTypography(WORKSHEET_COLUMNS), []);

  const buildPdfOptions = (): WorksheetPdfOptions[] => {
    const generatedAt = new Date().toLocaleString('zh-CN', { hour12: false });
    return worksheets.map((worksheet, index) => ({
      title: '小学口算练习',
      questions: worksheet.questions,
      columns: WORKSHEET_COLUMNS,
      showAnswerWithRandomBlankOperand: config.showAnswerWithRandomBlankOperand,
      rangeText: `${config.min} ~ ${config.max}`,
      operatorText: operatorSummary,
      generatedAt,
      worksheetNumber: index + 1,
      worksheetTotal: worksheets.length,
    }));
  };

  const handleExport = async () => {
    if (worksheets.length === 0 || isDirty) {
      reportError('请先更新练习，再保存 PDF。');
      return;
    }

    setIsExporting(true);
    try {
      const { buildPdfBatch, savePdfBatch } = await import('@/utils/pdf');
      const batch = await buildPdfBatch(buildPdfOptions());
      const saved = await savePdfBatch(batch.folderName, batch.files);
      toast.success(`已保存 ${saved.fileNames.length} 个 PDF`, { description: saved.directory, duration: 6000 });
      setError('');
    } catch (exportError) {
      console.error(exportError);
      reportError('PDF 保存失败，请重试。');
    } finally {
      setIsExporting(false);
    }
  };

  const handleThemeChange = (value: string) => {
    if (!isColorTheme(value)) return;
    setColorTheme(value);
    setLocalStorageItem(COLOR_THEME_STORAGE_KEY, value);
    document.documentElement.setAttribute('data-theme', value);
  };

  const handleColorSchemeCheckedChange = (checked: boolean) => {
    const nextScheme = checked ? 'dark' : 'light';
    setColorScheme(nextScheme);
    setLocalStorageItem(COLOR_SCHEME_STORAGE_KEY, nextScheme);
    document.documentElement.classList.toggle('dark', nextScheme === 'dark');
  };

  return (
    <div className="bg-background text-foreground min-h-screen">
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <AppHeader
          colorTheme={colorTheme}
          colorThemeOptions={COLOR_THEME_OPTIONS}
          colorScheme={colorScheme}
          onThemeChange={handleThemeChange}
          onColorSchemeCheckedChange={handleColorSchemeCheckedChange}
        />

        <div className="mt-6 grid items-start gap-7 lg:grid-cols-[340px_minmax(0,1fr)]">
          <GeneratorConfigCard
            config={config}
            presets={PRACTICE_PRESETS}
            activePresetKey={activePresetKey}
            operatorOptions={OPERATOR_OPTIONS}
            batchCount={batchCount}
            error={error}
            hasWorksheets={worksheets.length > 0}
            isDirty={isDirty}
            isExporting={isExporting}
            onSelectPreset={handleSelectPreset}
            onBatchCountChange={handleBatchCountChange}
            onOperandCountChange={(value) => {
              setConfig((previous) => ({ ...previous, operandCount: value }));
              markCustom();
            }}
            onNumberConfigChange={handleNumberConfigChange}
            onToggleOperator={handleToggleOperator}
            onShowAnswerWithRandomBlankOperandChange={(checked) => {
              setConfig((previous) => ({ ...previous, showAnswerWithRandomBlankOperand: checked }));
              markCustom();
            }}
            onAllowNegativeSubtractionChange={(checked) => {
              setConfig((previous) => ({ ...previous, allowNegativeSubtraction: checked }));
              markCustom();
            }}
            onDivisionIntegerOnlyChange={(checked) => {
              setConfig((previous) => ({ ...previous, divisionIntegerOnly: checked }));
              markCustom();
            }}
            onGenerate={handleGenerate}
            onExport={handleExport}
          />

          <PreviewCard
            min={config.min}
            max={config.max}
            operatorSummary={operatorSummary}
            worksheets={worksheets}
            activeWorksheetIndex={activeWorksheetIndex}
            previewRows={previewRows}
            previewTypography={previewTypography}
            columns={WORKSHEET_COLUMNS}
            onActiveWorksheetChange={setActiveWorksheetIndex}
            formatProblem={(problem) => {
              const parts = formatProblemContent(problem, config.showAnswerWithRandomBlankOperand);
              return (
                <>
                  <span className="mr-1 text-[0.84em] font-medium text-slate-400">{parts.indexPart}</span>
                  <span>{parts.content}</span>
                </>
              );
            }}
          />
        </div>
      </main>

      <Toaster richColors position="top-right" theme={colorScheme === 'dark' ? 'dark' : 'light'} />
    </div>
  );
}

export default App;
