# 0017. Request-scoped interface languages

Accepted

Render application text in English, French or Traditional Chinese on the server. Resolve the language from the URL, a first-party preference cookie, then Accept-Language. Mark HTML responses with Content-Language and vary caches by the inputs. Explicit selections are private and non-storable.

Pass the selected language into renderers and serialize localized client messages with JSON. No global locale state is shared across requests. Keep uploads, Markdown, user labels and API identifiers outside translation. The skill stays machine-readable and setup prompts are available in all three languages.
