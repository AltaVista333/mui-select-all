import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { alpha, Box, IconButton, Paper, Popper, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';

import type { LabelOption } from './types';

/** Служебный пункт «Выбрать все». В value не попадает. */
const ALL = '__all__' as const;
type Item = LabelOption | typeof ALL;

const plural = (n: number, forms: readonly [string, string, string]) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
};

type LabelMultiSelectProps = {
  options: LabelOption[];
  value: LabelOption[];
  onChange: (next: LabelOption[]) => void;
  label: string;
  hint?: string;
  placeholder?: string;
  /** Текст в пустом поле, когда ничего не выбрано. */
  emptyText?: string;
};

export default function LabelMultiSelect({
  options,
  value,
  onChange,
  label,
  hint,
  placeholder = 'Поиск…',
  emptyText = 'Метки не выбраны',
}: LabelMultiSelectProps) {
  const labelId = useId();
  const inputId = useId();
  const listboxId = useId();
  const hintId = useId();
  const summaryId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [anchorWidth, setAnchorWidth] = useState<number>();
  const [announcement, setAnnouncement] = useState('');

  // Прокручиваем список к активному пункту только при навигации с клавиатуры.
  const scrollOnActiveRef = useRef(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popperRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      normalizedQuery
        ? options.filter(
            (option) =>
              option.label.toLowerCase().includes(normalizedQuery) ||
              option.cluster.toLowerCase().includes(normalizedQuery),
          )
        : options,
    [options, normalizedQuery],
  );

  const selectedIds = useMemo(() => new Set(value.map((option) => option.id)), [value]);

  // Отмеченные варианты поднимаются в начало, порядок внутри групп сохраняется.
  const ordered = useMemo(() => {
    const picked: LabelOption[] = [];
    const rest: LabelOption[] = [];
    for (const option of filtered) {
      (selectedIds.has(option.id) ? picked : rest).push(option);
    }
    return [...picked, ...rest];
  }, [filtered, selectedIds]);

  const allSelected =
    options.length > 0 &&
    value.length === options.length &&
    options.every((option) => value.some((selected) => selected.id === option.id));
  const someSelected = value.length > 0 && !allSelected;

  // «Выбрать все» показываем, только когда есть подходящие варианты.
  const showAll = ordered.length > 0;
  const items: Item[] = useMemo(
    () => (showAll ? [ALL, ...ordered] : ordered),
    [showAll, ordered],
  );

  const optionId = (index: number) => `${listboxId}-option-${index}`;

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, Math.max(items.length - 1, 0)));
  }, [items.length]);

  useEffect(() => {
    if (!open || !scrollOnActiveRef.current) return;
    const el = document.getElementById(optionId(activeIndex));
    const list = popperRef.current;
    if (!el || !list) return;

    // Прокручиваем только список, чтобы не дёргать страницу.
    const elRect = el.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    if (elRect.top < listRect.top) {
      list.scrollTop -= listRect.top - elRect.top;
    } else if (elRect.bottom > listRect.bottom) {
      list.scrollTop += elRect.bottom - listRect.bottom;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex, items.length]);

  const openList = () => {
    setAnchorWidth(fieldRef.current?.offsetWidth);
    // 0 — «Выбрать все»; при открытии подсвечиваем первый реальный вариант.
    setActiveIndex(1);
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  };

  const announceValue = (next: LabelOption[]) =>
    setAnnouncement(`Выбрано меток: ${next.length} из ${options.length}`);

  const toggleOption = (option: LabelOption) => {
    const exists = selectedIds.has(option.id);
    const next = exists
      ? value.filter((selected) => selected.id !== option.id)
      : [...value, option];

    onChange(next);
    announceValue(next);

    // После перестановки активный пункт должен остаться на том же варианте.
    const nextIds = new Set(next.map((selected) => selected.id));
    const nextOrdered = [
      ...filtered.filter((item) => nextIds.has(item.id)),
      ...filtered.filter((item) => !nextIds.has(item.id)),
    ];
    const nextIndex = nextOrdered.findIndex((item) => item.id === option.id);
    if (nextIndex >= 0) setActiveIndex(nextIndex + (showAll ? 1 : 0));
  };

  const toggleAll = () => {
    const next = allSelected ? [] : [...options];
    onChange(next);
    setActiveIndex(0);
    setAnnouncement(
      allSelected ? 'Выбор снят со всех вариантов' : `Выбрано меток: ${options.length} из ${options.length}`,
    );
  };

  const handleClear = () => {
    const hadValue = value.length > 0;
    onChange([]);
    setQuery('');
    setAnnouncement(hadValue ? 'Выбор очищен' : 'Поиск очищен');
    inputRef.current?.focus();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setQuery(next);
    if (!open) openList();

    const q = next.trim().toLowerCase();
    const matches = q
      ? options.filter(
          (option) =>
            option.label.toLowerCase().includes(q) || option.cluster.toLowerCase().includes(q),
        )
      : options;

    // 0 — «Выбрать все», значит первый реальный вариант — это 1.
    setActiveIndex(matches.length > 0 ? 1 : 0);
    setAnnouncement(
      q
        ? `Найдено ${matches.length} ${plural(matches.length, ['вариант', 'варианта', 'вариантов'])}`
        : '',
    );
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (!open) {
        openList();
        return;
      }
      if (items.length === 0) return;
      setActiveIndex((index) => (index + 1) % items.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (!open) {
        openList();
        return;
      }
      if (items.length === 0) return;
      setActiveIndex((index) => (index - 1 + items.length) % items.length);
      return;
    }

    if (!open) {
      if (event.key === 'Enter') {
        event.preventDefault();
        openList();
      }
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (items.length > 0) setActiveIndex(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (items.length > 0) setActiveIndex(items.length - 1);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeList();
      return;
    }

    if (event.key === 'Tab') {
      closeList();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      const item = items[activeIndex];
      if (item === ALL) toggleAll();
      else if (item) toggleOption(item);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const next = event.relatedTarget as Node | null;
    if (!next) return;
    if (rootRef.current?.contains(next) || popperRef.current?.contains(next)) return;
    closeList();
  };

  // Клик мимо закрывает список.
  useEffect(() => {
    if (!open) return undefined;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || popperRef.current?.contains(target)) return;
      closeList();
    };

    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleResize = () => setAnchorWidth(fieldRef.current?.offsetWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  const describedBy = [hint ? hintId : '', summaryId].filter(Boolean).join(' ');

  return (
    <Box ref={rootRef}>
      <Box
        component="label"
        htmlFor={inputId}
        id={labelId}
        sx={{ display: 'block', mb: 0.75, fontSize: 14, fontWeight: 600, color: 'text.primary' }}
      >
        {label}
      </Box>

      <Box
        ref={fieldRef}
        onClick={() => {
          inputRef.current?.focus();
          if (!open) openList();
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'nowrap',
          columnGap: 0.75,
          minHeight: 56,
          px: 1.5,
          py: 0.75,
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          cursor: 'text',
          transition: 'border-color 120ms ease, box-shadow 120ms ease',
          '&:focus-within': {
            borderColor: 'primary.main',
            boxShadow: (theme) => `0 0 0 3px ${alpha(theme.palette.primary.main, 0.15)}`,
          },
        }}
      >
        <Box
          component="span"
          id={summaryId}
          title={
            value.length > 0
              ? value.map((option) => `${option.label} · ${option.cluster}`).join('\n')
              : undefined
          }
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            px: 1,
            py: 0.25,
            borderRadius: 99,
            bgcolor: (theme) =>
              value.length > 0
                ? alpha(theme.palette.primary.main, 0.08)
                : alpha(theme.palette.text.primary, 0.06),
            color: value.length > 0 ? 'primary.main' : '#475569',
            fontSize: 13,
            fontWeight: 600,
            lineHeight: 1.6,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {value.length > 0 ? `Выбрано меток: ${value.length}` : emptyText}
        </Box>

        <Box
          component="input"
          ref={inputRef}
          id={inputId}
          type="text"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-activedescendant={
            open && items.length > 0 ? optionId(activeIndex) : undefined
          }
          aria-labelledby={labelId}
          aria-describedby={describedBy || undefined}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          onClick={(event) => {
            event.stopPropagation();
            if (!open) openList();
          }}
          sx={{
            flex: '1 1 120px',
            minWidth: 90,
            border: 0,
            outline: 'none',
            bgcolor: 'transparent',
            font: 'inherit',
            fontSize: 16,
            lineHeight: 1.5,
            py: 0.5,
            color: 'text.primary',
            '&::placeholder': { color: 'text.secondary', opacity: 1 },
          }}
        />

        {query || value.length > 0 ? (
          <IconButton
            size="small"
            aria-label={value.length > 0 ? 'Очистить выбор' : 'Очистить поиск'}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.stopPropagation();
              handleClear();
            }}
            sx={{ flexShrink: 0 }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        ) : (
          <SearchIcon fontSize="small" aria-hidden sx={{ color: 'text.disabled', mr: 0.5 }} />
        )}
      </Box>

      {hint && (
        <Typography
          id={hintId}
          variant="caption"
          sx={{ display: 'block', mt: 0.75, color: 'text.secondary', lineHeight: 1.6 }}
        >
          {hint}
        </Typography>
      )}

      <Popper
        open={open}
        anchorEl={fieldRef.current}
        placement="bottom-start"
        modifiers={[{ name: 'offset', options: { offset: [0, 6] } }]}
        sx={{ zIndex: (theme) => theme.zIndex.modal, width: anchorWidth, minWidth: 300 }}
      >
        <Paper
          ref={popperRef}
          elevation={8}
          tabIndex={0}
          onFocus={(event) => {
            if (event.target === event.currentTarget) inputRef.current?.focus();
          }}
          sx={{
            '&:focus': { outline: 'none' },
            maxHeight: 320,
            overflowY: 'auto',
            overflowAnchor: 'none',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box
            component="ul"
            id={listboxId}
            role="listbox"
            aria-multiselectable="true"
            aria-labelledby={labelId}
            sx={{ listStyle: 'none', m: 0, p: 1 }}
          >
            {items.map((item, index) => {
              const isAll = item === ALL;
              const isSelected = isAll ? allSelected : selectedIds.has(item.id);
              const isMixed = isAll && someSelected;
              const isActive = index === activeIndex;

              return (
                <Box
                  component="li"
                  key={isAll ? 'all' : item.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => {
                    scrollOnActiveRef.current = false;
                    setActiveIndex(index);
                  }}
                  onClick={() => {
                    scrollOnActiveRef.current = false;
                    if (isAll) toggleAll();
                    else toggleOption(item);
                  }}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    minHeight: 48,
                    px: 1,
                    py: 0.75,
                    borderRadius: 1,
                    cursor: 'pointer',
                    userSelect: 'none',
                    bgcolor: isActive
                      ? (theme) => alpha(theme.palette.primary.main, 0.08)
                      : 'transparent',
                    '&:hover': {
                      bgcolor: (theme) =>
                        alpha(theme.palette.primary.main, isActive ? 0.12 : 0.05),
                    },
                    ...(isAll && {
                      mb: 0.5,
                      pb: 1,
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      borderRadius: '8px 8px 0 0',
                    }),
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      width: 18,
                      height: 18,
                      borderRadius: '4px',
                      border: '2px solid',
                      borderColor: isSelected || isMixed ? 'primary.main' : 'text.disabled',
                      bgcolor: isSelected ? 'primary.main' : 'transparent',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isMixed ? (
                      <RemoveIcon sx={{ fontSize: 12, color: 'primary.main' }} />
                    ) : isSelected ? (
                      <CheckIcon sx={{ fontSize: 12, color: 'common.white' }} />
                    ) : null}
                  </Box>

                  {isAll ? (
                    <Box component="span" sx={{ flex: 1, fontSize: 14, fontWeight: 600 }}>
                      {allSelected ? 'Снять выбор' : 'Выбрать все'}
                      <Box component="span" sx={{ ml: 0.75, fontWeight: 400 }}>
                        {' '}({options.length})
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box
                        component="span"
                        sx={{
                          display: 'block',
                          fontSize: 14,
                          fontWeight: isSelected ? 600 : 500,
                          lineHeight: 1.5,
                        }}
                      >
                        {item.label}
                      </Box>
                      {' '}
                      <Box
                        component="span"
                        sx={{
                          display: 'block',
                          mt: 0.125,
                          fontSize: 12,
                          fontFamily:
                            'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                          color: '#475569',
                          lineHeight: 1.5,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.cluster}
                      </Box>
                    </Box>
                  )}
                </Box>
              );
            })}

            {filtered.length === 0 && (
              <Box
                component="li"
                role="option"
                aria-disabled="true"
                aria-selected="false"
                sx={{ px: 1, py: 1.5, fontSize: 14, color: 'text.secondary', cursor: 'default' }}
              >
                Ничего не найдено
              </Box>
            )}
          </Box>
        </Paper>
      </Popper>

      <Box
        aria-live="polite"
        aria-atomic="true"
        sx={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          p: 0,
          m: '-1px',
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {announcement}
      </Box>
    </Box>
  );
}
