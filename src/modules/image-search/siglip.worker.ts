import {
  AutoProcessor,
  AutoTokenizer,
  RawImage,
  SiglipTextModel,
  SiglipVisionModel,
  env,
  type PretrainedModelOptions,
} from '@huggingface/transformers';
import wasmModuleUrl from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url';
import wasmBinaryUrl from '../../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url';
import type { SiglipRequest, SiglipResponse } from './siglip-messages';

const MODEL_ID = 'Xenova/siglip-base-patch16-224';
const MODEL_REVISION = '4649052661e53c7000355844105f8a1792088239';
const TEXT_BATCH_SIZE = 8;

env.allowLocalModels = false;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.proxy = false;
  env.backends.onnx.wasm.wasmPaths = {
    mjs: new URL(wasmModuleUrl, self.location.href).href,
    wasm: new URL(wasmBinaryUrl, self.location.href).href,
  };
}

function send(message: SiglipResponse) {
  self.postMessage(message);
}

async function loadSiglip() {
  const options = {
    device: 'wasm',
    dtype: 'q8',
    revision: MODEL_REVISION,
    progress_callback: (event) => {
      if (event.status === 'progress' && event.file.endsWith('.onnx')) {
        send({ type: 'progress', message: `Загрузка ${event.file.split('/').pop()} — ${Math.round(event.progress)}%` });
      }
    },
  } satisfies PretrainedModelOptions;

  const [tokenizer, processor, textModel, visionModel] = await Promise.all([
    AutoTokenizer.from_pretrained(MODEL_ID, options),
    AutoProcessor.from_pretrained(MODEL_ID, options),
    SiglipTextModel.from_pretrained(MODEL_ID, options),
    SiglipVisionModel.from_pretrained(MODEL_ID, options),
  ]);
  return { tokenizer, processor, textModel, visionModel };
}

let model: Awaited<ReturnType<typeof loadSiglip>> | undefined;

self.addEventListener('message', async (event: MessageEvent<SiglipRequest>) => {
  try {
    if (!model) {
      send({ type: 'progress', message: 'Подготовка модели SigLIP…' });
      model = await loadSiglip();
    }
    const { descriptions, image } = event.data;
    const { tokenizer, processor, textModel, visionModel } = model;
    const textVectors: number[][] = [];

    for (let offset = 0; offset < descriptions.length; offset += TEXT_BATCH_SIZE) {
      send({ type: 'progress', message: `Вычисление эмбеддингов описаний (${offset} / ${descriptions.length})…` });
      const inputs = tokenizer(descriptions.slice(offset, offset + TEXT_BATCH_SIZE), {
        padding: 'max_length',
        truncation: true,
      });
      const { pooler_output: textOutput } = await textModel(inputs);
      const [batchSize, vectorSize] = textOutput.dims;
      for (let index = 0; index < batchSize; index += 1) {
        const start = index * vectorSize;
        textVectors.push(Array.from(textOutput.data.slice(start, start + vectorSize) as Float32Array));
      }
    }

    send({ type: 'progress', message: 'Вычисление эмбеддинга фотографии…' });
    const pixels = new RawImage(image.pixels, image.width, image.height, 4);
    const { pooler_output: imageOutput } = await visionModel(await processor(pixels));
    send({ type: 'ready', imageVector: Array.from(imageOutput.data as Float32Array), textVectors });
  } catch (error) {
    send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
});
