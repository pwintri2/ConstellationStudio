export function getRequiredElement(selector, root = document) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Required element was not found: ${selector}`);
  }
  return element;
}

export function afterRender(callback) {
  requestAnimationFrame(() => requestAnimationFrame(callback));
}
