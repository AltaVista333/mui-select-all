import { useState } from 'react';
import {
  alpha,
  Box,
  Button,
  CssBaseline,
  Divider,
  Paper,
  ThemeProvider,
  Typography,
  createTheme,
} from '@mui/material';
import LabelMultiSelect from './LabelMultiSelect';
import type { LabelOption } from './types';

const LABELS: LabelOption[] = [
  // eu-central-1 · prod
  {
    id: 'eu-central-1/payments',
    label: 'payments',
    cluster: 'eu-central-1.k8s.prod.example.com',
  },
  {
    id: 'eu-central-1/billing',
    label: 'billing',
    cluster: 'eu-central-1.k8s.prod.example.com',
  },
  {
    id: 'eu-central-1/checkout',
    label: 'checkout',
    cluster: 'eu-central-1.k8s.prod.example.com',
  },
  {
    id: 'eu-central-1/refunds',
    label: 'refunds',
    cluster: 'eu-central-1.k8s.prod.example.com',
  },
  {
    id: 'eu-central-1/analytics',
    label: 'analytics',
    cluster: 'eu-central-1.k8s.prod.example.com',
  },
  // us-east-1 · prod
  {
    id: 'us-east-1/payments',
    label: 'payments',
    cluster: 'us-east-1.k8s.prod.example.com',
  },
  {
    id: 'us-east-1/billing',
    label: 'billing',
    cluster: 'us-east-1.k8s.prod.example.com',
  },
  {
    id: 'us-east-1/fraud',
    label: 'fraud',
    cluster: 'us-east-1.k8s.prod.example.com',
  },
  {
    id: 'us-east-1/notifications',
    label: 'notifications',
    cluster: 'us-east-1.k8s.prod.example.com',
  },
  {
    id: 'us-east-1/search',
    label: 'search',
    cluster: 'us-east-1.k8s.prod.example.com',
  },
  // eu-west-1 · staging
  {
    id: 'eu-west-1/sandbox',
    label: 'sandbox',
    cluster: 'eu-west-1.k8s.staging.example.com',
  },
  {
    id: 'eu-west-1/qa',
    label: 'qa',
    cluster: 'eu-west-1.k8s.staging.example.com',
  },
  {
    id: 'eu-west-1/loadtest',
    label: 'loadtest',
    cluster: 'eu-west-1.k8s.staging.example.com',
  },
  {
    id: 'eu-west-1/demo',
    label: 'demo',
    cluster: 'eu-west-1.k8s.staging.example.com',
  },
  // us-west-2 · dev
  {
    id: 'us-west-2/playground',
    label: 'playground',
    cluster: 'us-west-2.k8s.dev.example.com',
  },
  {
    id: 'us-west-2/experiments',
    label: 'experiments',
    cluster: 'us-west-2.k8s.dev.example.com',
  },
  {
    id: 'us-west-2/dev-tools',
    label: 'dev-tools',
    cluster: 'us-west-2.k8s.dev.example.com',
  },
  {
    id: 'us-west-2/preview',
    label: 'preview',
    cluster: 'us-west-2.k8s.dev.example.com',
  },
  // ap-south-1 · prod
  {
    id: 'ap-south-1/payments',
    label: 'payments',
    cluster: 'ap-south-1.k8s.prod.example.com',
  },
  {
    id: 'ap-south-1/ledger',
    label: 'ledger',
    cluster: 'ap-south-1.k8s.prod.example.com',
  },
  {
    id: 'ap-south-1/reporting',
    label: 'reporting',
    cluster: 'ap-south-1.k8s.prod.example.com',
  },
  {
    id: 'ap-south-1/ml-serving',
    label: 'ml-serving',
    cluster: 'ap-south-1.k8s.prod.example.com',
  },
  // ap-southeast-1 · prod
  {
    id: 'ap-southeast-1/payments',
    label: 'payments',
    cluster: 'ap-southeast-1.k8s.prod.example.com',
  },
  {
    id: 'ap-southeast-1/payouts',
    label: 'payouts',
    cluster: 'ap-southeast-1.k8s.prod.example.com',
  },
  {
    id: 'ap-southeast-1/risk',
    label: 'risk',
    cluster: 'ap-southeast-1.k8s.prod.example.com',
  },
  {
    id: 'ap-southeast-1/settlement',
    label: 'settlement',
    cluster: 'ap-southeast-1.k8s.prod.example.com',
  },
];

