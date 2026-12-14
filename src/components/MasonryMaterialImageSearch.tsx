import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import {
  IMAGE_SEARCH_THRESHOLD,
  IMAGE_SEARCH_TOP_K,
  searchMasonryMaterialsByImage,
  type ImageSearchResult,
} from '../modules/image-search/masonry-material-image-search';
import type { MasonryMaterial } from '../modules/masonry-material-types';
import { useMasonryMaterialDispatch } from '../store';

interface ImageSearchProps {
  page: number;
  materials: MasonryMaterial[];
  onResult: (result: ImageSearchResult | null) => void;
}

export function MasonryMaterialImageSearch({ page, materials, onResult }: ImageSearchProps) {
  const dispatch = useMasonryMaterialDispatch();
  const inputRef = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const reset = (nextFile: File | null) => {
    request.current?.abort();
    setFile(nextFile);
    setPreview('');
    setProgress('');
    setError('');
    onResult(null);
  };

  const search = async () => {
    if (!file) return;
    const controller = new AbortController();
    request.current = controller;
    setError('');
    setProgress('Подготовка фотографии…');
    onResult(null);
    try {
      const result = await dispatch(searchMasonryMaterialsByImage(file, materials, (message) => {
        if (!controller.signal.aborted) setProgress(message);
      }, controller.signal));
      if (!controller.signal.aborted) onResult(result);
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(`Поиск по фото не выполнен. ${error instanceof Error ? error.message : ''}`);
      }
    } finally {
      if (!controller.signal.aborted) setProgress('');
    }
  };

  return (
    <Form className="masonry-material-image-search" onSubmit={(event) => { event.preventDefault(); void search(); }}>
      <div>
        <Form.Group controlId="masonry-material-query-image">
          <Form.Label className="fw-semibold">Поиск по фото на странице {page}</Form.Label>
          <Form.Control
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => reset((event.target as HTMLInputElement).files?.[0] ?? null)}
          />
        </Form.Group>
        <p className="small text-muted mt-2 mb-2">
          Карточек на странице: {materials.length} · Порог: {IMAGE_SEARCH_THRESHOLD.toFixed(2)} · TopK: {IMAGE_SEARCH_TOP_K}
        </p>
        <div className="d-flex flex-wrap gap-2">
          <Button type="submit" className="masonry-material-btn" disabled={!file || Boolean(progress)}>
            Найти по фото
          </Button>
          <Button type="button" variant="outline-secondary" disabled={!file} onClick={() => {
            reset(null);
            if (inputRef.current) inputRef.current.value = '';
          }}>
            Сбросить фото
          </Button>
        </div>
        {progress && <p className="small mt-2 mb-0" role="status">{progress}</p>}
        {error && <Alert variant="danger" className="mt-2 mb-0">{error}</Alert>}
      </div>
      {preview && <img className="masonry-material-image-search__preview" src={preview} alt="Фото запроса" />}
    </Form>
  );
}
