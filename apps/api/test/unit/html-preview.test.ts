import { expect, it } from "vitest";
import { htmlPreview } from "../../src/lib/html-preview";

it("keeps quotes, entities and split UTF-8 inside the sandboxed document", async () => {
  const bytes = new TextEncoder().encode('夜&copy;"></iframe><script>1</script>');
  const source = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.slice(0, 1));
      controller.enqueue(bytes.slice(1));
      controller.close();
    },
  });
  const page = await new Response(htmlPreview(source)).text();
  expect(page).toContain('<base href="about:srcdoc">');
  expect(page).toContain('sandbox="allow-scripts"');
  expect(page).toContain('srcdoc="夜&amp;copy;&quot;>&lt;/iframe>&lt;script>1&lt;/script>"');
  expect(page.match(/<\/iframe>/g)).toHaveLength(1);
});
