// 清理 markdown 符号，返回纯文本
export function stripMd(text) {
  if (!text) return ''
  return text
    .replace(/#{1,6}\s?/g, '')       // ## 标题
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1') // **bold** *italic*
    .replace(/`{1,3}[^`]*`{1,3}/g, m => m.replace(/`/g, '')) // `code`
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // [link](url)
    .replace(/^[-*]\s/gm, '• ')      // - list
    .replace(/\|/g, ' ')             // |table|
    .replace(/^---+$/gm, '')         // ---
    .replace(/\n{2,}/g, '\n')        // 多余空行
    .trim()
}
