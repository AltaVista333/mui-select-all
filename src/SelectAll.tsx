import {
  Box,
  Checkbox,
  Chip,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Select,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';

/** Служебное значение пункта «Выбрать все». В состояние оно не попадает. */
export const ALL_VALUE = '__all__';

type SelectAllProps = {
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
  label?: string;
  placeholder?: string;
};

export default function SelectAll({
  options,
  value,
  onChange,
  label = 'Технологии',
  placeholder = 'Не выбрано',
}: SelectAllProps) {
  const allSelected = options.length > 0 && options.every((option) => value.includes(option));
  const someSelected = value.length > 0 && !allSelected;

  const handleChange = (event: SelectChangeEvent<string[]>) => {
    const raw = event.target.value;
    const next = typeof raw === 'string' ? raw.split(',') : raw;

    // Клик по «Выбрать все» подмешивает ALL_VALUE в массив.
    if (next.includes(ALL_VALUE)) {
      onChange(allSelected ? [] : [...options]);
      return;
    }

    onChange(next);
  };

  return (
    <FormControl fullWidth>
      <InputLabel id="tech-label" shrink>
        {label}
      </InputLabel>

      <Select
        labelId="tech-label"
        multiple
        displayEmpty
        value={value}
        onChange={handleChange}
        input={<OutlinedInput label={label} notched />}
        renderValue={(picked) => {
          if (picked.length === 0) {
            return (
              <Box component="span" sx={{ color: 'text.secondary' }}>
                {placeholder}
              </Box>
            );
          }

          if (allSelected) {
            return (
              <Chip size="small" label={`Все (${options.length})`} color="primary" variant="outlined" />
            );
          }

          return (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {picked.map((item) => (
                <Chip key={item} size="small" label={item} />
              ))}
            </Box>
          );
        }}
        MenuProps={{
          variant: 'menu',
          slotProps: { paper: { sx: { maxHeight: 320 } } },
        }}
      >
        <MenuItem value={ALL_VALUE} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Checkbox size="small" checked={allSelected} indeterminate={someSelected} />
          <ListItemText
            primary={allSelected ? 'Снять выбор' : 'Выбрать все'}
            slotProps={{ primary: { sx: { fontWeight: 600 } } }}
          />
        </MenuItem>

        {options.map((option) => (
          <MenuItem key={option} value={option}>
            <Checkbox size="small" checked={value.includes(option)} />
            <ListItemText primary={option} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
