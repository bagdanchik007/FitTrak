import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

// Decode a bounded copy only after consent. Never delete the picker source.
export async function mealImage(uri: string) {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: 1280,
    maxHeight: 1280,
  });
  try {
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.85,
        base64: true,
      });
      try {
        if (!result.base64 || result.base64.length > 5592408)
          throw Error(
            "Bild zu groß. Bitte zuschneiden oder ein kleineres Foto wählen.",
          );
        return result.base64;
      } finally {
        if (result.uri !== uri) new File(result.uri).delete();
      }
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
