'use client'

/**
 * 표지 생성기의 글자 하나 글꼴 고르기 (티켓 20261201_1150).
 * `TemplateFontField`와 같은 콤보박스 구성이되, 첫 항목은 «기본 글꼴(Sour Gummy)»이고 굵기(100~900)를 함께 고른다.
 */
import { useMemo, useState } from 'react'
import { IconCheck, IconChevronDown } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/admin/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/admin/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/admin/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/admin/ui/select'
import { searchGoogleFonts } from '@/lib/admin/googleFonts'
import type { CoverFont } from './collectionCoverState'

export const DEFAULT_FONT_LABEL = '기본 글꼴(Sour Gummy)'
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900]

export default function CoverFontField({
  label,
  value,
  onChange,
}: {
  label: string
  value: CoverFont | null
  onChange: (font: CoverFont | null) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchGoogleFonts(query, 50), [query])

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-40 shrink-0 break-keep wrap-break-word text-sm">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-label={label}
            aria-expanded={open}
            className="w-56 justify-between font-normal"
          >
            <span className="truncate">{value?.family ?? DEFAULT_FONT_LABEL}</span>
            <IconChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="구글 폰트 검색" value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandGroup>
                <CommandItem
                  value="__default__"
                  onSelect={() => {
                    onChange(null)
                    setOpen(false)
                  }}
                >
                  <IconCheck className={cn('h-4 w-4', value === null ? 'opacity-100' : 'opacity-0')} />
                  {DEFAULT_FONT_LABEL}
                </CommandItem>
              </CommandGroup>
              <CommandGroup>
                {results.length === 0 && <CommandEmpty>검색 결과가 없어요</CommandEmpty>}
                {results.map((entry) => (
                  <CommandItem
                    key={entry.family}
                    value={entry.family}
                    onSelect={() => {
                      // 새로 고른 구글폰트는 굵기 400으로 시작한다. 같은 글꼴을 다시 고르면 굵기를 지킨다
                      onChange({ family: entry.family, weight: value?.family === entry.family ? value.weight : 400 })
                      setOpen(false)
                    }}
                  >
                    <IconCheck className={cn('h-4 w-4', value?.family === entry.family ? 'opacity-100' : 'opacity-0')} />
                    <div className="flex flex-col">
                      <span>{entry.family}</span>
                      <span className="text-xs text-muted-foreground">{entry.category}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Select
        value={String(value?.weight ?? 800)}
        disabled={value === null}
        onValueChange={(w) => value && onChange({ family: value.family, weight: Number(w) })}
      >
        <SelectTrigger aria-label={`${label} 굵기`} className="w-24">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {WEIGHTS.map((w) => (
            <SelectItem key={w} value={String(w)}>
              {w}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
