(() => {
  const heading = document.querySelector('main.product-detail #material-spec');
  if (!heading || heading.closest('.sheet-tools') || typeof window.print !== 'function') return;
  const tools = document.createElement('div');
  tools.className = 'sheet-tools';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sheet-print';
  button.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h2"/></svg>打印 / 保存 PDF';
  button.title = '打印网页参考资料，或在打印窗口选择另存为 PDF';
  button.addEventListener('click', () => window.print());
  heading.before(tools);
  tools.append(heading, button);
})();
