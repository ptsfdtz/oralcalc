import { Moon, Sigma, Sun } from 'lucide-react';

import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { ColorScheme, ColorTheme, ColorThemeOption } from '@/types';

interface AppHeaderProps {
  colorTheme: ColorTheme;
  colorThemeOptions: ColorThemeOption[];
  colorScheme: ColorScheme;
  onThemeChange: (value: string) => void;
  onColorSchemeCheckedChange: (checked: boolean) => void;
}

export function AppHeader({ colorTheme, colorThemeOptions, colorScheme, onThemeChange, onColorSchemeCheckedChange }: AppHeaderProps) {
  return (
    <header className="border-border flex flex-wrap items-center justify-between gap-3 border-b pb-5">
      <div className="flex items-center gap-3">
        <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-lg shadow-sm">
          <Sigma className="size-5" />
        </div>
        <div className="space-y-0.5">
          <h1 className="text-xl font-semibold md:text-2xl">小学口算练习</h1>
          <p className="text-muted-foreground text-sm">选好练习，一次生成并保存多份 PDF</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div className="flex items-center gap-2">
          <Label htmlFor="theme-color-select" className="text-muted-foreground text-xs">
            主题色
          </Label>
          <Select value={colorTheme} onValueChange={onThemeChange}>
            <SelectTrigger id="theme-color-select" className="w-36" size="sm" aria-label="切换主题颜色">
              <SelectValue placeholder="选择主题色" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {colorThemeOptions.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Sun className={colorScheme === 'light' ? 'text-foreground size-4' : 'text-muted-foreground size-4'} />
          <Switch aria-label="切换明暗模式" checked={colorScheme === 'dark'} onCheckedChange={onColorSchemeCheckedChange} />
          <Moon className={colorScheme === 'dark' ? 'text-foreground size-4' : 'text-muted-foreground size-4'} />
        </div>
      </div>
    </header>
  );
}
