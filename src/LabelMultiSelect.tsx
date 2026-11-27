import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { alpha, Box, IconButton, Paper, Popper, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';

import type { LabelOption } from './types';

type Row =
  | { kind: 'cluster'; cluster: string }
  | { kind: 'label'; option: LabelOption };

const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  p: 0,
  m: '-1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

const plural = (n: number, forms: readonly [string, string, string]) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
};

const matchesQuery = (option: LabelOption, query: string) =>
  !query ||
  option.label.toLowerCase().includes(query) ||
  option.cluster.toLowerCase().includes(query);

const groupByCluster = (list: LabelOption[]) => {
  const groups: Array<{ cluster: string; labels: LabelOption[] }> = [];
  const indexByCluster = new Map<string, number>();

  for (const option of list) {
    const position = indexByCluster.get(option.cluster);
    if (position === undefined) {
      indexByCluster.set(option.cluster, groups.length);
      groups.push({ cluster: option.cluster, labels: [option] });
    } else {
      groups[position].labels.push(option);
    }
  }

  return groups;
};

const buildRows = (options: LabelOption[], value: LabelOption[], query: string): Row[] => {
  const q = query.trim().toLowerCase();
  const selectedIds = new Set(value.map((option) => option.id));
  const activeCluster = value[0]?.cluster ?? null;

  // Метки другого кластера в список не попадают.
  const base = options.filter(
    (option) =>
      (!activeCluster || option.cluster === activeCluster) && matchesQuery(option, q),
  );

  // Во время поиска показываем плоский список, без групповых строк.
  if (q) {
    const picked = base.filter((option) => selectedIds.has(option.id));
    const rest = base.filter((option) => !selectedIds.has(option.id));
    return [...picked, ...rest].map((option) => ({ kind: 'label', option }));
  }

  const rows: Row[] = [];
  for (const group of groupByCluster(base)) {
    rows.push({ kind: 'cluster', cluster: group.cluster });
    const picked = group.labels.filter((option) => selectedIds.has(option.id));
    const rest = group.labels.filter((option) => !selectedIds.has(option.id));
    for (const option of [...picked, ...rest]) {
      rows.push({ kind: 'label', option });
    }
  }

  return rows;
};

const firstLabelIndex = (rows: Row[]) => {
  const index = rows.findIndex((row) => row.kind === 'label');
  return index === -1 ? 0 : index;
};

