/**
 * Safe server-side text extraction for PDF (.pdf) and Word (.docx) resumes.
 * - Uses pure JS/ESM extractors (unpdf + mammoth) with zero native binary dependencies.
 * - Gracefully detects scanned/image-only PDFs with no selectable text layer.
 * - Never writes uploaded resumes to disk or public directories, and never logs personal resume text.
 */
import { assessExtractedText } from './resumeDomain.ts';

export interface ExtractedResumeContent {
  status: 'extracted' | 'no_text_scanned' | 'failed';
  text: string;
  wordCount: number;
  pageCount: number;
  warning: string | null;
  errorMessage: string | null;
}

export async function extractResumeText(
  buffer: Buffer,
  ext: 'pdf' | 'docx',
): Promise<ExtractedResumeContent> {
  try {
    if (ext === 'pdf') {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const uint8 = new Uint8Array(buffer);
      let pageCount = 1;
      try {
        const proxy = await getDocumentProxy(uint8.slice());
        pageCount = proxy.numPages || 1;
        const destroyable = proxy as { destroy?: () => Promise<void> };
        await destroyable.destroy?.();
      } catch {
        // Fallback to extractText totalPages below
      }
      const extracted = await extractText(uint8, { mergePages: true });
      const textValue = Array.isArray(extracted.text)
        ? extracted.text.join('\n\n')
        : String(extracted.text ?? '');
      const assessed = assessExtractedText({
        ext: 'pdf',
        text: textValue,
        pageCount: extracted.totalPages || pageCount,
      });
      return {
        status: assessed.status,
        text: assessed.cleanedText,
        wordCount: assessed.wordCount,
        pageCount: assessed.pageCount,
        warning: assessed.warning,
        errorMessage: null,
      };
    }

    // DOCX extraction via mammoth (loaded lazily)
    const mammothMod = await import('mammoth');
    const mammoth = (mammothMod.default ?? mammothMod) as typeof import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    const assessed = assessExtractedText({
      ext: 'docx',
      text: result.value ?? '',
      pageCount: Math.max(1, Math.ceil((result.value?.length ?? 0) / 2800)),
    });
    return {
      status: assessed.status,
      text: assessed.cleanedText,
      wordCount: assessed.wordCount,
      pageCount: assessed.pageCount,
      warning: assessed.warning,
      errorMessage: null,
    };
  } catch {
    return {
      status: 'failed',
      text: '',
      wordCount: 0,
      pageCount: 1,
      warning: null,
      errorMessage:
        ext === 'pdf'
          ? 'Could not read this PDF file. It may be password-protected, encrypted, or corrupted.'
          : 'Could not read this DOCX file. It may be corrupted or not a valid Word (.docx) document.',
    };
  }
}
