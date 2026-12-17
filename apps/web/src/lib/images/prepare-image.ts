/** Largura máxima padrão: boa para impressão e leve para enviar. */
const MAX_WIDTH = 2000;
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Reduz a imagem escolhida no navegador e converte para JPG (fundo branco
 * onde for transparente). Assim o envio fica pequeno e dentro do limite.
 * Usado no fundo das fichas e na foto dos eventos.
 */
export async function prepareImageUpload(
  file: File,
  maxWidth = MAX_WIDTH,
): Promise<Blob> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    throw new Error("Use uma imagem PNG, JPG ou WebP.");
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não deu para preparar a imagem.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.9, 0.8, 0.65]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("A imagem continua grande demais. Tente outra menor.");
}
