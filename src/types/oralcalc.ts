export type ColorScheme = 'light' | 'dark';

export type ColorTheme =
  | 'neutral'
  | 'amber'
  | 'blue'
  | 'cyan'
  | 'emerald'
  | 'fuchsia'
  | 'green'
  | 'indigo'
  | 'lime'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'rose'
  | 'sky'
  | 'teal'
  | 'violet'
  | 'yellow';

export interface ColorThemeOption {
  key: ColorTheme;
  label: string;
}

export type OperatorKey = 'add' | 'sub' | 'mul' | 'div';

export interface OperatorOption {
  key: OperatorKey;
  label: string;
  symbol: string;
}

export type OperatorState = Record<OperatorKey, boolean>;

export type OperandCount = 2 | 3 | 'mixed';

export type PracticePresetKey = 'within-10' | 'within-20' | 'within-100' | 'fill-within-20' | 'custom';

export interface GeneratorConfig {
  count: number;
  min: number;
  max: number;
  operandCount: OperandCount;
  showAnswerWithRandomBlankOperand: boolean;
  allowNegativeSubtraction: boolean;
  divisionIntegerOnly: boolean;
  operators: OperatorState;
}

export interface Problem {
  index: number;
  operands: number[];
  operators: OperatorKey[];
  answer: number;
  blankOperandIndex: number | null;
}

export interface Worksheet {
  id: string;
  questions: Problem[];
}

export interface PracticePreset {
  key: Exclude<PracticePresetKey, 'custom'>;
  label: string;
  description: string;
  config: GeneratorConfig;
}

export interface ProblemSeed {
  operands: number[];
  operators: OperatorKey[];
  answer: number;
}

export interface DocumentOptions {
  title: string;
  questions: Problem[];
  columns: number;
  showAnswerWithRandomBlankOperand: boolean;
  rangeText: string;
  operatorText: string;
  generatedAt: string;
}

export interface WorksheetPdfOptions extends DocumentOptions {
  worksheetNumber: number;
  worksheetTotal: number;
}

export interface PdfFilePayload {
  fileName: string;
  bytes: number[];
}

export interface SavedPdfBatch {
  directory: string;
  fileNames: string[];
}

export interface WorksheetTypography {
  fontSize: number;
  lineHeight: number;
  paddingY: number;
  paddingX: number;
}

export interface GenerateProblemsResult {
  questions: Problem[];
  error?: string;
}
