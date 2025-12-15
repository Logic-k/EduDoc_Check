// We access the global pdfjsLib injected via CDN in index.html to avoid complex bundler worker setups in this generated environment.
declare global {
  interface Window {
    pdfjsLib: any;
  }
}

export const loadPdfAndExtractImages = async (
  file: File,
  onProgress: (current: number, total: number) => void
): Promise<string[]> => {
  if (!window.pdfjsLib) {
    throw new Error("PDF.js library not loaded. Please refresh the page.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const images: string[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    onProgress(pageNum, totalPages);
    
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.5 }); // 1.5 scale is good balance for OCR
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (!context) {
      throw new Error("Canvas context not available");
    }

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;

    // Convert to base64 JPEG
    const base64 = canvas.toDataURL('image/jpeg', 0.8);
    // Remove the data URL prefix for Gemini
    const cleanBase64 = base64.split(',')[1];
    images.push(cleanBase64);
  }

  return images;
};