function CheckboxMark({ checked, mixed }: { checked: boolean; mixed?: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 18,
        height: 18,
        borderRadius: '4px',
        border: '2px solid',
        borderColor: checked || mixed ? 'primary.main' : 'text.disabled',
        bgcolor: checked ? 'primary.main' : 'transparent',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      {mixed ? (
        <RemoveIcon sx={{ fontSize: 12, color: 'primary.main' }} />
      ) : checked ? (
        <CheckIcon sx={{ fontSize: 12, color: 'common.white' }} />
      ) : null}
    </Box>
  );
}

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

  const scrollOnActiveRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popperRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const selectedIds = useMemo(() => new Set(value.map((option) => option.id)), [value]);
  const rows = useMemo(
    () => buildRows(options, value, normalizedQuery),
    [options, value, normalizedQuery],
  );

  const optionId = (index: number) => `${listboxId}-option-${index}`;

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, Math.max(rows.length - 1, 0)));
  }, [rows.length]);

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
  }, [open, activeIndex, rows.length]);

  const openList = () => {
    setAnchorWidth(fieldRef.current?.offsetWidth);
    scrollOnActiveRef.current = false;
    const selectedRow = rows.findIndex(
      (row) => row.kind === 'label' && selectedIds.has(row.option.id),
    );
    setActiveIndex(selectedRow >= 0 ? selectedRow : firstLabelIndex(rows));
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  };

  const announceValue = (next: LabelOption[]) =>
    setAnnouncement(
      next.length === 0
        ? 'Метки не выбраны'
        : `Выбрано меток: ${next.length} из ${options.length}`,
    );

  const toggleOption = (option: LabelOption) => {
    const exists = selectedIds.has(option.id);
    const next = exists
      ? value.filter((selected) => selected.id !== option.id)
      : [...value, option];

    onChange(next);
    announceValue(next);

    const nextRows = buildRows(options, next, normalizedQuery);
    const index = nextRows.findIndex(
      (row) => row.kind === 'label' && row.option.id === option.id,
    );
    if (index >= 0) setActiveIndex(index);
  };

  const toggleCluster = (cluster: string) => {
    const clusterLabels = options.filter((option) => option.cluster === cluster);
    const allSelected =
      clusterLabels.length > 0 &&
      clusterLabels.every((option) => selectedIds.has(option.id));

    const next = allSelected
      ? value.filter((option) => option.cluster !== cluster)
      : [...value, ...clusterLabels.filter((option) => !selectedIds.has(option.id))];

    onChange(next);
    announceValue(next);

    const nextRows = buildRows(options, next, normalizedQuery);
    const index = nextRows.findIndex(
      (row) => row.kind === 'cluster' && row.cluster === cluster,
    );
    if (index >= 0) setActiveIndex(index);
  };

  const handleClear = () => {
    const hadValue = value.length > 0;
    onChange([]);
    setQuery('');
    setAnnouncement(hadValue ? 'Выбор очищен' : 'Поиск очищен');

    const nextRows = buildRows(options, [], '');
    setActiveIndex(firstLabelIndex(nextRows));
    inputRef.current?.focus();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    if (!open) {
      setAnchorWidth(fieldRef.current?.offsetWidth);
      setOpen(true);
    }

    const q = nextQuery.trim().toLowerCase();
    const nextRows = buildRows(options, value, q);
    setActiveIndex(q ? 0 : firstLabelIndex(nextRows));

    if (q) {
      const activeCluster = value[0]?.cluster ?? null;
      const count = options.filter(
        (option) =>
          (!activeCluster || option.cluster === activeCluster) && matchesQuery(option, q),
      ).length;
      setAnnouncement(
        `Найдено ${count} ${plural(count, ['метка', 'метки', 'меток'])}`,
      );
    } else {
      setAnnouncement('');
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (!open) {
        openList();
        return;
      }
      if (rows.length === 0) return;
      setActiveIndex((index) => (index + 1) % rows.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (!open) {
        openList();
        return;
      }
      if (rows.length === 0) return;
      setActiveIndex((index) => (index - 1 + rows.length) % rows.length);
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
      if (rows.length > 0) setActiveIndex(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      scrollOnActiveRef.current = true;
      if (rows.length > 0) setActiveIndex(rows.length - 1);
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
      const row = rows[activeIndex];
      if (!row) return;
      if (row.kind === 'cluster') toggleCluster(row.cluster);
      else toggleOption(row.option);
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
  const isSearching = normalizedQuery.length > 0;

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
            open && rows.length > 0 ? optionId(activeIndex) : undefined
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
            maxHeight: 360,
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
            {rows.map((row, index) => {
              const isActive = index === activeIndex;

              if (row.kind === 'cluster') {
                const clusterLabels = options.filter(
                  (option) => option.cluster === row.cluster,
                );
                const pickedCount = clusterLabels.filter((option) =>
                  selectedIds.has(option.id),
                ).length;
                const allPicked =
                  clusterLabels.length > 0 && pickedCount === clusterLabels.length;
                const mixed = pickedCount > 0 && !allPicked;

                return (
                  <Box
                    component="li"
                    key={`cluster:${row.cluster}`}
                    id={optionId(index)}
                    role="option"
                    aria-selected={allPicked}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => {
                      scrollOnActiveRef.current = false;
                      setActiveIndex(index);
                    }}
                    onClick={() => {
                      scrollOnActiveRef.current = false;
                      toggleCluster(row.cluster);
                    }}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      px: 1,
                      py: 0.75,
                      mt: index === 0 ? 0 : 0.75,
                      borderRadius: 1,
                      cursor: 'pointer',
                      userSelect: 'none',
                      bgcolor: isActive
                        ? (theme) => alpha(theme.palette.primary.main, 0.1)
                        : (theme) => alpha(theme.palette.text.primary, 0.04),
                      '&:hover': {
                        bgcolor: (theme) =>
                          alpha(theme.palette.primary.main, isActive ? 0.14 : 0.08),
                      },
                    }}
                  >
                    <CheckboxMark checked={allPicked} mixed={mixed} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box
                        component="span"
                        sx={{
                          display: 'block',
                          fontFamily:
                            'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                          fontSize: 12.5,
                          fontWeight: 600,
                          lineHeight: 1.5,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={row.cluster}
                      >
                        {row.cluster}
                      </Box>{' '}
                      <Box
                        component="span"
                        sx={{ display: 'block', fontSize: 11, color: '#475569', lineHeight: 1.5 }}
                      >
                        {clusterLabels.length}{' '}
                        {plural(clusterLabels.length, ['метка', 'метки', 'меток'])}
                      </Box>
                      <Box component="span" sx={visuallyHidden}>
                        {' '}
                        — выбрать все метки
                      </Box>
                    </Box>
                  </Box>
                );
              }

              const option = row.option;
              const isSelected = selectedIds.has(option.id);

              return (
                <Box
                  component="li"
                  key={`label:${option.id}`}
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
                    toggleOption(option);
                  }}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    minHeight: 40,
                    px: 1,
                    py: 0.5,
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
                  }}
                >
                  <CheckboxMark checked={isSelected} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box
                      component="span"
                      sx={{
                        display: 'block',
                        fontSize: 14,
                        fontWeight: isSelected ? 600 : 500,
                        lineHeight: 1.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {option.label}
                    </Box>{' '}
                    {isSearching ? (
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
                        {option.cluster}
                      </Box>
                    ) : (
                      <Box component="span" sx={visuallyHidden}>
                        кластер {option.cluster}
                      </Box>
                    )}
                  </Box>
                </Box>
              );
            })}

            {rows.length === 0 && (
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
        sx={visuallyHidden}
      >
        {announcement}
      </Box>
    </Box>
  );
}
