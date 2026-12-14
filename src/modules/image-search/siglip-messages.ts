export interface SearchImage {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface SiglipRequest {
  descriptions: string[];
  image: SearchImage;
}

export type SiglipResponse =
  | { type: 'progress'; message: string }
  | { type: 'ready'; imageVector: number[]; textVectors: number[][] }
  | { type: 'error'; message: string };
