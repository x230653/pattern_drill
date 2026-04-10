export const translateSentence = async (text) => {
  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|zh-TW`);
    const data = await response.json();
    if (data?.responseData?.translatedText) {
      return data.responseData.translatedText;
    }
    return '翻譯失敗';
  } catch (error) {
    console.error('Translation Error:', error);
    return '翻譯發生錯誤';
  }
};
