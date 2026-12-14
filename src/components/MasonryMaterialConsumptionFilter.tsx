import { useState, type FC, type KeyboardEvent } from 'react';
import { Button, Form, Spinner } from 'react-bootstrap';

interface MasonryMaterialConsumptionFilterProps {
  value: number;
  max: number;
  loading: boolean;
  allowExactInput?: boolean;
  onChange: (value: number) => void;
  onSearch: () => void;
}

// фильтр по расходу: поиск выполняется только по кнопке «Найти»
export const MasonryMaterialConsumptionFilter: FC<MasonryMaterialConsumptionFilterProps> = ({
  value,
  max,
  loading,
  allowExactInput = false,
  onChange,
  onSearch,
}) => {
  const [invalidInput, setInvalidInput] = useState<string | null>(null);

  const updateValue = (nextValue: number) => {
    setInvalidInput(null);
    onChange(nextValue);
  };

  const handleArrow = (event: KeyboardEvent<HTMLInputElement>) => {
    const horizontal = event.currentTarget.type === 'range';
    const increase = event.key === 'ArrowUp' || (horizontal && event.key === 'ArrowRight');
    const decrease = event.key === 'ArrowDown' || (horizontal && event.key === 'ArrowLeft');
    if (!increase && !decrease) return;

    event.preventDefault();
    const nextValue = value + (increase ? 1 : -1);
    updateValue(Math.max(0, Math.min(max, nextValue)));
  };

  return (
    <Form
      className="masonry-material-tiles__search"
      onSubmit={(event) => {
        event.preventDefault(); // без перезагрузки страницы
        onSearch();
      }}
    >
      <Form.Range
        aria-label="Максимальный расход, шт./м³"
        className="masonry-material-tiles__search-input"
        min={0}
        max={max}
        step={1}
        value={value}
        onChange={(event) => updateValue(event.currentTarget.valueAsNumber)}
        onClick={allowExactInput ? (event) => event.currentTarget.focus({ preventScroll: true }) : undefined}
        onKeyDown={allowExactInput ? handleArrow : undefined}
      />
      {allowExactInput ? (
        <input
          type="number"
          inputMode="numeric"
          aria-label="Точное значение расхода, шт./м³"
          className="masonry-material-tiles__search-value masonry-material-tiles__search-number"
          min={0}
          max={max}
          step={1}
          required
          value={invalidInput ?? value}
          onKeyDown={handleArrow}
          onChange={(event) => {
            const input = event.currentTarget;
            if (input.validity.valid) {
              updateValue(input.valueAsNumber);
            } else {
              setInvalidInput(input.value);
            }
          }}
        />
      ) : <output className="masonry-material-tiles__search-value">{value}</output>}
      <Button type="submit" className="masonry-material-btn" disabled={loading}>
        {loading ? <Spinner animation="border" size="sm" /> : 'Найти'}
      </Button>
    </Form>
  );
};
