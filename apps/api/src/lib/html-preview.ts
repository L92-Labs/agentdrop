// srcdoc gives offline apps an empty hostname and keeps the share URL out of
// location. Stream the quoted attribute so large files don't fill Worker memory.
export function htmlPreview(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  return body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`<!doctype html><meta name="referrer" content="no-referrer">
<base href="about:srcdoc">
<style>iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style>
<iframe sandbox="allow-scripts" title="HTML" referrerpolicy="no-referrer" srcdoc="`));
    },
    transform(chunk, controller) {
      const text = decoder.decode(chunk, { stream: true });
      controller.enqueue(encoder.encode(text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")));
    },
    flush(controller) {
      controller.enqueue(encoder.encode(decoder.decode() + '"></iframe>'));
    },
  }));
}
