export type LabelOption = {
  /** Уникальный ключ пары «метка + кластер». */
  id: string;
  /** Текст метки, например payments */
  label: string;
  /** Адрес кластера, например eu-central-1.k8s.prod.example.com */
  cluster: string;
};
