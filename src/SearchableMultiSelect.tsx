import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { alpha, Box, IconButton, Paper, Popper, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import RemoveIcon from '@mui/icons-material/Remove';
import SearchIcon from '@mui/icons-material/Search';

/** Служебное значение пункта «Выбрать все». В value не попадает. */
const ALL = '__all__';

const plural = (n: number, forms: readonly [string, string, string]) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
};

type SearchableMultiSelectProps = {
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
  label: string;
  hint?: string;
  placeholder?: string;
};

export default function SearchableMultiSelect({
  options,
  value,
  onChange,
  label,
  hint,
  placeholder = 'Поиск…',
}: SearchableMultiSelectProps) {
  const labelId = useId();
  const inputId = useId();
  const listboxId = useId();
  const hintId = useId();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [anchorWidth, setAnchorWidth] = useState<number>();
  const [announcement, setAnnouncement] = useState('');

  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popperRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      normalizedQuery
        ? options.filter((option) => option.toLowerCase().includes(normalizedQuery))
        : options,
    [options, normalizedQuery],
  );

  // Первым пунктом всегда идёт «Выбрать все».
  const items = useMemo(() => [ALL, ...filtered], [filtered]);

  const allSelected = options.length > 0 && options.every((option) => value.includes(option));
  const someSelected = value.length > 0 && !allSelected;

  const optionId = (index: number) => `${listboxId}-option-${index}`;

  const openList = () => {
    setAnchorWidth(fieldRef.current?.offsetWidth);
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  };

  const focusInput = () => inputRef.current?.focus();

  const toggleAll = () => {
    const next = allSelected ? [] : [...options];
    onChange(next);
    setAnnouncement(allSelected ? 'Выбор снят со всех вариантов' : `Выбрано ${next.length} из ${options.length}`);
  };

  const toggleOption = (option: string) => {
    const next = value.includes(option)
      ? value.filter((item) => item !== option)
      : [...value, option];
    onChange(next);
    setAnnouncement(`Выбрано ${next.length} из ${options.length}`);
  };

  const removeOption = (option: string) => {
    const next = value.filter((item) => item !== option);
    onChange(next);
    setAnnouncement(`${option} удалён. Выбрано ${next.length} из ${options.length}`);
    focusInput();
  };

  // Клик мимо поля и списка закрывает его.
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

  // Ширина списка следует за шириной поля.
  useEffect(() => {
    if (!open) return undefined;

    const handleResize = () => setAnchorWidth(fieldRef.current?.offsetWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  // Активный пункт не должен выпадать из видимой области.
  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex, items.length]);

  // После фильтрации индекс может оказаться за пределами списка.
  useEffect(() => {
    setActiveIndex((index) => Math.min(index, items.length - 1));
  }, [items.length]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    if (!open) openList();

    const q = nextQuery.trim().toLowerCase();
    const matches = q
      ? options.filter((option) => option.toLowerCase().includes(q))
      : options;

    // 0 — «Выбрать все», поэтому первый реальный вариант — это 1.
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
      if (!open) {
        openList();
        setActiveIndex(0);
        return;
      }
      setActiveIndex((index) => (index + 1) % items.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        setActiveIndex(items.length - 1);
        return;
      }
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
      setActiveIndex(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(items.length - 1);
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

    if (event.key === 'Backspace' && query === '' && value.length > 0) {
      event.preventDefault();
      removeOption(value[value.length - 1]);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const active = items[activeIndex];
      if (active === ALL) toggleAll();
      else if (active) toggleOption(active);
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const next = event.relatedTarget as Node | null;
    if (!next) return;
    if (rootRef.current?.contains(next) || popperRef.current?.contains(next)) return;
    closeList();
  };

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
          focusInput();
          if (!open) openList();
        }}
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 0.5,
          rowGap: 0.5,
          minHeight: 56,
          px: 1,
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
        {value.map((option) => (
          <Box
            key={option}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.25,
              pl: 1,
              pr: 0.25,
              py: 0.25,
              borderRadius: 99,
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
              maxWidth: '100%',
            }}
          >
            <Box
              component="span"
              sx={{
                fontSize: 13,
                lineHeight: 1.6,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {option}
            </Box>
            <IconButton
              size="small"
              aria-label={`Удалить ${option}`}
              onClick={(event) => {
                event.stopPropagation();
                removeOption(option);
              }}
              sx={{ p: 0.5 }}
            >
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Box>
        ))}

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
          aria-activedescendant={open ? optionId(activeIndex) : undefined}
          aria-labelledby={labelId}
          aria-describedby={hint ? hintId : undefined}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          onClick={() => {
            if (!open) openList();
          }}
          sx={{
            flex: '1 1 120px',
            minWidth: 100,
            border: 0,
            outline: 'none',
            bgcolor: 'transparent',
            font: 'inherit',
            fontSize: 16,
            lineHeight: 1.5,
            py: 0.5,
            px: 0.5,
            color: 'text.primary',
            '&::placeholder': { color: 'text.secondary', opacity: 1 },
          }}
        />

        {query ? (
          <IconButton
            size="small"
            aria-label="Очистить поиск"
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.stopPropagation();
              setQuery('');
              setAnnouncement('');
              focusInput();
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
        sx={{ zIndex: (theme) => theme.zIndex.modal, width: anchorWidth, minWidth: 280 }}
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
              const isSelected = isAll ? allSelected : value.includes(item);
              const isMixed = isAll && someSelected;
              const isActive = index === activeIndex;

              return (
                <Box
                  component="li"
                  key={item}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => (isAll ? toggleAll() : toggleOption(item))}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    minHeight: 44,
                    px: 1,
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

                  <Box component="span" sx={{ flex: 1, fontSize: 14 }}>
                    {isAll ? (allSelected ? 'Снять выбор' : 'Выбрать все') : item}
                    {isAll && (
                      <Box component="span" sx={{ ml: 0.75, color: 'text.primary', fontWeight: 400 }}>
                        {' '}({options.length})
                      </Box>
                    )}
                  </Box>
                </Box>
              );
            })}

            {filtered.length === 0 && (
              <Box
                component="li"
                role="presentation"
                sx={{ px: 1, py: 1.5, fontSize: 14, color: 'text.secondary' }}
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
