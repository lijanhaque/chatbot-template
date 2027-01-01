import { google } from "@ai-sdk/google"
import { put } from "@vercel/blob"
import { generateText, tool } from "ai"
import { z } from "zod"

import {
  IMAGE_ASPECT_RATIOS,
  IMAGE_SIZES,
  type ImageGenerationOptions,
} from "@/lib/ai/models"
import { fileProxyPath } from "@/lib/integrations/blob"

const IMAGE_MODEL_ID = "gemini-3.1-flash-image-preview"

const generatedImageSchema = z.object({
  url: z.string().startsWith("/api/files/"),
  mediaType: z.string().startsWith("image/"),
  filename: z.string().min(1),
})

export function createImageGenerationTool({
  userId,
  conversationId,
  options,
}: {
  userId: string
  conversationId: string
  options: ImageGenerationOptions
}) {
  return tool({
    description:
      "Generate an image when the user explicitly asks for one. Use the user's requested visual details in the prompt. Pass an aspect ratio or image size if requested; otherwise use the provided defaults.",
    inputSchema: z.object({
      prompt: z.string().min(1).max(6000),
      aspectRatio: z.enum(IMAGE_ASPECT_RATIOS).optional(),
      imageSize: z.enum(IMAGE_SIZES).optional(),
    }),
    outputSchema: z.object({
      images: z.array(generatedImageSchema).min(1).max(4),
      aspectRatio: z.enum(IMAGE_ASPECT_RATIOS),
      imageSize: z.enum(IMAGE_SIZES),
    }),
    execute: async (
      {
        prompt,
        aspectRatio: requestedAspectRatio,
        imageSize: requestedImageSize,
      },
      { abortSignal }
    ) => {
      if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
        throw new Error(
          "Image generation requires GOOGLE_GENERATIVE_AI_API_KEY on the server."
        )
      }
      if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
        throw new Error(
          "Image generation requires BLOB_READ_WRITE_TOKEN on the server."
        )
      }

      const aspectRatio = requestedAspectRatio ?? options.aspectRatio
      const imageSize = requestedImageSize ?? options.imageSize
      const result = await generateText({
        model: google(IMAGE_MODEL_ID),
        prompt: [
          prompt,
          `Image aspect ratio: ${aspectRatio}.`,
          `Image size: ${imageSize}.`,
        ].join("\n\n"),
        providerOptions: {
          google: {
            imageConfig: {
              aspectRatio,
              imageSize,
            },
          },
        },
        abortSignal,
      })

      const images = result.files.filter((file) =>
        file.mediaType.startsWith("image/")
      )
      if (images.length === 0) {
        throw new Error(
          "Google's image model returned no image. Try a more specific image prompt."
        )
      }

      const storedImages = await Promise.all(
        images.slice(0, 4).map(async (image, index) => {
          const extension =
            image.mediaType.split("/")[1]?.split("+")[0] ?? "png"
          const filename = `generated-image-${index + 1}.${extension}`
          const blob = await put(
            `${userId}/generated/${conversationId}/${crypto.randomUUID()}`,
            Buffer.from(image.uint8Array),
            {
              access: "private",
              contentType: image.mediaType,
              addRandomSuffix: true,
            }
          )

          return {
            url: fileProxyPath(blob.pathname),
            mediaType: image.mediaType,
            filename,
          }
        })
      )

      return { images: storedImages, aspectRatio, imageSize }
    },
  })
}
