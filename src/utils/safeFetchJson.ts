export async function parseApiJsonResponse<T>(response: Response): Promise<T> {
  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (!trimmed) {
    throw new Error('সার্ভার থেকে কোনো উত্তর পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    if (
      response.status === 502 ||
      response.status === 503 ||
      response.status === 504 ||
      trimmed.startsWith('<') ||
      trimmed.toLowerCase().startsWith('the page')
    ) {
      throw new Error(
        'সার্ভার সাড়া দিতে বেশি সময় নিয়েছে বা সাময়িকভাবে সংযোগ বিচ্ছিন্ন হয়েছে। অনুগ্রহ করে কয়েক সেকেন্ড পর আবার চেষ্টা করুন।'
      );
    }
    throw new Error('সার্ভার থেকে অপ্রত্যাশিত তথ্য পাওয়া গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
  }

  if (parsed && typeof parsed === 'object' && 'error' in parsed && !response.ok) {
    const errMsg = (parsed as { error?: unknown }).error;
    if (typeof errMsg === 'string' && errMsg.trim()) {
      throw new Error(errMsg);
    }
  }

  if (!response.ok) {
    throw new Error(`সার্ভার ত্রুটি (${response.status})। অনুগ্রহ করে আবার চেষ্টা করুন।`);
  }

  return parsed as T;
}
