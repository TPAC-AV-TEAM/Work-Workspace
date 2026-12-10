/* HEIC 解碼 Worker：解碼 + 縮小都在背景執行緒完成，直接回傳 ImageBitmap */
const LIBHEIF = 'https://cdn.jsdelivr.net/npm/libheif-js@1.19.8/libheif-wasm/libheif-bundle.js';
let heif = null;

self.onmessage = async (e) => {
  const { file, maxSide } = e.data;
  let images = [];
  try {
    if (!heif) {
      try {
        importScripts(LIBHEIF);
      } catch (err) {
        throw new Error('HEIC 轉檔元件載入失敗（需要網路）');
      }
      heif = libheif();
      if (heif.ready) await heif.ready;
    }

    const decoder = new heif.HeifDecoder();
    images = decoder.decode(new Uint8Array(await file.arrayBuffer()));
    if (!images.length) throw new Error('不支援或損毀的圖片');

    const w = images[0].get_width();
    const h = images[0].get_height();
    const data = await new Promise((resolve, reject) => {
      images[0].display(new ImageData(w, h), (out) => out ? resolve(out) : reject(new Error('無法解碼 HEIC')));
    });

    const scale = Math.min(1, maxSide / Math.max(w, h));
    const bitmap = await createImageBitmap(data, {
      resizeWidth: Math.max(1, Math.round(w * scale)),
      resizeHeight: Math.max(1, Math.round(h * scale)),
      resizeQuality: 'high'
    });
    self.postMessage({ bitmap, w, h }, [bitmap]);
  } catch (err) {
    self.postMessage({ error: (err && err.message) || '無法解碼 HEIC' });
  } finally {
    images.forEach((img) => img.free()); // 釋放 WASM 記憶體
  }
};
