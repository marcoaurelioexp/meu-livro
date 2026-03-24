import 'server-only'
import { fal } from '@fal-ai/client'

fal.config({ credentials: process.env.FAL_API_KEY })

export { fal }

// ─── Image styles ─────────────────────────────────────────────────────────────

export const IMAGE_STYLES: Record<string, { prompt_suffix: string; negative_prompt: string }> = {
  photorealistic: {
    prompt_suffix: 'photorealistic, high quality photography, 8k, detailed',
    negative_prompt: 'cartoon, anime, painting, text, watermark, distorted faces',
  },
  watercolor: {
    prompt_suffix: 'watercolor painting, soft colors, artistic, paper texture',
    negative_prompt: 'photo, 3d render, text, watermark',
  },
  'oil-painting': {
    prompt_suffix: 'oil painting, rich colors, thick brushstrokes, artistic masterpiece',
    negative_prompt: 'photo, digital art, text, watermark',
  },
  sketch: {
    prompt_suffix: 'pencil sketch, ink drawing, fine lines, black and white illustration',
    negative_prompt: 'color photo, painting, text, watermark',
  },
  minimalist: {
    prompt_suffix: 'minimalist design, simple shapes, limited color palette, clean composition',
    negative_prompt: 'complex, cluttered, text, watermark, realistic photo',
  },
  vintage: {
    prompt_suffix: 'vintage retro style, aged texture, muted colors, nostalgic aesthetic',
    negative_prompt: 'modern, digital, bright colors, text, watermark',
  },
  'sci-fi': {
    prompt_suffix: 'sci-fi concept art, futuristic, neon lights, digital painting, high detail',
    negative_prompt: 'medieval, realistic photo, text, watermark',
  },
  fantasy: {
    prompt_suffix: 'fantasy art, magical atmosphere, ethereal lighting, detailed environment, epic',
    negative_prompt: 'realistic photo, modern, sci-fi, text, watermark',
  },
}

// ─── Generate image ────────────────────────────────────────────────────────────

interface FalImageResult {
  images: Array<{ url: string; width: number; height: number }>
}

export async function generateImage(
  prompt: string,
  style: string
): Promise<{ url: string; width: number; height: number }> {
  const styleConfig = IMAGE_STYLES[style] ?? IMAGE_STYLES.photorealistic
  const fullPrompt = `${prompt}, ${styleConfig.prompt_suffix}`

  if (process.env.MOCK_MODE === 'true') {
    return { url: 'mock', width: 1024, height: 768 }
  }

  const result = (await fal.subscribe('fal-ai/flux/schnell', {
    input: {
      prompt: fullPrompt,
      image_size: 'landscape_4_3',
      num_images: 1,
    },
  }) as unknown) as FalImageResult

  const image = result.images[0]
  if (!image) {
    throw new Error('Nenhuma imagem retornada pelo fal.ai')
  }

  return image
}