const theme = createTheme({
  palette: {
    primary: { main: '#4f46e5' },
    background: { default: '#f4f6fb', paper: '#ffffff' },
    text: { primary: '#0f172a', secondary: '#64748b' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
  },
});

const A11Y_NOTES = [
  'role="combobox" + aria-expanded/aria-controls на поле ввода',
  'aria-activedescendant — фокус остаётся в инпуте, активный вариант озвучивается',
  'role="listbox" + aria-multiselectable, у пунктов aria-selected',
  'aria-describedby — подсказка и счётчик выбранных',
  'aria-live="polite" — результаты поиска и «Выбрано меток: N из M»',
  'Клавиатура: ↑ ↓ Home End Enter Esc',
];

export default function App() {
  const [selected, setSelected] = useState<LabelOption[]>([]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 2, sm: 4 },
          background:
            'radial-gradient(900px 500px at 12% 0%, #e4e7ff 0%, rgba(228,231,255,0) 60%), ' +
            'radial-gradient(800px 500px at 100% 100%, #dff1ff 0%, rgba(223,241,255,0) 55%), ' +
            '#f4f6fb',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 560 }}>
          <Box sx={{ mb: 2.5, px: 0.5 }}>
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                mb: 1.5,
                px: 1,
                py: 0.25,
                borderRadius: 1,
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                color: 'primary.main',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              MUI v7 · COMBOBOX · MULTI SELECT
            </Box>

            <Typography variant="h4" sx={{ mb: 1 }}>
              Выбор меток
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Метки сгруппированы по кластерам: можно выбрать все метки в одном
              кластере, а метки остальных кластеров из списка исчезают.
            </Typography>
          </Box>

          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              borderRadius: 4,
              border: '1px solid',
              borderColor: alpha('#0f172a', 0.08),
              bgcolor: alpha('#ffffff', 0.86),
              backdropFilter: 'blur(10px)',
              boxShadow: '0 24px 60px -32px rgba(15, 23, 42, 0.45)',
            }}
          >
            <LabelMultiSelect
              options={LABELS}
              value={selected}
              onChange={setSelected}
              label="Метка"
              hint="Начните вводить метку или адрес. ↑ ↓ — навигация, Enter — выбрать, Esc — закрыть."
            />

            <Divider sx={{ my: 3 }} />

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                mb: 1,
              }}
            >
              <Typography
                variant="overline"
                sx={{ color: 'text.secondary', letterSpacing: '0.08em' }}
              >
                Состояние компонента
              </Typography>
              <Button
                size="small"
                onClick={() => setSelected([])}
                disabled={selected.length === 0}
              >
                Сбросить
              </Button>
            </Box>

            <Box
              component="pre"
              tabIndex={0}
              aria-label="Выбранные значения"
              sx={{
                m: 0,
                px: 1.75,
                py: 1.5,
                borderRadius: 2,
                bgcolor: '#0b1220',
                color: '#7dd3fc',
                fontSize: 13,
                lineHeight: 1.7,
                height: 220,
                overflow: 'auto',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                },
              }}
            >
              {`selected = ${JSON.stringify(
                selected.map(({ label, cluster }) => ({ label, cluster })),
                null,
                2,
              )}`}
            </Box>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
              {selected.length > 0
                ? `Выбрано меток: ${selected.length} из ${LABELS.length}`
                : 'Метки не выбраны'}
            </Typography>
          </Paper>

          <Box
            component="ul"
            sx={{
              mt: 2.5,
              mb: 0,
              pl: 2.5,
              color: 'text.secondary',
              fontSize: 13,
              lineHeight: 1.9,
            }}
          >
            {A11Y_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
