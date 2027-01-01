# 0018. Run self-contained HTML in an isolated frame

Static previews leave JavaScript applications blank. Use the same authorized
render URL in the viewer and gallery. Stream escaped HTML into a sandboxed
`srcdoc` frame so offline apps see an empty hostname. The raw endpoint
retains the original bytes. Set the wrapper base to `about:srcdoc` so fragment
links scroll inside the document. Only allow the about scheme for base URLs. Allow inline scripts in an opaque origin
with both iframe and response sandboxing. Direct navigation must retain the
sandbox. Do not grant same-origin access, forms, popups or top navigation.
Keep HTTPS images for compatibility. This is not offline isolation. Uploaded
code can still consume resources and send data through image URLs or navigate
its own frame. Suppress referrers and make raw HTML a download.

Share ADR-0014's automatic byte budget with images. Defer additional HTML
frames in inert templates until requested. Keep the full viewer interactive
and scaled gallery frames inert. Never prefetch password-protected files.
