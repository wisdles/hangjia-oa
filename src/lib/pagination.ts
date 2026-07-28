// 安全分页参数
export function safePage(page: any, pageSize: any, defaultSize = 15, maxSize = 100) {
  const p = Math.max(1, parseInt(String(page)) || 1);
  const ps = Math.min(maxSize, Math.max(1, parseInt(String(pageSize)) || defaultSize));
  return { page: p, pageSize: ps };
}
